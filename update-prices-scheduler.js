import 'dotenv/config';
import fetch from "node-fetch";
import {
  Contract,
  Keypair,
  Networks,
  rpc,
  TransactionBuilder,
  Address,
  xdr,
  nativeToScVal
} from "@stellar/stellar-sdk";

const RPC_URL = "https://soroban-testnet.stellar.org";
const CONTRACT_ID = "CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75";
// const PUBLISHER = "GBGFXPIEOXWJWA6BKGDPZVW5WDMM7HQ6ZGITR7E2KM6D7QLSJXJYMUR2";

// Maximum assets per transaction to avoid budget exceeded
const BATCH_SIZE_SMALL = 5;
const BATCH_SIZE_LARGE = 50;

// Retry settings for failed transactions
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 3000;

// Schedule interval (5 minutes in milliseconds)
const SCHEDULE_INTERVAL_MS = 10 * 60 * 1000;

const SOURCE_SECRET = process.env.SOURCE_SECRET;
if (!SOURCE_SECRET) {
  console.error("ERROR: SOURCE_SECRET not found in environment variables");
  console.error("Create a .env file with: SOURCE_SECRET=S...");
  process.exit(1);
}

const SOURCE_KEYPAIR = Keypair.fromSecret(SOURCE_SECRET);

const PUBLISHER = SOURCE_KEYPAIR.publicKey();

const TYPES = [
  { api: "stellar", assetType: "Stellar" },
  { api: "fiat", assetType: "Fiat" },
  { api: "crypto", assetType: "Crypto" }
];

function log(message) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${message}`);
}

function logError(message) {
  const timestamp = new Date().toISOString();
  console.error(`[${timestamp}] ERROR: ${message}`);
}

async function fetchRates(type) {
  const url = `https://afreum.com/ice/sites/app/api/afreum_rates_oracle_publish.cfm?currency=USD&type=${type}`;
  const res = await fetch(url);
  const text = await res.text();

  if (text === "0") {
    log(`No data for type=${type}`);
    return null;
  }

  try {
    const parsed = JSON.parse(text);
    if (!parsed.rates || !parsed.last_update_unix) {
      log(`Invalid structure for type=${type}`);
      return null;
    }
    return parsed;
  } catch {
    log(`Invalid JSON for type=${type}`);
    return null;
  }
}

async function fetchRegisteredAssets(server, assetType) {
  const contract = new Contract(CONTRACT_ID);
  const methodName = assetType.toLowerCase() + "_assets";
  const account = await server.getAccount(SOURCE_KEYPAIR.publicKey());

  let tx = new TransactionBuilder(account, {
    fee: "100000",
    networkPassphrase: Networks.TESTNET
  })
    .addOperation(contract.call(methodName))
    .setTimeout(60)
    .build();

  const simResult = await server.simulateTransaction(tx);

  if (simResult.result) {
    const assets = simResult.result.retval;
    const symbols = new Set();
    if (assets._value) {
      for (const asset of assets._value) {
        for (const field of asset._value) {
          if (field._attributes?.key?._value?.toString() === 'symbol') {
            symbols.add(field._attributes.val._value.toString());
          }
        }
      }
    }
    return symbols;
  }
  return new Set();
}

function assetTypeToScVal(assetType) {
  return xdr.ScVal.scvVec([
    xdr.ScVal.scvSymbol(assetType)
  ]);
}

function pricesToScVal(pricesObj) {
  const sortedKeys = Object.keys(pricesObj).sort();
  const entries = sortedKeys.map((symbol) => {
    const price = BigInt(pricesObj[symbol]);
    return new xdr.ScMapEntry({
      key: xdr.ScVal.scvSymbol(symbol),
      val: nativeToScVal(price, { type: "i128" })
    });
  });
  return xdr.ScVal.scvMap(entries);
}

function splitIntoBatches(obj, batchSize) {
  const keys = Object.keys(obj);
  const batches = [];

  for (let i = 0; i < keys.length; i += batchSize) {
    const batchKeys = keys.slice(i, i + batchSize);
    const batch = {};
    batchKeys.forEach(key => {
      batch[key] = obj[key];
    });
    batches.push(batch);
  }

  return batches;
}

async function invokeUpdatePrices(server, account, assetType, timestamp, pricesObj) {
  const contract = new Contract(CONTRACT_ID);

  const scPublisher = new Address(PUBLISHER).toScVal();
  const scAssetType = assetTypeToScVal(assetType);
  const scPrices = pricesToScVal(pricesObj);
  const scTimestamp = nativeToScVal(timestamp, { type: "u64" });

  let tx = new TransactionBuilder(account, {
    fee: "10000000",
    networkPassphrase: Networks.TESTNET
  })
    .addOperation(
      contract.call(
        "update_prices",
        scPublisher,
        scAssetType,
        scPrices,
        scTimestamp
      )
    )
    .setTimeout(60)
    .build();

  tx = await server.prepareTransaction(tx);
  tx.sign(SOURCE_KEYPAIR);

  const sendResponse = await server.sendTransaction(tx);
  log(`  Sent: ${sendResponse.hash}`);

  let result;
  let attempts = 0;

  try {
    result = await server.getTransaction(sendResponse.hash);
    while ((result.status === "PENDING" || result.status === "NOT_FOUND") && attempts < 30) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      result = await server.getTransaction(sendResponse.hash);
      attempts++;
    }

    if (result.status === "SUCCESS") {
      log(`  SUCCESS: Transaction confirmed`);
      return { success: true, result };
    } else {
      log(`  FAILED: ${result.status}`);
      return { success: false, result };
    }
  } catch (parseErr) {
    if (parseErr.message && parseErr.message.includes("Bad union switch")) {
      log(`  SUCCESS: Transaction sent (response parsing skipped)`);
      return { success: true, result: null };
    }
    throw parseErr;
  }
}

async function runUpdate() {
  log("=".repeat(60));
  log("Starting scheduled price update...");
  log(`Contract: ${CONTRACT_ID}`);
  log(`Publisher: ${PUBLISHER}`);

  const server = new rpc.Server(RPC_URL, { allowHttp: true });

  let totalSuccess = 0;
  let totalFailed = 0;

  for (const { api, assetType } of TYPES) {
    log(`\n--- Processing ${assetType} ---`);

    const data = await fetchRates(api);
    if (!data) continue;

    let timestamp = parseInt(data.last_update_unix, 10);
    log(`Source timestamp: ${timestamp} (${new Date(timestamp * 1000).toISOString()})`);
    log(`Total rates from API: ${Object.keys(data.rates).length}`);

    const registeredAssets = await fetchRegisteredAssets(server, assetType);
    log(`Registered assets: ${registeredAssets.size}`);

    const filteredRates = {};
    let skipped = [];
    for (const [symbol, price] of Object.entries(data.rates)) {
      if (registeredAssets.has(symbol)) {
        filteredRates[symbol] = price;
      } else {
        skipped.push(symbol);
      }
    }

    log(`Filtered rates: ${Object.keys(filteredRates).length}`);
    if (skipped.length > 0) {
      log(`Skipped (not registered): ${skipped.length} assets`);
    }

    if (Object.keys(filteredRates).length === 0) {
      log("No matching assets to update");
      continue;
    }

    const rateCount = Object.keys(filteredRates).length;
    const batchSize = rateCount < 50 ? BATCH_SIZE_SMALL : BATCH_SIZE_LARGE;
    const batches = splitIntoBatches(filteredRates, batchSize);
    log(`Split into ${batches.length} batch(es) (batch size: ${batchSize})`);

    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      const batchKeys = Object.keys(batch);
      log(`Batch ${i + 1}/${batches.length}: ${batchKeys.length} assets`);

      let success = false;
      let lastError = null;

      for (let retry = 0; retry < MAX_RETRIES && !success; retry++) {
        if (retry > 0) {
          log(`  Retry ${retry}/${MAX_RETRIES - 1}...`);
          await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
        }

        try {
          const account = await server.getAccount(SOURCE_KEYPAIR.publicKey());
          const result = await invokeUpdatePrices(server, account, assetType, timestamp, batch);
          success = result.success;
          if (!success) {
            lastError = `Transaction failed: ${result.result?.status || 'unknown'}`;
          }
        } catch (err) {
          lastError = err.message;
          logError(`${err.message}`);
        }
      }

      if (success) {
        totalSuccess++;
      } else {
        totalFailed++;
        logError(`FAILED after ${MAX_RETRIES} attempts: ${lastError}`);
      }

      if (i < batches.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
  }

  log(`\nUpdate complete: ${totalSuccess} succeeded, ${totalFailed} failed`);
  log("=".repeat(60));

  return { success: totalSuccess, failed: totalFailed };
}

async function main() {
  log("Oracle Price Update Scheduler Started");
  log(`Schedule: Every ${SCHEDULE_INTERVAL_MS / 1000 / 60} minutes`);
  log(`Contract: ${CONTRACT_ID}`);
  log(`Publisher: ${PUBLISHER}`);
  log(`Source: ${SOURCE_KEYPAIR.publicKey()}`);
  log("");

  // Run immediately on start
  await runUpdate();

  // Schedule subsequent runs
  setInterval(async () => {
    try {
      await runUpdate();
    } catch (err) {
      logError(`Scheduled update failed: ${err.message}`);
    }
  }, SCHEDULE_INTERVAL_MS);

  log(`\nNext update in ${SCHEDULE_INTERVAL_MS / 1000 / 60} minutes...`);
  log("Press Ctrl+C to stop the scheduler\n");
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  log("\nShutting down scheduler...");
  process.exit(0);
});

process.on('SIGTERM', () => {
  log("\nShutting down scheduler...");
  process.exit(0);
});

main().catch(err => {
  logError(`Fatal error: ${err.message}`);
  process.exit(1);
});

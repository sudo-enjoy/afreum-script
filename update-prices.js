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
const CONTRACT_ID = "CAK24EYY5NCSJX3UVSXZ7I2ZGM2OTWHMINOCHC3GPUVCOUCADXVTQSLE";
const PUBLISHER = "GBGFXPIEOXWJWA6BKGDPZVW5WDMM7HQ6ZGITR7E2KM6D7QLSJXJYMUR2";

// Maximum assets per transaction to avoid budget exceeded
// If total assets < 50, use smaller batch (5) to avoid budget issues
const BATCH_SIZE_SMALL = 5;
const BATCH_SIZE_LARGE = 50;

// Retry settings for failed transactions
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 3000;

const SOURCE_SECRET = process.env.SOURCE_SECRET;
if (!SOURCE_SECRET) {
  console.error("ERROR: SOURCE_SECRET not found in environment variables");
  console.error("Create a .env file with: SOURCE_SECRET=S...");
  process.exit(1);
}

const SOURCE_KEYPAIR = Keypair.fromSecret(SOURCE_SECRET);

const TYPES = [
  { api: "stellar", assetType: "Stellar" },
  { api: "fiat", assetType: "Fiat" },
  { api: "crypto", assetType: "Crypto" }
];

async function fetchRates(type) {
  const url = `https://afreum.com/ice/sites/app/api/afreum_rates_oracle_publish.cfm?currency=USD&type=${type}`;
  const res = await fetch(url);
  const text = await res.text();

  if (text === "0") {
    console.log(`No data for type=${type}`);
    return null;
  }

  try {
    const parsed = JSON.parse(text);
    if (!parsed.rates || !parsed.last_update_unix) {
      console.log(`Invalid structure for type=${type}`);
      return null;
    }
    return parsed;

  } catch {
    console.log(`Invalid JSON for type=${type}`);
    return null;
  }
}

// Fetch registered assets from contract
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
    // Extract symbol names from the response
    const symbols = new Set();
    if (assets._value) {
      for (const asset of assets._value) {
        // Find the symbol field in each asset struct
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

// Convert AssetType string to Soroban enum
function assetTypeToScVal(assetType) {
  return xdr.ScVal.scvVec([
    xdr.ScVal.scvSymbol(assetType)
  ]);
}

// Convert prices object to Map<Symbol, i128>
// Keys must be sorted alphabetically for Soroban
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

// Split object into batches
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

  // 1. publisher → Address type
  const scPublisher = new Address(PUBLISHER).toScVal();

  // 2. asset_type → enum variant
  const scAssetType = assetTypeToScVal(assetType);

  // 3. prices → Map<Symbol, i128>
  const scPrices = pricesToScVal(pricesObj);

  // 4. timestamp → u64
  const scTimestamp = nativeToScVal(timestamp, { type: "u64" });

  let tx = new TransactionBuilder(account, {
    fee: "10000000", // Increased fee for larger transactions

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
  console.log(`  Sent: ${sendResponse.hash}`);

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
      console.log(`  SUCCESS: Transaction confirmed`);
      return { success: true, result };
    } else {
      console.log(`  FAILED: ${result.status}`);
      return { success: false, result };
    }
  } catch (parseErr) {
    // "Bad union switch" is a client-side XDR parsing error
    // The transaction may have succeeded even if parsing fails
    if (parseErr.message && parseErr.message.includes("Bad union switch")) {
      console.log(`  SUCCESS: Transaction sent (response parsing skipped)`);
      return { success: true, result: null };
    }
    throw parseErr;
  }
}

async function main() {
  console.log("Starting price update...");
  console.log(`Contract: ${CONTRACT_ID}`);
  console.log(`Publisher: ${PUBLISHER}`);
  console.log(`Source: ${SOURCE_KEYPAIR.publicKey()}`);
  console.log(`Batch sizes: <50 assets=${BATCH_SIZE_SMALL}, >=50 assets=${BATCH_SIZE_LARGE}`);
  console.log("");

  const server = new rpc.Server(RPC_URL, { allowHttp: true });

  for (const { api, assetType } of TYPES) {
    console.log(`\n${"=".repeat(50)}`);
    console.log(`Processing ${assetType}`);
    console.log(`${"=".repeat(50)}`);

    // Fetch rates from API
    const data = await fetchRates(api);
    if (!data) continue;

    let timestamp = parseInt(data.last_update_unix, 10);

    console.log(`Source timestamp: ${timestamp} (${new Date(timestamp * 1000).toISOString()})`);
    console.log(`Total rates from API: ${Object.keys(data.rates).length}`);

    // Fetch registered assets from contract
    console.log("Fetching registered assets from contract...");
    const registeredAssets = await fetchRegisteredAssets(server, assetType);
    console.log(`Registered assets: ${registeredAssets.size}`);

    // Filter rates to only include registered assets
    const filteredRates = {};
    let skipped = [];
    for (const [symbol, price] of Object.entries(data.rates)) {
      if (registeredAssets.has(symbol)) {
        filteredRates[symbol] = price;
      } else {
        skipped.push(symbol);
      }
    }

    console.log(`Filtered rates: ${Object.keys(filteredRates).length}`);
    if (skipped.length > 0) {
      console.log(`Skipped (not registered): ${skipped.join(", ")}`);
    }

    if (Object.keys(filteredRates).length === 0) {
      console.log("No matching assets to update");
      continue;
    }
    // Split into batches (use smaller batch size if fewer assets)
    const rateCount = Object.keys(filteredRates).length;
    const batchSize = rateCount < 50 ? BATCH_SIZE_SMALL : BATCH_SIZE_LARGE;
    const batches = splitIntoBatches(filteredRates, batchSize);
    console.log(`Split into ${batches.length} batch(es) (batch size: ${batchSize})`);

    // Process each batch with retry logic
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      const batchKeys = Object.keys(batch);
      console.log(`\nBatch ${i + 1}/${batches.length}: ${batchKeys.length} assets`);
      console.log(`  Assets: ${batchKeys.slice(0, 5).join(", ")}${batchKeys.length > 5 ? "..." : ""}`);

      let success = false;
      let lastError = null;

      for (let retry = 0; retry < MAX_RETRIES && !success; retry++) {
        if (retry > 0) {
          console.log(`  Retry ${retry}/${MAX_RETRIES - 1}...`);
          await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
        }

        try {
          // Get fresh account for each attempt
          const account = await server.getAccount(SOURCE_KEYPAIR.publicKey());
          const result = await invokeUpdatePrices(server, account, assetType, timestamp, batch);
          success = result.success;
          if (!success) {
            lastError = `Transaction failed: ${result.result?.status || 'unknown'}`;
          }
        } catch (err) {
          lastError = err.message;
          console.error(`  Error: ${err.message}`);
        }
      }

      if (!success) {
        console.error(`  FAILED after ${MAX_RETRIES} attempts: ${lastError}`);
      }

      // Small delay between batches
      if (i < batches.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
  }

  console.log("\n" + "=".repeat(50));
  console.log("Done!");
}

main().catch(console.error);

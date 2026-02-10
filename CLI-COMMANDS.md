# Afreum Oracle - CLI Commands Reference

**Contract ID**: `CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75`
**Network**: `testnet`
**Identity**: `bb`
**Current WASM Hash**: `4efaa380a167fd32802c100ae14804c9f234ae8bb5027498d27b11563236d187`

---

## Overview

**Afreum Multi-Asset-Type Exchange Rate Oracle V2** - Enterprise-grade decentralized price feed for Stellar blockchain.

### Key Features

✅ **Multi-Asset Support**: 335+ assets across 3 categories (Fiat, Stellar, Crypto)
✅ **Independent Publishers**: 3+ publishers run on separate devices without coordination
✅ **Multi-Publisher Consensus**: Quorum-based agreement with variance validation
✅ **Price Variance Detection**: 30-day rolling median baseline with QuickSelect O(n) optimization
✅ **Staleness Detection**: Dynamic resolution_flag for outdated data
✅ **SEP-0040 Compliance**: Standard Stellar price feed interface
✅ **Automatic TTL Management**: Self-extending storage (no manual maintenance)
✅ **Historical Data**: Configurable per-type history limits with auto-pruning
✅ **Replay Attack Prevention**: Timestamp validation protects against old submissions

### Asset Coverage

| Type | Count | Examples |
|------|-------|----------|
| **Fiat** | 155 | USD, EUR, GBP, JPY, NGN, KES, ZAR |
| **Stellar** | 170 | XLM, AFR, USDC, yUSDC, yBTC, SEUR |
| **Crypto** | 10 | BTC, ETH, XLM, USDC, USDT, BNB, SOL |
| **Total** | **335** | Overlaps supported (BTC, ETH, XLM across types) |

### Performance Optimizations

- **QuickSelect Algorithm**: O(n) median calculation instead of O(n²) sorting
- **Separate Storage**: Per-type buckets reduce lookup overhead
- **Lazy TTL Extension**: Only extends when below threshold
- **Batch Operations**: Register/update multiple assets efficiently

---

## 1. Deploy & Initialize

### Build Contract
```bash
cd /home/qq/Project/rock
stellar contract build
```

### Deploy Contract
```bash
stellar contract deploy \
    --wasm target/wasm32v1-none/release/afreum_oracle.wasm \
    --source bb \
    --network testnet
```

### Initialize Contract
```bash
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- init \
    --admin GBGFXPIEOXWJWA6BKGDPZVW5WDMM7HQ6ZGITR7E2KM6D7QLSJXJYMUR2 \
    --base_asset '{"symbol":"USD","name":"United States Dollar","display_symbol":"$","asset_type":"Fiat","onchain_symbol":null,"logo_cid":null,"issuer":null}' \
    --decimals 7 \
    --publishers '["GBGFXPIEOXWJWA6BKGDPZVW5WDMM7HQ6ZGITR7E2KM6D7QLSJXJYMUR2"]' \
    --quorum 2 \
    --publisher_variance 5 \
    --price_variance 25 \
    --resolution 900 \
    --history_limits '{"fiat":1000,"stellar":1000,"crypto":1000}'
```

### Upgrade Contract
```bash
# First, install the new wasm
stellar contract install \
    --wasm target/wasm32v1-none/release/afreum_oracle.wasm \
    --source bb \
    --network testnet

# Then upgrade the contract (use the wasm hash from install output)
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- upgrade \
    --new_wasm_hash a0a547782dde79af1341b010b17f0b400952a8be3190b09af50371d7cf35ff9f
```

### Get Configuration
```bash
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- get_init
```

---

## 2. Asset Registration

### Register Individual Asset
```bash
# Crypto asset
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- register_asset \
    --asset '{"symbol":"BTC","name":"Bitcoin","display_symbol":"₿","asset_type":"Crypto","onchain_symbol":null,"logo_cid":null,"issuer":null}'

# Fiat asset
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- register_asset \
    --asset '{"symbol":"EUR","name":"Euro","display_symbol":"€","asset_type":"Fiat","onchain_symbol":null,"logo_cid":null,"issuer":null}'

# Stellar asset
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- register_asset \
    --asset '{"symbol":"XLM","name":"Stellar Lumens","display_symbol":"*","asset_type":"Stellar","onchain_symbol":null,"logo_cid":null,"issuer":null}'
```

### Register Batch Assets
```bash
# Crypto batch
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- register_assets_batch \
    --asset_type '"Crypto"' \
    --assets '[{"symbol":"BTC","name":"Bitcoin","display_symbol":"₿","asset_type":"Crypto","onchain_symbol":null,"logo_cid":null,"issuer":null},{"symbol":"ETH","name":"Ethereum","display_symbol":"Ξ","asset_type":"Crypto","onchain_symbol":null,"logo_cid":null,"issuer":null}]'

# Fiat batch
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- register_assets_batch \
    --asset_type '"Fiat"' \
    --assets '[{"symbol":"EUR","name":"Euro","display_symbol":"€","asset_type":"Fiat","onchain_symbol":null,"logo_cid":null,"issuer":null},{"symbol":"GBP","name":"British Pound","display_symbol":"£","asset_type":"Fiat","onchain_symbol":null,"logo_cid":null,"issuer":null}]'

# Stellar batch
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- register_assets_batch \
    --asset_type '"Stellar"' \
    --assets '[{"symbol":"XLM","name":"Stellar Lumens","display_symbol":"*","asset_type":"Stellar","onchain_symbol":null,"logo_cid":null,"issuer":null},{"symbol":"AFR","name":"Afreum","display_symbol":"A","asset_type":"Stellar","onchain_symbol":null,"logo_cid":null,"issuer":null}]'
```

### Remove Asset
```bash
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- deregister_asset \
    --asset_type '"Crypto"' \
    --asset_symbol BTC
```

### Get Registered Assets
```bash
# Get all crypto assets
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- crypto_assets

# Get all fiat assets
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- fiat_assets

# Get all stellar assets
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- stellar_assets

# Get all assets (all types)
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- assets
```

---

## 3. Price Update & Query

### Update Prices

Publishers must provide `--timestamp` with the **source timestamp** (when the exchange rate provider published the rate).

```bash
# Update Crypto prices
# --timestamp: source timestamp from exchange rate provider (Unix seconds)
# --prices: price = rate * 10^7 (BTC=$95000 -> 950000000000)
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- update_prices \
    --publisher GBGFXPIEOXWJWA6BKGDPZVW5WDMM7HQ6ZGITR7E2KM6D7QLSJXJYMUR2 \
    --asset_type '"Crypto"' \
    --prices '{"BTC":950000000000,"ETH":35000000000}' \
    --timestamp 1737820800

# Update Fiat prices (EUR=0.85 -> 8500000, GBP=0.74 -> 7400000)
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- update_prices \
    --publisher GBGFXPIEOXWJWA6BKGDPZVW5WDMM7HQ6ZGITR7E2KM6D7QLSJXJYMUR2 \
    --asset_type '"Fiat"' \
    --prices '{"EUR":8500000,"GBP":7400000}' \
    --timestamp 1737820800

# Update Stellar prices (XLM=0.10 -> 1000000)
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- update_prices \
    --publisher GBGFXPIEOXWJWA6BKGDPZVW5WDMM7HQ6ZGITR7E2KM6D7QLSJXJYMUR2 \
    --asset_type '"Stellar"' \
    --prices '{"XLM":1000000,"AFR":500000}' \
    --timestamp 1737820800
```

### Get Last Price

Returns `PriceData` with both source and storage timestamps plus variance and staleness flags:
```json
{
  "price": 950000000000,
  "timestamp": 1737820800,
  "stored_at": 1737821100,
  "variance_flag": false,
  "resolution_flag": false
}
```

**Field Descriptions:**
- `price`: Price as integer (rate × 10^decimals)
- `timestamp`: When exchange rate provider published the rate (source timestamp)
- `stored_at`: When price was stored in contract (ledger timestamp)
- `variance_flag`: True if price deviates >threshold from 30-day rolling median
- `resolution_flag`: True if data is stale (current_time - timestamp > resolution)

```bash
# Get BTC price
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- last_price \
    --asset_type '"Crypto"' \
    --asset_symbol BTC

# Get EUR price
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- last_price \
    --asset_type '"Fiat"' \
    --asset_symbol EUR

# Get XLM price
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- last_price \
    --asset_type '"Stellar"' \
    --asset_symbol XLM
```

### Get Price History
```bash
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- prices \
    --asset_type '"Crypto"' \
    --asset_symbol BTC \
    --records 10
```

### Get Price at Timestamp
```bash
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- price \
    --asset_type '"Fiat"' \
    --asset_symbol EUR \
    --timestamp 1736600000
```

### Get All Quotes
```bash
# All quotes (all types)
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- quotes

# Quotes by type
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- quotes_by_type \
    --asset_type '"Crypto"'
```

---

## 4. Publisher Management

### Add Publisher
```bash
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- add_publisher \
    --publisher GDYBKO3JWWC5Q66AC7KIGPNGLKMXH5LBIE7BH4D25YV3UN3MDAMS65QX
```

### Remove Publisher
```bash
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- remove_publisher \
    --publisher GCK6IABFINRKFGAKUA6IGW6XZNU3SA6KXZNPZMBQJ6DPXM5PWIIS62WC
```

### Get Publishers
```bash
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- get_publishers
```

---

## 5. Admin Functions

Admin functions return `ConfigUpdate` struct:
```json
{
  "field": "quorum",
  "old_value": 1,
  "new_value": 2,
  "updated_by": "GBGFXPIEOXWJWA6BKGDPZVW5WDMM7HQ6ZGITR7E2KM6D7QLSJXJYMUR2",
  "timestamp": 1737821100
}
```

### Update Quorum
```bash
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- update_quorum \
    --new_quorum 2
```

### Update Resolution
```bash
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- update_resolution \
    --new_resolution 7200
```

### Update Publisher Variance
Controls maximum allowed deviation between publisher submissions (percentage).
```bash
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- update_publisher_variance \
    --new_variance 7
```

### Update Price Variance
Controls threshold for flagging unusual price changes (percentage). The variance_flag is set to `true` when a new price deviates more than this threshold from the 30-day rolling median.
```bash
# Set variance threshold to 25%
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- update_price_variance \
    --new_variance 25
```

### Set New Admin
```bash
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- set_admin \
    --new_admin GNEW_ADMIN_ADDRESS_HERE
```

### Get Admin
```bash
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- get_admin
```

---

## 6. SEP-0040 Metadata

### Get Base Asset
```bash
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- base
```

### Get Decimals
```bash
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- decimals
```

### Get Resolution
```bash
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- resolution
```

---

## 7. TTL (Time-To-Live) Management

The contract automatically manages storage TTL to prevent data expiration on Stellar.

### Automatic TTL Extension

**Triggered on every price update:**
- Instance storage (Config): Extended if TTL < 30 days
- Persistent storage (Publishers, Assets): Extended if TTL < 30 days
- Price data (Latest, History, Pending): Extended if TTL < 30 days

**Extension Parameters:**
- **TTL_THRESHOLD**: 518,400 ledgers (~30 days)
- **TTL_EXTEND_TO**: 6,307,200 ledgers (~1 year)

### How It Works

The contract uses `extend_ttl(threshold, extend_to)` which:
1. Checks if current TTL < threshold
2. Only extends if below threshold (efficient, no-op if TTL is healthy)
3. Extends to 1 year when triggered

**Example:**
```
Price update occurs:
├─ Check instance TTL: 100 days remaining → Skip (> 30-day threshold)
├─ Check Publishers TTL: 20 days remaining → Extend to 365 days ✅
├─ Check EUR price TTL: 15 days remaining → Extend to 365 days ✅
└─ Result: Critical data stays alive, efficient gas usage
```

### Storage Categories

| Storage Type | Data | TTL Management |
|--------------|------|----------------|
| Instance | Config | Auto-extended on every update |
| Persistent | Publishers, FiatAssets, StellarAssets, CryptoAssets | Auto-extended on every update |
| Persistent | Price history, Latest prices, Pending submissions | Auto-extended per asset on price update |

**No manual TTL management needed** - contract handles it automatically.

---

## Data Structures

### PriceData
```rust
{
    price: i128,           // Price as integer (rate * 10^decimals)
    timestamp: u64,        // Source timestamp (from exchange rate provider)
    stored_at: u64,        // Storage timestamp (when stored in contract)
    variance_flag: bool,   // True if price deviates >threshold from 30-day median
    resolution_flag: bool  // True if data is stale (current_time - timestamp > resolution)
}
```

**Variance Detection:**
- Uses 30-day rolling median as baseline
- Formula: `deviation = |(new_price - rolling_median) / rolling_median| × 100`
- Flag raised when deviation > `price_variance` threshold
- Optimized with QuickSelect O(n) algorithm for median calculation

**Staleness Detection:**
- Calculated dynamically on each query
- Formula: `is_stale = (current_ledger_time - source_timestamp) > resolution`
- Helps consumers identify outdated price data

### Config Parameters
| Parameter | Description | Example |
|-----------|-------------|---------|
| `decimals` | Decimal precision for prices | 7 |
| `quorum` | Minimum publishers for consensus | 1 |
| `publisher_variance` | Max deviation between publishers (%) | 5 |
| `price_variance` | Threshold for variance_flag (%) | 25 |
| `resolution` | Update window in seconds | 3600 |

---

## Price Conversion

```
Decimals = 7
Stored Price = Actual Rate × 10^7

Examples:
- EUR = 0.85 USD  → stored as 8500000
- GBP = 0.74 USD  → stored as 7400000
- BTC = $95,000   → stored as 950000000000
- ETH = $3,500    → stored as 35000000000
- XLM = $0.10     → stored as 1000000
```

---

## Timestamp Format

The contract uses **Unix timestamp** (seconds since January 1, 1970 UTC).

| Human Readable (UTC) | Unix Timestamp |
|----------------------|----------------|
| 2025-01-25 12:00:00 | 1737806400 |
| 2025-01-25 16:00:00 | 1737820800 |
| 2026-01-25 12:00:00 | 1769342400 |

### Get Current Timestamp
```bash
# Linux/Mac
date +%s

# Convert specific date to timestamp
date -d "2025-01-25 12:00:00 UTC" +%s

# Convert timestamp to human readable
date -d @1737820800
```

### JavaScript (for publisher backend)
```javascript
// Current timestamp
Math.floor(Date.now() / 1000)

// Date to timestamp
Math.floor(new Date("2025-01-25T12:00:00Z").getTime() / 1000)

// Timestamp to date
new Date(1737820800 * 1000).toISOString()
// "2025-01-25T16:00:00.000Z"
```

---

## Asset Type Format

When using `--asset_type`, use quoted string:
- `'"Crypto"'`
- `'"Fiat"'`
- `'"Stellar"'`

---

## Consensus Mechanism

### Multi-Publisher Workflow

**Supports 3+ independent publishers** running on separate devices without coordination.

1. **Submission Phase**
   - Multiple publishers fetch rates from same source → get same source timestamp
   - Each publisher submits independently to contract
   - **Same timestamp allowed** from multiple publishers (no coordination needed)
   - Submissions stored in pending pool per asset

2. **Validation**
   - Timestamp must be ≥ current quote timestamp (allows equal, prevents replay attacks)
   - Publisher must be whitelisted
   - Price must be positive
   - Submissions older than resolution window are auto-expired

3. **Consensus Calculation** (when quorum reached)
   - All submissions must be within `resolution` window of each other
   - All prices must be within `publisher_variance` % of median
   - **Latest price committed** (most recent timestamp from consensus group)
   - Not the median - prioritizes freshest data

4. **Price Variance Check**
   - Compare new price against 30-day rolling median
   - Deviation formula: `|(new_price - rolling_median) / rolling_median| × 100`
   - Set `variance_flag = true` if deviation > `price_variance` threshold
   - Uses QuickSelect O(n) for efficient median calculation

5. **Storage & TTL Management**
   - Price committed to latest + history storage
   - History auto-pruned to configured limits (fiat/stellar/crypto)
   - TTL auto-extended (30-day threshold → 1-year extension)
   - Pending submissions cleared after consensus

### Independent Publisher Support

**Design for distributed oracle:**
```
Time: 10:00 AM - All 3 publishers fetch API independently

API Response: timestamp=1738600000, EUR=0.85

Publisher 1 (Device A) @ 10:00:05 → timestamp=1738600000 ✅
Publisher 2 (Device B) @ 10:00:08 → timestamp=1738600000 ✅
Publisher 3 (Device C) @ 10:00:12 → timestamp=1738600000 ✅

Consensus reached with quorum=2
Price committed: EUR=8500000 @ timestamp=1738600000
```

**Key Features:**
- No coordination protocol needed between publishers
- Same source timestamp accepted from all publishers
- Late arrivals handled gracefully (even after consensus)
- Replay attack prevention (old timestamps rejected)
- Each publisher can retry safely (idempotent updates)

---

## Troubleshooting

### Common Issues

#### "Timestamp must be newer than current quote"

**Cause**: Trying to submit an older timestamp than what's already stored.

**Solution**: Use current or future timestamps. If multiple publishers share the same source timestamp, this is now **allowed** (fixed in latest version).

```bash
# Get current timestamp
TIMESTAMP=$(date +%s)

# Submit with current timestamp
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- update_prices \
    --publisher GBGFXPIEOXWJWA6BKGDPZVW5WDMM7HQ6ZGITR7E2KM6D7QLSJXJYMUR2 \
    --asset_type '"Fiat"' \
    --prices '{"EUR":8500000}' \
    --timestamp $TIMESTAMP
```

#### Consensus Not Reached

**Cause**: Not enough publishers or prices too divergent.

**Check**:
1. Quorum setting: `stellar contract invoke --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 --network testnet -- get_init`
2. Number of publishers: `stellar contract invoke --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 --network testnet -- get_publishers`
3. Publisher variance threshold (prices must be within this % of each other)

**Solution**:
- Ensure quorum ≤ number of publishers
- Check that submitted prices are within `publisher_variance` % of each other
- Verify all publishers submit within `resolution` time window

#### Multiple Publishers Failing

**Cause**: Old contract version with strict timestamp validation.

**Solution**: Upgrade to latest contract version (WASM hash: `4efaa380a167fd32802c100ae14804c9f234ae8bb5027498d27b11563236d187`)

```bash
# Install new WASM
stellar contract install \
    --wasm target/wasm32v1-none/release/afreum_oracle.wasm \
    --source bb \
    --network testnet

# Upgrade contract
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- upgrade \
    --new_wasm_hash 4efaa380a167fd32802c100ae14804c9f234ae8bb5027498d27b11563236d187
```

#### "Publisher not whitelisted"

**Cause**: Publisher address not added to whitelist.

**Solution**: Add publisher with admin account:
```bash
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- add_publisher \
    --publisher GPUBLISHER_ADDRESS_HERE
```

#### variance_flag Always True

**Cause**: Price deviating >25% from 30-day rolling median (possible revaluation).

**Expected**: This is normal for currencies undergoing revaluation or high volatility.

**Action**:
- Monitor the asset for actual market changes
- Adjust `price_variance` threshold if needed (for highly volatile assets)
- This is a warning flag, not an error

#### resolution_flag True

**Cause**: Data is stale (more than `resolution` seconds old).

**Solution**:
- Publishers need to submit more frequently
- Check publisher scheduler is running
- Verify network connectivity for publishers

#### Asset Not Found

**Cause**: Asset not registered in contract.

**Solution**: Register the asset first:
```bash
stellar contract invoke \
    --id CCZEJPVA7KMOSO7EYFYXG6NBHCSGA2RH4UMA6X5HDLABGI3FNKMEMX75 \
    --source bb \
    --network testnet \
    -- register_asset \
    --asset '{"symbol":"EUR","name":"Euro","display_symbol":"€","asset_type":"Fiat","onchain_symbol":null,"logo_cid":null,"issuer":null}'
```

### Testing Multiple Publishers

To test with 3 independent publishers on different devices:

**Device 1:**
```bash
cd /home/qq/Project/rock/scripts
SOURCE_SECRET=<PUBLISHER_1_SECRET> node update-prices-scheduler.js
```

**Device 2:**
```bash
cd /home/qq/Project/rock/scripts
SOURCE_SECRET=<PUBLISHER_2_SECRET> node update-prices-scheduler.js
```

**Device 3:**
```bash
cd /home/qq/Project/rock/scripts
SOURCE_SECRET=<PUBLISHER_3_SECRET> node update-prices-scheduler.js
```

**Expected**: All 3 publishers run independently, consensus reached with any 2, no errors.

---

## Version History

### V2.1 (Current)
- ✅ Fixed timestamp validation for independent publishers
- ✅ Added resolution_flag for staleness detection
- ✅ Optimized variance calculation with QuickSelect O(n)
- ✅ Enhanced TTL auto-management
- ✅ Improved documentation

### V2.0
- Multi-asset-type support (Fiat/Stellar/Crypto)
- Separate storage buckets per type
- 335+ assets supported
- SEP-0040 compliance
- Historical price storage

---

## Support

- **Contract Source**: `/home/qq/Project/rock/contracts/oracle/src/lib.rs`
- **Test Suite**: `/home/qq/Project/rock/scripts/TESTING.md`
- **Asset Data**: `/home/qq/Project/rock/contracts/oracle/assets/`

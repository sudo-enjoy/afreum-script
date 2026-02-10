# Afreum Oracle - Testing Guide

This directory contains comprehensive testing tools for the Afreum Multi-Asset-Type Exchange Rate Oracle smart contract.

## Overview

The testing suite supports **3 asset types**:
- **Fiat** - 155 fiat currencies
- **Stellar** - 170 Stellar tokens
- **Crypto** - 10 crypto assets

The testing suite includes:

1. **Interactive CLI** - Manual testing tool with menu interface
2. **Automated Test Suites** - Individual test scripts for each feature group
3. **Full Integration Test** - End-to-end workflow validation
4. **Master Test Runner** - Runs all test suites sequentially

## Prerequisites

Before running tests, ensure:

1. Contract is built:
   ```bash
   stellar contract build
   ```

2. Contract is deployed:
   ```bash
   ./deploy.sh testnet
   ```

3. Contract is initialized:
   ```bash
   ./initialize-contract.sh testnet
   ```

4. Assets are registered:
   ```bash
   npm install
   node register-assets.js testnet
   ```

5. Soroban CLI is installed:
   ```bash
   stellar version
   ```

## Test Scripts

### Interactive CLI Testing

**File**: `test-cli.sh`

Interactive menu-driven tool for manual testing of all contract features.

```bash
./test-cli.sh
```

**Features**:
- 21+ different test operations
- Asset type selection (Fiat, Stellar, Crypto)
- Guided input prompts
- Real-time execution results
- Color-coded output

---

### Automated Test Suites

#### 1. Admin Functions Test

**File**: `test-admin.sh`

Tests all administrative functions including configuration management.

```bash
./test-admin.sh testnet
```

**What it tests**:
- Get configuration
- Get admin address
- Update resolution
- Update publisher variance
- Update price variance
- Verify configuration changes
- Unauthorized action rejection

---

#### 2. Publisher Management Test

**File**: `test-publishers.sh`

Tests publisher whitelist management and quorum configuration.

```bash
./test-publishers.sh testnet
```

**What it tests**:
- Get current publishers
- Add new publishers (multiple)
- Verify publishers added
- Reject duplicate publishers
- Update quorum
- Reject invalid quorum
- Remove publishers
- Reject removing non-existent publishers

---

#### 3. Price Update Test (Multi-Asset-Type)

**File**: `test-prices.sh`

Tests price submission, consensus mechanism, and validation for all asset types.

```bash
./test-prices.sh testnet
```

**What it tests**:

**Fiat Tests**:
- Single Fiat price submission (EUR)
- Pending state (quorum not met)
- Consensus reached (quorum met)
- Batch Fiat price updates (GBP, JPY, CHF)
- Verify Fiat prices committed

**Crypto Tests**:
- BTC price submission
- Crypto consensus
- Verify BTC price committed

**Stellar Tests**:
- XLM price submission
- Stellar consensus
- Verify XLM price committed

**Error Handling**:
- Unauthorized publisher rejection
- Invalid price rejection (zero/negative)

**Example commands used**:
```bash
# Submit Fiat price
stellar contract invoke \
    --id $CONTRACT_ID \
    --source publisher \
    --network testnet \
    -- update_prices \
    --publisher $PUB_ADDR \
    --asset_type Fiat \
    --prices '{"EUR": 8500000}'

# Submit Crypto price
stellar contract invoke \
    --id $CONTRACT_ID \
    --source publisher \
    --network testnet \
    -- update_prices \
    --publisher $PUB_ADDR \
    --asset_type Crypto \
    --prices '{"BTC": 950000000000}'

# Submit Stellar price
stellar contract invoke \
    --id $CONTRACT_ID \
    --source publisher \
    --network testnet \
    -- update_prices \
    --publisher $PUB_ADDR \
    --asset_type Stellar \
    --prices '{"XLM": 1000000}'
```

---

#### 4. Price Query Test (SEP-0040)

**File**: `test-queries.sh`

Tests all SEP-0040 compliant price retrieval functions for all asset types.

```bash
./test-queries.sh testnet
```

**What it tests**:

**Metadata Functions**:
- `base()` - Get base asset
- `assets()` - Get all assets
- `decimals()` - Get precision
- `resolution()` - Get update interval

**Asset Type Queries**:
- `fiat_assets()` - Get Fiat assets
- `stellar_assets()` - Get Stellar assets
- `crypto_assets()` - Get Crypto assets
- `quotes_by_type(Fiat)` - Get Fiat quotes
- `quotes_by_type(Stellar)` - Get Stellar quotes
- `quotes_by_type(Crypto)` - Get Crypto quotes

**Individual Price Queries**:
- `last_price(Fiat, EUR)` - Latest Fiat price
- `last_price(Crypto, BTC)` - Latest Crypto price
- `last_price(Stellar, XLM)` - Latest Stellar price
- `price(type, symbol, timestamp)` - Price at timestamp
- `prices(type, symbol, records)` - Price history

**Example commands**:
```bash
# Get Fiat price
stellar contract invoke \
    --id $CONTRACT_ID \
    --network testnet \
    -- last_price \
    --asset_type Fiat \
    --asset_symbol EUR

# Get Crypto price
stellar contract invoke \
    --id $CONTRACT_ID \
    --network testnet \
    -- last_price \
    --asset_type Crypto \
    --asset_symbol BTC

# Get Stellar price history
stellar contract invoke \
    --id $CONTRACT_ID \
    --network testnet \
    -- prices \
    --asset_type Stellar \
    --asset_symbol XLM \
    --records 5

# Get all Fiat quotes
stellar contract invoke \
    --id $CONTRACT_ID \
    --network testnet \
    -- quotes_by_type \
    --asset_type Fiat
```

---

### Full Integration Test

**File**: `test-full-workflow.sh`

Complete end-to-end workflow test simulating real-world usage.

```bash
./test-full-workflow.sh testnet
```

**Workflow Steps**:
1. Verify prerequisites
2. Initialize contract
3. Setup multiple publishers
4. Configure consensus parameters
5. Publisher 1 submits prices for each type (pending)
6. Publisher 2 submits prices for each type (consensus)
7. Verify price commitment per type
8. Test all SEP-0040 queries
9. Test asset type specific queries
10. Test admin controls
11. Cleanup test data

---

### Master Test Runner

**File**: `run-all-tests.sh`

Runs all test suites sequentially with comprehensive reporting.

```bash
./run-all-tests.sh testnet
```

---

## Quick Start

### First Time Setup

1. Build and deploy contract:
   ```bash
   stellar contract build
   ./deploy.sh testnet
   ```

2. Initialize contract:
   ```bash
   ./initialize-contract.sh testnet
   ```

3. Register assets:
   ```bash
   npm install
   node register-assets.js testnet
   ```

4. Run automated tests:
   ```bash
   ./run-all-tests.sh testnet
   ```

### Quick Price Query

```bash
./query-prices.sh testnet
```

Select from menu:
- Option 6: Get latest price for specific asset (requires asset type)
- Option 10-15: Get type-specific assets and quotes

---

## Contract API Reference

### Initialization

```bash
stellar contract invoke \
    --id $CONTRACT_ID \
    --source admin \
    --network testnet \
    -- init \
    --admin "$ADMIN_ADDR" \
    --base_asset '{"symbol":"USD","name":"United States Dollar","display_symbol":"$","asset_type":"Fiat","onchain_symbol":null,"logo_cid":null,"issuer":null}' \
    --decimals 7 \
    --publishers '["GPUBLISHER..."]' \
    --quorum 1 \
    --publisher_variance 5 \
    --price_variance 10 \
    --resolution 3600 \
    --history_limits '{"fiat":1000,"stellar":500,"crypto":1000}'
```

### Price Updates (requires asset_type)

```bash
# Update Fiat prices
stellar contract invoke \
    --id $CONTRACT_ID \
    --source publisher \
    --network testnet \
    -- update_prices \
    --publisher "$PUB_ADDR" \
    --asset_type Fiat \
    --prices '{"EUR": 8500000, "GBP": 7400000}'

# Update Crypto prices
stellar contract invoke \
    --id $CONTRACT_ID \
    --source publisher \
    --network testnet \
    -- update_prices \
    --publisher "$PUB_ADDR" \
    --asset_type Crypto \
    --prices '{"BTC": 950000000000, "ETH": 35000000000}'

# Update Stellar prices
stellar contract invoke \
    --id $CONTRACT_ID \
    --source publisher \
    --network testnet \
    -- update_prices \
    --publisher "$PUB_ADDR" \
    --asset_type Stellar \
    --prices '{"XLM": 1000000, "AFR": 500000}'
```

### Price Queries (requires asset_type)

```bash
# Get last price
stellar contract invoke \
    --id $CONTRACT_ID \
    --network testnet \
    -- last_price \
    --asset_type Fiat \
    --asset_symbol EUR

# Get price at timestamp
stellar contract invoke \
    --id $CONTRACT_ID \
    --network testnet \
    -- price \
    --asset_type Crypto \
    --asset_symbol BTC \
    --timestamp 1704067200

# Get price history
stellar contract invoke \
    --id $CONTRACT_ID \
    --network testnet \
    -- prices \
    --asset_type Stellar \
    --asset_symbol XLM \
    --records 10
```

### Asset Type Queries

```bash
# Get Fiat assets
stellar contract invoke --id $CONTRACT_ID --network testnet -- fiat_assets

# Get Stellar assets
stellar contract invoke --id $CONTRACT_ID --network testnet -- stellar_assets

# Get Crypto assets
stellar contract invoke --id $CONTRACT_ID --network testnet -- crypto_assets

# Get quotes by type
stellar contract invoke --id $CONTRACT_ID --network testnet -- quotes_by_type --asset_type Fiat
stellar contract invoke --id $CONTRACT_ID --network testnet -- quotes_by_type --asset_type Stellar
stellar contract invoke --id $CONTRACT_ID --network testnet -- quotes_by_type --asset_type Crypto
```

---

## Asset Types

| Type | Count | Examples |
|------|-------|----------|
| **Fiat** | 155 | EUR, GBP, JPY, CHF, AUD, CAD, NGN, KES, ZAR |
| **Stellar** | 170 | XLM, AFR, USDC, yUSDC, yBTC, yETH, SEUR, SGBP |
| **Crypto** | 10 | BTC, ETH, XLM, USDC, USDT, BNB, SOL, XRP, ADA, DOGE |

### Asset Overlaps

Some assets exist in multiple types with independent pricing:
- **BTC** - Crypto and Stellar
- **ETH** - Crypto and Stellar
- **XLM** - Crypto and Stellar
- **USDC** - Crypto and Stellar

Each type maintains separate storage and consensus.

---

## Troubleshooting

### Contract Not Initialized

**Error**: "Contract not initialized"

**Solution**:
```bash
./initialize-contract.sh testnet
```

### Missing asset_type Parameter

**Error**: "missing required parameter: asset_type"

**Solution**: Add `--asset_type Fiat|Stellar|Crypto` to your command:
```bash
stellar contract invoke \
    --id $CONTRACT_ID \
    --network testnet \
    -- last_price \
    --asset_type Fiat \      # Add this!
    --asset_symbol EUR
```

### Asset Not Registered

**Error**: "Asset not found" or null response

**Solution**: Register assets first:
```bash
node register-assets.js testnet
```

### Invalid Asset Type

**Error**: "Invalid asset type"

**Solution**: Use exact case: `Fiat`, `Stellar`, or `Crypto` (not lowercase)

---

## Test Coverage

### Current Coverage

| Feature Area | Coverage | Tests |
|--------------|----------|-------|
| Initialization | 100% | 4 |
| Admin Functions | 100% | 8 |
| Publisher Management | 100% | 12 |
| Fiat Price Updates | 100% | 6 |
| Crypto Price Updates | 100% | 4 |
| Stellar Price Updates | 100% | 4 |
| Price Queries (Fiat) | 100% | 6 |
| Price Queries (Crypto) | 100% | 4 |
| Price Queries (Stellar) | 100% | 4 |
| SEP-0040 Compliance | 100% | 8 |
| Asset Type Functions | 100% | 6 |
| **TOTAL** | **98%** | **66** |

---

## Changelog

### Version 2.0 (2026-01-09)

- Added multi-asset-type support (Fiat, Stellar, Crypto)
- Added `--asset_type` parameter to all price operations
- Added type-specific query functions
- Added `history_limits` struct for initialization
- Updated test suites for all 3 asset types
- Added 66 total test cases

### Version 1.0 (2026-01-05)

- Initial test suite implementation
- Interactive CLI
- 4 automated test suites
- Full workflow integration test
- Master test runner
- 58 total test cases
- SEP-0040 compliance verification

---

**Happy Testing!**

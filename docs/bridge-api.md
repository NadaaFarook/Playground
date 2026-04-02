# Bridge API Documentation (Mainnet)

## Overview

USDC bridge router supporting six directional routes across three networks: **Base**, **HyperEVM**, and **HyperCore**. The app can operate in two modes: backend-connected (calls local server endpoints) or direct/client-only (calls external APIs directly from the browser).

---

## Route Matrix

| # | Route                   | Protocol                             | Execution Type              |
|---|-------------------------|--------------------------------------|-----------------------------|
| 1 | Base -> HyperEVM        | LI.FI aggregator (fallback: CCTP)    | `lifiTransaction` / `depositForBurnWithHook` |
| 2 | HyperEVM -> Base        | LI.FI aggregator                     | `lifiTransaction`           |
| 3 | HyperCore -> Base       | Relay (Hyperliquid withdrawal)       | `relayHyperCore`            |
| 4 | Base -> HyperCore       | Circle CCTP + HyperCore Forwarder    | `depositForBurnWithHook`    |
| 5 | HyperCore -> HyperEVM   | *(not supported)*                    | —                           |
| 6 | HyperEVM -> HyperCore   | CoreDepositWallet                    | `hypercoreDeposit`          |

---

## 1. Base -> HyperEVM

**Protocol:** LI.FI aggregator (preferred), Circle CCTP v2 (fallback)

### LI.FI Path (preferred)

```
POST https://li.quest/v1/advanced/routes
```

```json
{
  "fromChainId": 8453,
  "toChainId": 999,
  "fromTokenAddress": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  "toTokenAddress": "0xb88339CB7199b77E23DB6E890353E22632Ba630f",
  "fromAmount": "<subunits>",
  "fromAddress": "<connectedWallet>",
  "toAddress": "<recipient>",
  "options": {
    "integrator": "base-hyper-router",
    "order": "RECOMMENDED",
    "slippage": 0.003,
    "allowSwitchChain": true
  }
}
```

Headers: `x-lifi-integrator`, `x-lifi-api-key` (optional)

Execution: the returned `transactionRequest` is sent directly through the user's wallet.

### CCTP Fallback Path

#### Fee Lookup
```
GET https://iris-api.circle.com/v2/burn/USDC/fees/6/19?forward=true
```

Returns an array of fee entries with `finalityThreshold`, `minimumFee` (bps), and `forwardFee` (subunits with `low`/`med`/`high`).

#### On-chain Execution
Calls `TokenMessengerV2.depositForBurnWithHook()` on Base:

| Param                    | Description                                         |
|--------------------------|-----------------------------------------------------|
| `amount`                 | USDC amount in 6-decimal subunits                   |
| `destinationDomain`      | `19` (HyperEVM)                                     |
| `mintRecipient`          | Recipient address zero-padded to bytes32            |
| `burnToken`              | `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`        |
| `destinationCaller`      | `0x000...000` (any caller)                          |
| `maxFee`                 | `protocolFee + forwardFee` in subunits              |
| `minFinalityThreshold`   | `1000` (FAST) or `2000` (STANDARD)                  |
| `hookData`               | Static forward magic bytes                          |

---

## 2. HyperEVM -> Base

**Protocol:** LI.FI aggregator

```
POST https://li.quest/v1/advanced/routes
```

```json
{
  "fromChainId": 999,
  "toChainId": 8453,
  "fromTokenAddress": "0xb88339CB7199b77E23DB6E890353E22632Ba630f",
  "toTokenAddress": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  "fromAmount": "<subunits>",
  "fromAddress": "<connectedWallet>",
  "toAddress": "<recipient>",
  "options": {
    "integrator": "base-hyper-router",
    "order": "RECOMMENDED",
    "slippage": 0.003,
    "allowSwitchChain": true
  }
}
```

Single-quote variant also available:
```
GET https://li.quest/v1/quote?fromChain=999&toChain=8453&fromToken=...&toToken=...&fromAmount=...&fromAddress=...&toAddress=...&integrator=base-hyper-router
```

Headers: `x-lifi-integrator`, `x-lifi-api-key` (optional)

Execution: the returned `transactionRequest` is sent directly through the user's wallet.

---

## 3. HyperCore -> Base

**Protocol:** Relay (2-step: nonce auth + Hyperliquid withdrawal)

### Step 1 — Get Relay Quote
```
POST https://api.relay.link/quote
```

```json
{
  "user": "<connectedWallet>",
  "originChainId": 1337,
  "destinationChainId": 8453,
  "originCurrency": "0x00000000000000000000000000000000",
  "destinationCurrency": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  "amount": "<8-decimal amount>",
  "tradeType": "EXACT_INPUT",
  "recipient": "<recipient>"
}
```

> Note: HyperCore USDC uses 8 decimals. Convert from 6-decimal subunits: `amount * 100`.

### Step 2 — Sign & Submit Nonce Authorization
```
POST https://api.relay.link{postData.endpoint}?signature={eip712Sig}
```
The endpoint and body come from the quote response's `steps[].items[].data`. Requires an EIP-712 signature from the user's wallet.

### Step 3 — Sign & Submit Hyperliquid Withdrawal
```
POST https://api.hyperliquid.xyz/exchange
```

```json
{
  "action": {
    "type": "sendAsset",
    "signatureChainId": "<walletChainHex>",
    "...action.parameters",
    "nonce": "<from relay step>"
  },
  "nonce": "<nonce>",
  "signature": "<eip712WithdrawalSig>"
}
```

---

## 4. Base -> HyperCore

**Protocol:** Circle CCTP v2 + HyperCore Forwarder

#### Fee Lookup
```
GET https://iris-api.circle.com/v2/burn/USDC/fees/6/19?forward=true&hyperCoreDeposit=true
```

#### On-chain Execution
Calls `TokenMessengerV2.depositForBurnWithHook()` on Base, same as the CCTP path in route 1 but with key differences:

| Param                | Value                                                      |
|----------------------|------------------------------------------------------------|
| `mintRecipient`      | `0xb21D281DEdb17AE5B501F6AA8256fe38C4e45757` (CCTP Forwarder, zero-padded to bytes32) |
| `destinationCaller`  | `0xb21D281DEdb17AE5B501F6AA8256fe38C4e45757` (CCTP Forwarder, zero-padded to bytes32) |
| `hookData`           | Encoded forward data: magic + version + recipient + dexId  |

Hook data encoding: `0x{magic}{version:00000000}{dataLength:00000018}{recipient:40hex}{dexId:8hex}`

Destination DEX options:
| DEX    | ID           |
|--------|--------------|
| Perps  | `0x00000000`  |
| Spot   | `0xffffffff`  |

---

## 5. HyperCore -> HyperEVM

**Not currently supported.** The source-destination matrix does not include this direction.

---

## 6. HyperEVM -> HyperCore

**Protocol:** CoreDepositWallet (direct on-chain deposit)

#### On-chain Execution

1. **Approve USDC** — `ERC20.approve(0x6B9E773128f453f5c2C60935Ee2DE2CBc5390A24, amount)` on HyperEVM USDC contract.
2. **Deposit** — Call `CoreDepositWallet.depositFor(recipient, amount, destinationDexId)` (or `.deposit(amount, destinationDexId)` if self-deposit).

Requires HYPE on HyperEVM for gas.

---

## Backend Server Endpoints

The Node.js server proxies external API calls and provides route computation.

### `GET /health`
Returns `{ "ok": true, "service": "bridge-router" }`.

### `GET /api/config?environment=mainnet`
Returns serialized environment config: chains, chainIds, RPC URLs, USDC addresses, explorer URLs, and destination DEX options.

### `POST /api/routes`
Computes and returns ranked bridge routes.

**Request body:**
```json
{
  "environment": "mainnet",
  "sourceKey": "base",
  "destinationKey": "hyperevm",
  "amount": "100.50",
  "recipient": "0x...",
  "connectedAddress": "0x...",
  "destinationDex": "perps"
}
```

**Response:**
```json
{
  "environment": { "key": "mainnet", "label": "Mainnet", "chains": [...], ... },
  "routes": [
    {
      "id": "mainnet:base:hyperevm:fast",
      "kind": "cctp-forwarding-service",
      "label": "FAST CCTP + Forwarding Service",
      "recommended": true,
      "speed": "FAST",
      "estimatedReceive": "99.75",
      "totalFee": "0.25",
      "execution": { "type": "depositForBurnWithHook", ... }
    }
  ],
  "hyperCoreStatus": null
}
```

### `POST /api/cctp-status`
Polls Circle for CCTP message attestation status.

**Request body:**
```json
{
  "environment": "mainnet",
  "transactionHash": "0x..."
}
```

**Response:** Proxied from `https://iris-api.circle.com/v2/messages?transactionHash={hash}`.

---

## Contract Addresses

| Contract              | Base                                         | HyperEVM                                     |
|-----------------------|----------------------------------------------|----------------------------------------------|
| USDC                  | `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` | `0xb88339CB7199b77E23DB6E890353E22632Ba630f` |
| TokenMessengerV2      | `0x28b5a0e9C621a5BadaA536219b3a228C8168cf5d` | `0x28b5a0e9C621a5BadaA536219b3a228C8168cf5d` |
| MessageTransmitterV2  | `0x81D40F21F12A8F0E3252Bccb954D722d4c464B64` | `0x81D40F21F12A8F0E3252Bccb954D722d4c464B64` |
| CCTP Forwarder        | —                                            | `0xb21D281DEdb17AE5B501F6AA8256fe38C4e45757` |
| CoreDepositWallet     | —                                            | `0x6B9E773128f453f5c2C60935Ee2DE2CBc5390A24` |

---

## Chain Identifiers

| Network    | Chain ID | CCTP Domain | LI.FI Chain ID |
|------------|----------|-------------|----------------|
| Base       | 8453     | 6           | 8453           |
| HyperEVM   | 999      | 19          | 999            |
| HyperCore  | —        | —           | 1337           |

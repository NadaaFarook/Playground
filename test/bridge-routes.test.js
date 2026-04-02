import test from "node:test";
import assert from "node:assert/strict";
import {
  buildBridgeRoutes,
  calculateProtocolFee,
  encodeForwardHookData,
  formatUsdcSubunits,
  parseUsdcAmount
} from "../src/bridge/routes.js";

test("parseUsdcAmount handles six decimal places", () => {
  assert.equal(parseUsdcAmount("25.123456"), 25_123_456n);
  assert.equal(formatUsdcSubunits(25_123_456n), "25.123456");
});

test("calculateProtocolFee rounds up bps-based fees", () => {
  assert.equal(calculateProtocolFee(25_000_000n, 1), 2_500n);
  assert.equal(calculateProtocolFee(10_000_000n, 0), 0n);
});

test("encodeForwardHookData includes recipient and dex id", () => {
  const recipient = "0x1111111111111111111111111111111111111111";
  const encoded = encodeForwardHookData(recipient, 0xffffffff);

  assert.match(encoded, /^0x[0-9a-f]+$/);
  assert.ok(encoded.endsWith(`${recipient.slice(2).toLowerCase()}ffffffff`));
});

test("buildBridgeRoutes ranks standard Base -> HyperCore ahead of fast when fee is lower", () => {
  const routes = buildBridgeRoutes({
    environment: "testnet",
    sourceKey: "base",
    destinationKey: "hypercore",
    amount: "25",
    recipient: "0x1111111111111111111111111111111111111111",
    destinationDex: "perps",
    connectedAddress: "0x1111111111111111111111111111111111111111",
    feeEntries: [
      {
        finalityThreshold: 1000,
        minimumFee: 1,
        forwardFee: { med: 200_000 }
      },
      {
        finalityThreshold: 2000,
        minimumFee: 0,
        forwardFee: { med: 200_000 }
      }
    ],
    hyperCoreStatus: { exists: true }
  });

  assert.equal(routes[0].speed, "STANDARD");
  assert.equal(routes[0].recommended, true);
  assert.equal(routes[1].speed, "FAST");
});

test("buildBridgeRoutes disables HyperCore testnet routes when recipient does not exist on mainnet", () => {
  const [route] = buildBridgeRoutes({
    environment: "testnet",
    sourceKey: "hyperevm",
    destinationKey: "hypercore",
    amount: "5",
    recipient: "0x1111111111111111111111111111111111111111",
    destinationDex: "spot",
    connectedAddress: "0x1111111111111111111111111111111111111111",
    hyperCoreStatus: { exists: false }
  });

  assert.equal(route.disabled, true);
  assert.match(route.warnings.join(" "), /must already exist/i);
});

import { DESTINATION_DEXES, DEFAULT_ENVIRONMENT, getEnvironmentConfig } from "./config.js";

const STATIC_FORWARD_MAGIC = "0x636374702d666f72776172640000000000000000000000000000000000000000";
const HEX_ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;

function normalizeAmount(amount) {
  return String(amount || "").trim();
}

export function isAddress(value) {
  return HEX_ADDRESS_RE.test(String(value || ""));
}

export function parseUsdcAmount(amount) {
  const normalized = normalizeAmount(amount);

  if (!normalized) {
    throw new Error("Enter a USDC amount.");
  }

  if (!/^\d+(\.\d{0,6})?$/.test(normalized)) {
    throw new Error("Use a USDC amount with up to 6 decimals.");
  }

  const [whole, fractional = ""] = normalized.split(".");
  return BigInt(whole) * 1_000_000n + BigInt((fractional + "000000").slice(0, 6));
}

export function formatUsdcSubunits(value, maximumFractionDigits = 6) {
  const sign = value < 0n ? "-" : "";
  const absolute = value < 0n ? -value : value;
  const whole = absolute / 1_000_000n;
  const fractional = String(absolute % 1_000_000n).padStart(6, "0");
  const trimmedFractional = fractional.replace(/0+$/, "").slice(0, maximumFractionDigits);
  return trimmedFractional ? `${sign}${whole}.${trimmedFractional}` : `${sign}${whole}`;
}

export function addressToBytes32(address) {
  return `0x${address.toLowerCase().slice(2).padStart(64, "0")}`;
}

export function encodeForwardHookData(recipientAddress, destinationDexId = DESTINATION_DEXES.perps.id) {
  const magic = "cctp-forward";
  const magicHex = Buffer.from(magic, "utf8").toString("hex").padEnd(48, "0");
  const version = "00000000";

  if (!recipientAddress) {
    return `0x${magicHex}${version}00000000`;
  }

  if (!isAddress(recipientAddress)) {
    throw new Error("A valid HyperCore recipient address is required.");
  }

  const dataLength = "00000018";
  const recipient = recipientAddress.toLowerCase().slice(2);
  const dex = Number(destinationDexId >>> 0).toString(16).padStart(8, "0");
  return `0x${magicHex}${version}${dataLength}${recipient}${dex}`;
}

function getMedianForwardFee(feeEntry) {
  const forwardFee = feeEntry?.forwardFee;

  if (!forwardFee) {
    return 0n;
  }

  if (typeof forwardFee === "number") {
    return BigInt(Math.trunc(forwardFee));
  }

  return BigInt(forwardFee.med ?? forwardFee.low ?? forwardFee.high ?? 0);
}

function toBpsNumber(value) {
  if (typeof value === "number") {
    return value;
  }

  return Number.parseFloat(String(value ?? 0));
}

export function calculateProtocolFee(amountSubunits, minimumFeeBps) {
  const bps = toBpsNumber(minimumFeeBps);

  if (!bps) {
    return 0n;
  }

  return BigInt(Math.ceil(Number(amountSubunits) * (bps / 10_000)));
}

function buildSummary(route) {
  return `${route.sourceLabel} -> ${route.destinationLabel}`;
}

function makeRouteId(parts) {
  return parts.join(":");
}

function compareRoutes(left, right) {
  if (left.disabled && !right.disabled) {
    return 1;
  }

  if (!left.disabled && right.disabled) {
    return -1;
  }

  if (left.totalFeeSubunits !== right.totalFeeSubunits) {
    return left.totalFeeSubunits < right.totalFeeSubunits ? -1 : 1;
  }

  return left.stepCount - right.stepCount;
}

function buildBaseToHyperEvmRoutes({
  environment,
  amountSubunits,
  recipient,
  feeEntries
}) {
  const config = getEnvironmentConfig(environment);
  const sourceChain = config.chains.base;
  const destinationChain = config.chains.hyperevm;

  return feeEntries.map((feeEntry) => {
    const protocolFeeSubunits = calculateProtocolFee(amountSubunits, feeEntry.minimumFee);
    const forwardFeeSubunits = getMedianForwardFee(feeEntry);
    const totalFeeSubunits = protocolFeeSubunits + forwardFeeSubunits;
    const estimatedReceiveSubunits = amountSubunits > totalFeeSubunits ? amountSubunits - totalFeeSubunits : 0n;
    const speed = feeEntry.finalityThreshold <= 1000 ? "FAST" : "STANDARD";

    return {
      id: makeRouteId([environment, "base", "hyperevm", speed.toLowerCase()]),
      kind: "cctp-forwarding-service",
      label: `${speed} CCTP + Forwarding Service`,
      badge: speed === "STANDARD" ? "Lowest fee" : "Faster attestation",
      speed,
      summary: buildSummary({
        sourceLabel: sourceChain.label,
        destinationLabel: destinationChain.label
      }),
      sourceKey: "base",
      destinationKey: "hyperevm",
      sourceLabel: sourceChain.label,
      destinationLabel: destinationChain.label,
      protocol: "Circle CCTP",
      estimatedReceiveSubunits,
      protocolFeeSubunits,
      forwardFeeSubunits,
      totalFeeSubunits,
      stepCount: 1,
      warnings: estimatedReceiveSubunits === 0n ? ["Amount is too low once fees are applied."] : [],
      disabled: estimatedReceiveSubunits === 0n,
      execution: {
        type: "depositForBurnWithHook",
        sourceChainKey: "base",
        sourceChainLabel: sourceChain.label,
        tokenMessengerV2Address: sourceChain.tokenMessengerV2Address,
        usdcAddress: sourceChain.usdcAddress,
        amountSubunits: amountSubunits.toString(),
        destinationDomain: destinationChain.domain,
        mintRecipient: addressToBytes32(recipient),
        destinationCaller: addressToBytes32("0x0000000000000000000000000000000000000000"),
        maxFeeSubunits: totalFeeSubunits.toString(),
        minFinalityThreshold: feeEntry.finalityThreshold,
        hookData: STATIC_FORWARD_MAGIC
      }
    };
  });
}

function buildBaseToHyperCoreRoutes({
  environment,
  amountSubunits,
  recipient,
  destinationDex,
  feeEntries,
  hyperCoreStatus
}) {
  const config = getEnvironmentConfig(environment);
  const sourceChain = config.chains.base;
  const destinationChain = config.chains.hyperevm;
  const dexConfig = DESTINATION_DEXES[destinationDex] || DESTINATION_DEXES.perps;

  return feeEntries.map((feeEntry) => {
    const protocolFeeSubunits = calculateProtocolFee(amountSubunits, feeEntry.minimumFee);
    const forwardFeeSubunits = getMedianForwardFee(feeEntry);
    const totalFeeSubunits = protocolFeeSubunits + forwardFeeSubunits;
    const estimatedReceiveSubunits = amountSubunits > totalFeeSubunits ? amountSubunits - totalFeeSubunits : 0n;
    const speed = feeEntry.finalityThreshold <= 1000 ? "FAST" : "STANDARD";
    const warnings = [];
    let disabled = estimatedReceiveSubunits === 0n;

    if (estimatedReceiveSubunits === 0n) {
      warnings.push("Amount is too low once HyperCore forwarding fees are applied.");
    }

    if (environment === "testnet" && hyperCoreStatus?.exists === false) {
      disabled = true;
      warnings.push("On testnet, the HyperCore recipient must already exist on HyperCore mainnet.");
    }

    if (hyperCoreStatus?.error) {
      warnings.push("Could not verify whether the HyperCore recipient exists on mainnet.");
    }

    return {
      id: makeRouteId([environment, "base", "hypercore", speed.toLowerCase(), destinationDex]),
      kind: "hypercore-forwarding",
      label: `${speed} CCTP -> HyperCore ${dexConfig.label}`,
      badge: speed === "STANDARD" ? "Lowest fee" : "Faster attestation",
      speed,
      summary: buildSummary({
        sourceLabel: sourceChain.label,
        destinationLabel: dexConfig.label
      }),
      sourceKey: "base",
      destinationKey: "hypercore",
      sourceLabel: sourceChain.label,
      destinationLabel: dexConfig.label,
      protocol: "Circle CCTP + HyperCore Forwarder",
      estimatedReceiveSubunits,
      protocolFeeSubunits,
      forwardFeeSubunits,
      totalFeeSubunits,
      stepCount: 1,
      warnings,
      disabled,
      execution: {
        type: "depositForBurnWithHook",
        sourceChainKey: "base",
        sourceChainLabel: sourceChain.label,
        tokenMessengerV2Address: sourceChain.tokenMessengerV2Address,
        usdcAddress: sourceChain.usdcAddress,
        amountSubunits: amountSubunits.toString(),
        destinationDomain: destinationChain.domain,
        mintRecipient: addressToBytes32(config.hyperCore.cctpForwarderAddress),
        destinationCaller: addressToBytes32(config.hyperCore.cctpForwarderAddress),
        maxFeeSubunits: totalFeeSubunits.toString(),
        minFinalityThreshold: feeEntry.finalityThreshold,
        hookData: encodeForwardHookData(recipient, dexConfig.id),
        hyperCoreRecipient: recipient,
        hyperCoreDestinationDex: dexConfig.id
      }
    };
  });
}

function buildHyperEvmToHyperCoreRoute({
  environment,
  amountSubunits,
  recipient,
  destinationDex,
  connectedAddress,
  hyperCoreStatus
}) {
  const config = getEnvironmentConfig(environment);
  const sourceChain = config.chains.hyperevm;
  const dexConfig = DESTINATION_DEXES[destinationDex] || DESTINATION_DEXES.perps;
  const warnings = ["You need a small amount of HYPE on HyperEVM for gas."];
  let disabled = false;

  if (environment === "testnet" && hyperCoreStatus?.exists === false) {
    disabled = true;
    warnings.push("On testnet, the HyperCore recipient must already exist on HyperCore mainnet.");
  }

  if (hyperCoreStatus?.error) {
    warnings.push("Could not verify whether the HyperCore recipient exists on mainnet.");
  }

  return {
    id: makeRouteId([environment, "hyperevm", "hypercore", destinationDex]),
    kind: "hyperevm-deposit",
    label: `Direct deposit -> ${dexConfig.label}`,
    badge: "Direct path",
    speed: "DIRECT",
    summary: buildSummary({
      sourceLabel: sourceChain.label,
      destinationLabel: dexConfig.label
    }),
    sourceKey: "hyperevm",
    destinationKey: "hypercore",
    sourceLabel: sourceChain.label,
    destinationLabel: dexConfig.label,
    protocol: "CoreDepositWallet",
    estimatedReceiveSubunits: amountSubunits,
    protocolFeeSubunits: 0n,
    forwardFeeSubunits: 0n,
    totalFeeSubunits: 0n,
    stepCount: recipient.toLowerCase() === connectedAddress.toLowerCase() ? 2 : 2,
    warnings,
    disabled,
    execution: {
      type: "hypercoreDeposit",
      sourceChainKey: "hyperevm",
      sourceChainLabel: sourceChain.label,
      usdcAddress: sourceChain.usdcAddress,
      coreDepositWalletAddress: config.hyperCore.coreDepositWalletAddress,
      amountSubunits: amountSubunits.toString(),
      recipient,
      destinationDexId: dexConfig.id
    }
  };
}

export function buildBridgeRoutes({
  environment = DEFAULT_ENVIRONMENT,
  sourceKey,
  destinationKey,
  amount,
  recipient,
  destinationDex = DESTINATION_DEXES.perps.key,
  connectedAddress,
  feeEntries = [],
  hyperCoreStatus = null
}) {
  const normalizedRecipient = String(recipient || "").trim();
  const normalizedConnectedAddress = String(connectedAddress || "").trim();
  const amountSubunits = parseUsdcAmount(amount);

  if (!isAddress(normalizedRecipient)) {
    throw new Error("Enter a valid recipient address.");
  }

  if (!isAddress(normalizedConnectedAddress)) {
    throw new Error("Connect a wallet first so the app can prepare the route.");
  }

  let routes = [];

  if (sourceKey === "base" && destinationKey === "hyperevm") {
    routes = buildBaseToHyperEvmRoutes({
      environment,
      amountSubunits,
      recipient: normalizedRecipient,
      feeEntries
    });
  } else if (sourceKey === "base" && destinationKey === "hypercore") {
    routes = buildBaseToHyperCoreRoutes({
      environment,
      amountSubunits,
      recipient: normalizedRecipient,
      destinationDex,
      feeEntries,
      hyperCoreStatus
    });
  } else if (sourceKey === "hyperevm" && destinationKey === "hypercore") {
    routes = [
      buildHyperEvmToHyperCoreRoute({
        environment,
        amountSubunits,
        recipient: normalizedRecipient,
        destinationDex,
        connectedAddress: normalizedConnectedAddress,
        hyperCoreStatus
      })
    ];
  } else {
    throw new Error("That route is not supported in this app yet.");
  }

  routes.sort(compareRoutes);

  return routes.map((route, index) => ({
    ...route,
    recommended: !route.disabled && index === 0,
    estimatedReceive: formatUsdcSubunits(route.estimatedReceiveSubunits),
    protocolFee: formatUsdcSubunits(route.protocolFeeSubunits),
    forwardFee: formatUsdcSubunits(route.forwardFeeSubunits),
    totalFee: formatUsdcSubunits(route.totalFeeSubunits)
  }));
}

export function serializeEnvironment(environment = DEFAULT_ENVIRONMENT) {
  const config = getEnvironmentConfig(environment);

  return {
    key: config.key,
    label: config.label,
    docs: config.docs,
    chains: Object.values(config.chains).map((chain) => ({
      key: chain.key,
      label: chain.label,
      shortLabel: chain.shortLabel,
      chainId: chain.chainId,
      chainHex: chain.chainHex,
      explorerUrl: chain.explorerUrl,
      rpcUrls: chain.rpcUrls,
      nativeCurrency: chain.nativeCurrency,
      usdcAddress: chain.usdcAddress
    })),
    hyperCore: {
      label: config.hyperCore.label
    },
    destinationDexes: Object.values(DESTINATION_DEXES)
  };
}


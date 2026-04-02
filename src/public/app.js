const ethersLib = window.ethers;
const BrowserProvider = ethersLib?.BrowserProvider;
const Contract = ethersLib?.Contract;
const formatUnits = ethersLib?.formatUnits;

const ERC20_ABI = [
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
];

const TOKEN_MESSENGER_ABI = [
  "function depositForBurnWithHook(uint256 amount, uint32 destinationDomain, bytes32 mintRecipient, address burnToken, bytes32 destinationCaller, uint256 maxFee, uint32 minFinalityThreshold, bytes hookData) returns (uint64)",
];

const CORE_DEPOSIT_WALLET_ABI = [
  "function deposit(uint256 amount, uint32 destinationDex)",
  "function depositFor(address recipient, uint256 amount, uint32 destinationId)",
];

const STATIC_FORWARD_MAGIC =
  "0x636374702d666f72776172640000000000000000000000000000000000000000";
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
const ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;

const DESTINATION_DEXES = {
  perps: { key: "perps", label: "HyperCore Perps", id: 0 },
  spot: { key: "spot", label: "HyperCore Spot", id: 0xffffffff },
};

const FALLBACK_ENVIRONMENTS = {
  testnet: {
    key: "testnet",
    label: "Sandbox / Testnet",
    circleApiBaseUrl: "https://iris-api-sandbox.circle.com",
    hyperliquidInfoApiUrl: "https://api.hyperliquid.xyz/info",
    docs: {
      faucet: "https://faucet.circle.com/",
      hyperliquid: "https://hyperliquid.gitbook.io/hyperliquid-docs",
    },
    chains: {
      base: {
        key: "base",
        label: "Base Sepolia",
        shortLabel: "Base",
        domain: 6,
        chainId: 84532,
        chainHex: "0x14a34",
        rpcUrls: ["https://sepolia.base.org"],
        explorerUrl: "https://base-sepolia.blockscout.com",
        nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
        usdcAddress: "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
        tokenMessengerV2Address: "0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA",
        messageTransmitterV2Address:
          "0xE737e5cEBEEBa77EFE34D4aa090756590b1CE275",
      },
      hyperevm: {
        key: "hyperevm",
        label: "HyperEVM Testnet",
        shortLabel: "HyperEVM",
        domain: 19,
        chainId: 998,
        chainHex: "0x3e6",
        rpcUrls: ["https://rpc.hyperliquid-testnet.xyz/evm"],
        explorerUrl: "https://app.hyperliquid-testnet.xyz/explorer",
        nativeCurrency: { name: "HYPE", symbol: "HYPE", decimals: 18 },
        usdcAddress: "0x2B3370eE501B4a559b57D449569354196457D8Ab",
        tokenMessengerV2Address: "0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA",
        messageTransmitterV2Address:
          "0xE737e5cEBEEBa77EFE34D4aa090756590b1CE275",
      },
    },
    hyperCore: {
      label: "HyperCore Testnet",
      cctpForwarderAddress: "0x02e39ECb8368b41bF68FF99ff351aC9864e5E2a2",
      coreDepositWalletAddress: "0x0B80659a4076E9E93C7DbE0f10675A16a3e5C206",
    },
  },
  mainnet: {
    key: "mainnet",
    label: "Mainnet",
    circleApiBaseUrl: "https://iris-api.circle.com",
    hyperliquidInfoApiUrl: "https://api.hyperliquid.xyz/info",
    docs: {
      faucet: "https://faucet.circle.com/",
      hyperliquid: "https://hyperliquid.gitbook.io/hyperliquid-docs",
    },
    chains: {
      base: {
        key: "base",
        label: "Base",
        shortLabel: "Base",
        domain: 6,
        chainId: 8453,
        chainHex: "0x2105",
        rpcUrls: ["https://mainnet.base.org"],
        explorerUrl: "https://basescan.org",
        nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
        usdcAddress: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
        tokenMessengerV2Address: "0x28b5a0e9C621a5BadaA536219b3a228C8168cf5d",
        messageTransmitterV2Address:
          "0x81D40F21F12A8F0E3252Bccb954D722d4c464B64",
      },
      hyperevm: {
        key: "hyperevm",
        label: "HyperEVM",
        shortLabel: "HyperEVM",
        domain: 19,
        chainId: 999,
        chainHex: "0x3e7",
        rpcUrls: ["https://rpc.hyperliquid.xyz/evm"],
        explorerUrl: "https://www.hyperscan.com",
        nativeCurrency: { name: "HYPE", symbol: "HYPE", decimals: 18 },
        usdcAddress: "0xb88339CB7199b77E23DB6E890353E22632Ba630f",
        tokenMessengerV2Address: "0x28b5a0e9C621a5BadaA536219b3a228C8168cf5d",
        messageTransmitterV2Address:
          "0x81D40F21F12A8F0E3252Bccb954D722d4c464B64",
      },
    },
    hyperCore: {
      label: "HyperCore",
      cctpForwarderAddress: "0xb21D281DEdb17AE5B501F6AA8256fe38C4e45757",
      coreDepositWalletAddress: "0x6B9E773128f453f5c2C60935Ee2DE2CBc5390A24",
    },
  },
};

const LIFI_API_BASE_URL = "https://li.quest/v1";
const RELAY_API_BASE_URL = "https://api.relay.link";
const DEFAULT_LIFI_INTEGRATOR = "base-hyper-router";
const RELAYER_BRIDGE_PREFERENCES = ["relay", "relaydepository"];
const LIFI_CHAIN_IDS = {
  mainnet: {
    base: 8453,
    hyperevm: 999,
    hypercore: 1337,
  },
};

const LIFI_USDC_ADDRESSES = {
  mainnet: {
    base: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    hyperevm: "0xb88339CB7199b77E23DB6E890353E22632Ba630f",
    hypercore: {
      perps: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
      spot: "0x6d1e7cde53bA9467B783Cb7c530CE05400000000",
    },
  },
};

const SOURCE_DESTINATION_MATRIX = {
  base: ["hyperevm", "hypercore"],
  hyperevm: ["base", "hypercore"],
  hypercore: ["base"],
};

const state = {
  environment: "mainnet",
  config: null,
  backendOnline: true,
  walletAddress: "",
  injectedProvider: null,
  provider: null,
  signer: null,
  routes: [],
  hyperCoreStatus: null,
  executing: false,
};

const elements = {
  connectWallet: document.getElementById("connect-wallet"),
  walletAddress: document.getElementById("wallet-address"),
  walletHint: document.getElementById("wallet-hint"),
  walletOpenHint: document.getElementById("wallet-open-hint"),
  plannerForm: document.getElementById("planner-form"),
  environment: document.getElementById("environment"),
  sourceChain: document.getElementById("source-chain"),
  destinationChain: document.getElementById("destination-chain"),
  sourceHyperCoreBalance: document.getElementById("source-hypercore-balance"),
  sourceHyperCoreBalanceField: document.getElementById(
    "source-hypercore-balance-field",
  ),
  destinationDex: document.getElementById("destination-dex"),
  destinationDexField: document.getElementById("destination-dex-field"),
  amount: document.getElementById("amount"),
  recipient: document.getElementById("recipient"),
  lifiIntegrator: document.getElementById("lifi-integrator"),
  lifiApiKey: document.getElementById("lifi-api-key"),
  preferRelayerRoutes: document.getElementById("prefer-relayer-routes"),
  useWalletAddress: document.getElementById("use-wallet-address"),
  routeSummary: document.getElementById("route-summary"),
  routeList: document.getElementById("route-list"),
  activityLog: document.getElementById("activity-log"),
  statusPill: document.getElementById("status-pill"),
  environmentSummary: document.getElementById("environment-summary"),
  plannerNote: document.getElementById("planner-note"),
  circleFaucetLink: document.getElementById("circle-faucet-link"),
  lifiWidgetModal: document.getElementById("lifi-widget-modal"),
  lifiWidgetFrame: document.getElementById("lifi-widget-frame"),
  lifiWidgetClose: document.getElementById("lifi-widget-close"),
  lifiWidgetOpenTab: document.getElementById("lifi-widget-open-tab"),
};

function getFullEnvironmentConfig(environmentKey) {
  return FALLBACK_ENVIRONMENTS[environmentKey] || FALLBACK_ENVIRONMENTS.mainnet;
}

function serializeEnvironmentForUi(environmentKey) {
  const config = getFullEnvironmentConfig(environmentKey);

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
      usdcAddress: chain.usdcAddress,
    })),
    hyperCore: {
      label: config.hyperCore.label,
    },
    destinationDexes: Object.values(DESTINATION_DEXES),
  };
}

function isAddressLike(value) {
  return ADDRESS_RE.test(String(value || ""));
}

function toUsdcSubunits(input) {
  const raw = String(input || "").trim();

  if (!raw || !/^\d+(\.\d{0,6})?$/.test(raw)) {
    throw new Error("Use a valid USDC amount with up to 6 decimals.");
  }

  const [whole, fraction = ""] = raw.split(".");
  return BigInt(whole) * 1_000_000n + BigInt((fraction + "000000").slice(0, 6));
}

function fromUsdcSubunits(amount, maxDecimals = 6) {
  const whole = amount / 1_000_000n;
  const fraction = String(amount % 1_000_000n)
    .padStart(6, "0")
    .replace(/0+$/, "")
    .slice(0, maxDecimals);
  return fraction ? `${whole}.${fraction}` : `${whole}`;
}

function bpsFee(amountSubunits, bpsRaw) {
  const bps = Number.parseFloat(String(bpsRaw ?? 0));

  if (!Number.isFinite(bps) || bps <= 0) {
    return 0n;
  }

  const milliBps = BigInt(Math.round(bps * 1000));
  const denom = 10_000n * 1000n;
  return (amountSubunits * milliBps + (denom - 1n)) / denom;
}

function addressToBytes32(address) {
  return `0x${address.toLowerCase().slice(2).padStart(64, "0")}`;
}

function textToHex(text) {
  return Array.from(new TextEncoder().encode(text))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function encodeForwardHookData(
  recipientAddress,
  destinationDexId = DESTINATION_DEXES.perps.id,
) {
  const magicHex = textToHex("cctp-forward").padEnd(48, "0");
  const version = "00000000";

  if (!recipientAddress) {
    return `0x${magicHex}${version}00000000`;
  }

  if (!isAddressLike(recipientAddress)) {
    throw new Error("A valid recipient address is required.");
  }

  const dataLength = "00000018";
  const recipient = recipientAddress.toLowerCase().slice(2);
  const dex = Number(destinationDexId >>> 0)
    .toString(16)
    .padStart(8, "0");
  return `0x${magicHex}${version}${dataLength}${recipient}${dex}`;
}

function localRouteSort(left, right) {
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

function getInjectedProvider() {
  const injected = window.ethereum;

  if (!injected) {
    return null;
  }

  if (Array.isArray(injected.providers) && injected.providers.length) {
    return (
      injected.providers.find((provider) => provider.isMetaMask) ||
      injected.providers.find((provider) => provider.isRabby) ||
      injected.providers.find((provider) => provider.isCoinbaseWallet) ||
      injected.providers.find(
        (provider) => typeof provider.request === "function",
      ) ||
      null
    );
  }

  return typeof injected.request === "function" ? injected : null;
}

async function waitForInjectedProvider(timeoutMs = 1200) {
  const existing = getInjectedProvider();

  if (existing) {
    return existing;
  }

  return new Promise((resolve) => {
    let finished = false;

    const complete = (provider) => {
      if (finished) {
        return;
      }

      finished = true;
      window.removeEventListener("ethereum#initialized", handleInitialized);
      clearTimeout(timeoutId);
      resolve(provider || getInjectedProvider());
    };

    const handleInitialized = () => complete(getInjectedProvider());
    const timeoutId = setTimeout(
      () => complete(getInjectedProvider()),
      timeoutMs,
    );

    window.addEventListener("ethereum#initialized", handleInitialized, {
      once: true,
    });
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function formatAddress(address) {
  if (!address) {
    return "Not connected";
  }

  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function setStatus(label, tone = "") {
  elements.statusPill.textContent = label;
  elements.statusPill.className = `status-pill${tone ? ` ${tone}` : ""}`;
}

function resetActivityLog() {
  elements.activityLog.innerHTML = "";
}

function addActivity(title, body) {
  const item = document.createElement("li");
  item.className = "activity-item";
  item.innerHTML = `<strong>${escapeHtml(title)}</strong><p>${escapeHtml(body)}</p>`;
  elements.activityLog.prepend(item);
}

function getEnvironmentChain(key) {
  return state.config?.chains?.find((chain) => chain.key === key) || null;
}

function getDestinationLabel(route) {
  return route.destinationKey === "hypercore"
    ? route.destinationLabel
    : route.destinationLabel;
}

function updateDestinationVisibility() {
  const source = elements.sourceChain.value;
  const previousDestination = elements.destinationChain.value;
  const availableDestinations = SOURCE_DESTINATION_MATRIX[source] || [];

  elements.destinationChain.innerHTML = availableDestinations
    .map((destinationKey) => {
      const label =
        destinationKey === "base"
          ? "Base"
          : destinationKey === "hyperevm"
            ? "HyperEVM"
            : "HyperCore";
      const isSelected =
        destinationKey === previousDestination ||
        (previousDestination === "base" && destinationKey === "base") ||
        (previousDestination === "hyperevm" && destinationKey === "hyperevm");
      return `<option value="${destinationKey}"${isSelected ? " selected" : ""}>${label}</option>`;
    })
    .join("");

  if (!availableDestinations.includes(elements.destinationChain.value)) {
    elements.destinationChain.value = availableDestinations[0] || "hyperevm";
  }

  const shouldShowDex = elements.destinationChain.value === "hypercore";
  elements.destinationDexField.style.display = shouldShowDex ? "grid" : "none";

  const shouldShowHyperCoreSourceBalance = source === "hypercore";
  elements.sourceHyperCoreBalanceField.style.display =
    shouldShowHyperCoreSourceBalance ? "grid" : "none";
}

function renderEnvironmentSummary() {
  if (!state.config) {
    return;
  }

  const chainRows = state.config.chains
    .map(
      (chain) => `
        <div class="summary-row">
          <div>
            <strong>${escapeHtml(chain.label)}</strong>
            <p>USDC: ${escapeHtml(chain.usdcAddress.slice(0, 8))}...${escapeHtml(chain.usdcAddress.slice(-8))}</p>
          </div>
          <a class="text-link" href="${escapeHtml(chain.explorerUrl)}" target="_blank" rel="noreferrer">Explorer</a>
        </div>
      `,
    )
    .join("");

  if (elements.environmentSummary)
    elements.environmentSummary.innerHTML = chainRows;
  if (elements.circleFaucetLink)
    elements.circleFaucetLink.href = state.config.docs.faucet;
}

function renderWallet() {
  const inEmbeddedView = window.top !== window.self;
  const pageUrl = window.location.href;

  elements.walletAddress.textContent = formatAddress(state.walletAddress);
  elements.walletHint.textContent = state.walletAddress
    ? `Recipient defaults to ${formatAddress(state.walletAddress)} unless you override it.`
    : "Use an injected wallet such as MetaMask.";

  elements.connectWallet.textContent = state.walletAddress
    ? "Reconnect Wallet"
    : "Connect Wallet";

  if (state.walletAddress) {
    elements.walletOpenHint.textContent = "";
    return;
  }

  if (!state.injectedProvider) {
    elements.walletOpenHint.textContent = inEmbeddedView
      ? `No browser wallet is available in this embedded preview. Open ${pageUrl} in Chrome, Brave, or another browser where your wallet extension is installed.`
      : `If this browser still shows no wallet, make sure your wallet extension is enabled for ${window.location.hostname}.`;
  } else {
    elements.walletOpenHint.textContent = "";
  }
}

function loadLifiPreferences() {
  let savedIntegrator = "";
  let savedApiKey = "";
  let savedPreferRelayer = null;

  try {
    savedIntegrator = localStorage.getItem("lifi.integrator") || "";
    savedApiKey = localStorage.getItem("lifi.apiKey") || "";
    savedPreferRelayer = localStorage.getItem("lifi.preferRelayer");
  } catch (error) {
    return;
  }

  if (savedIntegrator && elements.lifiIntegrator) {
    elements.lifiIntegrator.value = savedIntegrator;
  }

  if (savedApiKey && elements.lifiApiKey) {
    elements.lifiApiKey.value = savedApiKey;
  }

  if (elements.preferRelayerRoutes && savedPreferRelayer !== null) {
    elements.preferRelayerRoutes.checked = savedPreferRelayer !== "false";
  }
}

function persistLifiPreferences() {
  try {
    localStorage.setItem(
      "lifi.integrator",
      String(elements.lifiIntegrator?.value || DEFAULT_LIFI_INTEGRATOR).trim(),
    );
    localStorage.setItem(
      "lifi.apiKey",
      String(elements.lifiApiKey?.value || "").trim(),
    );
    localStorage.setItem(
      "lifi.preferRelayer",
      String(Boolean(elements.preferRelayerRoutes?.checked)),
    );
  } catch (error) {
    // Ignore storage permission failures in restrictive browser contexts.
  }
}

function renderRouteSummary() {
  if (!state.routes.length) {
    elements.routeSummary.textContent = "No route quotes loaded.";
    return;
  }

  const cheapest =
    state.routes.find((route) => route.recommended) || state.routes[0];
  elements.routeSummary.textContent = `${cheapest.label} is currently the cheapest valid path.`;
}

function renderRoutes() {
  renderRouteSummary();

  if (!state.routes.length) {
    elements.routeList.innerHTML = `
      <article class="empty-state">
        <h3>No routes loaded yet</h3>
        <p>Run the planner to compare fees and unlock the execution buttons.</p>
      </article>
    `;
    return;
  }

  elements.routeList.innerHTML = state.routes
    .map(
      (route) => `
        <article class="route-card${route.recommended ? " is-recommended" : ""}">
          <div class="route-top">
            <div>
              <div class="tag-row">
                <span class="tag">${escapeHtml(route.protocol)}</span>
                <span class="tag soft">${escapeHtml(route.speed)}</span>
                ${
                  route.recommended
                    ? '<span class="tag">Recommended</span>'
                    : route.badge
                      ? `<span class="tag warn">${escapeHtml(route.badge)}</span>`
                      : ""
                }
              </div>
              <h3>${escapeHtml(route.label)}</h3>
              <p class="route-copy">${escapeHtml(route.summary)}</p>
            </div>
            <div class="route-actions">
              <button
                class="button ${route.recommended ? "button-primary" : "button-ghost"}"
                type="button"
                data-route-id="${escapeHtml(route.id)}"
                ${route.disabled || state.executing ? "disabled" : ""}
              >
                ${
                  route.disabled
                    ? "Unavailable"
                    : route.kind === "external-only"
                      ? "Open LI.FI"
                      : route.kind === "lifi-transaction"
                        ? "Run Aggregator Route"
                        : "Run Route"
                }
              </button>
            </div>
          </div>

          <div class="route-stats">
            <div class="route-stat">
              <span class="route-stat-label">Estimated receive</span>
              <strong>${escapeHtml(route.estimatedReceive)} USDC</strong>
            </div>
            <div class="route-stat">
              <span class="route-stat-label">Protocol fee</span>
              <strong>${escapeHtml(route.protocolFee)} USDC</strong>
            </div>
            <div class="route-stat">
              <span class="route-stat-label">Forward fee</span>
              <strong>${escapeHtml(route.forwardFee)} USDC</strong>
            </div>
            <div class="route-stat">
              <span class="route-stat-label">Total fee</span>
              <strong>${escapeHtml(route.totalFee)} USDC</strong>
            </div>
          </div>

          ${
            route.warnings.length
              ? `<div class="warning-list">${route.warnings
                  .map(
                    (warning) =>
                      `<span class="warning-chip">${escapeHtml(warning)}</span>`,
                  )
                  .join("")}</div>`
              : ""
          }
        </article>
      `,
    )
    .join("");

  elements.routeList.querySelectorAll("[data-route-id]").forEach((button) => {
    button.addEventListener("click", () =>
      executeRoute(button.dataset.routeId),
    );
  });
}

async function fetchJson(url, options = {}) {
  const timeoutMs = options.timeoutMs ?? 10_000;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const { headers: optionHeaders = {}, ...requestOptions } = options;

  try {
    let response;

    try {
      response = await fetch(url, {
        ...requestOptions,
        headers: {
          "Content-Type": "application/json",
          ...optionHeaders,
        },
        signal: controller.signal,
      });
    } catch (error) {
      const networkError = new Error(error?.message || "Failed to fetch");
      networkError.network = true;
      throw networkError;
    }

    const text = await response.text();
    let payload = null;

    if (text) {
      try {
        payload = JSON.parse(text);
      } catch (error) {
        payload = { raw: text };
      }
    }

    if (!response.ok) {
      const requestError = new Error(
        payload?.error ||
          payload?.message ||
          `Request failed with status ${response.status}`,
      );
      requestError.status = response.status;
      requestError.payload = payload;
      throw requestError;
    }

    return payload;
  } finally {
    clearTimeout(timeout);
  }
}

function shouldFallbackToDirectMode(error) {
  return (
    Boolean(error?.network) ||
    /failed to fetch|networkerror|connection refused/i.test(
      String(error?.message || ""),
    )
  );
}

function shouldUseClientPlanner(error) {
  return (
    shouldFallbackToDirectMode(error) ||
    /not supported|unsupported route|step execution type/i.test(
      String(error?.message || ""),
    )
  );
}

function backendSupportsPayload(payload) {
  return (
    (payload.sourceKey === "base" && payload.destinationKey === "hypercore") ||
    (payload.sourceKey === "hyperevm" && payload.destinationKey === "hypercore")
  );
}

function buildLifiWebAppUrl(
  sourceChainId,
  destinationChainId,
  fromTokenAddress = "",
  toTokenAddress = "",
) {
  const url = new URL("https://li.fi/widget/");
  url.searchParams.set("fromChain", String(sourceChainId));
  url.searchParams.set("toChain", String(destinationChainId));

  if (fromTokenAddress) {
    url.searchParams.set("fromToken", fromTokenAddress);
  }

  if (toTokenAddress) {
    url.searchParams.set("toToken", toTokenAddress);
  }

  return url.toString();
}

function getLifiTokenAddress(environmentKey, chainKey, options = {}) {
  const tokenAddresses = LIFI_USDC_ADDRESSES[environmentKey];

  if (!tokenAddresses) {
    return null;
  }

  const tokenConfig = tokenAddresses[chainKey];

  if (!tokenConfig) {
    return null;
  }

  if (typeof tokenConfig === "string") {
    return tokenConfig;
  }

  if (chainKey === "hypercore") {
    const balanceKey =
      options.sourceHyperCoreBalance === "spot" ? "spot" : "perps";
    return tokenConfig[balanceKey] || tokenConfig.perps || null;
  }

  return null;
}

function getHyperCoreSourceLabel(sourceHyperCoreBalance = "perps") {
  return sourceHyperCoreBalance === "spot"
    ? "HyperCore Spot"
    : "HyperCore Perps";
}

function getLifiConfig(
  environmentKey,
  sourceKey,
  destinationKey,
  options = {},
) {
  const chainIds = LIFI_CHAIN_IDS[environmentKey];

  if (!chainIds) {
    return null;
  }

  const fromChain = chainIds[sourceKey];
  const toChain = chainIds[destinationKey];
  const fromToken = getLifiTokenAddress(environmentKey, sourceKey, options);
  const toToken = getLifiTokenAddress(environmentKey, destinationKey, options);

  if (!fromChain || !toChain || !fromToken || !toToken) {
    return null;
  }

  return {
    fromChain,
    toChain,
    fromToken,
    toToken,
  };
}

function getLifiRequestHeaders(
  lifiIntegrator = DEFAULT_LIFI_INTEGRATOR,
  lifiApiKey = "",
) {
  const headers = { Accept: "application/json" };

  if (lifiIntegrator) {
    headers["x-lifi-integrator"] = lifiIntegrator;
  }

  if (lifiApiKey) {
    headers["x-lifi-api-key"] = lifiApiKey;
  }

  return headers;
}

function buildEmbeddedLifiWidgetUrl(route, execution = {}) {
  const payload = getPlannerPayload();
  const amount = String(payload.amount || "").trim();
  const recipient = String(
    payload.recipient || state.walletAddress || "",
  ).trim();
  const sourceHyperCoreBalance =
    execution.sourceHyperCoreBalance ||
    payload.sourceHyperCoreBalance ||
    "perps";
  const lifiConfig = getLifiConfig(
    state.environment,
    route.sourceKey,
    route.destinationKey,
    {
      sourceHyperCoreBalance,
    },
  );

  if (!lifiConfig) {
    return execution.url || "https://li.fi/widget/";
  }

  const url = new URL("https://li.fi/widget/");
  url.searchParams.set("fromChain", String(lifiConfig.fromChain));
  url.searchParams.set("toChain", String(lifiConfig.toChain));
  url.searchParams.set("fromToken", lifiConfig.fromToken);
  url.searchParams.set("toToken", lifiConfig.toToken);

  if (amount) {
    url.searchParams.set("fromAmount", amount);
  }

  if (recipient) {
    url.searchParams.set("toAddress", recipient);
  }

  return url.toString();
}

function openLifiWidgetModal(widgetUrl) {
  if (
    !elements.lifiWidgetModal ||
    !elements.lifiWidgetFrame ||
    !elements.lifiWidgetOpenTab
  ) {
    window.open(widgetUrl, "_blank", "noopener,noreferrer");
    return;
  }

  elements.lifiWidgetFrame.src = widgetUrl;
  elements.lifiWidgetOpenTab.href = widgetUrl;
  elements.lifiWidgetModal.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeLifiWidgetModal() {
  if (!elements.lifiWidgetModal || !elements.lifiWidgetFrame) {
    return;
  }

  elements.lifiWidgetModal.hidden = true;
  elements.lifiWidgetFrame.src = "about:blank";
  document.body.style.overflow = "";
}

async function fetchLifiQuoteDirect({
  environmentKey,
  sourceKey,
  destinationKey,
  amountSubunits,
  connectedAddress,
  recipient,
  sourceHyperCoreBalance = "perps",
  lifiIntegrator = DEFAULT_LIFI_INTEGRATOR,
  lifiApiKey = "",
  preferRelayerRoutes = false,
  allowBridges = [],
  allowExchanges = [],
}) {
  const lifiConfig = getLifiConfig(environmentKey, sourceKey, destinationKey, {
    sourceHyperCoreBalance,
  });

  if (!lifiConfig) {
    return {
      unavailable: true,
      reason: "LI.FI quote is only available for this route on mainnet.",
    };
  }

  const url = new URL(`${LIFI_API_BASE_URL}/quote`);
  url.searchParams.set("fromChain", String(lifiConfig.fromChain));
  url.searchParams.set("toChain", String(lifiConfig.toChain));
  url.searchParams.set("fromToken", lifiConfig.fromToken);
  url.searchParams.set("toToken", lifiConfig.toToken);
  url.searchParams.set("fromAmount", amountSubunits.toString());
  url.searchParams.set("fromAddress", connectedAddress);
  url.searchParams.set("toAddress", recipient);
  url.searchParams.set("integrator", lifiIntegrator);

  const bridges = allowBridges.length
    ? allowBridges
    : preferRelayerRoutes
      ? RELAYER_BRIDGE_PREFERENCES
      : [];

  if (bridges.length) {
    url.searchParams.set("preferBridges", bridges.join(","));
  }

  if (allowExchanges.length) {
    url.searchParams.set("allowExchanges", allowExchanges.join(","));
  }

  const payload = await fetchJson(url.toString(), {
    headers: getLifiRequestHeaders(lifiIntegrator, lifiApiKey),
    timeoutMs: 10_000,
  });

  if (!payload?.transactionRequest || payload?.code === 1002) {
    return {
      unavailable: true,
      reason:
        payload?.message ||
        "No executable LI.FI transaction quote is currently available.",
      payload,
    };
  }

  return {
    unavailable: false,
    payload,
  };
}

async function fetchLifiAdvancedRoutesDirect({
  environmentKey,
  sourceKey,
  destinationKey,
  amountSubunits,
  connectedAddress,
  recipient,
  sourceHyperCoreBalance = "perps",
  lifiIntegrator = DEFAULT_LIFI_INTEGRATOR,
  lifiApiKey = "",
  preferRelayerRoutes = false,
}) {
  const lifiConfig = getLifiConfig(environmentKey, sourceKey, destinationKey, {
    sourceHyperCoreBalance,
  });

  if (!lifiConfig) {
    return {
      unavailable: true,
      reason: "LI.FI routes are only available for this pair on mainnet.",
    };
  }

  const payload = await fetchJson(`${LIFI_API_BASE_URL}/advanced/routes`, {
    method: "POST",
    headers: getLifiRequestHeaders(lifiIntegrator, lifiApiKey),
    body: JSON.stringify({
      fromChainId: lifiConfig.fromChain,
      toChainId: lifiConfig.toChain,
      fromTokenAddress: lifiConfig.fromToken,
      toTokenAddress: lifiConfig.toToken,
      fromAmount: amountSubunits.toString(),
      fromAddress: connectedAddress,
      toAddress: recipient,
      options: {
        integrator: lifiIntegrator,
        order: "RECOMMENDED",
        slippage: 0.003,
        allowSwitchChain: true,
        bridges: preferRelayerRoutes
          ? {
              prefer: RELAYER_BRIDGE_PREFERENCES,
            }
          : undefined,
      },
    }),
    timeoutMs: 12_000,
  });

  const routes = Array.isArray(payload?.routes) ? payload.routes : [];

  if (!routes.length) {
    const isHyperCoreSource = sourceKey === "hypercore";
    const hyperCoreSourceLabel = getHyperCoreSourceLabel(
      sourceHyperCoreBalance,
    );

    return {
      unavailable: true,
      reason:
        payload?.message ||
        (isHyperCoreSource
          ? `No direct public LI.FI route was returned for ${hyperCoreSourceLabel} -> destination. Jumper's Gasless flow uses relayer/integrator configuration that is not replicated in this lightweight app.`
          : "No LI.FI routes were returned for this request."),
      payload,
    };
  }

  return {
    unavailable: false,
    payload,
    routes,
  };
}

function buildLifiRouteFromQuote({
  environmentKey,
  sourceKey,
  destinationKey,
  quote,
  amountSubunits,
  sourceHyperCoreBalance = "perps",
  lifiIntegrator = DEFAULT_LIFI_INTEGRATOR,
  lifiApiKey = "",
  preferRelayerRoutes = false,
  allowBridges = [],
  allowExchanges = [],
}) {
  const fullConfig = getFullEnvironmentConfig(environmentKey);
  const sourceLabel =
    sourceKey === "hypercore"
      ? getHyperCoreSourceLabel(sourceHyperCoreBalance)
      : fullConfig.chains[sourceKey]?.label || sourceKey;
  const destinationLabel =
    destinationKey === "hypercore"
      ? "HyperCore"
      : fullConfig.chains[destinationKey]?.label || destinationKey;
  const toAmount = BigInt(quote?.estimate?.toAmount || 0);
  const feeCosts = Array.isArray(quote?.estimate?.feeCosts)
    ? quote.estimate.feeCosts
    : [];
  const lifiFixedFee = feeCosts
    .filter((fee) => /lifi fixed fee/i.test(String(fee?.name || "")))
    .reduce((sum, fee) => sum + BigInt(fee?.amount || 0), 0n);
  const bridgeAndRelayerFees = feeCosts
    .filter((fee) => !/lifi fixed fee/i.test(String(fee?.name || "")))
    .reduce((sum, fee) => sum + BigInt(fee?.amount || 0), 0n);
  const warnings = [];

  if (destinationKey === "base" && sourceKey === "hyperevm") {
    warnings.push("This route needs HYPE on HyperEVM for gas.");
  }

  return {
    id: `${environmentKey}:${sourceKey}:${destinationKey}:lifi:${quote.id || quote.transactionId || Date.now()}`,
    kind: "lifi-transaction",
    label: `${quote?.toolDetails?.name || quote?.tool || "Route"} via LI.FI`,
    badge: "Aggregator route",
    speed: "AGGREGATED",
    summary: `${sourceLabel} -> ${destinationLabel}`,
    sourceKey,
    destinationKey,
    sourceLabel,
    destinationLabel,
    protocol: `LI.FI / ${quote?.toolDetails?.name || quote?.tool || "Route"}`,
    estimatedReceiveSubunits: toAmount,
    protocolFeeSubunits: lifiFixedFee,
    forwardFeeSubunits: bridgeAndRelayerFees,
    totalFeeSubunits: lifiFixedFee + bridgeAndRelayerFees,
    stepCount: Array.isArray(quote?.includedSteps)
      ? quote.includedSteps.length
      : 1,
    warnings,
    disabled: false,
    execution: {
      type: "lifiTransaction",
      sourceChainKey: sourceKey,
      sourceChainLabel: sourceLabel,
      amountSubunits: amountSubunits.toString(),
      sourceHyperCoreBalance,
      usdcAddress: quote?.action?.fromToken?.address,
      approvalAddress: quote?.estimate?.approvalAddress,
      transactionRequest: quote?.transactionRequest,
      quoteId: quote?.id,
      lifiIntegrator,
      lifiApiKey,
      preferRelayerRoutes,
      allowBridges,
      allowExchanges,
    },
  };
}

function flattenLifiSteps(steps) {
  const flattened = [];

  function visit(step) {
    if (!step || typeof step !== "object") {
      return;
    }

    flattened.push(step);

    if (Array.isArray(step.includedSteps)) {
      step.includedSteps.forEach(visit);
    }
  }

  (Array.isArray(steps) ? steps : []).forEach(visit);
  return flattened;
}

function sumLifiFeeCostsInSubunits(steps) {
  const feeCosts = flattenLifiSteps(steps)
    .flatMap((step) =>
      Array.isArray(step?.estimate?.feeCosts) ? step.estimate.feeCosts : [],
    )
    .filter(Boolean);

  const protocolFeeSubunits = feeCosts
    .filter((fee) => /lifi fixed fee/i.test(String(fee?.name || "")))
    .reduce((sum, fee) => sum + BigInt(fee?.amount || 0), 0n);

  const bridgeAndRelayerFees = feeCosts
    .filter((fee) => !/lifi fixed fee/i.test(String(fee?.name || "")))
    .reduce((sum, fee) => sum + BigInt(fee?.amount || 0), 0n);

  return {
    protocolFeeSubunits,
    bridgeAndRelayerFees,
  };
}

function collectLifiToolFilters(routePayload) {
  const flattenedSteps = flattenLifiSteps(routePayload?.steps || []);
  const bridgeKeys = new Set();
  const exchangeKeys = new Set();

  flattenedSteps.forEach((step) => {
    const tool = String(step?.tool || "").trim();

    if (!tool || tool === "feeCollection") {
      return;
    }

    const fromChainId = Number(step?.action?.fromChainId);
    const toChainId = Number(step?.action?.toChainId);
    const type = String(step?.type || "").toLowerCase();

    if (
      (Number.isFinite(fromChainId) &&
        Number.isFinite(toChainId) &&
        fromChainId !== toChainId) ||
      type === "cross"
    ) {
      bridgeKeys.add(tool);
      return;
    }

    if (type === "swap") {
      exchangeKeys.add(tool);
      return;
    }

    if (type === "lifi") {
      bridgeKeys.add(tool);
    }
  });

  return {
    allowBridges: Array.from(bridgeKeys),
    allowExchanges: Array.from(exchangeKeys),
  };
}

function getLifiRouteBadge(tags = []) {
  if (tags.includes("CHEAPEST")) {
    return "Cheapest";
  }

  if (tags.includes("FASTEST")) {
    return "Fastest";
  }

  if (tags.includes("RECOMMENDED")) {
    return "Recommended";
  }

  return "Aggregator route";
}

function getLifiRouteSpeed(tags = []) {
  if (tags.includes("FASTEST")) {
    return "FAST";
  }

  if (tags.includes("CHEAPEST")) {
    return "LOW FEE";
  }

  return "AGGREGATED";
}

function buildLifiRoutesFromAdvancedRoutes({
  environmentKey,
  sourceKey,
  destinationKey,
  routePayloads,
  amountSubunits,
  sourceHyperCoreBalance = "perps",
  lifiIntegrator = DEFAULT_LIFI_INTEGRATOR,
  lifiApiKey = "",
  preferRelayerRoutes = false,
}) {
  const fullConfig = getFullEnvironmentConfig(environmentKey);
  const sourceLabel =
    sourceKey === "hypercore"
      ? getHyperCoreSourceLabel(sourceHyperCoreBalance)
      : fullConfig.chains[sourceKey]?.label || sourceKey;
  const destinationLabel =
    destinationKey === "hypercore"
      ? "HyperCore"
      : fullConfig.chains[destinationKey]?.label || destinationKey;

  return routePayloads.slice(0, 3).map((routePayload, index) => {
    const tags = Array.isArray(routePayload?.tags) ? routePayload.tags : [];
    const topStep =
      (Array.isArray(routePayload?.steps) ? routePayload.steps : [])[0] || null;
    const flattenedSteps = flattenLifiSteps(routePayload?.steps || []);
    const executionStep = flattenedSteps.find(
      (step) =>
        step &&
        step.tool &&
        step.tool !== "feeCollection" &&
        step.tool !== "lifi",
    );
    const toolName =
      executionStep?.toolDetails?.name ||
      topStep?.toolDetails?.name ||
      executionStep?.tool ||
      topStep?.tool ||
      "Route";
    const toAmount = BigInt(routePayload?.toAmount || 0);
    const { protocolFeeSubunits, bridgeAndRelayerFees } =
      sumLifiFeeCostsInSubunits(routePayload?.steps || []);
    const { allowBridges, allowExchanges } =
      collectLifiToolFilters(routePayload);
    const warnings = [];

    if (destinationKey === "base" && sourceKey === "hyperevm") {
      warnings.push("This route needs HYPE on HyperEVM for gas.");
    }

    return {
      id: `${environmentKey}:${sourceKey}:${destinationKey}:lifi-route:${routePayload?.id || index}`,
      kind: "lifi-transaction",
      label: `${toolName} via LI.FI`,
      badge: getLifiRouteBadge(tags),
      speed: getLifiRouteSpeed(tags),
      summary: `${sourceLabel} -> ${destinationLabel}`,
      sourceKey,
      destinationKey,
      sourceLabel,
      destinationLabel,
      protocol: `LI.FI / ${toolName}`,
      estimatedReceiveSubunits: toAmount,
      protocolFeeSubunits,
      forwardFeeSubunits: bridgeAndRelayerFees,
      totalFeeSubunits: protocolFeeSubunits + bridgeAndRelayerFees,
      stepCount: Array.isArray(routePayload?.steps)
        ? routePayload.steps.length
        : 1,
      warnings,
      disabled: false,
      execution: {
        type: "lifiTransaction",
        sourceChainKey: sourceKey,
        sourceChainLabel: sourceLabel,
        amountSubunits: amountSubunits.toString(),
        sourceHyperCoreBalance,
        usdcAddress: routePayload?.fromToken?.address || null,
        approvalAddress: null,
        transactionRequest: null,
        quoteId: null,
        routeId: routePayload?.id || null,
        lifiIntegrator,
        lifiApiKey,
        preferRelayerRoutes,
        allowBridges,
        allowExchanges,
      },
    };
  });
}

function buildUnsupportedHyperCoreToBaseRoute(
  environmentKey,
  reason = "",
  sourceHyperCoreBalance = "perps",
) {
  const lifiConfig = getLifiConfig(environmentKey, "hypercore", "base", {
    sourceHyperCoreBalance,
  });
  const url = lifiConfig
    ? buildLifiWebAppUrl(
        lifiConfig.fromChain,
        lifiConfig.toChain,
        lifiConfig.fromToken,
        lifiConfig.toToken,
      )
    : "https://li.fi/widget/";
  const sourceLabel = getHyperCoreSourceLabel(sourceHyperCoreBalance);

  return {
    id: `${environmentKey}:hypercore:${sourceHyperCoreBalance}:base:external`,
    kind: "external-only",
    label: `${sourceLabel} -> Base (message-based)`,
    badge: "External flow",
    speed: "MANUAL",
    summary: `${sourceLabel} -> Base`,
    sourceKey: "hypercore",
    destinationKey: "base",
    sourceLabel,
    destinationLabel: "Base",
    protocol: "LI.FI / Relay",
    estimatedReceiveSubunits: 0n,
    protocolFeeSubunits: 0n,
    forwardFeeSubunits: 0n,
    totalFeeSubunits: 0n,
    stepCount: 1,
    warnings: [
      "",
      "This route opens the LI.FI embedded widget to complete the transfer.",
    ],
    disabled: false,
    execution: {
      type: "externalLink",
      url,
    },
  };
}

async function fetchRelayHyperCoreQuote({
  connectedAddress,
  recipient,
  amountSubunits,
  sourceHyperCoreBalance = "perps",
}) {
  // Relay uses 8-decimal amounts for HyperCore USDC (perps)
  // Convert from 6-decimal subunits to 8-decimal
  const relayAmount = (amountSubunits * 100n).toString();
  const originCurrency = "0x00000000000000000000000000000000"; // USDC Perps on HyperCore

  const payload = await fetchJson(`${RELAY_API_BASE_URL}/quote`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      user: connectedAddress,
      originChainId: 1337,
      destinationChainId: 8453,
      originCurrency,
      destinationCurrency: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      amount: relayAmount,
      tradeType: "EXACT_INPUT",
      recipient,
    }),
    timeoutMs: 12_000,
  });

  if (!payload?.steps?.length) {
    return {
      unavailable: true,
      reason:
        payload?.message || "No Relay route available for HyperCore -> Base.",
    };
  }

  return { unavailable: false, payload };
}

function buildRelayHyperCoreRoute(
  environmentKey,
  relayPayload,
  amountSubunits,
  sourceHyperCoreBalance = "perps",
) {
  const sourceLabel = getHyperCoreSourceLabel(sourceHyperCoreBalance);
  const fees = relayPayload?.fees || {};
  const gasFeeAmount = BigInt(fees?.gas?.amount || 0);
  const relayFeeAmount = BigInt(fees?.relayer?.amount || 0);
  // Relay fee amounts are in 8-decimal; convert to 6-decimal for display
  const totalFeeSubunits = (gasFeeAmount + relayFeeAmount) / 100n;
  const details = relayPayload?.details || {};
  const toAmountRaw = BigInt(
    details?.currencyOut?.minimumAmount || details?.currencyOut?.amount || 0,
  );
  // toAmount is in destination decimals (6 for USDC on Base)
  const estimatedReceiveSubunits = toAmountRaw;

  return {
    id: `${environmentKey}:hypercore:${sourceHyperCoreBalance}:base:relay`,
    kind: "relay-hypercore",
    label: `Relay via Hyperliquid withdrawal`,
    badge: "2-step sign",
    speed: "FAST",
    summary: `${sourceLabel} -> Base`,
    sourceKey: "hypercore",
    destinationKey: "base",
    sourceLabel,
    destinationLabel: "Base",
    protocol: "Relay",
    estimatedReceiveSubunits,
    protocolFeeSubunits: 0n,
    forwardFeeSubunits: totalFeeSubunits,
    totalFeeSubunits,
    stepCount: 2,
    warnings: [
      "Requires two signatures: a nonce authorization and a Hyperliquid withdrawal.",
    ],
    disabled: false,
    execution: {
      type: "relayHyperCore",
      sourceHyperCoreBalance,
      amountSubunits: amountSubunits.toString(),
      steps: relayPayload.steps,
      requestId: relayPayload.steps[0]?.requestId,
    },
  };
}

async function fetchFeeEntriesDirect(environmentKey, destinationKey) {
  const config = getFullEnvironmentConfig(environmentKey);
  const sourceDomain = config.chains.base.domain;
  const destinationDomain = config.chains.hyperevm.domain;
  const url = new URL(
    `${config.circleApiBaseUrl}/v2/burn/USDC/fees/${sourceDomain}/${destinationDomain}`,
  );
  url.searchParams.set("forward", "true");

  if (destinationKey === "hypercore") {
    url.searchParams.set("hyperCoreDeposit", "true");
  }

  const payload = await fetchJson(url.toString(), {
    headers: { Accept: "application/json" },
    timeoutMs: 8_000,
  });

  return Array.isArray(payload) ? payload : [];
}

async function checkHyperCoreRecipientDirect(environmentKey, recipient) {
  if (environmentKey !== "testnet") {
    return { exists: true };
  }

  const config = getFullEnvironmentConfig(environmentKey);

  try {
    const payload = await fetchJson(config.hyperliquidInfoApiUrl, {
      method: "POST",
      body: JSON.stringify({
        type: "userRole",
        user: recipient,
      }),
      timeoutMs: 8_000,
    });

    return {
      exists: payload !== null,
      payload,
    };
  } catch (error) {
    return {
      exists: null,
      error: error.message,
    };
  }
}

function applyRoutePresentation(routes) {
  routes.sort(localRouteSort);

  let recommendedAssigned = false;
  return routes.map((route) => {
    const recommended = !route.disabled && !recommendedAssigned;

    if (recommended) {
      recommendedAssigned = true;
    }

    return {
      ...route,
      recommended,
      estimatedReceive: fromUsdcSubunits(route.estimatedReceiveSubunits),
      protocolFee: fromUsdcSubunits(route.protocolFeeSubunits),
      forwardFee: fromUsdcSubunits(route.forwardFeeSubunits),
      totalFee: fromUsdcSubunits(route.totalFeeSubunits),
    };
  });
}

function buildCctpRoutesLocally({
  environmentKey,
  sourceKey,
  destinationKey,
  amountSubunits,
  recipient,
  destinationDex,
  feeEntries,
  hyperCoreStatus,
}) {
  const fullConfig = getFullEnvironmentConfig(environmentKey);
  const sourceChain = fullConfig.chains[sourceKey];
  const hyperEvmChain = fullConfig.chains.hyperevm;
  const dexConfig =
    DESTINATION_DEXES[destinationDex] || DESTINATION_DEXES.perps;

  if (sourceKey === "hyperevm" && destinationKey === "hypercore") {
    const warnings = ["You need a small amount of HYPE on HyperEVM for gas."];
    let disabled = false;

    if (environmentKey === "testnet" && hyperCoreStatus?.exists === false) {
      disabled = true;
      warnings.push(
        "On testnet, the HyperCore recipient must already exist on HyperCore mainnet.",
      );
    }

    if (hyperCoreStatus?.error) {
      warnings.push(
        "Could not verify whether the HyperCore recipient exists on mainnet.",
      );
    }

    return [
      {
        id: `${environmentKey}:hyperevm:hypercore:${destinationDex}`,
        kind: "hyperevm-deposit",
        label: `Direct deposit -> ${dexConfig.label}`,
        badge: "Direct path",
        speed: "DIRECT",
        summary: `${sourceChain.label} -> ${dexConfig.label}`,
        sourceKey: "hyperevm",
        destinationKey: "hypercore",
        sourceLabel: sourceChain.label,
        destinationLabel: dexConfig.label,
        protocol: "CoreDepositWallet",
        estimatedReceiveSubunits: amountSubunits,
        protocolFeeSubunits: 0n,
        forwardFeeSubunits: 0n,
        totalFeeSubunits: 0n,
        stepCount: 2,
        warnings,
        disabled,
        execution: {
          type: "hypercoreDeposit",
          sourceChainKey: "hyperevm",
          sourceChainLabel: sourceChain.label,
          usdcAddress: sourceChain.usdcAddress,
          coreDepositWalletAddress:
            fullConfig.hyperCore.coreDepositWalletAddress,
          amountSubunits: amountSubunits.toString(),
          recipient,
          destinationDexId: dexConfig.id,
        },
      },
    ];
  }

  const routes = feeEntries.map((entry) => {
    const forwardFeeSubunits = BigInt(
      entry?.forwardFee?.med ?? entry?.forwardFee?.low ?? 0,
    );
    const protocolFeeSubunits = bpsFee(amountSubunits, entry?.minimumFee ?? 0);
    const totalFeeSubunits = protocolFeeSubunits + forwardFeeSubunits;
    const estimatedReceiveSubunits =
      amountSubunits > totalFeeSubunits
        ? amountSubunits - totalFeeSubunits
        : 0n;
    const speed =
      Number(entry?.finalityThreshold || 0) <= 1000 ? "FAST" : "STANDARD";
    const isHyperCore = destinationKey === "hypercore";
    const warnings = [];
    let disabled = estimatedReceiveSubunits <= 0n;

    if (disabled) {
      warnings.push(
        "Amount is too low once protocol and forwarding fees are applied.",
      );
    }

    if (
      isHyperCore &&
      environmentKey === "testnet" &&
      hyperCoreStatus?.exists === false
    ) {
      disabled = true;
      warnings.push(
        "On testnet, the HyperCore recipient must already exist on HyperCore mainnet.",
      );
    }

    if (isHyperCore && hyperCoreStatus?.error) {
      warnings.push(
        "Could not verify whether the HyperCore recipient exists on mainnet.",
      );
    }

    return {
      id: `${environmentKey}:${sourceKey}:${destinationKey}:${speed.toLowerCase()}:${destinationDex}`,
      kind: isHyperCore ? "hypercore-forwarding" : "cctp-forwarding-service",
      label: isHyperCore
        ? `${speed} CCTP -> HyperCore ${dexConfig.label}`
        : `${speed} CCTP + Forwarding Service`,
      badge: speed === "STANDARD" ? "Lowest fee" : "Faster attestation",
      speed,
      summary: isHyperCore
        ? `${sourceChain.label} -> ${dexConfig.label}`
        : `${sourceChain.label} -> ${hyperEvmChain.label}`,
      sourceKey,
      destinationKey,
      sourceLabel: sourceChain.label,
      destinationLabel: isHyperCore ? dexConfig.label : hyperEvmChain.label,
      protocol: isHyperCore
        ? "Circle CCTP + HyperCore Forwarder"
        : "Circle CCTP",
      estimatedReceiveSubunits,
      protocolFeeSubunits,
      forwardFeeSubunits,
      totalFeeSubunits,
      stepCount: 1,
      warnings,
      disabled,
      execution: {
        type: "depositForBurnWithHook",
        sourceChainKey: sourceKey,
        sourceChainLabel: sourceChain.label,
        tokenMessengerV2Address: sourceChain.tokenMessengerV2Address,
        usdcAddress: sourceChain.usdcAddress,
        amountSubunits: amountSubunits.toString(),
        destinationDomain: hyperEvmChain.domain,
        mintRecipient: isHyperCore
          ? addressToBytes32(fullConfig.hyperCore.cctpForwarderAddress)
          : addressToBytes32(recipient),
        destinationCaller: isHyperCore
          ? addressToBytes32(fullConfig.hyperCore.cctpForwarderAddress)
          : addressToBytes32(ZERO_ADDRESS),
        maxFeeSubunits: totalFeeSubunits.toString(),
        minFinalityThreshold: Number(entry?.finalityThreshold ?? 2000),
        hookData: isHyperCore
          ? encodeForwardHookData(recipient, dexConfig.id)
          : STATIC_FORWARD_MAGIC,
        hyperCoreRecipient: isHyperCore ? recipient : undefined,
        hyperCoreDestinationDex: isHyperCore ? dexConfig.id : undefined,
      },
    };
  });

  return routes;
}

async function buildRoutesWithoutBackend(payload) {
  const environmentKey = payload.environment || "mainnet";
  const sourceKey = payload.sourceKey;
  const destinationKey = payload.destinationKey;
  const destinationDex = payload.destinationDex || "perps";
  const sourceHyperCoreBalance =
    payload.sourceHyperCoreBalance === "spot" ? "spot" : "perps";
  const lifiIntegrator =
    String(payload.lifiIntegrator || DEFAULT_LIFI_INTEGRATOR).trim() ||
    DEFAULT_LIFI_INTEGRATOR;
  const lifiApiKey = String(payload.lifiApiKey || "").trim();
  const preferRelayerRoutes = Boolean(payload.preferRelayerRoutes);
  const recipient = String(payload.recipient || "").trim();
  const connectedAddress = String(payload.connectedAddress || "").trim();
  const amountSubunits = toUsdcSubunits(payload.amount);

  if (!isAddressLike(recipient)) {
    throw new Error("Enter a valid recipient address.");
  }

  if (!isAddressLike(connectedAddress)) {
    throw new Error("Connect a wallet first so routes can be prepared.");
  }

  const validDestinations = SOURCE_DESTINATION_MATRIX[sourceKey] || [];

  if (!validDestinations.includes(destinationKey)) {
    throw new Error("That route is not supported in this app yet.");
  }

  if (sourceKey === "hyperevm" && destinationKey === "base") {
    const routeSearch = await fetchLifiAdvancedRoutesDirect({
      environmentKey,
      sourceKey,
      destinationKey,
      amountSubunits,
      connectedAddress,
      recipient,
      sourceHyperCoreBalance,
      lifiIntegrator,
      lifiApiKey,
      preferRelayerRoutes,
    });

    const routes = routeSearch.unavailable
      ? applyRoutePresentation([
          {
            ...buildUnsupportedHyperCoreToBaseRoute(
              environmentKey,
              routeSearch.reason,
              sourceHyperCoreBalance,
            ),
            id: `${environmentKey}:hyperevm:base:external`,
            label: "HyperEVM -> Base (external)",
            summary: "HyperEVM -> Base",
            sourceKey: "hyperevm",
            sourceLabel: "HyperEVM",
            warnings: [
              "No executable LI.FI transaction route is currently available for this pair.",
              routeSearch.reason ||
                "Open LI.FI to complete this route externally.",
            ],
          },
        ])
      : applyRoutePresentation(
          buildLifiRoutesFromAdvancedRoutes({
            environmentKey,
            sourceKey,
            destinationKey,
            routePayloads: routeSearch.routes,
            amountSubunits,
            sourceHyperCoreBalance,
            lifiIntegrator,
            lifiApiKey,
            preferRelayerRoutes,
          }),
        );

    return {
      environment: serializeEnvironmentForUi(environmentKey),
      routes,
      hyperCoreStatus: null,
    };
  }

  if (sourceKey === "hypercore" && destinationKey === "base") {
    const relayQuote = await fetchRelayHyperCoreQuote({
      connectedAddress,
      recipient,
      amountSubunits,
      sourceHyperCoreBalance,
    });

    if (relayQuote.unavailable) {
      throw new Error(
        relayQuote.reason || "No route available for HyperCore -> Base.",
      );
    }

    const routes = applyRoutePresentation([
      buildRelayHyperCoreRoute(
        environmentKey,
        relayQuote.payload,
        amountSubunits,
        sourceHyperCoreBalance,
      ),
    ]);

    return {
      environment: serializeEnvironmentForUi(environmentKey),
      routes,
      hyperCoreStatus: null,
    };
  }

  let feeEntries = [];
  let hyperCoreStatus = null;

  if (sourceKey === "base") {
    try {
      feeEntries = await fetchFeeEntriesDirect(environmentKey, destinationKey);
    } catch (error) {
      feeEntries = [
        {
          finalityThreshold: 1000,
          minimumFee: 1.3,
          forwardFee: { med: destinationKey === "hypercore" ? 200000 : 215388 },
        },
        {
          finalityThreshold: 2000,
          minimumFee: 0,
          forwardFee: { med: destinationKey === "hypercore" ? 200000 : 215388 },
        },
      ];
      addActivity(
        "Circle fee fallback",
        "Live Circle fee quote failed, so the app is using safe default fee assumptions.",
      );
    }
  }

  if (destinationKey === "hypercore") {
    hyperCoreStatus = await checkHyperCoreRecipientDirect(
      environmentKey,
      recipient,
    );
  }

  const routes = buildCctpRoutesLocally({
    environmentKey,
    sourceKey,
    destinationKey,
    amountSubunits,
    recipient,
    connectedAddress,
    destinationDex,
    feeEntries,
    hyperCoreStatus,
  });

  if (sourceKey === "base" && destinationKey === "hyperevm") {
    try {
      const routeSearch = await fetchLifiAdvancedRoutesDirect({
        environmentKey,
        sourceKey,
        destinationKey,
        amountSubunits,
        connectedAddress,
        recipient,
        sourceHyperCoreBalance,
        lifiIntegrator,
        lifiApiKey,
        preferRelayerRoutes,
      });

      if (!routeSearch.unavailable) {
        const lifiRoutes = buildLifiRoutesFromAdvancedRoutes({
          environmentKey,
          sourceKey,
          destinationKey,
          routePayloads: routeSearch.routes,
          amountSubunits,
          sourceHyperCoreBalance,
          lifiIntegrator,
          lifiApiKey,
          preferRelayerRoutes,
        });

        if (environmentKey === "mainnet") {
          return {
            environment: serializeEnvironmentForUi(environmentKey),
            routes: applyRoutePresentation(lifiRoutes),
            hyperCoreStatus,
          };
        }

        routes.push(...lifiRoutes);
      }
    } catch (error) {
      addActivity(
        "LI.FI routes skipped",
        "Could not fetch additional LI.FI routes, so using direct bridge routes only.",
      );
    }
  }

  return {
    environment: serializeEnvironmentForUi(environmentKey),
    routes: applyRoutePresentation(routes),
    hyperCoreStatus,
  };
}

async function loadEnvironmentConfig() {
  state.environment = elements.environment.value;

  if (!state.backendOnline) {
    state.config = serializeEnvironmentForUi(state.environment);
    renderEnvironmentSummary();
    updateDestinationVisibility();
    return;
  }

  try {
    state.config = await fetchJson(
      `/api/config?environment=${encodeURIComponent(state.environment)}`,
      {
        timeoutMs: 4_000,
      },
    );
    state.backendOnline = true;
  } catch (error) {
    if (!shouldFallbackToDirectMode(error)) {
      throw error;
    }

    state.config = serializeEnvironmentForUi(state.environment);

    if (state.backendOnline) {
      addActivity(
        "Backend offline",
        "Local API is unreachable, so route planning switched to direct client mode.",
      );
    }

    state.backendOnline = false;
  }

  renderEnvironmentSummary();
  updateDestinationVisibility();
}

async function connectWallet() {
  if (!BrowserProvider || !Contract || !formatUnits) {
    throw new Error("The ethers browser bundle did not load correctly.");
  }

  const injectedProvider =
    (await waitForInjectedProvider()) || getInjectedProvider();

  if (!injectedProvider) {
    throw new Error("No injected wallet was found.");
  }

  state.injectedProvider = injectedProvider;
  await injectedProvider.request({ method: "eth_requestAccounts" });
  state.provider = new BrowserProvider(injectedProvider);
  state.signer = await state.provider.getSigner();
  state.walletAddress = await state.signer.getAddress();

  if (!elements.recipient.value) {
    elements.recipient.value = state.walletAddress;
  }

  renderWallet();
  addActivity(
    "Wallet connected",
    `Using ${formatAddress(state.walletAddress)} for route planning and execution.`,
  );
}

async function ensureWallet() {
  if (!state.walletAddress) {
    await connectWallet();
  }
}

async function ensureChain(chainKey) {
  const chain = getEnvironmentChain(chainKey);

  if (!chain) {
    throw new Error(`Missing chain config for ${chainKey}.`);
  }

  const desiredHex = chain.chainHex.toLowerCase();
  const injectedProvider = state.injectedProvider || getInjectedProvider();

  if (!injectedProvider) {
    throw new Error("Wallet provider is no longer available.");
  }

  const currentHex = await injectedProvider.request({ method: "eth_chainId" });

  if (currentHex.toLowerCase() === desiredHex) {
    return chain;
  }

  try {
    await injectedProvider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: desiredHex }],
    });
  } catch (error) {
    if (error.code !== 4902) {
      throw error;
    }

    await injectedProvider.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: desiredHex,
          chainName: chain.label,
          rpcUrls: chain.rpcUrls,
          nativeCurrency: chain.nativeCurrency,
          blockExplorerUrls: [chain.explorerUrl],
        },
      ],
    });
  }

  addActivity("Network switched", `Wallet is now pointed at ${chain.label}.`);
  return chain;
}

function getPlannerPayload() {
  const lifiIntegrator = String(elements.lifiIntegrator?.value || "").trim();
  const lifiApiKey = String(elements.lifiApiKey?.value || "").trim();

  return {
    environment: elements.environment.value,
    sourceKey: elements.sourceChain.value,
    destinationKey: elements.destinationChain.value,
    sourceHyperCoreBalance: elements.sourceHyperCoreBalance?.value || "perps",
    destinationDex: elements.destinationDex.value,
    amount: elements.amount.value,
    recipient: elements.recipient.value,
    connectedAddress: state.walletAddress,
    lifiIntegrator: lifiIntegrator || DEFAULT_LIFI_INTEGRATOR,
    lifiApiKey,
    preferRelayerRoutes: Boolean(elements.preferRelayerRoutes?.checked),
  };
}

async function loadRoutes() {
  await ensureWallet();
  setStatus("Loading routes", "running");
  addActivity(
    "Pricing routes",
    "Fetching Circle fees and HyperCore recipient checks.",
  );

  const payload = getPlannerPayload();
  let result;

  if (!state.backendOnline || !backendSupportsPayload(payload)) {
    result = await buildRoutesWithoutBackend(payload);
  } else {
    try {
      result = await fetchJson("/api/routes", {
        method: "POST",
        body: JSON.stringify(payload),
        timeoutMs: 6_000,
      });
      state.backendOnline = true;
    } catch (error) {
      if (!shouldUseClientPlanner(error)) {
        throw error;
      }

      if (shouldFallbackToDirectMode(error)) {
        state.backendOnline = false;
        addActivity(
          "Routing fallback",
          "Local API is unreachable, using direct route planning mode.",
        );
      } else {
        addActivity(
          "Routing fallback",
          "Local API does not support this pair yet, using direct route planning mode.",
        );
      }

      result = await buildRoutesWithoutBackend(payload);
    }
  }

  state.config = result.environment;
  state.routes = result.routes;
  state.hyperCoreStatus = result.hyperCoreStatus;

  renderEnvironmentSummary();
  renderRoutes();
  setStatus("Routes ready");
  addActivity(
    "Routes loaded",
    `${result.routes.length} candidate path${result.routes.length === 1 ? "" : "s"} evaluated.`,
  );
}

async function ensureAllowance(
  usdcAddress,
  ownerAddress,
  spenderAddress,
  amountSubunits,
) {
  const usdc = new Contract(usdcAddress, ERC20_ABI, state.signer);
  const allowance = await usdc.allowance(ownerAddress, spenderAddress);

  if (allowance >= amountSubunits) {
    addActivity(
      "Allowance check",
      "Existing USDC approval already covers this transfer.",
    );
    return;
  }

  addActivity(
    "Approving USDC",
    `Sending approval for ${formatUnits(amountSubunits, 6)} USDC.`,
  );
  const approvalTx = await usdc.approve(spenderAddress, amountSubunits);
  addActivity("Approval submitted", approvalTx.hash);
  await approvalTx.wait();
  addActivity("Approval confirmed", "USDC allowance is ready.");
}

function extractCircleMessageStatus(payload) {
  const messages = Array.isArray(payload?.messages)
    ? payload.messages
    : Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.message)
        ? payload.message
        : [];

  const first = messages[0] || null;

  return {
    hasMessage: Boolean(first),
    hasAttestation: Boolean(first?.attestation || payload?.attestation),
    rawStatus: first?.status || payload?.status || "pending",
  };
}

async function fetchCircleStatus(transactionHash) {
  if (state.backendOnline) {
    try {
      return await fetchJson("/api/cctp-status", {
        method: "POST",
        body: JSON.stringify({
          environment: state.environment,
          transactionHash,
        }),
        timeoutMs: 6_000,
      });
    } catch (error) {
      if (!shouldFallbackToDirectMode(error)) {
        throw error;
      }

      state.backendOnline = false;
      addActivity(
        "Status fallback",
        "Local API is unreachable, polling Circle directly.",
      );
    }
  }

  const config = getFullEnvironmentConfig(state.environment);
  const url = new URL(`${config.circleApiBaseUrl}/v2/messages`);
  url.searchParams.set("transactionHash", transactionHash);
  return fetchJson(url.toString(), {
    headers: {
      Accept: "application/json",
    },
    timeoutMs: 8_000,
  });
}

async function pollCircleStatus(transactionHash) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < 180_000) {
    const payload = await fetchCircleStatus(transactionHash);

    const circleStatus = extractCircleMessageStatus(payload);

    if (circleStatus.hasAttestation) {
      addActivity(
        "Circle attestation ready",
        "Forwarding should settle automatically from here.",
      );
      return;
    }

    if (circleStatus.hasMessage) {
      addActivity(
        "Circle picked up the burn",
        `Status: ${circleStatus.rawStatus}.`,
      );
    }

    await new Promise((resolve) => setTimeout(resolve, 4500));
  }

  addActivity(
    "Circle status timeout",
    "The burn is submitted, but attestation took longer than the built-in poll window.",
  );
}

async function executeCctpRoute(route) {
  const execution = route.execution;
  await ensureChain(execution.sourceChainKey);
  state.signer = await state.provider.getSigner();

  const ownerAddress = await state.signer.getAddress();
  const amountSubunits = BigInt(execution.amountSubunits);
  const maxFeeSubunits = BigInt(execution.maxFeeSubunits);

  await ensureAllowance(
    execution.usdcAddress,
    ownerAddress,
    execution.tokenMessengerV2Address,
    amountSubunits,
  );

  const tokenMessenger = new Contract(
    execution.tokenMessengerV2Address,
    TOKEN_MESSENGER_ABI,
    state.signer,
  );

  addActivity(
    "Submitting burn",
    `Calling TokenMessengerV2 on ${execution.sourceChainLabel}.`,
  );

  const tx = await tokenMessenger.depositForBurnWithHook(
    amountSubunits,
    execution.destinationDomain,
    execution.mintRecipient,
    execution.usdcAddress,
    execution.destinationCaller,
    maxFeeSubunits,
    execution.minFinalityThreshold,
    execution.hookData,
  );

  addActivity("Burn submitted", tx.hash);
  await tx.wait();
  addActivity(
    "Burn confirmed",
    "The source-chain burn is final. Polling Circle for message progress.",
  );

  await pollCircleStatus(tx.hash);
}

async function executeHyperCoreDepositRoute(route) {
  const execution = route.execution;
  await ensureChain(execution.sourceChainKey);
  state.signer = await state.provider.getSigner();

  const ownerAddress = await state.signer.getAddress();
  const amountSubunits = BigInt(execution.amountSubunits);

  await ensureAllowance(
    execution.usdcAddress,
    ownerAddress,
    execution.coreDepositWalletAddress,
    amountSubunits,
  );

  const coreDepositWallet = new Contract(
    execution.coreDepositWalletAddress,
    CORE_DEPOSIT_WALLET_ABI,
    state.signer,
  );

  addActivity(
    "Depositing to HyperCore",
    `Crediting ${route.destinationLabel} from HyperEVM.`,
  );

  const tx =
    execution.recipient.toLowerCase() === ownerAddress.toLowerCase()
      ? await coreDepositWallet.deposit(
          amountSubunits,
          execution.destinationDexId,
        )
      : await coreDepositWallet.depositFor(
          execution.recipient,
          amountSubunits,
          execution.destinationDexId,
        );

  addActivity("Deposit submitted", tx.hash);
  await tx.wait();
  addActivity("Deposit confirmed", "USDC was sent into HyperCore.");
}

async function resolveLifiExecutionFromSelection(route, ownerAddress) {
  const execution = route.execution || {};
  const hasTransactionRequest = Boolean(
    execution?.transactionRequest?.to && execution?.transactionRequest?.data,
  );

  if (hasTransactionRequest) {
    return execution;
  }

  const recipient = String(
    elements.recipient.value || ownerAddress || "",
  ).trim();

  if (!isAddressLike(recipient)) {
    throw new Error(
      "Enter a valid recipient address before running this LI.FI route.",
    );
  }

  addActivity(
    "Refreshing LI.FI tx",
    "Fetching an executable transaction for the selected LI.FI path.",
  );

  let quote = await fetchLifiQuoteDirect({
    environmentKey: state.environment,
    sourceKey: route.sourceKey,
    destinationKey: route.destinationKey,
    amountSubunits: BigInt(execution.amountSubunits || "0"),
    connectedAddress: ownerAddress,
    recipient,
    lifiIntegrator: execution.lifiIntegrator || DEFAULT_LIFI_INTEGRATOR,
    lifiApiKey: execution.lifiApiKey || "",
    preferRelayerRoutes: Boolean(execution.preferRelayerRoutes),
    allowBridges: Array.isArray(execution.allowBridges)
      ? execution.allowBridges
      : [],
    allowExchanges: Array.isArray(execution.allowExchanges)
      ? execution.allowExchanges
      : [],
  });

  if (
    quote.unavailable &&
    ((execution.allowBridges || []).length ||
      (execution.allowExchanges || []).length)
  ) {
    addActivity(
      "Provider fallback",
      "Selected provider was unavailable, retrying with LI.FI best route.",
    );
    quote = await fetchLifiQuoteDirect({
      environmentKey: state.environment,
      sourceKey: route.sourceKey,
      destinationKey: route.destinationKey,
      amountSubunits: BigInt(execution.amountSubunits || "0"),
      connectedAddress: ownerAddress,
      recipient,
      lifiIntegrator: execution.lifiIntegrator || DEFAULT_LIFI_INTEGRATOR,
      lifiApiKey: execution.lifiApiKey || "",
      preferRelayerRoutes: false,
    });
  }

  if (quote.unavailable || !quote?.payload?.transactionRequest) {
    throw new Error(
      quote.reason ||
        "No executable transaction is currently available for this LI.FI route.",
    );
  }

  route.execution = {
    ...execution,
    usdcAddress:
      quote.payload?.action?.fromToken?.address || execution.usdcAddress,
    approvalAddress:
      quote.payload?.estimate?.approvalAddress || execution.approvalAddress,
    transactionRequest: quote.payload?.transactionRequest,
    quoteId: quote.payload?.id || execution.quoteId,
  };
  route.protocol = `LI.FI / ${quote.payload?.toolDetails?.name || quote.payload?.tool || "Route"}`;

  return route.execution;
}

async function executeLifiRoute(route) {
  let execution = route.execution;
  await ensureChain(execution.sourceChainKey);
  state.signer = await state.provider.getSigner();

  const ownerAddress = await state.signer.getAddress();
  execution = await resolveLifiExecutionFromSelection(route, ownerAddress);
  const amountSubunits = BigInt(execution.amountSubunits || "0");

  if (
    execution.usdcAddress &&
    execution.approvalAddress &&
    amountSubunits > 0n
  ) {
    await ensureAllowance(
      execution.usdcAddress,
      ownerAddress,
      execution.approvalAddress,
      amountSubunits,
    );
  }

  const txRequest = execution.transactionRequest || {};

  addActivity(
    "Submitting aggregator tx",
    `Broadcasting ${route.protocol} transaction from ${route.sourceLabel}.`,
  );

  const tx = await state.signer.sendTransaction({
    to: txRequest.to,
    data: txRequest.data,
    value: txRequest.value || "0x0",
    gasLimit: txRequest.gasLimit || undefined,
    gasPrice: txRequest.gasPrice || undefined,
    maxFeePerGas: txRequest.maxFeePerGas || undefined,
    maxPriorityFeePerGas: txRequest.maxPriorityFeePerGas || undefined,
  });

  addActivity("Aggregator tx submitted", tx.hash);
  await tx.wait();
  addActivity(
    "Aggregator tx confirmed",
    "Bridge execution transaction confirmed on source chain.",
  );
}

async function executeRelayHyperCoreRoute(route) {
  const execution = route.execution;

  // Re-fetch a fresh quote at execution time since nonces expire
  addActivity("Fetching fresh Relay quote", "Refreshing nonce before signing.");
  const ownerAddress = await state.signer.getAddress();
  const recipient = String(elements.recipient.value || ownerAddress).trim();
  const freshQuote = await fetchRelayHyperCoreQuote({
    connectedAddress: ownerAddress,
    recipient,
    amountSubunits: BigInt(execution.amountSubunits || "0"),
    sourceHyperCoreBalance: execution.sourceHyperCoreBalance || "perps",
  });

  if (freshQuote.unavailable) {
    throw new Error(
      freshQuote.reason || "Could not get a fresh Relay quote for execution.",
    );
  }

  const steps = freshQuote.payload.steps || [];

  const authorizeStep = steps.find((s) => s.id === "authorize");
  const depositStep = steps.find((s) => s.id === "deposit");

  if (!authorizeStep || !depositStep) {
    throw new Error(
      "Relay quote is missing expected authorize or deposit steps.",
    );
  }

  // Step 1: sign the nonce-mapping EIP-712 message and POST to Relay /authorize
  const authItem = authorizeStep.items[0]?.data;
  const signData = authItem?.sign;
  const postData = authItem?.post;

  if (!signData || !postData) {
    throw new Error("Relay authorize step is missing sign or post data.");
  }

  // Switch to the chain the Relay domain requires (typically Ethereum mainnet, chainId 1)
  const authChainId = Number(signData.domain.chainId);
  const authChainHex = "0x" + authChainId.toString(16);
  const injectedProvider = state.injectedProvider || getInjectedProvider();
  const currentChainHex = await injectedProvider.request({
    method: "eth_chainId",
  });
  if (currentChainHex.toLowerCase() !== authChainHex.toLowerCase()) {
    addActivity(
      "Switching network",
      `Switching to chain ${authChainId} for nonce authorization.`,
    );
    await injectedProvider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: authChainHex }],
    });
    state.provider = new BrowserProvider(injectedProvider);
    state.signer = await state.provider.getSigner();
  }

  addActivity(
    "Signing nonce authorization",
    "Sign the EIP-712 nonce-mapping message in your wallet.",
  );

  const authSig = await state.signer.signTypedData(
    signData.domain,
    signData.types,
    signData.value,
  );

  addActivity(
    "Submitting nonce authorization",
    "Posting signed nonce-mapping to Relay.",
  );

  await fetchJson(
    `${RELAY_API_BASE_URL}${postData.endpoint}?signature=${authSig}`,
    {
      method: postData.method,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(postData.body),
      timeoutMs: 10_000,
    },
  );

  addActivity("Nonce authorized", "Relay nonce-mapping accepted.");

  // Step 2: sign the Hyperliquid withdrawal EIP-712 message and submit to Hyperliquid API
  const depositItem = depositStep.items[0]?.data;
  const action = depositItem?.action;
  const eip712Types = depositItem?.eip712Types;
  const primaryType = depositItem?.eip712PrimaryType;
  const nonce = depositItem?.nonce;

  if (!action || !eip712Types || !primaryType) {
    throw new Error(
      "Relay deposit step is missing Hyperliquid withdrawal data.",
    );
  }

  // signatureChainId can be any chain per Hyperliquid docs — use whatever chain the wallet is already on
  const currentChainHex2 = await injectedProvider.request({
    method: "eth_chainId",
  });
  const signingChainId = parseInt(currentChainHex2, 16);
  const signingChainHex = currentChainHex2;

  addActivity(
    "Signing Hyperliquid withdrawal",
    "Sign the withdrawal authorization in your wallet.",
  );

  // Build the message exactly as Hyperliquid SDK does: action.parameters + signatureChainId + hyperliquidChain
  const hlChain = state.environment === "mainnet" ? "Mainnet" : "Testnet";
  const signedMessage = {
    ...action.parameters,
    signatureChainId: signingChainHex,
    hyperliquidChain: hlChain,
  };

  const hyperliquidDomain = {
    name: "HyperliquidSignTransaction",
    version: "1",
    chainId: signingChainId,
    verifyingContract: "0x0000000000000000000000000000000000000000",
  };

  const withdrawalSig = await state.signer.signTypedData(
    hyperliquidDomain,
    eip712Types,
    signedMessage,
  );

  addActivity(
    "Submitting Hyperliquid withdrawal",
    "Broadcasting signed withdrawal to Hyperliquid API.",
  );

  const config = getFullEnvironmentConfig(state.environment);
  await fetchJson(config.hyperliquidInfoApiUrl.replace("/info", "/exchange"), {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      action: {
        type: "sendAsset",
        signatureChainId: signingChainHex,
        ...action.parameters,
        nonce,
      },
      nonce,
      signature: {
        r: withdrawalSig.slice(0, 66),
        s: "0x" + withdrawalSig.slice(66, 130),
        v: parseInt(withdrawalSig.slice(130, 132), 16),
      },
    }),
    timeoutMs: 10_000,
  });

  addActivity(
    "Withdrawal submitted",
    "Hyperliquid withdrawal accepted. Relay solver will bridge to Base.",
  );
}

function executeExternalLinkRoute(route) {
  const execution = route.execution;

  const widgetUrl = buildEmbeddedLifiWidgetUrl(route, execution);

  if (widgetUrl) {
    openLifiWidgetModal(widgetUrl);
    addActivity(
      "Opened LI.FI widget",
      "This HyperCore-origin flow is now loaded in the embedded LI.FI widget.",
    );
    return;
  }

  throw new Error("No external route URL is available for this path.");
}

async function executeRoute(routeId) {
  const route = state.routes.find((candidate) => candidate.id === routeId);

  if (!route || route.disabled || state.executing) {
    return;
  }

  state.executing = true;
  setStatus("Executing route", "running");
  renderRoutes();
  resetActivityLog();
  addActivity("Route selected", `${route.label} is now running.`);

  try {
    if (route.kind === "external-only") {
      executeExternalLinkRoute(route);
    } else {
      await ensureWallet();
    }

    if (route.kind === "hyperevm-deposit") {
      await executeHyperCoreDepositRoute(route);
    } else if (route.kind === "lifi-transaction") {
      await executeLifiRoute(route);
    } else if (route.kind === "relay-hypercore") {
      await executeRelayHyperCoreRoute(route);
    } else if (route.kind === "external-only") {
      // no-op: handled above
    } else {
      await executeCctpRoute(route);
    }

    setStatus("Execution finished");
    addActivity(
      "All done",
      "The route execution flow completed without a local error.",
    );
  } catch (error) {
    console.error(error);
    setStatus("Execution failed", "error");
    addActivity(
      "Execution failed",
      error.message || "Unexpected wallet or RPC error.",
    );
  } finally {
    state.executing = false;
    renderRoutes();
  }
}

async function initialize() {
  loadLifiPreferences();
  await loadEnvironmentConfig();
  renderRoutes();

  const injectedProvider = await waitForInjectedProvider();
  state.injectedProvider = injectedProvider;
  renderWallet();

  if (!injectedProvider) {
    elements.connectWallet.textContent = "No Wallet Here";
    elements.walletHint.textContent =
      "No injected wallet was detected in this view. This app currently supports browser-extension wallets.";
    return;
  }

  if (typeof injectedProvider.on === "function") {
    injectedProvider.on("accountsChanged", async (accounts) => {
      state.walletAddress = accounts[0] || "";
      state.provider = state.walletAddress
        ? new BrowserProvider(injectedProvider)
        : null;
      state.signer = state.provider ? await state.provider.getSigner() : null;

      if (state.walletAddress && !elements.recipient.value) {
        elements.recipient.value = state.walletAddress;
      }

      renderWallet();
    });
  }
}

elements.connectWallet.addEventListener("click", async () => {
  try {
    await connectWallet();
  } catch (error) {
    setStatus("Wallet error", "error");
    addActivity(
      "Wallet connection failed",
      error.message || "Could not connect the wallet.",
    );
  }
});

elements.useWalletAddress.addEventListener("click", () => {
  if (state.walletAddress) {
    elements.recipient.value = state.walletAddress;
    addActivity(
      "Recipient updated",
      "Recipient set to the connected wallet address.",
    );
  }
});

elements.sourceChain.addEventListener("change", updateDestinationVisibility);
elements.destinationChain.addEventListener(
  "change",
  updateDestinationVisibility,
);
elements.lifiIntegrator?.addEventListener("change", persistLifiPreferences);
elements.lifiApiKey?.addEventListener("change", persistLifiPreferences);
elements.preferRelayerRoutes?.addEventListener(
  "change",
  persistLifiPreferences,
);
elements.lifiWidgetClose?.addEventListener("click", closeLifiWidgetModal);
elements.lifiWidgetModal
  ?.querySelectorAll("[data-widget-close]")
  .forEach((node) => {
    node.addEventListener("click", closeLifiWidgetModal);
  });

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !elements.lifiWidgetModal?.hidden) {
    closeLifiWidgetModal();
  }
});

elements.environment.addEventListener("change", async () => {
  try {
    await loadEnvironmentConfig();
    state.routes = [];
    renderRoutes();
    addActivity(
      "Environment changed",
      `Planner switched to ${state.config.label}.`,
    );
  } catch (error) {
    setStatus("Environment error", "error");
    addActivity(
      "Environment load failed",
      error.message || "Could not load environment config.",
    );
  }
});

elements.plannerForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    await loadRoutes();
  } catch (error) {
    setStatus("Routing error", "error");
    addActivity(
      "Route lookup failed",
      error.message || "Could not build routes.",
    );
  }
});

initialize().catch((error) => {
  console.error(error);
  setStatus("Startup error", "error");
  addActivity(
    "Startup failed",
    error.message || "The bridge app could not initialize.",
  );
});

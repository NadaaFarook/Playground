export const DEFAULT_ENVIRONMENT = "mainnet";

export const DESTINATION_DEXES = {
  perps: {
    key: "perps",
    label: "HyperCore Perps",
    id: 0
  },
  spot: {
    key: "spot",
    label: "HyperCore Spot",
    id: 0xffffffff
  }
};

function chainConfig(config) {
  return {
    supportsSource: true,
    ...config
  };
}

export const bridgeEnvironments = {
  testnet: {
    key: "testnet",
    label: "Sandbox / Testnet",
    circleApiBaseUrl: "https://iris-api-sandbox.circle.com",
    hyperliquidInfoApiUrl: "https://api.hyperliquid.xyz/info",
    docs: {
      faucet: "https://faucet.circle.com/",
      hyperliquid: "https://hyperliquid.gitbook.io/hyperliquid-docs"
    },
    chains: {
      base: chainConfig({
        key: "base",
        label: "Base Sepolia",
        shortLabel: "Base",
        domain: 6,
        chainId: 84532,
        chainHex: "0x14a34",
        rpcUrls: ["https://sepolia.base.org"],
        explorerUrl: "https://base-sepolia.blockscout.com",
        nativeCurrency: {
          name: "ETH",
          symbol: "ETH",
          decimals: 18
        },
        usdcAddress: "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
        tokenMessengerV2Address: "0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA",
        messageTransmitterV2Address: "0xE737e5cEBEEBa77EFE34D4aa090756590b1CE275"
      }),
      hyperevm: chainConfig({
        key: "hyperevm",
        label: "HyperEVM Testnet",
        shortLabel: "HyperEVM",
        domain: 19,
        chainId: 998,
        chainHex: "0x3e6",
        rpcUrls: ["https://rpc.hyperliquid-testnet.xyz/evm"],
        explorerUrl: "https://app.hyperliquid-testnet.xyz/explorer",
        nativeCurrency: {
          name: "HYPE",
          symbol: "HYPE",
          decimals: 18
        },
        usdcAddress: "0x2B3370eE501B4a559b57D449569354196457D8Ab",
        tokenMessengerV2Address: "0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA",
        messageTransmitterV2Address: "0xE737e5cEBEEBa77EFE34D4aa090756590b1CE275"
      })
    },
    hyperCore: {
      label: "HyperCore Testnet",
      cctpForwarderAddress: "0x02e39ECb8368b41bF68FF99ff351aC9864e5E2a2",
      coreDepositWalletAddress: "0x0B80659a4076E9E93C7DbE0f10675A16a3e5C206"
    }
  },
  mainnet: {
    key: "mainnet",
    label: "Mainnet",
    circleApiBaseUrl: "https://iris-api.circle.com",
    hyperliquidInfoApiUrl: "https://api.hyperliquid.xyz/info",
    docs: {
      faucet: "https://faucet.circle.com/",
      hyperliquid: "https://hyperliquid.gitbook.io/hyperliquid-docs"
    },
    chains: {
      base: chainConfig({
        key: "base",
        label: "Base",
        shortLabel: "Base",
        domain: 6,
        chainId: 8453,
        chainHex: "0x2105",
        rpcUrls: ["https://mainnet.base.org"],
        explorerUrl: "https://basescan.org",
        nativeCurrency: {
          name: "ETH",
          symbol: "ETH",
          decimals: 18
        },
        usdcAddress: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
        tokenMessengerV2Address: "0x28b5a0e9C621a5BadaA536219b3a228C8168cf5d",
        messageTransmitterV2Address: "0x81D40F21F12A8F0E3252Bccb954D722d4c464B64"
      }),
      hyperevm: chainConfig({
        key: "hyperevm",
        label: "HyperEVM",
        shortLabel: "HyperEVM",
        domain: 19,
        chainId: 999,
        chainHex: "0x3e7",
        rpcUrls: ["https://rpc.hyperliquid.xyz/evm"],
        explorerUrl: "https://www.hyperscan.com",
        nativeCurrency: {
          name: "HYPE",
          symbol: "HYPE",
          decimals: 18
        },
        usdcAddress: "0xb88339CB7199b77E23DB6E890353E22632Ba630f",
        tokenMessengerV2Address: "0x28b5a0e9C621a5BadaA536219b3a228C8168cf5d",
        messageTransmitterV2Address: "0x81D40F21F12A8F0E3252Bccb954D722d4c464B64"
      })
    },
    hyperCore: {
      label: "HyperCore",
      cctpForwarderAddress: "0xb21D281DEdb17AE5B501F6AA8256fe38C4e45757",
      coreDepositWalletAddress: "0x6B9E773128f453f5c2C60935Ee2DE2CBc5390A24"
    }
  }
};

export function getEnvironmentConfig(environmentKey = DEFAULT_ENVIRONMENT) {
  return bridgeEnvironments[environmentKey] || bridgeEnvironments[DEFAULT_ENVIRONMENT];
}

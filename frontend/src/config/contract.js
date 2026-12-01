import deployment from "../blockchain/deployment.json";

export const BLOCKVOTE_CONTRACT_ADDRESS =
  import.meta.env.VITE_BLOCKVOTE_CONTRACT_ADDRESS?.trim() || deployment.address;

export const SUPPORTED_NETWORK = Object.freeze({
  chainId: Number(
    import.meta.env.VITE_BLOCKVOTE_CHAIN_ID ?? deployment.chainId ?? 31337,
  ),
  chainIdHex: `0x${Number(
    import.meta.env.VITE_BLOCKVOTE_CHAIN_ID ?? deployment.chainId ?? 31337,
  ).toString(16)}`,
  name: "Hardhat Local",
  currencySymbol: "ETH",
  rpcUrl: "http://127.0.0.1:8545",
});

export const DEPLOYMENT_METADATA = Object.freeze(deployment);

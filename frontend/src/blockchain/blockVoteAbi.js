import deployment from "./deployment.json";

/**
 * This ABI is generated from the compiled Hardhat artifact by scripts/deploy.js.
 * Keeping it in the deployment manifest guarantees the address and interface
 * describe the same local deployment.
 */
export const BLOCKVOTE_ABI = Object.freeze(deployment.abi);

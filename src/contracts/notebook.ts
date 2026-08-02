import { contractAddress } from "../config/env";

export { contractAddress };

export const SEPOLIA_ETHERSCAN = "https://sepolia.etherscan.io";

export function contractExplorerUrl() {
  return contractAddress
    ? `${SEPOLIA_ETHERSCAN}/address/${contractAddress}`
    : SEPOLIA_ETHERSCAN;
}

export function transactionExplorerUrl(hash: `0x${string}`) {
  return `${SEPOLIA_ETHERSCAN}/tx/${hash}`;
}

import { isAddress, zeroAddress, type Address } from "viem";

const rawContractAddress = import.meta.env.VITE_CONTRACT_ADDRESS?.trim() ?? "";

// 零地址虽然满足 0x + 40 位十六进制格式，但它不可能是本项目的部署地址。
// 这里先做静态过滤，连接 Sepolia 后 App 还会读取常量 getter 验证合约身份。
export const contractAddress: Address | undefined =
  isAddress(rawContractAddress) && rawContractAddress !== zeroAddress
    ? rawContractAddress
    : undefined;

export const contractConfigError = rawContractAddress
  ? "VITE_CONTRACT_ADDRESS 不是有效的非零以太坊地址。"
  : "尚未配置 Sepolia 合约地址。请先部署合约，再填写 VITE_CONTRACT_ADDRESS。";

// WalletConnect projectId 是浏览器公开配置，不是私钥。
// 未填写时保持 undefined：本地教学预览只注册浏览器注入钱包，避免用假的
// projectId 请求 WalletConnect 服务并在控制台产生 403 错误。
export const walletConnectProjectId =
  import.meta.env.VITE_WALLETCONNECT_PROJECT_ID?.trim() || undefined;

export const sepoliaRpcUrl =
  import.meta.env.VITE_SEPOLIA_RPC_URL?.trim() ||
  "https://ethereum-sepolia-rpc.publicnode.com";

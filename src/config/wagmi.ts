import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { createConfig, http } from "wagmi";
import { sepolia } from "wagmi/chains";
import { injected } from "wagmi/connectors";

import { sepoliaRpcUrl, walletConnectProjectId } from "./env";

const chains = [sepolia] as const;
const transports = {
  [sepolia.id]: http(sepoliaRpcUrl),
};

// 有 WalletConnect Project ID 时启用 RainbowKit 推荐的钱包列表和二维码连接。
// 没有时仍保留浏览器扩展钱包，方便刚克隆项目的同学先预览页面；配置
// Project ID 后重启 Vite，即会自动切换为完整 RainbowKit 钱包体验。
export const wagmiConfig = walletConnectProjectId
  ? getDefaultConfig({
      appName: "链上记事本",
      projectId: walletConnectProjectId,
      chains,
      transports,
    })
  : createConfig({
      chains,
      connectors: [injected()],
      transports,
    });

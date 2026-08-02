# 链上记事本 DApp

这是一个适合第一次完整学习 Web3 开发流程的教学项目：

- Solidity 合约负责公开笔记的创建、修改、删除和分页查询；
- Hardhat 3 负责编译、自动化测试、Sepolia 部署和 Etherscan 开源验证；
- Vite + React + TypeScript 构建前端；
- wagmi + viem 完成读写合约；
- RainbowKit 提供连接钱包、切换网络和账户展示界面。

> **隐私提醒：** 链上记事本不是私人记事本。标题、正文、交易 calldata 和历史状态都可能被永久保存。即使调用 `deleteNote`，也只能删除当前合约状态，不能抹除区块历史。不要写入密码、助记词、私钥、身份证号等敏感内容。

## 已实现功能

- 只连接 Sepolia 测试网，错误网络会提示切换；
- 每个钱包只能修改或删除自己创建的笔记；
- 标题上限 128 bytes，正文上限 2048 bytes；
- 按作者分页读取，单页最多 50 条；
- 创建、编辑、删除都有钱包确认、上链等待、成功和失败状态；
- 合约拒绝直接接收 ETH；
- 响应式布局，可在手机和桌面浏览器使用；
- 详细中文注释、合约自动化测试和完整部署说明。

## 项目结构

```text
contracts/OnchainNotebook.sol        链上记事本合约
ignition/modules/OnchainNotebook.ts  Hardhat Ignition 部署模块
test/OnchainNotebook.ts              合约测试
hardhat.config.ts                    Sepolia 和 Etherscan 配置
src/config/                           wagmi、环境变量配置
src/contracts/                        合约 ABI 和地址工具
src/hooks/                            查询与交易 Hook
src/components/                       编辑器、卡片、交易状态
src/App.tsx                            页面交互逻辑
src/styles.css                         完整响应式样式
```

## 1. 本地运行前端

要求 Node.js 22 或更高版本，推荐使用当前 LTS。

```bash
npm install
cp .env.example .env.local
npm run dev
```

此时还没有 Sepolia 合约地址，页面会显示配置提示。先完成下面的部署，再把地址写入 `.env.local`。

RainbowKit 的 WalletConnect 二维码功能需要一个公开的 Project ID。到 [WalletConnect Cloud](https://cloud.walletconnect.com/) 免费创建项目，然后配置：

```dotenv
VITE_WALLETCONNECT_PROJECT_ID=你的公开ProjectID
```

这个 Project ID 会进入浏览器代码，它不是私钥。桌面浏览器扩展钱包仍可通过注入连接器使用。

## 2. 准备 Sepolia 测试钱包和测试币

1. 新建一个只用于测试网的钱包账户，不要使用保存真实资产的主账户。
2. 复制该账户的**公开地址**。
3. 从 [ethereum.org 测试网与水龙头列表](https://ethereum.org/developers/docs/networks/) 选择一个 Sepolia 水龙头领取测试 ETH。
4. 在 [Sepolia Etherscan](https://sepolia.etherscan.io/) 搜索公开地址，确认余额到账。

测试 ETH 没有真实价值，只用于支付部署和调用合约的 gas。

## 3. 安全配置 Hardhat

本项目使用 Hardhat Configuration Variables。秘密值保存在 Hardhat 本地加密 keystore 中，不写进 `.env`、源码或 Git。

```bash
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
npx hardhat keystore set ETHERSCAN_API_KEY
```

依次输入：

- `SEPOLIA_PRIVATE_KEY`：专用测试账户私钥，带不带 `0x` 均按 Hardhat 提示填写；
- `ETHERSCAN_API_KEY`：Etherscan API Key，用于开源验证。

Sepolia RPC 已使用项目中公开的 PublicNode 地址，不属于秘密信息，也不需要手动配置。若以后需要更高的稳定性，可以在 `hardhat.config.ts` 中换成自己的 Alchemy 或 Infura RPC。

**不要把私钥发到聊天、截图、README 或 GitHub，也不要将私钥命名为 `VITE_*`。** Vite 会把所有 `VITE_*` 变量打包进浏览器，任何访问者都能看到。

## 4. 编译并测试合约

```bash
npm run contract:compile
npm run contract:test
```

测试覆盖：创建、更新、删除、非作者越权、输入长度、分页，以及拒收 ETH。

## 5. 部署到 Sepolia

确认测试币到账后执行：

```bash
npm run deploy:sepolia
```

Hardhat Ignition 会显示部署交易和合约地址，同时把记录保存到：

```text
ignition/deployments/chain-11155111/deployed_addresses.json
```

复制 `OnchainNotebookModule#OnchainNotebook` 对应的地址，写入 `.env.local`：

```dotenv
VITE_CONTRACT_ADDRESS=0x部署后的合约地址
```

修改环境变量后需要重启 `npm run dev`。

## 6. 在 Etherscan 开源验证

部署成功后运行：

```bash
npm run verify:sepolia
```

该命令会恢复同一份 Ignition 部署记录，不会重复创建合约，并提交源码验证。验证成功后访问：

```text
https://sepolia.etherscan.io/address/你的合约地址#code
```

应能看到绿色的 `Contract Source Code Verified` 状态、Solidity 源码和编译设置。

## 7. 完成一次前后端交互

1. 运行 `npm run dev` 并打开页面；
2. 点击右上角“连接钱包”，选择 Rainbow、MetaMask 等钱包；
3. 如果当前不是 Sepolia，按页面提示切换；
4. 输入标题和正文，点击“发布到链上”；
5. 在钱包中确认交易，等待区块确认；
6. 页面会自动刷新笔记列表；
7. 尝试编辑和删除，再从交易状态链接打开 Sepolia Etherscan 查看交易。

## 常用命令

```bash
npm run dev               # 开发服务器
npm run lint              # ESLint
npm run build             # TypeScript 检查和生产构建
npm run contract:compile  # 编译 Solidity
npm run contract:test     # 运行合约测试
npm run deploy:sepolia    # 部署到 Sepolia
npm run verify:sepolia    # 恢复部署并验证源码
npm run check             # 完整本地检查
```

## 常见问题

### 页面提示“还没有配置合约地址”

先部署合约，把地址写入 `.env.local` 的 `VITE_CONTRACT_ADDRESS`，然后重启 Vite。

### 部署报余额不足

在 Sepolia Etherscan 检查部署账户余额，并从水龙头补充测试 ETH。不要领取或购买所谓“主网免费 ETH”。

### 钱包连接二维码无法使用

检查 `VITE_WALLETCONNECT_PROJECT_ID` 是否来自 WalletConnect Cloud，修改后重启 Vite。

### Etherscan 验证失败

确认 `ETHERSCAN_API_KEY` 已写入 Hardhat keystore、网络是 Sepolia，并且部署使用的源码和编译配置没有改变。对于刚部署的合约，也可以等待几十秒后重试。

### 删除后为什么区块浏览器仍能看到内容

区块链历史不可篡改。删除只让合约的当前查询结果不再返回该笔记，历史交易仍然公开。

## 质量检查结果

- Solidity：7 项自动化测试通过；
- React：ESLint 和 TypeScript 生产构建通过；
- React Doctor：100/100；
- 依赖审计：高危项已通过锁定修复版本清零；剩余为钱包连接器和 Hardhat 工具链的间接低/中风险依赖，未使用破坏兼容性的 `npm audit fix --force`。

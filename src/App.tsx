import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useState } from "react";
import { zeroAddress } from "viem";
import { useAccount, useChainId, useReadContract, useSwitchChain } from "wagmi";
import { sepolia } from "wagmi/chains";

import { NoteCard } from "./components/NoteCard";
import { NoteComposer } from "./components/NoteComposer";
import { contractConfigError } from "./config/env";
import {
  contractAddress,
  contractExplorerUrl,
  SEPOLIA_ETHERSCAN,
} from "./contracts/notebook";
import { notebookAbi } from "./contracts/notebookAbi";
import {
  type NotebookAction,
} from "./hooks/useNotebookMutation";
import { useNotes } from "./hooks/useNotes";

const PAGE_SIZE = 6;

function AppHeader() {
  return (
    <header className="app-header">
      <a className="brand" href="#top" aria-label="链上记事本首页">
        <span className="brand-mark" aria-hidden="true">N</span>
        <span>
          <strong>链上记事本</strong>
          <small>SEPOLIA EDITION</small>
        </span>
      </a>
      <div className="header-actions">
        <span className="network-badge"><i /> Sepolia</span>
        <ConnectButton
          label="连接钱包"
          accountStatus={{ smallScreen: "avatar", largeScreen: "full" }}
          chainStatus={{ smallScreen: "icon", largeScreen: "full" }}
          showBalance={{ smallScreen: false, largeScreen: true }}
        />
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="hero">
      <div className="hero-copy">
        <p className="eyebrow">YOUR FIRST DAPP · 01</p>
        <h1>把今天的想法，<br /><em>写进区块链。</em></h1>
        <p className="hero-description">
          一个真正运行在 Sepolia 上的链上记事本。连接钱包、签署交易，
          亲手完成你的第一次智能合约交互。
        </p>
        <div className="hero-facts" aria-label="项目技术栈">
          <span>Solidity</span><b>×</b><span>Hardhat</span><b>×</b><span>wagmi</span><b>×</b><span>RainbowKit</span>
        </div>
      </div>
      <div className="hero-card" aria-hidden="true">
        <span className="paper-clip" />
        <p className="handwriting">Hello, chain!</p>
        <div className="scribble-line" />
        <div className="scribble-line scribble-line--short" />
        <span className="block-stamp">BLOCK<br />#11155111</span>
      </div>
    </section>
  );
}

function DisconnectedPanel() {
  return (
    <section className="gate-panel panel">
      <span className="gate-icon" aria-hidden="true">↗</span>
      <div>
        <p className="eyebrow">STEP 01</p>
        <h2>连接钱包，开始写作</h2>
        <p>使用页面右上角的“连接钱包”，RainbowKit 会引导你选择 MetaMask、Rainbow 或 WalletConnect 钱包。</p>
      </div>
    </section>
  );
}

function WrongNetworkPanel() {
  const { switchChain, isPending, error } = useSwitchChain();
  return (
    <section className="gate-panel panel" role="alert">
      <span className="gate-icon gate-icon--warning" aria-hidden="true">!</span>
      <div>
        <p className="eyebrow">WRONG NETWORK</p>
        <h2>请切换到 Sepolia</h2>
        <p>为避免向错误网络发送交易，链上操作已暂停。</p>
        <button
          className="primary-button"
          type="button"
          onClick={() => switchChain({ chainId: sepolia.id })}
          disabled={isPending}
        >
          {isPending ? "正在请求钱包…" : "切换到 Sepolia"}
        </button>
        {error ? <p className="field-error">切换失败，请在钱包中手动选择 Sepolia。</p> : null}
      </div>
    </section>
  );
}

function ConfigurationPanel() {
  return (
    <section className="config-panel panel" role="alert">
      <p className="eyebrow">DEPLOYMENT REQUIRED</p>
      <h2>前端已经就绪，还差合约地址</h2>
      <p>{contractConfigError}</p>
      <ol>
        <li>运行 <code>npm run deploy:sepolia</code></li>
        <li>把部署地址写入 <code>.env.local</code></li>
        <li>设置 <code>VITE_CONTRACT_ADDRESS=0x...</code> 后重启开发服务器</li>
      </ol>
    </section>
  );
}

function NotesSkeleton() {
  return (
    <div className="notes-grid" aria-label="正在加载笔记">
      {[0, 1, 2].map((item) => <div className="note-card skeleton" key={item} />)}
    </div>
  );
}

function NotesWorkspace({ address }: { address: `0x${string}` }) {
  const [page, setPage] = useState(1);
  const notesState = useNotes(address, page, PAGE_SIZE);

  async function refreshAfterMutation(action: NotebookAction) {
    let destinationPage = page;

    // 合约把新 ID 追加到作者数组末尾，所以新笔记位于最后一页。删除最后
    // 一条导致页数减少时，则把用户夹回仍然存在的最后一页。编辑保持原页。
    if (action.type === "create") {
      destinationPage = Math.max(1, Math.ceil((notesState.total + 1) / PAGE_SIZE));
    } else if (action.type === "delete") {
      const remaining = Math.max(0, notesState.total - 1);
      destinationPage = Math.min(page, Math.max(1, Math.ceil(remaining / PAGE_SIZE)));
    }

    // 先刷新当前页与共享计数；若需要切页，staleTime=0 会让目标页随后
    // 主动重新读取链上状态，不会复用刚发生交易之前的缓存。
    await notesState.refetch();
    if (destinationPage !== page) setPage(destinationPage);
  }

  return (
    <div className="workspace">
      <NoteComposer onCreated={refreshAfterMutation} />

      <section className="notes-section" aria-labelledby="notes-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">MY NOTEBOOK</p>
            <h2 id="notes-title">我的链上笔记</h2>
          </div>
          <span className="note-count">{notesState.total} 条记录</span>
        </div>

        {notesState.error ? (
          <div className="error-panel" role="alert">
            <p>读取合约失败。请检查 RPC、网络与合约地址。</p>
            <button className="secondary-button" type="button" onClick={() => notesState.refetch()}>重新加载</button>
          </div>
        ) : notesState.isLoading ? (
          <NotesSkeleton />
        ) : notesState.notes.length === 0 ? (
          <div className="empty-state">
            <span aria-hidden="true">✦</span>
            <h3>这一页还没有笔记</h3>
            <p>在上方写下第一条内容，它会在交易确认后出现在这里。</p>
          </div>
        ) : (
          <div className={notesState.isRefetching ? "notes-grid notes-grid--refreshing" : "notes-grid"}>
            {notesState.notes.map((note) => (
              <NoteCard key={note.id.toString()} note={note} onChanged={refreshAfterMutation} />
            ))}
          </div>
        )}

        {notesState.totalPages > 1 ? (
          <nav className="pagination" aria-label="笔记分页">
            <button className="secondary-button" type="button" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>上一页</button>
            <span>第 {page} / {notesState.totalPages} 页</span>
            <button className="secondary-button" type="button" disabled={page >= notesState.totalPages} onClick={() => setPage((value) => value + 1)}>下一页</button>
          </nav>
        ) : null}
      </section>
    </div>
  );
}

function VerifiedContractWorkspace({ address }: { address: `0x${string}` }) {
  // 地址格式正确仍可能指向 EOA、零代码地址或别的合约。读取本合约特有的
  // 常量 getter，可同时验证 Sepolia 上存在可调用字节码且 ABI 与预期相符。
  const probe = useReadContract({
    address: contractAddress ?? zeroAddress,
    abi: notebookAbi,
    functionName: "MAX_TITLE_BYTES",
    chainId: sepolia.id,
  });

  if (probe.isLoading) {
    return (
      <section className="gate-panel panel" role="status">
        <span className="status-spinner" aria-hidden="true" />
        <div>
          <p className="eyebrow">VERIFYING CONTRACT</p>
          <h2>正在验证 Sepolia 合约…</h2>
          <p>确认地址上存在链上记事本字节码。</p>
        </div>
      </section>
    );
  }

  if (probe.error || probe.data !== 128n) {
    return (
      <section className="config-panel panel" role="alert">
        <p className="eyebrow">CONTRACT MISMATCH</p>
        <h2>这个地址不是预期的链上记事本</h2>
        <p>请检查 `.env.local` 中的 VITE_CONTRACT_ADDRESS 是否来自本项目的 Sepolia 部署记录。</p>
      </section>
    );
  }

  return <NotesWorkspace address={address} />;
}

function App() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();

  return (
    <div className="app-shell" id="top">
      <AppHeader />
      <main>
        <Hero />
        {!contractAddress ? (
          <ConfigurationPanel />
        ) : !isConnected || !address ? (
          <DisconnectedPanel />
        ) : chainId !== sepolia.id ? (
          <WrongNetworkPanel />
        ) : (
          <VerifiedContractWorkspace key={address} address={address} />
        )}
      </main>
      <footer>
        <p>Built on Sepolia · 内容公开且不可从历史中抹除</p>
        <div>
          <a href={contractExplorerUrl()} target="_blank" rel="noreferrer">查看合约</a>
          <a href={SEPOLIA_ETHERSCAN} target="_blank" rel="noreferrer">Sepolia Etherscan</a>
        </div>
      </footer>
    </div>
  );
}

export default App;

import { useState } from "react";
import { useAccount, useChainId, usePublicClient, useWriteContract } from "wagmi";
import { sepolia } from "wagmi/chains";

import { contractAddress } from "../contracts/notebook";
import { notebookAbi } from "../contracts/notebookAbi";
import { toFriendlyContractError } from "../utils/contractErrors";

export type NotebookAction =
  | { type: "create"; title: string; content: string }
  | { type: "update"; noteId: bigint; title: string; content: string }
  | { type: "delete"; noteId: bigint };

export type TransactionPhase =
  | "idle"
  | "awaitingSignature"
  | "confirming"
  | "confirmationUnknown"
  | "reverted"
  | "refreshWarning"
  | "success"
  | "error";

export function useNotebookMutation(
  onConfirmed: (action: NotebookAction) => void | Promise<void>,
) {
  const { address } = useAccount();
  const chainId = useChainId();
  const publicClient = usePublicClient({ chainId: sepolia.id });
  const { writeContractAsync } = useWriteContract();
  const [phase, setPhase] = useState<TransactionPhase>("idle");
  const [hash, setHash] = useState<`0x${string}`>();
  const [errorMessage, setErrorMessage] = useState<string>();

  async function execute(action: NotebookAction) {
    if (!contractAddress) {
      setErrorMessage("尚未配置合约地址。");
      setPhase("error");
      return false;
    }
    if (!address) {
      setErrorMessage("请先连接钱包。");
      setPhase("error");
      return false;
    }
    if (chainId !== sepolia.id) {
      setErrorMessage("请先切换到 Sepolia 测试网。");
      setPhase("error");
      return false;
    }
    if (!publicClient) {
      setErrorMessage("暂时无法连接 Sepolia RPC。");
      setPhase("error");
      return false;
    }

    setHash(undefined);
    setErrorMessage(undefined);
    setPhase("awaitingSignature");

    // 第一段 try 只覆盖“钱包签名并广播”。如果这里失败，链上没有可追踪
    // 的交易哈希，可以安全地向用户显示普通签名/广播错误。
    let transactionHash: `0x${string}`;
    try {
      if (action.type === "create") {
        transactionHash = await writeContractAsync({
          address: contractAddress,
          abi: notebookAbi,
          functionName: "createNote",
          args: [action.title, action.content],
          account: address,
          chainId: sepolia.id,
        });
      } else if (action.type === "update") {
        transactionHash = await writeContractAsync({
          address: contractAddress,
          abi: notebookAbi,
          functionName: "updateNote",
          args: [action.noteId, action.title, action.content],
          account: address,
          chainId: sepolia.id,
        });
      } else {
        transactionHash = await writeContractAsync({
          address: contractAddress,
          abi: notebookAbi,
          functionName: "deleteNote",
          args: [action.noteId],
          account: address,
          chainId: sepolia.id,
        });
      }
    } catch (error) {
      setErrorMessage(toFriendlyContractError(error));
      setPhase("error");
      return false;
    }

    setHash(transactionHash);
    setPhase("confirming");

    // 从这里开始交易已经广播。RPC 超时不等于交易失败，因此必须保留哈希，
    // 提示用户先到 Etherscan 查询，避免误以为失败而重复提交同一条笔记。
    let receipt;
    try {
      receipt = await publicClient.waitForTransactionReceipt({
        hash: transactionHash,
        confirmations: 1,
      });
    } catch {
      setErrorMessage("交易已广播，但 RPC 暂时无法确认结果。请先在 Etherscan 查看，避免重复提交。");
      setPhase("confirmationUnknown");
      return false;
    }

    if (receipt.status !== "success") {
      setErrorMessage("交易已经上链，但执行发生回滚，链上数据没有改变。");
      setPhase("reverted");
      return false;
    }

    setPhase("success");
    try {
      await onConfirmed(action);
    } catch {
      // 交易已经成功，刷新失败不能倒退为“交易失败”。用户可以稍后手动
      // 刷新页面，Etherscan 链接仍可作为成功凭证。
      setErrorMessage("交易已确认，但页面刷新失败。请稍后重新加载笔记列表。");
      setPhase("refreshWarning");
      // 链上写入已经成功，调用方仍应清空创建表单或退出编辑状态，避免用户
      // 因为旧草稿仍在而误提交第二次。
      return true;
    }
    return true;
  }

  function reset() {
    setPhase("idle");
    setHash(undefined);
    setErrorMessage(undefined);
  }

  return { execute, reset, phase, hash, errorMessage };
}

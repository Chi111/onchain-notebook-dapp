import { transactionExplorerUrl } from "../contracts/notebook";
import type { TransactionPhase } from "../hooks/useNotebookMutation";

type Props = {
  phase: TransactionPhase;
  hash?: `0x${string}`;
  errorMessage?: string;
};

export function TransactionStatus({ phase, hash, errorMessage }: Props) {
  if (phase === "idle") return null;

  const isProblem =
    phase === "error" ||
    phase === "confirmationUnknown" ||
    phase === "reverted" ||
    phase === "refreshWarning";

  if (isProblem) {
    const warningClass =
      phase === "confirmationUnknown" || phase === "refreshWarning"
        ? " transaction-status--warning"
        : " transaction-status--error";
    return (
      <div className={`transaction-status${warningClass}`} role="alert">
        <span aria-hidden="true">!</span>
        <div>
          <p>{errorMessage ?? "交易状态异常，请稍后重试。"}</p>
          {hash ? (
            <a href={transactionExplorerUrl(hash)} target="_blank" rel="noreferrer">
              在 Etherscan 核对交易状态
            </a>
          ) : null}
        </div>
      </div>
    );
  }

  const label =
    phase === "awaitingSignature"
      ? "请在钱包中确认交易…"
      : phase === "confirming"
        ? "交易已提交，等待 Sepolia 确认…"
        : "交易已确认，链上数据已更新。";

  return (
    <div className="transaction-status" role="status" aria-live="polite">
      <span className={phase === "success" ? "status-check" : "status-spinner"} />
      <div>
        <p>{label}</p>
        {hash ? (
          <a href={transactionExplorerUrl(hash)} target="_blank" rel="noreferrer">
            在 Etherscan 查看交易
          </a>
        ) : null}
      </div>
    </div>
  );
}

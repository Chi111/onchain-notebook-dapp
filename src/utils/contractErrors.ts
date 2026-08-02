import { BaseError } from "viem";

const customErrorMessages: Record<string, string> = {
  EmptyTitle: "标题不能为空或只有空白字符。",
  TitleTooLong: "标题超过合约允许的 128 bytes。",
  ContentTooLong: "正文超过合约允许的 2048 bytes。",
  NoteNotFound: "这条笔记不存在或已经删除。",
  NotNoteAuthor: "只有笔记作者才能执行这个操作。",
  InvalidPageSize: "分页数量不符合合约限制。",
};

export function toFriendlyContractError(error: unknown) {
  const rawMessage = error instanceof Error ? error.message : String(error);

  if (/user rejected|user denied|rejected the request/i.test(rawMessage)) {
    return "你取消了钱包签名。";
  }

  for (const [errorName, message] of Object.entries(customErrorMessages)) {
    if (rawMessage.includes(errorName)) return message;
  }

  if (error instanceof BaseError) {
    return error.shortMessage || "交易执行失败，请稍后重试。";
  }

  return "交易执行失败，请检查网络、钱包余额和输入内容。";
}

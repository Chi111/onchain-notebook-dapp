import { useState, type FormEvent } from "react";

import { type NotebookAction, useNotebookMutation } from "../hooks/useNotebookMutation";
import {
  byteLength,
  MAX_CONTENT_BYTES,
  MAX_TITLE_BYTES,
  validateNote,
} from "../utils/noteValidation";
import { TransactionStatus } from "./TransactionStatus";

type Props = {
  onCreated: (action: NotebookAction) => void | Promise<void>;
};

export function NoteComposer({ onCreated }: Props) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const transaction = useNotebookMutation(onCreated);
  const errors = submitted ? validateNote({ title, content }) : {};
  const busy =
    transaction.phase === "awaitingSignature" ||
    transaction.phase === "confirming" ||
    transaction.phase === "confirmationUnknown";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    const nextErrors = validateNote({ title, content });
    if (Object.keys(nextErrors).length > 0) return;

    const success = await transaction.execute({ type: "create", title, content });
    if (success) {
      setTitle("");
      setContent("");
      setSubmitted(false);
    }
  }

  return (
    <section className="composer panel" aria-labelledby="composer-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">WRITE ONCHAIN</p>
          <h2 id="composer-title">写下一条链上笔记</h2>
        </div>
        <span className="gas-pill">需要 Sepolia ETH</span>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <div className="field-label-row">
            <label htmlFor="note-title">标题</label>
            <span>{byteLength(title)} / {MAX_TITLE_BYTES} bytes</span>
          </div>
          <input
            id="note-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "note-title-error" : undefined}
            placeholder="例如：我的第一个 DApp"
            disabled={busy}
          />
          {errors.title ? <p className="field-error" id="note-title-error">{errors.title}</p> : null}
        </div>

        <div className="field">
          <div className="field-label-row">
            <label htmlFor="note-content">正文</label>
            <span>{byteLength(content)} / {MAX_CONTENT_BYTES} bytes</span>
          </div>
          <textarea
            id="note-content"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            aria-invalid={Boolean(errors.content)}
            aria-describedby={errors.content ? "note-content-error" : "privacy-hint"}
            placeholder="记录今天学会的 Solidity、wagmi 与 RainbowKit…"
            rows={6}
            disabled={busy}
          />
          {errors.content ? <p className="field-error" id="note-content-error">{errors.content}</p> : null}
        </div>

        <p className="privacy-hint" id="privacy-hint">
          所有内容永久公开。请勿写入私钥、助记词、密码或个人隐私。
        </p>

        <div className="form-actions">
          <button className="primary-button" type="submit" disabled={busy}>
            {busy ? "处理中…" : "发布到 Sepolia"}
          </button>
        </div>
      </form>

      <TransactionStatus {...transaction} />
    </section>
  );
}

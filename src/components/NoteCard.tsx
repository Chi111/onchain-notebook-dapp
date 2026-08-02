import { useState, type FormEvent } from "react";

import type { ChainNote } from "../hooks/useNotes";
import { type NotebookAction, useNotebookMutation } from "../hooks/useNotebookMutation";
import {
  byteLength,
  MAX_CONTENT_BYTES,
  MAX_TITLE_BYTES,
  validateNote,
} from "../utils/noteValidation";
import { TransactionStatus } from "./TransactionStatus";

type Props = {
  note: ChainNote;
  onChanged: (action: NotebookAction) => void | Promise<void>;
};

const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function NoteCard({ note, onChanged }: Props) {
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [submitted, setSubmitted] = useState(false);
  const transaction = useNotebookMutation(onChanged);
  const errors = submitted ? validateNote({ title, content }) : {};
  const busy =
    transaction.phase === "awaitingSignature" ||
    transaction.phase === "confirming" ||
    transaction.phase === "confirmationUnknown";

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(validateNote({ title, content })).length > 0) return;

    const success = await transaction.execute({
      type: "update",
      noteId: note.id,
      title,
      content,
    });
    if (success) {
      setEditing(false);
      setSubmitted(false);
    }
  }

  async function handleDelete() {
    const success = await transaction.execute({
      type: "delete",
      noteId: note.id,
    });
    if (success) setConfirmingDelete(false);
  }

  function cancelEditing() {
    setTitle(note.title);
    setContent(note.content);
    setEditing(false);
    setSubmitted(false);
    transaction.reset();
  }

  if (editing) {
    return (
      <article className="note-card note-card--editing">
        <form onSubmit={handleUpdate} noValidate>
          <div className="field">
            <div className="field-label-row">
              <label htmlFor={`edit-title-${note.id}`}>编辑标题</label>
              <span>{byteLength(title)} / {MAX_TITLE_BYTES} bytes</span>
            </div>
            <input
              id={`edit-title-${note.id}`}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              aria-invalid={Boolean(errors.title)}
              disabled={busy}
            />
            {errors.title ? <p className="field-error">{errors.title}</p> : null}
          </div>
          <div className="field">
            <div className="field-label-row">
              <label htmlFor={`edit-content-${note.id}`}>编辑正文</label>
              <span>{byteLength(content)} / {MAX_CONTENT_BYTES} bytes</span>
            </div>
            <textarea
              id={`edit-content-${note.id}`}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              rows={5}
              aria-invalid={Boolean(errors.content)}
              disabled={busy}
            />
            {errors.content ? <p className="field-error">{errors.content}</p> : null}
          </div>
          <div className="card-actions">
            <button className="secondary-button" type="button" onClick={cancelEditing} disabled={busy}>取消</button>
            <button className="primary-button" type="submit" disabled={busy}>{busy ? "处理中…" : "保存修改"}</button>
          </div>
          <TransactionStatus {...transaction} />
        </form>
      </article>
    );
  }

  return (
    <article className="note-card">
      <div className="note-card__topline">
        <span className="note-id">NOTE #{note.id.toString().padStart(3, "0")}</span>
        <time dateTime={new Date(Number(note.updatedAt) * 1000).toISOString()}>
          {dateFormatter.format(new Date(Number(note.updatedAt) * 1000))}
        </time>
      </div>
      <h3>{note.title}</h3>
      <p className="note-content">{note.content || "（这条笔记没有正文）"}</p>

      {confirmingDelete ? (
        <div className="delete-confirmation" role="alert">
          <p>确认删除？当前界面会移除笔记，但链上历史无法真正抹除。</p>
          <div className="card-actions">
            <button className="secondary-button" type="button" onClick={() => setConfirmingDelete(false)} disabled={busy}>返回</button>
            <button className="danger-button" type="button" onClick={handleDelete} disabled={busy}>{busy ? "处理中…" : "确认删除"}</button>
          </div>
        </div>
      ) : (
        <div className="card-actions">
          <button className="text-button" type="button" onClick={() => { transaction.reset(); setEditing(true); }}>编辑</button>
          <button className="text-button text-button--danger" type="button" onClick={() => { transaction.reset(); setConfirmingDelete(true); }}>删除</button>
        </div>
      )}
      <TransactionStatus {...transaction} />
    </article>
  );
}

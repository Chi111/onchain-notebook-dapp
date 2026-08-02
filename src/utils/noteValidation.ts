export const MAX_TITLE_BYTES = 128;
export const MAX_CONTENT_BYTES = 2048;

const encoder = new TextEncoder();

export function byteLength(value: string) {
  return encoder.encode(value).length;
}

export type NoteDraft = {
  title: string;
  content: string;
};

export type NoteErrors = Partial<Record<keyof NoteDraft, string>>;

export function validateNote(draft: NoteDraft): NoteErrors {
  const errors: NoteErrors = {};
  const titleBytes = byteLength(draft.title);
  const contentBytes = byteLength(draft.content);

  if (!draft.title.trim()) {
    errors.title = "请输入标题。";
  } else if (titleBytes > MAX_TITLE_BYTES) {
    errors.title = `标题最多 ${MAX_TITLE_BYTES} bytes，当前 ${titleBytes} bytes。`;
  }

  if (contentBytes > MAX_CONTENT_BYTES) {
    errors.content = `正文最多 ${MAX_CONTENT_BYTES} bytes，当前 ${contentBytes} bytes。`;
  }

  return errors;
}

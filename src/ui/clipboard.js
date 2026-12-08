export const CLIPBOARD_METHODS = Object.freeze({
  async: 'clipboard-api',
  fallback: 'text-selection',
  manual: 'manual'
});

function copyWithSelection(text) {
  const documentRef = globalThis.document;

  if (!documentRef?.body) {
    return false;
  }

  const field = documentRef.createElement('textarea');

  field.value = text;
  field.setAttribute('readonly', 'readonly');
  field.style.position = 'fixed';
  field.style.top = '-1000px';
  field.style.opacity = '0';

  documentRef.body.appendChild(field);

  let copied = false;

  try {
    field.select();
    field.setSelectionRange(0, text.length);
    copied = documentRef.execCommand('copy') === true;
  } catch {
    copied = false;
  } finally {
    field.remove();
  }

  return copied;
}

export async function copyTextToClipboard(text) {
  if (typeof text !== 'string' || text.length === 0) {
    return { ok: false, method: CLIPBOARD_METHODS.manual, reason: 'Nothing to copy.' };
  }

  const clipboard = globalThis.navigator?.clipboard;

  if (clipboard?.writeText) {
    try {
      await clipboard.writeText(text);

      return { ok: true, method: CLIPBOARD_METHODS.async, reason: null };
    } catch {
      // Fall through to the selection-based fallback.
    }
  }

  if (copyWithSelection(text)) {
    return { ok: true, method: CLIPBOARD_METHODS.fallback, reason: null };
  }

  return {
    ok: false,
    method: CLIPBOARD_METHODS.manual,
    reason: 'Copy the link shown on screen manually.'
  };
}

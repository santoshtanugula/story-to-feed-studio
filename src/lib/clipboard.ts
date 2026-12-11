type ClipboardWriter = Pick<Clipboard, "writeText">;

/**
 * Copy text exactly as written. Returns false when the browser has no
 * clipboard access or refuses it, so the caller can say so.
 */
export async function copyText(
  text: string,
  clipboard: ClipboardWriter | undefined = globalThis.navigator?.clipboard,
): Promise<boolean> {
  if (!clipboard) return false;
  try {
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

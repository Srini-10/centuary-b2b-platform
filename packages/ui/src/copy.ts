// Clipboard API where the page allows it; a hidden textarea otherwise, as the prototype does on plain-http pages.
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const doc = document as unknown as { execCommand?: (cmd: string) => boolean };
    doc.execCommand?.('copy');
    area.remove();
  }
}

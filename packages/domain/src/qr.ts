import QRCode from 'qrcode';

// Synchronously builds a crisp monochrome SVG for a Tally e-Invoice IRN QR payload.
export function qrSvgMarkup(data: string, sizePx = 88): string {
  const value = data.trim();
  if (!value) return '';
  const qr = QRCode.create(value, { errorCorrectionLevel: 'M' });
  const n = qr.modules.size;
  const cells: string[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.modules.get(r, c)) cells.push(`M${c},${r}h1v1h-1z`);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="-1 -1 ${n + 2} ${n + 2}" shape-rendering="crispEdges"><rect x="-1" y="-1" width="${n + 2}" height="${n + 2}" fill="#fff"/><path d="${cells.join('')}" fill="#000"/></svg>`;
}

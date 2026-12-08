(globalThis as any).window = globalThis;
const prototypeUrl = new URL('../../../design/prototype/tokens-and-data.js', import.meta.url).href;
await import(prototypeUrl);
const Z = (globalThis as any).CENTUARY;

export const NOW = Date.parse('2026-09-27T06:30:00.000Z');
export const DAY = 86400000;

// Runs the original prototype code with a frozen clock; its dates depend on TZ=Asia/Kolkata like a browser in India.
export function loadPrototype() {
  const lakh = (v: number) => {
    if (v >= 100000) {
      const decimals = v % 100000 === 0 ? 0 : 1;
      return `₹${(v / 100000).toFixed(decimals)}L`;
    }
    if (v >= 1000) return `₹${Math.round(v / 1000)}k`;
    return `₹${v}`;
  };

  const greeting = (d?: Date) => {
    const h = (d || new Date(NOW)).getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    if (h < 21) return 'Good evening';
    return 'Working late';
  };

  const INRc = (v: number) => {
    if (v >= 1e7) return `₹${(v / 1e7).toFixed(2)} Cr`;
    if (v >= 1e5) return `₹${(v / 1e5).toFixed(1)} L`;
    return Z.INR(v);
  };

  return { Z, lakh, greeting, INRc } as Record<string, any>;
}

export const toProduct = (p: any) => ({ id: p.id, name: p.name, shortNo: p.shortNo, gstRate: p.gst });

export const toItem = (it: any) => ({
  productId: it.p,
  variant: it.v,
  qty: it.qty,
  price: it.price,
  lineStatus: it.lineStatus ?? 'approved',
  rejectReason: it.rejectReason ?? '',
  tan: it.tan ?? null,
  cutPiece: it.cutPiece ?? null,
  cutLen: it.cutLen ?? null,
});

export const toOrder = (o: any) => ({
  id: o.id,
  orderNo: o.orderNo,
  customerId: o.customerId,
  items: o.items.map(toItem),
  proforma: o.proforma ?? null,
});

export const toSlip = (s: any) => ({
  id: s.id,
  orderId: s.orderId,
  serialNo: s.serialNo,
  status: s.status,
  qualities: s.qualities.map((q: any) => ({
    sortNos: q.sortNos ?? [],
    quality: q.quality,
    rate: q.rate === '' || q.rate == null ? null : Number(q.rate),
    pieces: (q.pieces ?? []).map((pc: any) => ({ sortNo: String(pc.s ?? ''), metres: Number(pc.m) || 0 })),
  })),
});

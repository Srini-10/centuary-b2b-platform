import { fmtDate, INR, type OfferType, type Seller, type Unit, unitAbbr } from '@cz/domain';
import { esc, page, sellerHead } from './pad.js';

export interface PricelistDocData {
  effective: string;
  categories: { name: string; products: { shortNo: string; name: string; wth?: number; sizes?: string[]; price: number; unit: Unit; gstRate: number }[] }[];
  offers?: { label: string; minAmount: number; pct: number; type?: OfferType }[];
  seller?: Seller;
}

export function pricelistDoc(list: PricelistDocData) {
  const body = list.categories
    .filter((c) => c.products.length)
    .map(
      (c) =>
        `<h2>${esc(c.name)}</h2><table><tr><th>Short no.</th><th>Quality</th><th>Width</th><th class='rt'>Rate</th><th class='rt'>GST</th></tr>` +
        c.products
          .map(
            (p) =>
              `<tr><td>${esc(p.shortNo)}</td><td>${esc(p.name)}</td><td>${esc(p.wth ? String(p.wth) : (p.sizes ?? []).join(', '))}</td><td class='rt'>${INR(p.price)}/${unitAbbr(p.unit)}</td><td class='rt'>${p.gstRate}%</td></tr>`,
          )
          .join('') +
        '</table>',
    )
    .join('');
  const activeOffers = (list.offers ?? []).filter((o) => o.pct > 0);
  const offerText = activeOffers.length
    ? `Offers: ${activeOffers.map((o) => `${esc(o.label)} (${o.pct}% above ${INR(o.minAmount)})`).join(' · ')}. `
    : '';
  return page(
    'Pricelist',
    `${sellerHead('PRICE LIST', list.seller)}<div class="kv"><div><b>Effective</b> ${fmtDate(list.effective)}</div><div><b>Rates</b> ex-mill, GST extra</div></div>${body}` +
      `<p style="font-size:10.5px;margin-top:14px">${offerText}Rates subject to change without notice.</p>`,
    'letter',
  );
}

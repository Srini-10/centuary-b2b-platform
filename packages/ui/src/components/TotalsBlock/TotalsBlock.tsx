import { type AppliedOffer, INR, type Totals } from '@cz/domain';
import { Icon } from '../../foundations/Icon/Icon';
import { KeyValueRow } from '../KeyValueRow/KeyValueRow';
import styles from './TotalsBlock.module.css';

export interface TotalsBlockProps {
  readonly totals: Omit<Totals, 'gst'> & {
    readonly proformaPct?: number;
    readonly proformaDiscount?: number;
    readonly offers?: readonly AppliedOffer[];
  };
  readonly showSlab?: boolean;
  // Leaves out the CGST and SGST rows, for screens that show the order's value without its tax split.
  readonly hideTax?: boolean;
}

interface OfferRow {
  label: string;
  pct: number;
  applied?: boolean;
}

function buildOfferRows(t: TotalsBlockProps['totals'], proformaPct: number): OfferRow[] {
  if (Array.isArray(t.offers)) {
    const rows: OfferRow[] = t.offers.map((o) => ({ label: o.label, pct: o.pct }));
    if (t.discount > 0 && t.discountPct > 0 && !t.offers.some((o) => o.type !== 'proforma')) {
      rows.unshift({ label: 'Volume discount', pct: t.discountPct, applied: true });
    }
    return rows;
  }
  const fallback: OfferRow[] = [];
  if (t.discountPct > 0) fallback.push({ label: 'Volume discount eligible', pct: t.discountPct, applied: t.discount > 0 });
  if (proformaPct > 0) fallback.push({ label: 'Proforma advance discount', pct: proformaPct });
  return fallback;
}

export function TotalsBlock({ totals: t, showSlab, hideTax }: Readonly<TotalsBlockProps>) {
  const proformaPct = t.proformaPct ?? 0;
  const offerRows = buildOfferRows(t, proformaPct);
  const eligibleText = offerRows.map((o) => `${o.label} (${o.pct}%)`).join(' + ');
  return (
    <div>
      <KeyValueRow label="Subtotal" value={INR(t.subtotal)} />
      {offerRows.map((o, idx) => (
        <KeyValueRow
          key={`${o.label}-${idx}`}
          label={o.label}
          value={
            <span className={styles.saving}>
              {o.pct}% ({o.applied ? 'Applied' : 'Eligible'})
            </span>
          }
        />
      ))}
      <KeyValueRow label="Taxable value" value={INR(t.taxable)} />
      {!hideTax && t.cgst > 0 && <KeyValueRow label="CGST" value={INR(t.cgst)} />}
      {!hideTax && t.sgst > 0 && <KeyValueRow label="SGST" value={INR(t.sgst)} />}
      {!hideTax && (t.igst ?? 0) > 0 && <KeyValueRow label="IGST" value={INR(t.igst ?? 0)} />}
      <div className={styles.total}>
        <span className={styles.totalLabel}>Total</span>
        <span className={styles.totalValue}>{INR(t.total)}</span>
      </div>
      {showSlab && offerRows.length > 0 && (
        <div className={styles.slab}>
          <Icon name="BadgePercent" size={14} />
          {`Eligible for ${eligibleText}`}
        </div>
      )}
    </div>
  );
}

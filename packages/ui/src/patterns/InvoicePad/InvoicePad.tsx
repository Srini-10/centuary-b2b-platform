'use client';

import {
  amountInWords,
  companyPanFromGstin,
  fmtVoucherDate,
  gstStateCode,
  INR,
  inr2,
  qrSvgMarkup,
  SELLER,
  type Seller,
  stateNameFor,
} from '@cz/domain';
import { Fragment, type ReactNode, useEffect, useState } from 'react';
import { cx } from '../../cx';
import logo from '../../foundations/Logo/centuary-invoice-logo.jpg';
import styles from './InvoicePad.module.css';

export interface InvoicePadLine {
  lNo: string;
  orderNo: string;
  desc: string;
  bale: string;
  pieces: string;
  metres: number;
  rate: number;
  amount: number;
  gstRate?: number;
  hsn?: string;
  parts: { lNo: string; pieces: string; metres: number }[];
}

export interface InvoicePadLedgerRow {
  label: string;
  pct?: number;
  amount: number;
  kind: 'discount' | 'charge' | 'tax' | 'roundOff';
}

export interface InvoicePadHead {
  transport: string;
  bookedTo: string;
  lr: string;
}

export interface InvoicePadProps {
  readonly mode?: 'invoice' | 'proforma';
  readonly tab: string;
  // Tally's number; an office copy leaves the field ready for Tally.
  readonly number: string | null;
  readonly eWayBillNo?: string | null;
  readonly dispatchDocNo?: string | null;
  readonly paymentTerms?: string | null;
  readonly irn?: string | null;
  readonly ackNo?: string | null;
  readonly ackDate?: string | null;
  readonly qrCode?: string | null;
  readonly date: string;
  readonly orderRef?: string;
  readonly orderDate?: string | null;
  readonly deliveryNote?: string | null;
  readonly deliveryNoteDate?: string | null;
  readonly baleNo?: string | null;
  readonly orderedMetres?: number;
  readonly packedMetres?: number;
  readonly drawee: { readonly business: string; readonly address: string; readonly gstNo: string | null; readonly agentName: string | null };
  readonly head: InvoicePadHead;
  // Called when an editable dispatch box loses focus with a changed value.
  readonly onHead?: (head: InvoicePadHead) => void;
  readonly lines: readonly InvoicePadLine[];
  readonly figures: {
    readonly goods: number;
    readonly discountPct: number;
    readonly discount: number;
    readonly proformaPct: number;
    readonly proformaDiscount: number;
    readonly taxable: number;
    readonly cgst: number;
    readonly sgst: number;
    readonly igst?: number;
    readonly roundOff?: number;
    readonly total: number;
    readonly ledgerRows?: readonly InvoicePadLedgerRow[];
  };
  readonly paid: number;
  readonly advanceNote?: string;
  // The value first raised, shown when packing changed it.
  readonly asOrdered: number | null;
  readonly narration?: string;
  readonly seller?: Seller;
}

interface MetaCellProps {
  readonly label: string;
  readonly bold?: boolean;
  readonly last?: boolean;
  readonly children: ReactNode;
}

function MetaCell({ label, bold, last, children }: Readonly<MetaCellProps>) {
  return (
    <div className={cx(styles.metaCell, last && styles.lastRight)}>
      <div className={styles.cellLabel}>{label}</div>
      <div className={cx(styles.metaVal, bold && styles.metaBold)}>{children}</div>
    </div>
  );
}

function splitLines(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .split(/\r?\n|,\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
}

// Crisp Tally-style Tax Invoice / Proforma Invoice sheet matching the client's two printouts.
export function InvoicePad({
  mode = 'invoice',
  tab,
  number,
  eWayBillNo,
  dispatchDocNo,
  paymentTerms,
  irn,
  ackNo,
  ackDate,
  qrCode,
  date,
  orderRef,
  orderDate,
  deliveryNote,
  deliveryNoteDate,
  baleNo,
  orderedMetres,
  packedMetres,
  drawee,
  head,
  onHead,
  lines,
  figures,
  paid,
  advanceNote,
  asOrdered,
  narration,
  seller = SELLER,
}: Readonly<InvoicePadProps>) {
  const [draft, setDraft] = useState(head);
  useEffect(() => setDraft(head), [head]);
  const commit = () => {
    if (onHead && (draft.transport !== head.transport || draft.bookedTo !== head.bookedTo || draft.lr !== head.lr)) onHead(draft);
  };
  const input = (key: keyof InvoicePadHead, placeholder?: string, bold?: boolean) => (
    <input
      className={cx(styles.input, bold && styles.inputBold)}
      value={draft[key]}
      placeholder={placeholder}
      readOnly={!onHead}
      onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}
      onBlur={commit}
    />
  );

  const proforma = mode === 'proforma';
  const unit = proforma ? 'Mtrs' : 'Mtr';
  const sellerState = stateNameFor(seller.gstin) || 'Tamil Nadu';
  const sellerCode = gstStateCode(seller.gstin) || '33';
  const buyerState = stateNameFor(drawee.gstNo ?? '');
  const buyerCode = gstStateCode(drawee.gstNo ?? '');
  const pan = companyPanFromGstin(seller.gstin);

  const resolvedOrderNo = orderRef || lines[0]?.orderNo || '';
  const baleFromLines = [...new Set(lines.map((l) => l.bale).filter((b) => b && b !== '—'))].join(', ');
  const resolvedBale = baleNo || baleFromLines || '';
  const igst = figures.igst ?? 0;
  const taxTotal = Math.round((figures.cgst + figures.sgst + igst) * 100) / 100;
  const discountAmt = Math.round((figures.discount + figures.proformaDiscount) * 100) / 100;
  const computedTotal = Math.round((figures.goods - discountAmt + taxTotal) * 100) / 100;
  const roundOff = figures.roundOff ?? Math.round((figures.total - computedTotal) * 100) / 100;
  const totalMetres = Math.round(lines.reduce((sum, l) => sum + l.metres, 0) * 100) / 100;
  const effectiveGstRate = figures.taxable > 0 && taxTotal > 0 ? Math.round((taxTotal / figures.taxable) * 10000) / 100 : 5;
  const hasEInvoice = !proforma && Boolean(irn || qrCode || ackNo);
  const hasLedgerRows = Boolean(figures.ledgerRows?.length);
  const qrDataUri = hasEInvoice && qrCode ? `data:image/svg+xml;utf8,${encodeURIComponent(qrSvgMarkup(qrCode, 116))}` : null;

  const hsnRows = (() => {
    const map = new Map<string, { hsn: string; taxable: number; rate: number; cgst: number; sgst: number; igst: number }>();
    const lineSum = lines.reduce((s, l) => s + l.amount, 0);
    const ratio = lineSum > 0 ? figures.taxable / lineSum : 1;
    for (const l of lines) {
      const hsn = (l.hsn ?? '').trim() || '—';
      const rate = l.gstRate ?? effectiveGstRate;
      const key = `${hsn}:${rate}`;
      const lineTaxable = Math.round(l.amount * ratio * 100) / 100;
      const cur = map.get(key) ?? { hsn, taxable: 0, rate, cgst: 0, sgst: 0, igst: 0 };
      cur.taxable = Math.round((cur.taxable + lineTaxable) * 100) / 100;
      if (igst > 0) {
        cur.igst = Math.round((cur.igst + (lineTaxable * rate) / 100) * 100) / 100;
      } else {
        const half = Math.round(((lineTaxable * rate) / 200) * 100) / 100;
        cur.cgst = Math.round((cur.cgst + half) * 100) / 100;
        cur.sgst = Math.round((cur.sgst + half) * 100) / 100;
      }
      map.set(key, cur);
    }
    const list = [...map.values()];
    if (!list.length || (list.length === 1 && !lines.some((l) => l.gstRate !== undefined))) {
      return [{ hsn: list[0]?.hsn ?? '—', taxable: figures.taxable, rate: effectiveGstRate, cgst: figures.cgst, sgst: figures.sgst, igst }];
    }
    if (list.length === 1) {
      list[0] = { ...list[0]!, taxable: figures.taxable, cgst: figures.cgst, sgst: figures.sgst, igst };
    }
    return list;
  })();

  const sellerAddressLines = [...splitLines(seller.office), ...splitLines(seller.addr)];
  const buyerAddressLines = splitLines(drawee.address);
  const titleText = proforma ? 'PROFORMA INVOICE' : tab === 'INVOICE' ? 'Tax Invoice' : 'Copy Invoice';
  const wordsText = amountInWords(figures.total);
  const taxWordsText = amountInWords(taxTotal);
  const declExtra = [
    seller.udyam ? `UDYAM REG NO: ${seller.udyam.split('(')[0]!.trim()}` : '',
    paymentTerms ? `PAYMENT TERM : ${paymentTerms}` : '',
  ]
    .filter(Boolean)
    .join('   ');

  return (
    <div className={styles.pad}>
      <div className={styles.sheet}>
        {hasEInvoice ? (
          <>
            <div className={styles.einvoiceBar}>
              <div />
              <div className={styles.einvoiceTitle}>{titleText}</div>
              <div className={styles.einvoiceBadge}>e-Invoice</div>
            </div>
            <div className={styles.einvoiceMetaRow}>
              <div className={styles.einvoiceMetaLeft}>
                {irn && (
                  <div className={styles.irnRow}>
                    <span>IRN</span>
                    <span>
                      : <b>{irn}</b>
                    </span>
                  </div>
                )}
                {ackNo && (
                  <div className={styles.irnRow}>
                    <span>Ack No.</span>
                    <span>
                      : <b>{ackNo}</b>
                    </span>
                  </div>
                )}
                {ackDate && (
                  <div className={styles.irnRow}>
                    <span>Ack Date</span>
                    <span>
                      : <b>{fmtVoucherDate(ackDate)}</b>
                    </span>
                  </div>
                )}
              </div>
              {qrDataUri && (
                <div className={styles.qrBox}>
                  <img className={styles.qrImg} src={qrDataUri} alt="e-Invoice QR Code" />
                </div>
              )}
            </div>
          </>
        ) : (
          <div className={styles.topTitle}>{titleText}</div>
        )}
        <div className={styles.frame}>
          <div className={styles.headerSplit}>
            <div className={styles.leftCol}>
              <div className={cx(styles.sellerCell, styles.sellerWithLogo)}>
                <div className={styles.logoCol}>
                  <img className={styles.logoImg} src={logo.src} alt="" />
                </div>
                <div className={styles.sellerBody}>
                  <div className={styles.sellerName}>{seller.name}</div>
                  {sellerAddressLines.map((lineText, idx) => (
                    <div key={`sa-${idx}`}>{lineText}</div>
                  ))}
                  {seller.udyam && <div>UDYAM : {seller.udyam}</div>}
                  {seller.gstin && <div>GSTIN/UIN: {seller.gstin}</div>}
                  <div>
                    State Name : {sellerState}, Code : {sellerCode}
                  </div>
                  {seller.cin && <div>CIN: {seller.cin}</div>}
                  {seller.email && <div>E-Mail : {seller.email}</div>}
                </div>
              </div>
              <div className={styles.buyerCell}>
                <div className={styles.cellLabel}>Buyer (Bill to)</div>
                <div className={styles.buyerName}>{drawee.business}</div>
                {buyerAddressLines.map((lineText, idx) => (
                  <div key={`ba-${idx}`}>{lineText}</div>
                ))}
                {drawee.gstNo && (
                  <div className={styles.kvLine}>
                    <span>GSTIN/UIN</span>
                    <span>: {drawee.gstNo}</span>
                  </div>
                )}
                <div className={styles.kvLine}>
                  <span>State Name</span>
                  <span>
                    : {buyerState || '—'}
                    {buyerCode ? `, Code : ${buyerCode}` : ''}
                  </span>
                </div>
              </div>
            </div>

            <div className={styles.rightCol}>
              <div className={styles.metaGrid}>
                <div className={cx(styles.metaCell, styles.splitInvCell)}>
                  <div>
                    <div className={styles.cellLabel}>Invoice No.</div>
                    <div className={cx(styles.metaVal, styles.metaBold)}>
                      {number || (proforma ? '\u00a0' : <span className={styles.muted}>From Tally</span>)}
                    </div>
                  </div>
                  <div>
                    <div className={styles.cellLabel}>e-Way Bill No.</div>
                    <div className={styles.metaVal}>{eWayBillNo || '\u00a0'}</div>
                  </div>
                </div>
                <MetaCell label="Invoice Date" bold last>
                  {fmtVoucherDate(date)}
                </MetaCell>
                <MetaCell label="Dispatch Doc No.">
                  {dispatchDocNo && dispatchDocNo !== head.lr ? dispatchDocNo : '\u00a0'}
                </MetaCell>
                <MetaCell label="Bale No." bold last>
                  {resolvedBale || '\u00a0'}
                </MetaCell>
                <MetaCell label="Buyer's Order No." bold>
                  {resolvedOrderNo || '\u00a0'}
                </MetaCell>
                <MetaCell label="Buyer's Order Date" bold last>
                  {orderDate ? fmtVoucherDate(orderDate) : '\u00a0'}
                </MetaCell>
                <MetaCell label="Delivery Note" bold>
                  {deliveryNote || '\u00a0'}
                </MetaCell>
                <MetaCell label="Delivery Note Date" bold last>
                  {deliveryNoteDate ? fmtVoucherDate(deliveryNoteDate) : '\u00a0'}
                </MetaCell>
                <MetaCell label="Dispatched through" bold>
                  {input('transport', 'Transporter', true)}
                </MetaCell>
                <MetaCell label="Destination" bold last>
                  {input('bookedTo', 'Destination', true)}
                </MetaCell>
                {!proforma && (
                  <>
                    <MetaCell label="Bill of Lading/LR-RR No." bold>
                      {input('lr', 'LR / RR No.', true)}
                    </MetaCell>
                    <MetaCell label="Motor Vehicle No." bold last>
                      {'\u00a0'}
                    </MetaCell>
                  </>
                )}
              </div>
              <div className={styles.agentCell}>
                <div className={styles.cellLabel}>Line / Agent Name</div>
                <div className={styles.agentVal}>{drawee.agentName || '\u00a0'}</div>
              </div>
              <div className={styles.rightSpacer} />
            </div>
          </div>

          <div className={styles.goodsWrap}>
            <div className={styles.goodsHead}>
              <div className={styles.th}>Sl No.</div>
              <div className={styles.th}>Bale No&apos;s</div>
              <div className={styles.th}>PCS</div>
              <div className={styles.th}>Description of Goods</div>
              <div className={styles.th}>HSN/SAC</div>
              <div className={styles.th}>Quantity</div>
              <div className={styles.th}>Rate</div>
              <div className={styles.th}>per</div>
              <div className={cx(styles.th, styles.lastRight)}>Amount</div>
            </div>

            {lines.length === 0 ? (
              <div className={styles.empty}>No packing lines yet — complete a packing slip and the invoice fills itself.</div>
            ) : (
              lines.map((line, i) => (
                <div key={`${line.orderNo}-${line.bale}-${line.desc}-${i}`} className={styles.goodsRow}>
                  <div className={cx(styles.td, styles.ctr)}>{i + 1}</div>
                  <div className={cx(styles.td, styles.ctr)}>{line.bale !== '—' ? line.bale : resolvedBale || ''}</div>
                  <div className={cx(styles.td, styles.ctr)}>{line.pieces !== '—' ? line.pieces : ''}</div>
                  <div className={cx(styles.td, styles.bold)}>{line.desc}</div>
                  <div className={cx(styles.td, styles.ctr)}>{line.hsn || ''}</div>
                  <div className={cx(styles.td, styles.rt, styles.bold)}>
                    {line.metres.toFixed(2)} {unit}
                  </div>
                  <div className={cx(styles.td, styles.rt)}>{inr2(line.rate)}</div>
                  <div className={styles.td}>{unit}</div>
                  <div className={cx(styles.td, styles.rt, styles.bold, styles.lastRight)}>{inr2(line.amount)}</div>
                </div>
              ))
            )}

            {proforma && (hasLedgerRows || discountAmt > 0 || taxTotal > 0) && (
              <div className={styles.goodsRow}>
                <div className={styles.td} />
                <div className={styles.td} />
                <div className={styles.td} />
                <div className={styles.td} />
                <div className={styles.td} />
                <div className={styles.td} />
                <div className={styles.td} />
                <div className={styles.td} />
                <div className={cx(styles.td, styles.rt, styles.subTotalRule, styles.lastRight)}>{inr2(figures.goods)}</div>
              </div>
            )}

            {hasLedgerRows ? (
              <>
                {!figures.ledgerRows!.some((lr) => lr.kind === 'discount') && discountAmt > 0 && (
                  <div className={styles.goodsRow}>
                    <div className={styles.td} />
                    <div className={styles.td} />
                    <div className={styles.td} />
                    <div className={cx(styles.td, styles.rt, styles.boldItalic)}>
                      <span className={styles.lessLabel}>Less :</span>Cash Discount : LESS
                    </div>
                    <div className={styles.td} />
                    <div className={styles.td} />
                    <div className={cx(styles.td, styles.rt)}>{figures.discountPct ? `(-)${figures.discountPct}` : ''}</div>
                    <div className={styles.td}>{figures.discountPct ? '%' : ''}</div>
                    <div className={cx(styles.td, styles.rt, styles.bold, styles.lastRight)}>(-){inr2(discountAmt)}</div>
                  </div>
                )}
                {figures.ledgerRows!.map((lr, idx) => {
                  const negative = lr.amount < 0;
                  const showLess = lr.kind === 'discount' || (lr.kind === 'roundOff' && negative);
                  const prefix = negative || lr.kind === 'discount' ? '(-)' : '';
                  const pctNum = lr.pct ? Math.abs(lr.pct) : 0;
                  return (
                    <div key={`lr-${idx}-${lr.label}`} className={styles.goodsRow}>
                      <div className={styles.td} />
                      <div className={styles.td} />
                      <div className={styles.td} />
                      <div className={cx(styles.td, styles.rt, styles.boldItalic)}>
                        {showLess && <span className={styles.lessLabel}>Less :</span>}
                        {lr.label}
                      </div>
                      <div className={styles.td} />
                      <div className={styles.td} />
                      <div className={cx(styles.td, styles.rt)}>{pctNum > 0 ? `(-)${pctNum}` : ''}</div>
                      <div className={styles.td}>{pctNum > 0 ? '%' : ''}</div>
                      <div className={cx(styles.td, styles.rt, styles.bold, styles.lastRight)}>
                        {prefix}
                        {inr2(Math.abs(lr.amount))}
                      </div>
                    </div>
                  );
                })}
              </>
            ) : (
              <>
                {discountAmt > 0 && (
                  <div className={styles.goodsRow}>
                    <div className={styles.td} />
                    <div className={styles.td} />
                    <div className={styles.td} />
                    <div className={cx(styles.td, styles.rt, styles.boldItalic)}>
                      <span className={styles.lessLabel}>Less :</span>Cash Discount : LESS
                    </div>
                    <div className={styles.td} />
                    <div className={styles.td} />
                    <div className={cx(styles.td, styles.rt)}>{figures.discountPct ? `(-)${figures.discountPct}` : ''}</div>
                    <div className={styles.td}>{figures.discountPct ? '%' : ''}</div>
                    <div className={cx(styles.td, styles.rt, styles.bold, styles.lastRight)}>(-){inr2(discountAmt)}</div>
                  </div>
                )}

                {igst > 0 ? (
                  <div className={styles.goodsRow}>
                    <div className={styles.td} />
                    <div className={styles.td} />
                    <div className={styles.td} />
                    <div className={cx(styles.td, styles.rt, styles.boldItalic)}>IGST Output</div>
                    <div className={styles.td} />
                    <div className={styles.td} />
                    <div className={styles.td} />
                    <div className={styles.td} />
                    <div className={cx(styles.td, styles.rt, styles.bold, styles.lastRight)}>{inr2(igst)}</div>
                  </div>
                ) : (
                  <>
                    {figures.cgst > 0 && (
                      <div className={styles.goodsRow}>
                        <div className={styles.td} />
                        <div className={styles.td} />
                        <div className={styles.td} />
                        <div className={cx(styles.td, styles.rt, styles.boldItalic)}>CGST Output</div>
                        <div className={styles.td} />
                        <div className={styles.td} />
                        <div className={styles.td} />
                        <div className={styles.td} />
                        <div className={cx(styles.td, styles.rt, styles.bold, styles.lastRight)}>{inr2(figures.cgst)}</div>
                      </div>
                    )}
                    {figures.sgst > 0 && (
                      <div className={styles.goodsRow}>
                        <div className={styles.td} />
                        <div className={styles.td} />
                        <div className={styles.td} />
                        <div className={cx(styles.td, styles.rt, styles.boldItalic)}>SGST Output</div>
                        <div className={styles.td} />
                        <div className={styles.td} />
                        <div className={styles.td} />
                        <div className={styles.td} />
                        <div className={cx(styles.td, styles.rt, styles.bold, styles.lastRight)}>{inr2(figures.sgst)}</div>
                      </div>
                    )}
                  </>
                )}

                {Math.abs(roundOff) >= 0.005 && (
                  <div className={styles.goodsRow}>
                    <div className={styles.td} />
                    <div className={styles.td} />
                    <div className={styles.td} />
                    <div className={cx(styles.td, styles.rt, styles.boldItalic)}>
                      {roundOff < 0 && <span className={styles.lessLabel}>Less :</span>}Round Off +/-
                    </div>
                    <div className={styles.td} />
                    <div className={styles.td} />
                    <div className={styles.td} />
                    <div className={styles.td} />
                    <div className={cx(styles.td, styles.rt, styles.bold, styles.lastRight)}>
                      {roundOff < 0 ? '(-)' : ''}
                      {inr2(Math.abs(roundOff))}
                    </div>
                  </div>
                )}
              </>
            )}

            <div className={styles.goodsFiller}>
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={`gf-${idx}`} className={styles.td} />
              ))}
              <div className={cx(styles.td, styles.lastRight)} />
            </div>

            <div className={styles.totalRow}>
              <div className={styles.td} />
              <div className={styles.td} />
              <div className={styles.td} />
              <div className={cx(styles.td, styles.rt)}>Total</div>
              <div className={styles.td} />
              <div className={cx(styles.td, styles.rt)}>
                {totalMetres.toFixed(2)} {unit}
              </div>
              <div className={styles.td} />
              <div className={styles.td} />
              <div className={cx(styles.td, styles.rt, styles.bold, styles.grandTotal, styles.lastRight)}>₹ {inr2(figures.total)}</div>
            </div>
          </div>

          <div className={styles.wordsBlock}>
            <div className={styles.wordsTop}>
              <span>Amount Chargeable (in words)</span>
              <span className={styles.eoe}>E. &amp; O.E</span>
            </div>
            <div className={styles.wordsVal}>{wordsText}</div>
            {proforma && packedMetres !== undefined && packedMetres > 0 && (
              <div className={styles.packedNote}>
                Packed Qty: {packedMetres} m{orderedMetres ? ` (of ${orderedMetres} m ordered)` : ''} — Advance payable based on packed metres
              </div>
            )}
            {proforma && paid > 0 && (
              <div className={styles.advanceSummaryLine}>
                <b>Advance / Paid:</b> {INR(paid)}
                {advanceNote ? ` (${advanceNote})` : ''} · <b>Balance Due:</b> {INR(Math.max(0, figures.total - paid))}
              </div>
            )}
          </div>

          {!proforma && taxTotal > 0 && (
            <>
              {igst > 0 ? (
                <div className={styles.hsnTableIgst}>
                  <div className={cx(styles.hsnTh, styles.hsnSpan2)}>HSN/SAC</div>
                  <div className={cx(styles.hsnTh, styles.hsnSpan2)}>Taxable<br />Value</div>
                  <div className={cx(styles.hsnTh, styles.hsnColSpan2)}>IGST</div>
                  <div className={cx(styles.hsnTh, styles.hsnSpan2, styles.lastRight)}>Total<br />Tax Amount</div>
                  <div className={styles.hsnTh}>Rate</div>
                  <div className={styles.hsnTh}>Amount</div>
                  {hsnRows.map((r, idx) => (
                    <Fragment key={`igst-${idx}`}>
                      <div className={styles.hsnTd}>{r.hsn}</div>
                      <div className={cx(styles.hsnTd, styles.rt)}>{inr2(r.taxable)}</div>
                      <div className={cx(styles.hsnTd, styles.rt)}>{r.rate.toFixed(2)}%</div>
                      <div className={cx(styles.hsnTd, styles.rt)}>{inr2(r.igst)}</div>
                      <div className={cx(styles.hsnTd, styles.rt, styles.lastRight)}>{inr2(r.igst)}</div>
                    </Fragment>
                  ))}
                  <div className={cx(styles.hsnTd, styles.rt, styles.bold)}>Total</div>
                  <div className={cx(styles.hsnTd, styles.rt, styles.bold)}>{inr2(figures.taxable)}</div>
                  <div className={styles.hsnTd} />
                  <div className={cx(styles.hsnTd, styles.rt, styles.bold)}>{inr2(igst)}</div>
                  <div className={cx(styles.hsnTd, styles.rt, styles.bold, styles.lastRight)}>{inr2(igst)}</div>
                </div>
              ) : (
                <div className={styles.hsnTableCgst}>
                  <div className={cx(styles.hsnTh, styles.hsnSpan2)}>HSN/SAC</div>
                  <div className={cx(styles.hsnTh, styles.hsnSpan2)}>Taxable<br />Value</div>
                  <div className={cx(styles.hsnTh, styles.hsnColSpan2)}>CGST</div>
                  <div className={cx(styles.hsnTh, styles.hsnColSpan2)}>SGST/UTGST</div>
                  <div className={cx(styles.hsnTh, styles.hsnSpan2, styles.lastRight)}>Total<br />Tax Amount</div>
                  <div className={styles.hsnTh}>Rate</div>
                  <div className={styles.hsnTh}>Amount</div>
                  <div className={styles.hsnTh}>Rate</div>
                  <div className={styles.hsnTh}>Amount</div>
                  {hsnRows.map((r, idx) => {
                    const halfRate = (r.rate / 2).toFixed(2);
                    const rowTax = Math.round((r.cgst + r.sgst) * 100) / 100;
                    return (
                      <Fragment key={`cgst-${idx}`}>
                        <div className={styles.hsnTd}>{r.hsn}</div>
                        <div className={cx(styles.hsnTd, styles.rt)}>{inr2(r.taxable)}</div>
                        <div className={cx(styles.hsnTd, styles.rt)}>{halfRate}%</div>
                        <div className={cx(styles.hsnTd, styles.rt)}>{inr2(r.cgst)}</div>
                        <div className={cx(styles.hsnTd, styles.rt)}>{halfRate}%</div>
                        <div className={cx(styles.hsnTd, styles.rt)}>{inr2(r.sgst)}</div>
                        <div className={cx(styles.hsnTd, styles.rt, styles.lastRight)}>{inr2(rowTax)}</div>
                      </Fragment>
                    );
                  })}
                  <div className={cx(styles.hsnTd, styles.rt, styles.bold)}>Total</div>
                  <div className={cx(styles.hsnTd, styles.rt, styles.bold)}>{inr2(figures.taxable)}</div>
                  <div className={styles.hsnTd} />
                  <div className={cx(styles.hsnTd, styles.rt, styles.bold)}>{inr2(figures.cgst)}</div>
                  <div className={styles.hsnTd} />
                  <div className={cx(styles.hsnTd, styles.rt, styles.bold)}>{inr2(figures.sgst)}</div>
                  <div className={cx(styles.hsnTd, styles.rt, styles.bold, styles.lastRight)}>{inr2(taxTotal)}</div>
                </div>
              )}
              <div className={styles.taxWords}>
                Tax Amount (in words) : <b>{taxWordsText}</b>
              </div>
            </>
          )}

          {!proforma && narration && (
            <div className={styles.narration}>
              <b>Narration :</b> {narration}
            </div>
          )}

          <div className={styles.footerGrid}>
            <div className={styles.footerLeft}>
              {pan && (
                <div className={styles.panRow}>
                  <span>Company&apos;s PAN</span>
                  <span>
                    : <b>{pan}</b>
                  </span>
                </div>
              )}
              <div className={styles.declLabel}>Declaration</div>
              <div>
                We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.
                {declExtra ? ` ${declExtra}` : ''}
              </div>
            </div>
            <div className={styles.footerRight}>
              {seller.bank && (
                <div className={styles.bankBox}>
                  <div>Company&apos;s Bank Details</div>
                  <div className={styles.bankRow}>
                    <span>Bank Name</span>
                    <span>: <b>{seller.bank.name}</b></span>
                  </div>
                  <div className={styles.bankRow}>
                    <span>A/c No.</span>
                    <span>: <b>{seller.bank.account}</b></span>
                  </div>
                  <div className={styles.bankRow}>
                    <span>Branch &amp; IFS Code</span>
                    <span>: <b>{seller.bank.branchIfsc}</b></span>
                  </div>
                </div>
              )}
              <div className={styles.signBox}>
                <div>
                  <b>for {seller.name}</b>
                </div>
                <div className={styles.signLabel}>Authorised Signatory</div>
              </div>
            </div>
          </div>
        </div>
        <div className={styles.jurisdiction}>{(seller.jurisdiction || 'Subject to Erode Jurisdiction').toUpperCase()}</div>
        <div className={styles.computerGen}>This is a Computer Generated Invoice</div>
        {(paid > 0 || asOrdered !== null) && (
          <div className={styles.settlementStrip}>
            <span>
              Paid: <b>{INR(paid)}</b>
            </span>
            <span>
              Balance due: <b>{INR(Math.max(0, figures.total - paid))}</b>
            </span>
            {asOrdered !== null && (
              <span>
                Ordered value: <b>{INR(asOrdered)}</b>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

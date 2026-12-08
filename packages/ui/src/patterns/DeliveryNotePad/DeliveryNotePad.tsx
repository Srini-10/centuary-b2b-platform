'use client';

import { amountInWords, companyPanFromGstin, fmtDate, gstStateCode, inr2, SELLER, type Seller, stateNameFor } from '@cz/domain';
import { cx } from '../../cx';
import logo from '../../foundations/Logo/centuary-logo.jpg';
import styles from './DeliveryNotePad.module.css';

export interface DeliveryNoteLine {
  readonly slNo: number;
  readonly desc: string;
  readonly hsn?: string;
  readonly qty: number;
  readonly unit?: string;
  readonly rate: number | null;
  readonly amount: number;
}

export interface DeliveryNotePadProps {
  readonly number: string;
  readonly date: string;
  readonly packingSlipRef: string;
  readonly orderRef: string;
  readonly orderDate: string;
  readonly paymentTerms: string;
  readonly dispatchDocNo?: string;
  readonly dispatchedThrough?: string;
  readonly destination?: string;
  readonly deliveryTerms?: string;
  readonly baleNo?: string;
  readonly totalPieces: number;
  readonly totalMetres: number;
  readonly packingType?: string;
  readonly nettWt?: number | null;
  readonly grossWt?: number | null;
  readonly buyer: {
    readonly business: string;
    readonly address?: string;
    readonly gstNo?: string | null;
  };
  readonly lines: readonly DeliveryNoteLine[];
  readonly remarks?: string;
  readonly seller?: Seller;
}

// Yellow Delivery Note document matching Tally's Delivery Note voucher printout without dropping any mill metadata.
export function DeliveryNotePad({
  number,
  date,
  packingSlipRef,
  orderRef,
  orderDate,
  paymentTerms,
  dispatchDocNo,
  dispatchedThrough,
  destination,
  deliveryTerms,
  baleNo,
  totalPieces,
  totalMetres,
  packingType,
  nettWt,
  grossWt,
  buyer,
  lines,
  remarks,
  seller = SELLER,
}: Readonly<DeliveryNotePadProps>) {
  const sellerState = stateNameFor(seller.gstin);
  const sellerCode = gstStateCode(seller.gstin);
  const buyerState = stateNameFor(buyer.gstNo ?? '');
  const buyerCode = gstStateCode(buyer.gstNo ?? '');
  const pan = companyPanFromGstin(seller.gstin);
  const totalAmount = Math.round(lines.reduce((sum, l) => sum + l.amount, 0) * 100) / 100;
  const isProforma = paymentTerms.toLowerCase().includes('proforma');
  const weights = [
    packingType ? `Packing: ${packingType}` : '',
    nettWt != null ? `Nett Wt: ${nettWt} Kg` : '',
    grossWt != null ? `Gross Wt: ${grossWt} Kg` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className={styles.pad}>
      <div className={styles.sheet}>
        <div className={styles.topTitle}>
          <span>DELIVERY NOTE</span>
          {isProforma && <span className={styles.proformaTag}>Proforma</span>}
        </div>
        <div className={styles.frame}>
          <div className={styles.headerSplit}>
            <div className={styles.leftCol}>
              <div className={styles.sellerCell}>
                <span className={styles.logo}>
                  <img src={logo.src} alt="" />
                </span>
                <div className={styles.sellerText}>
                  <div className={styles.sellerName}>{seller.name}</div>
                  {(seller.office || seller.addr) && <div>{[seller.office, seller.addr].filter(Boolean).join(', ')}</div>}
                  {seller.gstin && <div>GSTIN/UIN: {seller.gstin}</div>}
                  <div>
                    State Name : {sellerState || 'Tamil Nadu'}
                    {sellerCode ? `, Code : ${sellerCode}` : ''}
                  </div>
                  {(seller.phone || seller.offMobile) && (
                    <div>
                      {[seller.phone ? `Ph : ${seller.phone}` : '', seller.offMobile ? `Off. Mob : ${seller.offMobile}` : '']
                        .filter(Boolean)
                        .join(', ')}
                    </div>
                  )}
                  {seller.email && <div>E-Mail : {seller.email}</div>}
                </div>
              </div>
              <div className={styles.buyerCell}>
                <div className={styles.cellLabel}>Buyer (Bill to)</div>
                <div className={styles.buyerName}>{buyer.business}</div>
                {buyer.address && <div className={styles.buyerLine}>{buyer.address}</div>}
                <div className={styles.buyerLine}>GSTIN/UIN : {buyer.gstNo || '—'}</div>
                <div className={styles.buyerLine}>
                  State Name : {buyerState || '—'}
                  {buyerCode ? `, Code : ${buyerCode}` : ''}
                </div>
              </div>
            </div>

            <div className={styles.rightCol}>
              <div className={styles.metaCell}>
                <div className={styles.cellLabel}>Delivery Note No.</div>
                <div className={styles.metaBold}>{number}</div>
              </div>
              <div className={cx(styles.metaCell, styles.lastRight)}>
                <div className={styles.cellLabel}>Dated</div>
                <div className={styles.metaBold}>{fmtDate(date)}</div>
              </div>

              <div className={styles.metaCell}>
                <div className={styles.cellLabel}>Packing Slip Ref.</div>
                <div className={styles.metaVal}>{packingSlipRef}</div>
              </div>
              <div className={cx(styles.metaCell, styles.lastRight)}>
                <div className={styles.cellLabel}>Mode/Terms of Payment</div>
                <div className={styles.metaBold}>{paymentTerms}</div>
              </div>

              <div className={styles.metaCell}>
                <div className={styles.cellLabel}>Reference No. &amp; Date.</div>
                <div className={styles.metaBold}>{`${orderRef} dt. ${fmtDate(orderDate)}`}</div>
              </div>
              <div className={cx(styles.metaCell, styles.lastRight)}>
                <div className={styles.cellLabel}>Other References</div>
                <div className={styles.metaVal}>{orderRef}</div>
              </div>

              <div className={styles.metaCell}>
                <div className={styles.cellLabel}>Buyer&apos;s Order No.</div>
                <div className={styles.metaBold}>{orderRef}</div>
              </div>
              <div className={cx(styles.metaCell, styles.lastRight)}>
                <div className={styles.cellLabel}>Buyer&apos;s Order Date</div>
                <div className={styles.metaBold}>{fmtDate(orderDate)}</div>
              </div>

              <div className={styles.metaCell}>
                <div className={styles.cellLabel}>Dispatch Doc No.</div>
                <div className={styles.metaVal}>{dispatchDocNo || '—'}</div>
              </div>
              <div className={cx(styles.metaCell, styles.lastRight)}>
                <div className={styles.cellLabel}>Delivery Note Date</div>
                <div className={styles.metaVal}>{fmtDate(date)}</div>
              </div>

              <div className={styles.metaCell}>
                <div className={styles.cellLabel}>Dispatched through</div>
                <div className={styles.metaBold}>{dispatchedThrough || '—'}</div>
              </div>
              <div className={cx(styles.metaCell, styles.lastRight)}>
                <div className={styles.cellLabel}>Destination</div>
                <div className={styles.metaBold}>{destination || '—'}</div>
              </div>

              <div className={cx(styles.metaCell, styles.spanTwo, styles.lastRight, styles.termsCell)}>
                <div className={styles.cellLabel}>Terms of Delivery</div>
                {deliveryTerms && <div className={styles.termsNote}>{deliveryTerms}</div>}
                {weights && <div className={styles.termsNote}>{weights}</div>}
                <div className={styles.baleLine}>Bale No. : {baleNo || '—'}</div>
                <div className={styles.baleLine}>Pcs : {totalPieces}</div>
              </div>
            </div>
          </div>

          <div className={styles.itemsSection}>
            <div className={styles.itemsRow}>
              <div className={styles.th}>Sl No.</div>
              <div className={styles.th}>Description of Goods</div>
              <div className={styles.th}>HSN/SAC</div>
              <div className={cx(styles.th, styles.right)}>Quantity</div>
              <div className={cx(styles.th, styles.right)}>Rate</div>
              <div className={styles.th}>per</div>
              <div className={cx(styles.th, styles.right, styles.lastRight)}>Amount</div>
            </div>

            {lines.length === 0 ? (
              <div className={styles.itemsFiller}>
                <div className={styles.emptyRow}>No goods lines recorded on this delivery note yet.</div>
              </div>
            ) : (
              <>
                {lines.map((line) => (
                  <div key={`${line.slNo}-${line.desc}`} className={styles.itemsRow}>
                    <div className={styles.tdItem}>{line.slNo}</div>
                    <div className={cx(styles.tdItem, styles.bold)}>{line.desc}</div>
                    <div className={cx(styles.tdItem, styles.center)}>{line.hsn || '—'}</div>
                    <div className={cx(styles.tdItem, styles.bold, styles.right)}>{`${line.qty.toFixed(2)} ${line.unit ?? 'Mtrs'}`}</div>
                    <div className={cx(styles.tdItem, styles.right)}>{line.rate != null ? inr2(line.rate) : '—'}</div>
                    <div className={styles.tdItem}>{line.rate != null ? line.unit ?? 'Mtrs' : ''}</div>
                    <div className={cx(styles.tdItem, styles.bold, styles.right, styles.lastRight)}>{line.rate != null ? inr2(line.amount) : '—'}</div>
                  </div>
                ))}
                <div className={styles.itemsFiller} aria-hidden="true">
                  <div className={styles.fillerCell} />
                  <div className={styles.fillerCell} />
                  <div className={styles.fillerCell} />
                  <div className={styles.fillerCell} />
                  <div className={styles.fillerCell} />
                  <div className={styles.fillerCell} />
                  <div className={cx(styles.fillerCell, styles.lastRight)} />
                </div>
              </>
            )}

            <div className={styles.totalRow}>
              <div className={cx(styles.tdTotal, styles.totalCell)} />
              <div className={cx(styles.tdTotal, styles.totalCell, styles.right, styles.bold)}>Total</div>
              <div className={cx(styles.tdTotal, styles.totalCell)} />
              <div className={cx(styles.tdTotal, styles.totalCell, styles.right, styles.bold)}>{`${totalMetres.toFixed(2)} Mtrs`}</div>
              <div className={cx(styles.tdTotal, styles.totalCell)} />
              <div className={cx(styles.tdTotal, styles.totalCell)} />
              <div className={cx(styles.tdTotal, styles.totalCell, styles.right, styles.bold, styles.lastRight)}>
                {totalAmount > 0 ? `₹ ${inr2(totalAmount)}` : '—'}
              </div>
            </div>
          </div>

          <div className={styles.wordsRow}>
            <div className={styles.wordsLeft}>
              <div className={styles.cellLabel}>Amount Chargeable (in words)</div>
              <div className={styles.wordsVal}>{totalAmount > 0 ? amountInWords(totalAmount) : '—'}</div>
            </div>
            <div className={styles.eoe}>E &amp; O.E</div>
          </div>

          <div className={styles.remarksRow}>
            <div>
              <div className={styles.cellLabel}>Remarks:</div>
              <div className={styles.remarksVal}>{[isProforma ? 'PROFORMA' : '', remarks].filter(Boolean).join(' · ') || '—'}</div>
            </div>
            {pan && (
              <div className={styles.panLine}>
                <span>Company&apos;s PAN</span>
                <span className={styles.bold}>: {pan}</span>
              </div>
            )}
          </div>

          <div className={styles.signGrid}>
            <div className={styles.recdBox}>Recd. in Good Condition</div>
            <div className={styles.authBox}>
              <div className={styles.bold}>for {seller.name}</div>
              <div className={styles.authSig}>Authorised Signatory</div>
            </div>
          </div>
        </div>
        <div className={styles.footerNote}>This is a Computer Generated Document</div>
      </div>
    </div>
  );
}

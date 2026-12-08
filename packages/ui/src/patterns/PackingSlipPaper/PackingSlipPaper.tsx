'use client';

import {
  BALE_TYPES,
  fmtSlashDate,
  formatBaleDescription,
  MAX_QUALITIES,
  PACKING_TYPES,
  PAGE_QUALITIES,
  parseBaleDescription,
  SELLER,
  type Seller,
  SHIFTS,
  slipTotals,
  sortNosOf,
  sortTotals,
} from '@cz/domain';
import { type ReactNode, useState } from 'react';
import { cx } from '../../cx';
import { Icon } from '../../foundations/Icon/Icon';
import logo from '../../foundations/Logo/centuary-logo.jpg';
import styles from './PackingSlipPaper.module.css';

export interface PaperPiece {
  sortNo: string;
  metres: number | null;
}

export interface PaperQuality {
  sortNos: string[];
  quality: string;
  rate: number | null;
  pieces: PaperPiece[];
}

export interface PaperSlip {
  date: string;
  serialNo: string;
  shift: (typeof SHIFTS)[number];
  category: string;
  baleType: (typeof BALE_TYPES)[number];
  packingType: string;
  frGroup: string;
  collectorNo: string;
  exciseNo: string;
  contractNo: string;
  sampleLength: string;
  flags: string;
  fentsRags: string;
  description: string;
  nettWt: number | null;
  grossWt: number | null;
  qualities: PaperQuality[];
}

export interface PackingSlipPaperProps {
  readonly slip: PaperSlip;
  readonly onChange: (slip: PaperSlip) => void;
  // The order's qualities and agreed rates, filled in when a quality is typed or added.
  readonly orderQualities: readonly { readonly quality: string; readonly rate: number }[];
  readonly orderRef: string;
  readonly partyName?: string;
  readonly readOnly?: boolean;
  // The letterhead of the order's company.
  readonly seller?: Seller;
}

const EMPTY_PIECE: PaperPiece = { sortNo: '', metres: null };
const SLOTS = 20;
const metresOf = (q: PaperQuality) => Math.round(q.pieces.reduce((sum, p) => sum + (p.metres ?? 0), 0) * 100) / 100;
const piecesCountOf = (q: PaperQuality) => q.pieces.filter((p) => (p.metres ?? 0) > 0).length;
const toNumber = (v: string) => (v === '' ? null : Number(v));
const domainQualities = (qualities: PaperQuality[]) =>
  qualities.map((q) => ({ ...q, pieces: q.pieces.map((p) => ({ sortNo: p.sortNo, metres: p.metres ?? 0 })) }));

interface CellProps {
  readonly label: ReactNode;
  readonly calc?: boolean;
  readonly last?: boolean;
  readonly span?: number;
  readonly htmlFor?: string;
  readonly children: ReactNode;
}

function Cell({ label, calc, last, span, htmlFor, children }: Readonly<CellProps>) {
  return (
    <div
      className={cx(styles.cell, calc && styles.calc, last && styles.last)}
      style={span ? { gridColumn: `span ${span}` } : undefined}
    >
      {htmlFor ? (
        <label htmlFor={htmlFor} className={styles.label}>
          {label}
        </label>
      ) : (
        <div className={styles.label}>{label}</div>
      )}
      <div className={styles.value}>{children}</div>
    </div>
  );
}

interface PaperInputProps {
  readonly id?: string;
  readonly name?: string;
  readonly ariaLabel?: string;
  readonly value: string | number | null;
  readonly onChange: (value: string) => void;
  readonly type?: 'text' | 'number' | 'date';
  readonly bold?: boolean;
  readonly right?: boolean;
  readonly center?: boolean;
  readonly placeholder?: string;
  readonly readOnly?: boolean;
}

function PaperInput({
  id,
  name,
  ariaLabel,
  value,
  onChange,
  type = 'text',
  bold,
  right,
  center,
  placeholder,
  readOnly,
}: Readonly<PaperInputProps>) {
  return (
    <input
      id={id}
      name={name}
      aria-label={ariaLabel ?? (typeof placeholder === 'string' ? placeholder : undefined)}
      data-testid={id ?? name}
      className={cx(styles.input, bold && styles.bold, right && styles.right, center && styles.center)}
      type={type}
      value={value ?? ''}
      placeholder={placeholder}
      readOnly={readOnly}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

interface PaperSelectProps<T extends string> {
  readonly id?: string;
  readonly name?: string;
  readonly ariaLabel?: string;
  readonly value: T;
  readonly options: readonly T[];
  readonly onChange: (value: T) => void;
  readonly readOnly?: boolean;
}

function PaperSelect<T extends string>({
  id,
  name,
  ariaLabel,
  value,
  options,
  onChange,
  readOnly,
}: Readonly<PaperSelectProps<T>>) {
  return (
    <select
      id={id}
      name={name}
      aria-label={ariaLabel}
      data-testid={id ?? name}
      className={styles.select}
      value={value}
      disabled={readOnly}
      onChange={(event) => onChange(event.target.value as T)}
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}

const Calc = ({ children, center }: { readonly children: ReactNode; readonly center?: boolean }) => (
  <span className={cx(styles.calcValue, center && styles.calcCenter)}>{children}</span>
);

interface SortAddProps {
  readonly onAdd: (value: string) => void;
  readonly readOnly?: boolean;
}

// A sort number is added on Enter or when the box loses focus.
function SortAdd({ onAdd, readOnly }: Readonly<SortAddProps>) {
  const [value, setValue] = useState('');
  const commit = () => {
    if (value.trim()) onAdd(value.trim());
    setValue('');
  };
  return (
    <input
      className={styles.sortAdd}
      value={value}
      placeholder="+ sort"
      disabled={readOnly}
      onChange={(event) => setValue(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        commit();
      }}
    />
  );
}

// White packing-slip paper matching the mill's Tally Packing Slip layout while preserving every editable field.
export function PackingSlipPaper({
  slip,
  onChange,
  orderQualities,
  orderRef,
  partyName,
  readOnly,
  seller = SELLER,
}: Readonly<PackingSlipPaperProps>) {
  const [page, setPage] = useState(0);
  const t = slipTotals({ qualities: domainQualities(slip.qualities) });
  const pageCount = Math.max(1, Math.ceil(slip.qualities.length / PAGE_QUALITIES));
  const { baleNo, remarks } = parseBaleDescription(slip.description);

  const set = <K extends keyof PaperSlip>(key: K, value: PaperSlip[K]) => onChange({ ...slip, [key]: value });
  const setQuality = (qi: number, patch: Partial<PaperQuality>) =>
    set('qualities', slip.qualities.map((q, i) => (i === qi ? { ...q, ...patch } : q)));

  const setPiece = (qi: number, pi: number, patch: Partial<PaperPiece>) => {
    const q = slip.qualities[qi]!;
    const pieces = [...q.pieces];
    while (pieces.length <= pi) pieces.push(EMPTY_PIECE);
    const piece = { ...pieces[pi]!, ...patch };
    if (!piece.sortNo && q.sortNos.length && piece.metres !== null) piece.sortNo = q.sortNos[0]!;
    pieces[pi] = piece;
    setQuality(qi, { pieces });
  };
  const addSort = (qi: number, value: string) => {
    const q = slip.qualities[qi]!;
    if (!q.sortNos.includes(value)) setQuality(qi, { sortNos: [...q.sortNos, value] });
  };
  const removeSort = (qi: number, value: string) => {
    const q = slip.qualities[qi]!;
    setQuality(qi, {
      sortNos: q.sortNos.filter((s) => s !== value),
      pieces: q.pieces.map((p) => (p.sortNo === value ? { ...p, sortNo: '' } : p)),
    });
  };
  const pickQuality = (name: string) => {
    const hit = orderQualities.find((q) => q.quality.toLowerCase() === name.trim().toLowerCase());
    return hit ? { quality: hit.quality, rate: hit.rate } : { quality: name };
  };
  const addQuality = () => {
    if (slip.qualities.length >= MAX_QUALITIES) return;
    const used = new Set(slip.qualities.map((q) => q.quality));
    const hit = orderQualities.find((q) => !used.has(q.quality));
    const next = [...slip.qualities, { sortNos: [], quality: hit?.quality ?? '', rate: hit?.rate ?? null, pieces: [] }];
    set('qualities', next);
    setPage(Math.floor((next.length - 1) / PAGE_QUALITIES));
  };
  const removeQuality = (qi: number) => {
    const next = slip.qualities.filter((_, i) => i !== qi);
    set('qualities', next);
    setPage(Math.min(page, Math.max(0, Math.ceil(next.length / PAGE_QUALITIES) - 1)));
  };

  const renderQualityBand = (k: number) => {
    const qi = page * PAGE_QUALITIES + k;
    const q = slip.qualities[qi];
    if (!q) return null;
    const breakdown = sortTotals({
      sortNos: sortNosOf(q),
      pieces: q.pieces.map((p) => ({ sortNo: p.sortNo, metres: p.metres ?? 0 })),
    });
    const total = metresOf(q);
    const pcsCount = piecesCountOf(q);
    const colCount = Math.max(SLOTS, q.pieces.length);
    return (
      <div key={qi} className={styles.qualityBand}>
        <div className={styles.qualityHead}>
          <div className={styles.qualityTitleGroup}>
            <span className={styles.qHeadLabel}>Quality :</span>
            <span className={styles.qualityNameInput}>
              <PaperInput
                value={q.quality}
                placeholder="Product · shade"
                bold
                readOnly={readOnly}
                onChange={(v) => setQuality(qi, pickQuality(v))}
              />
            </span>
          </div>
          <div className={styles.qualityMetaGroup}>
            {(!readOnly || q.sortNos.length > 0) && (
              <span className={styles.sortInline}>
                <span className={styles.metaLabel}>Sort No.</span>
                {q.sortNos.map((s) => (
                  <span key={s} className={styles.chip}>
                    {s}
                    {!readOnly && (
                      <button
                        type="button"
                        className={styles.bare}
                        title={`Remove sort ${s}`}
                        onClick={() => removeSort(qi, s)}
                      >
                        <Icon name="X" size={10} />
                      </button>
                    )}
                  </span>
                ))}
                {!readOnly && <SortAdd onAdd={(value) => addSort(qi, value)} />}
              </span>
            )}
            <span className={styles.qTotals}>
              <span>Tot. Pcs : {pcsCount}</span>
              <span>Tot. Mtrs : {total.toFixed(2)}</span>
            </span>
            {breakdown.length > 1 && (
              <span className={styles.breakdown}>
                {breakdown.map((g) => `${g.sortNo || '—'} · ${g.metres} m`).join(' | ')}
              </span>
            )}
            {slip.qualities.length > 1 && !readOnly && (
              <button type="button" className={styles.bare} title="Remove quality" onClick={() => removeQuality(qi)}>
                <Icon name="X" size={13} />
              </button>
            )}
          </div>
        </div>
        <div
          className={styles.pieceStrip}
          style={{ gridTemplateColumns: `repeat(${colCount}, minmax(42px, 1fr))` }}
        >
          {Array.from({ length: colCount }, (_, pi) => (
            <div key={`no-${pi + 1}`} className={cx(styles.pieceHeadCell, pi === colCount - 1 && styles.lastCell)}>
              {pi + 1}
            </div>
          ))}
          {q.sortNos.length > 0 &&
            Array.from({ length: colCount }, (_, pi) => {
              const piece = q.pieces[pi] ?? EMPTY_PIECE;
              return (
                <div key={`sort-${pi + 1}`} className={cx(styles.pieceSortCell, pi === colCount - 1 && styles.lastCell)}>
                  <select
                    className={cx(styles.sortPick, piece.sortNo && styles.sortPicked)}
                    value={piece.sortNo}
                    disabled={readOnly}
                    title={`Piece ${pi + 1} sort number`}
                    onChange={(event) => setPiece(qi, pi, { sortNo: event.target.value })}
                  >
                    <option value="">sort</option>
                    {q.sortNos.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          {Array.from({ length: colCount }, (_, pi) => {
            const piece = q.pieces[pi] ?? EMPTY_PIECE;
            const formatted = piece.metres != null && piece.metres > 0 ? piece.metres.toFixed(2) : '';
            return (
              <div key={`val-${pi + 1}`} className={cx(styles.pieceValCell, pi === colCount - 1 && styles.lastCell)}>
                {readOnly ? (
                  <span className={styles.pieceValText}>{formatted}</span>
                ) : (
                  <PaperInput
                    type="number"
                    right
                    value={piece.metres}
                    ariaLabel={`Piece ${pi + 1} metres`}
                    onChange={(v) => setPiece(qi, pi, { metres: toNumber(v) })}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const firstShown = page * PAGE_QUALITIES + 1;
  const lastShown = Math.min(slip.qualities.length, page * PAGE_QUALITIES + PAGE_QUALITIES);

  const sellerOffice = (seller.office ?? '').trim();
  const sellerAddr = (seller.addr ?? '').trim();
  const sellerGstin = (seller.gstin ?? '').trim();
  const sellerPhone = (seller.phone ?? '').trim();
  const sellerOffMobile = (seller.offMobile ?? '').trim();

  return (
    <div className={styles.paper}>
      <div className={styles.wide}>
        <div className={styles.masthead}>
          <span className={styles.logo}>
            <img src={logo.src} alt="" />
          </span>
          <div className={styles.company}>
            <div className={styles.docTitle}>PACKING SLIP</div>
            <div className={styles.name}>{seller.name}</div>
            {(sellerOffice || sellerAddr) && (
              <div className={styles.line}>{[sellerOffice, sellerAddr].filter(Boolean).join(', ')}</div>
            )}
            {(sellerGstin || sellerPhone || sellerOffMobile) && (
              <div className={styles.line}>
                {[
                  sellerGstin ? `GSTIN/UIN: ${sellerGstin}` : '',
                  sellerPhone ? `Ph : ${sellerPhone}` : '',
                  sellerOffMobile ? `Off. Mob : ${sellerOffMobile}` : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            )}
          </div>
          <span className={styles.seal}>
            G.K.
            <br />
            JAIN
          </span>
        </div>

        <div className={styles.partyStrip}>
          <span>
            Party Name : <span className={styles.partyName}>{partyName || '—'}</span>
          </span>
          <span className={styles.pageControls}>
            <span className={styles.pageNoText}>
              Page No : {page + 1}
              {pageCount > 1 ? ` of ${pageCount}` : ''}
            </span>
            {Array.from({ length: pageCount }, (_, pi) => (
              <button
                key={pi + 1}
                type="button"
                className={cx(styles.pageTab, page === pi && styles.pageOn)}
                onClick={() => setPage(pi)}
              >
                {pi + 1}
              </button>
            ))}
            {!readOnly && slip.qualities.length < MAX_QUALITIES && slip.qualities.length >= pageCount * PAGE_QUALITIES && (
              <button type="button" className={styles.pageTab} onClick={addQuality}>
                + Page {pageCount + 1}
              </button>
            )}
          </span>
        </div>

        <div className={styles.metaFrame}>
          <div className={styles.row6}>
            <Cell label="Date" htmlFor={readOnly ? undefined : 'date'}>
              {readOnly ? (
                <Calc center>{fmtSlashDate(slip.date) || slip.date}</Calc>
              ) : (
                <PaperInput
                  id="date"
                  name="date"
                  ariaLabel="Date"
                  placeholder="Date"
                  type="date"
                  bold
                  center
                  value={slip.date}
                  onChange={(v) => set('date', v)}
                />
              )}
            </Cell>
            <Cell label="Serial No" htmlFor="serialNo">
              <PaperInput
                id="serialNo"
                name="serialNo"
                ariaLabel="Serial No"
                placeholder="Serial No"
                bold
                center
                value={slip.serialNo}
                readOnly={readOnly}
                onChange={(v) => set('serialNo', v)}
              />
            </Cell>
            <Cell label="Bale No." htmlFor="baleNo">
              <PaperInput
                id="baleNo"
                name="baleNo"
                ariaLabel="Bale No."
                placeholder="Bale No."
                bold
                center
                value={baleNo}
                readOnly={readOnly}
                onChange={(v) => set('description', formatBaleDescription(v, remarks))}
              />
            </Cell>
            <Cell label="Type Of Packing" htmlFor={readOnly ? undefined : 'packingType'}>
              {readOnly ? (
                <Calc center>{slip.packingType}</Calc>
              ) : (
                <PaperSelect
                  id="packingType"
                  name="packingType"
                  ariaLabel="Type Of Packing"
                  value={slip.packingType}
                  options={
                    PACKING_TYPES.includes(slip.packingType as (typeof PACKING_TYPES)[number]) || !slip.packingType
                      ? PACKING_TYPES
                      : [slip.packingType, ...PACKING_TYPES]
                  }
                  onChange={(v) => set('packingType', v)}
                />
              )}
            </Cell>
            <Cell label="Nett Wt. in Kg" htmlFor="nettWt">
              <PaperInput
                id="nettWt"
                name="nettWt"
                ariaLabel="Nett Wt. in Kg"
                placeholder="Nett Wt."
                type="number"
                right
                value={slip.nettWt}
                readOnly={readOnly}
                onChange={(v) => set('nettWt', toNumber(v))}
              />
            </Cell>
            <Cell label="Gross Wt. in Kg" htmlFor="grossWt" last>
              <PaperInput
                id="grossWt"
                name="grossWt"
                ariaLabel="Gross Wt. in Kg"
                placeholder="Gross Wt."
                type="number"
                right
                value={slip.grossWt}
                readOnly={readOnly}
                onChange={(v) => set('grossWt', toNumber(v))}
              />
            </Cell>
          </div>

          <div className={styles.row6}>
            <Cell label="Order No." calc>
              <Calc center>{slip.contractNo || orderRef}</Calc>
            </Cell>
            <Cell label="T. Pieces" calc>
              <Calc center>{t.pieces || ''}</Calc>
            </Cell>
            <Cell label="Total Length in Mtr." calc>
              <Calc center>{t.metres || ''}</Calc>
            </Cell>
            <Cell label="Remarks" htmlFor="description" span={3} last>
              <PaperInput
                id="description"
                name="description"
                ariaLabel="Remarks"
                placeholder="Remarks / Description"
                value={baleNo ? remarks : slip.description}
                readOnly={readOnly}
                onChange={(v) => set('description', baleNo ? formatBaleDescription(baleNo, v) : v)}
              />
            </Cell>
          </div>

          <div className={styles.qualitiesList}>
            {Array.from({ length: PAGE_QUALITIES }, (_, k) => renderQualityBand(k))}
            {!readOnly && slip.qualities.length < MAX_QUALITIES && (
              <div className={styles.addQualityRow}>
                <button type="button" className={styles.addQuality} onClick={addQuality}>
                  + Add quality {slip.qualities.length + 1}
                </button>
                <span className={styles.pageNote}>
                  Qualities {firstShown}–{lastShown} of {slip.qualities.length} · max {MAX_QUALITIES}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className={styles.totals}>
          <span className={styles.totalsLabel}>Total :</span>
          <span>
            T. Pieces <Calc>{t.pieces}</Calc>
          </span>
          <span>
            Total Length <Calc>{t.metres} m</Calc>
          </span>
          <span className={styles.grow} />
          <span className={styles.pageNote}>
            Qualities used {slip.qualities.length} of {MAX_QUALITIES} · {pageCount} page{pageCount === 1 ? '' : 's'}
          </span>
        </div>

        <div className={styles.forSeller}>For {seller.name}</div>
        <div className={styles.signatures}>
          <span>Prepared by</span>
          <span>Verified by</span>
          <span>Authorised Signature</span>
        </div>
        <div className={styles.computerNote}>This is a Computer Generated Document</div>
      </div>
    </div>
  );
}

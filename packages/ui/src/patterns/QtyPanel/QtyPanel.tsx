import { type ReactNode, useState } from 'react';
import { INR } from '@cz/domain';
import { Button } from '../../components/Button/Button';
import { Modal } from '../../components/Modal/Modal';
import { SegmentedControl } from '../../components/SegmentedControl/SegmentedControl';
import { Icon } from '../../foundations/Icon/Icon';
import { Stack } from '../../foundations/Stack/Stack';
import styles from './QtyPanel.module.css';

export interface QtyProduct {
  name: string;
  shortNo: string;
  price: number;
  units?: string;
}

export interface QtyValue {
  mode: 'meter' | 'tan';
  qty: number;
  tan: number | null;
  cutPiece: number | null;
  cutLen: number | null;
}

const metresFor = (tan: string, cut: string) => Math.round((Number(tan) || 0) * (Number(cut) || 0) * 100) / 100;

export interface QtyPanelProps {
  readonly product: QtyProduct;
  readonly initial?: Partial<Pick<QtyValue, 'qty' | 'tan' | 'cutPiece' | 'cutLen'>>;
  readonly onCancel?: () => void;
  readonly onConfirm: (value: QtyValue) => void;
  readonly ctaLabel?: string;
  readonly extras?: ReactNode;
}

const UNIT_LABELS: Record<string, { singular: string; plural: string }> = {
  Kgs: { singular: 'kg', plural: 'kg' },
  Pieces: { singular: 'pcs', plural: 'pieces' },
  Pairs: { singular: 'pair', plural: 'pairs' },
  Bundles: { singular: 'bdl', plural: 'bundles' },
  Meters: { singular: 'm', plural: 'metres' },
};

function getUnitLabels(units?: string) {
  return UNIT_LABELS[units ?? ''] ?? { singular: 'm', plural: 'metres' };
}

function initialCut(initial?: Partial<Pick<QtyValue, 'cutPiece' | 'cutLen'>>): string {
  if (initial?.cutPiece) return String(initial.cutPiece);
  if (initial?.cutLen) return String(initial.cutLen);
  return '';
}

function getQtyError(mode: QtyValue['mode'], meter: string, tan: string, cut: string, unitPlural: string): string {
  if (mode === 'meter') {
    return Number(meter) ? '' : `Enter the quantity in ${unitPlural}`;
  }
  return Number(tan) && Number(cut) ? '' : 'Enter both tan and cut piece';
}

interface MillInstructionProps {
  readonly cutNum: number;
  readonly unit: string;
  readonly mode: QtyValue['mode'];
  readonly meter: string;
  readonly derived: number;
  readonly whole: number;
  readonly remainder: number;
  readonly tan: string;
}

function MillInstruction({ cutNum, unit, mode, meter, derived, whole, remainder, tan }: Readonly<MillInstructionProps>) {
  return (
    <div className={styles.mill}>
      <span className={styles.millIcon}>
        <Icon name="Scissors" size={14} />
      </span>
      <div className={styles.millText}>
        <div className={styles.millTitle}>Instruction to the mill</div>
        <div className={styles.millBody}>
          {'Cut every piece to '}
          <b>
            {cutNum} {unit}
          </b>
          {'. Example — '}
          <span className={styles.mono}>
            {mode === 'meter' ? Number(meter) || 0 : derived} {unit}
          </span>
          {mode === 'meter' ? (
            <>
              {' becomes '}
              <b>
                {whole} × {cutNum} {unit}
              </b>
              {remainder > 0 && (
                <>
                  {' + one short piece of '}
                  <b>
                    {remainder} {unit}
                  </b>
                </>
              )}
              {'.'}
            </>
          ) : (
            <>
              {' is '}
              <b>
                {tan || 0} × {cutNum} {unit}
              </b>
              {'.'}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// Quantity is entered as total metres (with an optional cut) or as tan × cut piece; a blank cut means no cut instruction.
export function QtyPanel({ product, initial, onCancel, onConfirm, ctaLabel = 'Add to cart', extras }: Readonly<QtyPanelProps>) {
  const [mode, setMode] = useState<QtyValue['mode']>(initial?.tan ? 'tan' : 'meter');
  const [meter, setMeter] = useState(initial?.qty ? String(initial.qty) : '500');
  const [tan, setTan] = useState(initial?.tan ? String(initial.tan) : '4');
  const [cut, setCut] = useState(initialCut(initial));
  const { singular: unit, plural: unitPlural } = getUnitLabels(product.units);
  const derived = metresFor(tan, cut);
  const qty = mode === 'meter' ? Number(meter) || 0 : derived;
  const error = getQtyError(mode, meter, tan, cut, unitPlural);
  const cutNum = Number(cut) || 0;
  const whole = cutNum ? Math.floor((Number(meter) || 0) / cutNum) : 0;
  const remainder = cutNum ? Math.round(((Number(meter) || 0) - whole * cutNum) * 100) / 100 : 0;

  const confirm = () =>
    onConfirm({
      mode,
      qty,
      tan: mode === 'tan' ? Number(tan) : null,
      cutPiece: mode === 'tan' ? Number(cut) : null,
      cutLen: mode === 'meter' && cutNum ? cutNum : null,
    });

  return (
    <Stack gap={14}>
      <SegmentedControl
        value={mode}
        options={[
          { key: 'meter', label: 'By total quantity' },
          { key: 'tan', label: 'By tan × cut' },
        ]}
        onChange={(v) => setMode(v as QtyValue['mode'])}
      />
      {mode === 'meter' ? (
        <>
          <div className={styles.row}>
            <div className={styles.field}>
              <label htmlFor="qty-panel-meter" className={styles.label}>Total {unitPlural}</label>
              <input
                id="qty-panel-meter"
                type="number"
                min="1"
                className={styles.input}
                value={meter}
                onChange={(e) => setMeter(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="qty-panel-cut-meter" className={styles.label}>Cut length ({unit}) · optional</label>
              <input
                id="qty-panel-cut-meter"
                type="number"
                min="0"
                step="0.5"
                placeholder="No cut instruction"
                className={styles.input}
                value={cut}
                onChange={(e) => setCut(e.target.value)}
              />
            </div>
          </div>
          {cutNum > 0 && (
            <MillInstruction
              cutNum={cutNum}
              unit={unit}
              mode={mode}
              meter={meter}
              derived={derived}
              whole={whole}
              remainder={remainder}
              tan={tan}
            />
          )}
          {error && (
            <div className={styles.error}>
              <Icon name="AlertTriangle" size={12} />
              {error}
            </div>
          )}
        </>
      ) : (
        <>
          <div className={styles.row}>
            <div className={styles.field}>
              <label htmlFor="qty-panel-tan" className={styles.label}>Tan (pieces)</label>
              <input
                id="qty-panel-tan"
                type="number"
                min="1"
                className={styles.input}
                value={tan}
                onChange={(e) => setTan(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="qty-panel-cut-tan" className={styles.label}>Cut piece ({unit})</label>
              <input
                id="qty-panel-cut-tan"
                type="number"
                min="1"
                step="0.5"
                className={styles.input}
                value={cut}
                onChange={(e) => setCut(e.target.value)}
              />
            </div>
          </div>
          <div className={styles.derived}>
            <span>Derived quantity</span>
            <span className={styles.derivedVal}>
              <b>{derived}</b> {unit}
            </span>
          </div>
          <MillInstruction
            cutNum={cutNum}
            unit={unit}
            mode={mode}
            meter={meter}
            derived={derived}
            whole={whole}
            remainder={remainder}
            tan={tan}
          />
          {error && (
            <div className={styles.error}>
              <Icon name="AlertTriangle" size={12} />
              {error}
            </div>
          )}
        </>
      )}
      {extras}
      <div className={styles.line}>
        <span className={styles.lineLabel}>Line value (before GST)</span>
        <span className={styles.lineValue}>{INR(qty * product.price)}</span>
      </div>
      <div className={styles.actions}>
        {onCancel && (
          <Button variant="ghost" full onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button icon="ShoppingCart" full disabled={Boolean(error)} onClick={confirm}>
          {ctaLabel}
        </Button>
      </div>
    </Stack>
  );
}

export interface QtyDialogProps extends Omit<QtyPanelProps, 'onCancel' | 'extras'> {
  readonly onClose: () => void;
  readonly title?: string;
}

export function QtyDialog({ product, onClose, title = 'Order quantity', ...panel }: Readonly<QtyDialogProps>) {
  const { singular: unit } = getUnitLabels(product.units);
  return (
    <Modal title={title} icon="Ruler" width={430} sheet onClose={onClose}>
      <div className={styles.intro}>
        {product.name} · <b>{INR(product.price)}</b>/{unit} · {product.shortNo}
      </div>
      <QtyPanel product={product} onCancel={onClose} {...panel} />
    </Modal>
  );
}

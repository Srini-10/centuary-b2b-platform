'use client';

import type { OrderProduct } from '@cz/contracts';
import { INR, metresFor, unitAbbr } from '@cz/domain';
import {
  Button,
  Field,
  Icon,
  Inline,
  InstructionStrip,
  Overline,
  QualityGrid,
  SearchSelect,
  SegmentedControl,
  Select,
  Stack,
  TextInput,
} from '@cz/ui';
import { useState } from 'react';

// 30 is the smallest cut the office accepts, so the field will not hold a lower value.
export const MIN_CUT = 30;

export interface QualityPickEntry {
  product: OrderProduct;
  qty: number;
  mode: 'tan' | 'meter';
  tan: number | null;
  cutPiece: number | null;
  cutLen: number | null;
}

export interface QualityPickerProps {
  readonly products: readonly OrderProduct[];
  readonly categories: readonly { id: string; name: string }[];
  readonly heading?: string;
  readonly onAdd: (entry: QualityPickEntry) => void;
}

function MillInstruction(props: Readonly<{
  qtyMode: 'tan' | 'meter';
  tan: number;
  cutPieceNum: number;
  tanCutQty: number;
  cutLenNum: number;
  meterQty: number;
  whole: number;
  remainder: number;
  unit: string;
}>) {
  const { qtyMode, tan, cutPieceNum, tanCutQty, cutLenNum, meterQty, whole, remainder, unit } = props;
  if (qtyMode === 'tan') {
    if (tan <= 0) {
      return 'No tan entered — enter both tan and cut piece to compute the metres.';
    }
    return (
      <Inline gap={6} align="center">
        <Icon name="Scissors" size={13} />
        <span>
          Instruction to the mill — Cut every piece to <b>{cutPieceNum} {unit}</b>. Example —{' '}
          <code>{tanCutQty} {unit}</code> is <b>{tan} × {cutPieceNum}</b>.
        </span>
      </Inline>
    );
  }
  if (cutLenNum > 0 && meterQty > 0) {
    return (
      <Inline gap={6} align="center">
        <Icon name="Scissors" size={13} />
        <span>
          Instruction to the mill — Cut every piece to <b>{cutLenNum} {unit}</b>. Example —{' '}
          <code>{meterQty} {unit}</code> becomes <b>{whole} × {cutLenNum} {unit}</b>
          {remainder > 0 && (
            <>
              {' + one short piece of '}
              <b>{remainder} {unit}</b>
            </>
          )}
          .
        </span>
      </Inline>
    );
  }
  if (meterQty > 0) {
    return 'No cut specified — the order carries no cut instruction to the mill.';
  }
  return `Enter the quantity in ${unit}.`;
}

// Shared fabric + Tan/Metre quality composer used by both PlaceOrderDialog and EditLinesDialog.
export function QualityPicker({ products, categories, heading = 'QUALITIES', onAdd }: Readonly<QualityPickerProps>) {
  const [qtyMode, setQtyMode] = useState<'tan' | 'meter'>('tan');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [draftProductId, setDraftProductId] = useState('');
  const [draftTan, setDraftTan] = useState('');
  const [draftCutPiece, setDraftCutPiece] = useState(String(MIN_CUT));
  const [draftMeter, setDraftMeter] = useState('');
  const [draftCutLen, setDraftCutLen] = useState(String(MIN_CUT));

  const filteredProducts = selectedCategoryId ? products.filter((p) => p.categoryId === selectedCategoryId) : products;
  const productOptions = filteredProducts.map((p) => ({
    value: p.id,
    label: p.name,
    sub: p.shortNo,
    right: `${INR(p.price)}/${unitAbbr(p.unit)}`,
  }));
  const product = products.find((p) => p.id === draftProductId) ?? null;
  const unit = product ? unitAbbr(product.unit) : 'm';

  const tan = Number(draftTan) || 0;
  const cutPieceNum = Math.max(MIN_CUT, Number(draftCutPiece) || 0);
  const tanCutQty = metresFor(cutPieceNum, draftTan);

  const meterQty = Number(draftMeter) || 0;
  const cutLenNum = Number(draftCutLen) || 0;
  const whole = cutLenNum > 0 ? Math.floor(meterQty / cutLenNum) : 0;
  const remainder = cutLenNum > 0 ? Math.round((meterQty - whole * cutLenNum) * 100) / 100 : 0;

  const canAdd = Boolean(product) && (qtyMode === 'tan' ? tan > 0 && cutPieceNum >= MIN_CUT : meterQty > 0);

  const handleAdd = () => {
    if (!product || !canAdd) return;
    if (qtyMode === 'tan') {
      onAdd({
        product,
        qty: tanCutQty,
        mode: 'tan',
        tan,
        cutPiece: cutPieceNum,
        cutLen: null,
      });
      setDraftTan('');
    } else {
      onAdd({
        product,
        qty: meterQty,
        mode: 'meter',
        tan: null,
        cutPiece: null,
        cutLen: cutLenNum > 0 ? cutLenNum : null,
      });
      setDraftMeter('');
    }
  };

  return (
    <Stack gap={9}>
      <Inline justify="between" align="center">
        <Overline>{heading}</Overline>
        <Inline gap={8} align="center">
          <SegmentedControl
            label="Quantity mode"
            value={qtyMode}
            onChange={(v) => setQtyMode(v as 'tan' | 'meter')}
            options={[
              { key: 'tan', label: 'Tan × cut piece' },
              { key: 'meter', label: 'Total metres' },
            ]}
          />
          {categories.length > 0 && (
            <Select
              width={150}
              value={selectedCategoryId}
              onChange={setSelectedCategoryId}
              placeholder="All categories"
              options={[{ value: '', label: 'All categories' }, ...categories.map((cat) => ({ value: cat.id, label: cat.name }))]}
            />
          )}
        </Inline>
      </Inline>
      {qtyMode === 'tan' ? (
        <QualityGrid>
          <Field label="Fabric" hint="Type to search">
            <SearchSelect
              value={draftProductId}
              onChange={setDraftProductId}
              placeholder="Type to search fabric"
              options={productOptions}
            />
          </Field>
          <Field label="Tan" hint="Number of tans">
            <TextInput type="number" min={1} value={draftTan} onChange={setDraftTan} placeholder="e.g. 10" />
          </Field>
          <Field label={`Cut piece (${unit})`} hint={`Minimum ${MIN_CUT}`}>
            <TextInput
              type="number"
              min={MIN_CUT}
              value={draftCutPiece}
              onChange={setDraftCutPiece}
              onBlur={() => setDraftCutPiece(String(cutPieceNum))}
              placeholder={String(MIN_CUT)}
            />
          </Field>
        </QualityGrid>
      ) : (
        <QualityGrid>
          <Field label="Fabric" hint="Type to search">
            <SearchSelect
              value={draftProductId}
              onChange={setDraftProductId}
              placeholder="Type to search fabric"
              options={productOptions}
            />
          </Field>
          <Field label={`Quantity (${unit})`} hint="Sold in meters">
            <TextInput type="number" min={1} value={draftMeter} onChange={setDraftMeter} placeholder="e.g. 500" />
          </Field>
          <Field label={`Cut (${unit})`} hint={`Optional (min ${MIN_CUT})`}>
            <TextInput type="number" min={MIN_CUT} value={draftCutLen} onChange={setDraftCutLen} placeholder={`e.g. ${MIN_CUT}`} />
          </Field>
        </QualityGrid>
      )}
      <InstructionStrip
        action={
          <Button size="sm" variant="outline" icon="Plus" disabled={!canAdd} onClick={handleAdd}>
            Add quality
          </Button>
        }
      >
        <MillInstruction
          qtyMode={qtyMode}
          tan={tan}
          cutPieceNum={cutPieceNum}
          tanCutQty={tanCutQty}
          cutLenNum={cutLenNum}
          meterQty={meterQty}
          whole={whole}
          remainder={remainder}
          unit={unit}
        />
      </InstructionStrip>
    </Stack>
  );
}

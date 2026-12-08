'use client';

import { type OrderDetail, type OrderLinesInput, orderLinesInputSchema } from '@cz/contracts';
import { DEFAULT_CUT_LENGTH, INR, metresFor, type PayMode, unitAbbr, variantText } from '@cz/domain';
import { Button, Field, Figure, Grid, IconButton, Inline, Modal, Overline, Panel, RuledSection, Select, Stack, Text, TextInput } from '@cz/ui';
import { useForm } from '@/lib/form';
import { QualityPicker, type QualityPickEntry } from './QualityPicker';
import { usePlaceOptions } from './queries';

type EditableLine = {
  key: string;
  id?: string;
  productId?: string;
  name: string;
  variant: string;
  unit: OrderDetail['lines'][number]['unit'];
  qty: string;
  price: string;
  tan?: number | null;
  cutPiece?: number | null;
  cutLen?: number | null;
  lineStatus?: 'approved' | 'rejected';
};

type Values = { lines: EditableLine[]; cutLength: string; payMode: PayMode; cgst: string; sgst: string; igst: string };

export interface EditLinesDialogProps {
  order: OrderDetail;
  onClose: () => void;
  onSave: (input: OrderLinesInput) => Promise<unknown>;
}

// Quantities, rates, and items stay editable while the order is live; a blank cut length clears the instruction.
export function EditLinesDialog({ order, onClose, onSave }: Readonly<EditLinesDialogProps>) {
  const options = usePlaceOptions();
  const form = useForm<Values, OrderLinesInput>(
    {
      lines: order.lines.map((line) => ({
        key: line.id,
        id: line.id,
        name: line.name,
        variant: variantText(line),
        unit: line.unit,
        qty: String(line.qty),
        price: String(line.price),
        tan: line.tan,
        cutPiece: line.cutPiece,
        cutLen: line.cutLen,
        lineStatus: line.lineStatus,
      })),
      cutLength: order.cutLength ? String(order.cutLength) : '',
      payMode: order.payMode,
      cgst: order.totals.cgst ? String(order.totals.cgst) : '',
      sgst: order.totals.sgst ? String(order.totals.sgst) : '',
      igst: order.totals.igst ? String(order.totals.igst) : '',
    },
    orderLinesInputSchema,
    (values) => ({
      version: order.version,
      lines: values.lines.map((line) => {
        const qty = Number(line.qty) || 0;
        const tanValid = Boolean(line.tan && line.cutPiece && Math.abs(metresFor(line.tan, line.cutPiece) - qty) < 0.01);
        let cutFields: { tan?: number | null; cutPiece?: number | null; cutLen?: number | null };
        if (line.id) {
          cutFields = tanValid ? {} : { tan: null, cutPiece: null };
        } else {
          cutFields = {
            tan: tanValid ? line.tan : null,
            cutPiece: tanValid ? line.cutPiece : null,
            cutLen: line.cutLen ?? null,
          };
        }
        return {
          ...(line.id ? { id: line.id } : {}),
          ...(line.productId ? { productId: line.productId } : {}),
          qty,
          price: Number(line.price) || 0,
          ...cutFields,
        };
      }),
      cutLength: Number(values.cutLength) > 0 ? Number(values.cutLength) : null,
      payMode: values.payMode,
      tax: {
        cgst: Number(values.cgst) || 0,
        sgst: Number(values.sgst) || 0,
        igst: Number(values.igst) || 0,
      },
    }),
  );
  const { values, errors } = form;
  const setLine = (key: string, field: 'qty' | 'price', value: string) =>
    form.set(
      'lines',
      values.lines.map((line) => (line.key === key ? { ...line, [field]: value } : line)),
    );
  const removeLine = (key: string) => {
    if (values.lines.length <= 1) return;
    form.set(
      'lines',
      values.lines.filter((line) => line.key !== key),
    );
  };
  const addLine = (entry: QualityPickEntry) => {
    form.set('lines', [
      ...values.lines,
      {
        key: crypto.randomUUID(),
        productId: entry.product.id,
        name: entry.product.name,
        variant: '',
        unit: entry.product.unit,
        qty: String(entry.qty),
        price: String(entry.product.price),
        tan: entry.tan,
        cutPiece: entry.cutPiece,
        cutLen: entry.cutLen,
      },
    ]);
  };
  const goodsSubtotal = Math.round(
    values.lines.reduce((sum, l) => sum + (Number(l.qty) || 0) * (Number(l.price) || 0), 0) * 100,
  ) / 100;

  return (
    <Modal
      title={`Edit ${order.ref}`}
      icon="Pencil"
      width={680}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button busy={form.busy} icon="Check" disabled={form.busy || values.lines.length === 0} onClick={() => form.submit(onSave)}>
            Save changes
          </Button>
        </>
      }
    >
      <Stack gap={12}>
        <Text size={11.5} tone="mid" leading="relaxed" block>
          Quantities, rates, and items can be added, removed, or corrected while the order is live. If an invoice already
          exists it is restated from the packing slip automatically.
        </Text>
        <Stack gap={8}>
          <Inline justify="between" align="center">
            <Overline>{`ITEM LIST (${values.lines.length})`}</Overline>
            <Figure size={12.5} weight="bold">{`Goods total ${INR(goodsSubtotal)}`}</Figure>
          </Inline>
          {values.lines.map((line, i) => {
            const qty = Number(line.qty) || 0;
            const tanValid = Boolean(line.tan && line.cutPiece && Math.abs(metresFor(line.tan, line.cutPiece) - qty) < 0.01);
            let cutHint = '';
            if (tanValid) {
              cutHint = ` · ${line.tan} tan × ${line.cutPiece} cut`;
            } else if (line.cutLen) {
              cutHint = ` · cut ${line.cutLen} m`;
            }
            return (
              <Panel key={line.key}>
                <Stack gap={8}>
                  <Inline justify="between" align="center" gap={8}>
                    <Text size={12.5} weight="semi">
                      {line.name}
                      {line.variant && (
                        <Text size={12.5} tone="soft">
                          {` · ${line.variant}`}
                        </Text>
                      )}
                      {cutHint && (
                        <Text size={11.5} tone="soft">
                          {cutHint}
                        </Text>
                      )}
                      {line.lineStatus === 'rejected' && (
                        <Text size={11.5} tone="soft">
                          {' · Rejected'}
                        </Text>
                      )}
                    </Text>
                    {values.lines.length > 1 && (
                      <IconButton
                        name="Trash2"
                        tone="danger"
                        title="Remove"
                        onClick={() => removeLine(line.key)}
                      />
                    )}
                  </Inline>
                  <Grid columns={3} gap={10}>
                    <Field label={`Quantity (${unitAbbr(line.unit)})`} error={errors[`lines.${i}.qty`]}>
                      <TextInput
                        type="number"
                        value={line.qty}
                        onChange={(value) => setLine(line.key, 'qty', value)}
                      />
                    </Field>
                    <Field label="Rate (₹)" error={errors[`lines.${i}.price`]}>
                      <TextInput
                        type="number"
                        value={line.price}
                        onChange={(value) => setLine(line.key, 'price', value)}
                      />
                    </Field>
                    <Field label="Line value">
                      <Figure weight="bold" control>
                        {INR(qty * (Number(line.price) || 0))}
                      </Figure>
                    </Field>
                  </Grid>
                </Stack>
              </Panel>
            );
          })}
        </Stack>
        <RuledSection flush>
          <QualityPicker
            heading="ADD QUALITY"
            products={options.data?.products ?? []}
            categories={options.data?.categories ?? []}
            onAdd={addLine}
          />
        </RuledSection>
        <Grid columns={2} gap={10}>
          <Field
            label="Cut length (m)"
            hint="Optional — blank means no cut instruction"
            error={errors.cutLength ?? errors.lines ?? errors.form}
          >
            <TextInput
              type="number"
              value={values.cutLength}
              onChange={(value) => form.set('cutLength', value)}
              placeholder={`e.g. ${DEFAULT_CUT_LENGTH}`}
            />
          </Field>
          <Field
            label="Payment mode"
            hint={
              order.status === 'Proforma Invoice' || order.status === 'Payment Confirmed' || Boolean(order.advance)
                ? 'Locked once Proforma Invoice or advance is recorded'
                : 'Convert between Normal and Proforma advance'
            }
            error={errors.payMode}
          >
            <Select
              value={values.payMode}
              onChange={(value) => form.set('payMode', value as PayMode)}
              disabled={order.status === 'Proforma Invoice' || order.status === 'Payment Confirmed' || Boolean(order.advance)}
              options={[
                { value: 'Normal', label: 'Normal payment' },
                { value: 'Proforma', label: 'Proforma (advance)' },
              ]}
            />
          </Field>
        </Grid>
        <Text size={11.5} tone="mid" leading="relaxed" block>
          The order is booked at the value of its goods. Enter tax only when this order must carry it — the amounts go to
          Tally as the Sales Order&rsquo;s own CGST/SGST/IGST lines.
        </Text>
        <Grid columns={3} gap={10}>
          <Field label="CGST (₹)">
            <TextInput type="number" value={values.cgst} onChange={(value) => form.set('cgst', value)} placeholder="0" />
          </Field>
          <Field label="SGST (₹)">
            <TextInput type="number" value={values.sgst} onChange={(value) => form.set('sgst', value)} placeholder="0" />
          </Field>
          <Field label="IGST (₹)">
            <TextInput type="number" value={values.igst} onChange={(value) => form.set('igst', value)} placeholder="0" />
          </Field>
        </Grid>
      </Stack>
    </Modal>
  );
}

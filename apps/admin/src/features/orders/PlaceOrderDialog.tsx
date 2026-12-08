'use client';

import { type DeliveryMode, evaluateOffers, INR, orderValue, type PayMode, unitAbbr } from '@cz/domain';
import {
  Button,
  Callout,
  Field,
  Figure,
  FormGrid,
  IconButton,
  Inline,
  ListRow,
  Modal,
  RuledSection,
  SearchSelect,
  SegmentedControl,
  Select,
  Spacer,
  Stack,
  Text,
  TextArea,
  TextInput,
  TotalsBlock,
  useToast,
} from '@cz/ui';
import { useState } from 'react';
import { useSession } from '@/lib/session-context';
import { partyDefaults } from './party-defaults';
import { MIN_CUT, QualityPicker, type QualityPickEntry } from './QualityPicker';
import { usePlaceOptions, usePlaceOrder } from './queries';
import { computeTransportState } from './transport';

// Orders no longer ask for colour, size or GSM: a quality is the fabric, its cut and its tan.
type Line = QualityPickEntry & { productId: string };

function formatLineSub(line: Line, lUnit: string): string {
  const rate = `${INR(line.product.price)}/${lUnit}`;
  if (line.mode === 'tan') {
    return `${line.tan} tan × ${line.cutPiece} cut = ${line.qty} ${lUnit} · ${rate}`;
  }
  if (line.cutLen) {
    return `${line.qty} ${lUnit} (cut ${line.cutLen} m) · ${rate}`;
  }
  return `${line.qty} ${lUnit} · ${rate}`;
}

export interface PlaceOrderDialogProps {
  onClose: () => void;
}

// A salesperson on tour raises the order for a party: salesperson first, then the party and an optional agent, then qualities by tan × cut or total metres.
export function PlaceOrderDialog({ onClose }: Readonly<PlaceOrderDialogProps>) {
  const toast = useToast();
  const { can } = useSession();
  const options = usePlaceOptions();
  const place = usePlaceOrder();
  const [key] = useState(() => crypto.randomUUID());
  const [salespersonId, setSalespersonId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [lines, setLines] = useState<Line[]>([]);
  const [payMode, setPayMode] = useState<PayMode>('Normal');
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>('Ready Delivery');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [transport, setTransport] = useState<string | null>(null);
  const [transportMode, setTransportMode] = useState<'preset' | 'custom'>('preset');
  const [deliveryPlace, setDeliveryPlace] = useState('');
  const [remarks, setRemarks] = useState('');
  const data = options.data;
  const picked = data?.customers.find((c) => c.id === customerId);
  const knownTransports = data?.transports ?? [];
  const { partyTransport, isPartyTransportInList, transportOptions, chosenTransport } = computeTransportState(
    picked,
    knownTransports,
    transport,
  );
  const allProducts = data?.products ?? [];
  const cutFallback = (l: Line) => (l.mode === 'tan' ? (l.cutPiece ?? MIN_CUT) : (l.cutLen ?? l.qty));

  const scheduled = deliveryMode === 'Scheduled Delivery';
  const blocked = !salespersonId || !customerId || !lines.length || (scheduled && !deliveryDate) || place.isPending;
  const priced = lines.map((line) => ({ qty: line.qty, price: line.product.price, gstRate: line.product.gstRate }));
  const evaluatedOffers = evaluateOffers(
    (data?.offers ?? []).map((o) => ({ ...o, active: true })),
    orderValue(priced).subtotal,
    payMode,
  );
  const totals = orderValue(priced, evaluatedOffers.proformaPct, {}, {
    discountPct: evaluatedOffers.discountPct,
    applied: evaluatedOffers.applied,
  });

  const pickCustomer = (id: string) => {
    setCustomerId(id);
    const c = data?.customers.find((cust) => cust.id === id);
    setAgentId(c?.agentId ?? '');
    if (!c) return;
    const defaults = partyDefaults(c);
    setDeliveryPlace(defaults.deliveryPlace);
    setTransport(defaults.transport);
    setTransportMode('preset');
  };
  const addLine = (entry: QualityPickEntry) => {
    setLines([...lines, { ...entry, productId: entry.product.id }]);
  };
  const submit = () =>
    place.mutate(
      {
        key,
        input: {
          salespersonId,
          customerId,
          agentId: agentId || null,
          lines: lines.map((l) => ({
            productId: l.productId,
            qty: l.qty,
            tan: l.tan,
            cutPiece: l.cutPiece,
            cutLen: l.cutLen,
            cut: cutFallback(l),
          })),
          payMode,
          deliveryMode,
          deliveryDate: scheduled ? deliveryDate : null,
          transport: chosenTransport.trim() || "Customer's own transporter",
          deliveryPlace,
          remarks,
        },
      },
      {
        onSuccess: (placed) => {
          onClose();
          toast(`${placed.ref} raised — awaiting admin approval`, 'ok');
        },
        onError: (error) => toast(error.message, 'err'),
      },
    );

  return (
    <Modal
      title="Place order for a party"
      icon="ClipboardList"
      width={660}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Spacer />
          <Button icon="Send" disabled={blocked || !can('placeOrder')} onClick={submit}>
            Submit for approval
          </Button>
        </>
      }
    >
      <Stack gap={13}>
        <FormGrid>
          <Field label="Salesperson" required hint="Who is raising this order">
            <SearchSelect
              value={salespersonId}
              onChange={setSalespersonId}
              placeholder="Type to search salesperson"
              emptyText="No matching salesperson"
              options={(data?.salespersons ?? []).map((s) => ({ value: s.id, label: s.name }))}
            />
          </Field>
          <Field label="Party" required hint={salespersonId ? 'Whose order this is' : 'Choose the salesperson first'}>
            <SearchSelect
              value={customerId}
              onChange={pickCustomer}
              placeholder="Type to search party"
              emptyText="No matching party"
              disabled={!salespersonId}
              options={(data?.customers ?? []).map((c) => ({ value: c.id, label: c.business, sub: c.city || undefined }))}
            />
          </Field>
          <Field label="Agent" hint="Optional — leave blank for a direct party">
            <SearchSelect
              value={agentId}
              onChange={setAgentId}
              placeholder="Type to search agent"
              emptyText="No matching agent"
              disabled={!customerId}
              options={[
                { value: '', label: 'Direct — no agent' },
                ...(picked?.agentId
                  ? (data?.agents ?? []).filter((a) => a.id === picked.agentId)
                  : []
                ).map((a) => ({ value: a.id, label: a.name, sub: a.territory || undefined })),
              ]}
            />
          </Field>
        </FormGrid>
        <RuledSection flush>
          <Stack gap={9}>
            <QualityPicker
              products={allProducts}
              categories={data?.categories ?? []}
              onAdd={addLine}
            />
            <div>
              {lines.length === 0 ? (
                <Text size={11.5} tone="faint">
                  No qualities added yet.
                </Text>
              ) : (
                lines.map((line, i) => {
                  const lUnit = unitAbbr(line.product.unit);
                  const sub = formatLineSub(line, lUnit);
                  return (
                    <ListRow
                      key={`${line.productId}-${i}`}
                      icon="Package"
                      title={line.product.name}
                      sub={sub}
                      right={
                        <Inline gap={8} nowrap>
                          <Figure size={12.5} weight="bold">
                            {INR(line.qty * line.product.price)}
                          </Figure>
                          <IconButton
                            name="Trash2"
                            tone="danger"
                            title="Remove"
                            onClick={() => setLines(lines.filter((_, j) => j !== i))}
                          />
                        </Inline>
                      }
                    />
                  );
                })
              )}
            </div>
          </Stack>
        </RuledSection>
        <RuledSection flush>
          <FormGrid>
            <Field label="Payment mode">
              <SegmentedControl
                label="Payment mode"
                value={payMode}
                onChange={setPayMode}
                options={[
                  { key: 'Normal', label: 'Normal' },
                  { key: 'Proforma', label: 'Proforma (advance)' },
                ]}
              />
            </Field>
            <Field label="Delivery">
              <SegmentedControl
                label="Delivery"
                value={deliveryMode}
                onChange={setDeliveryMode}
                options={[
                  { key: 'Ready Delivery', label: 'Ready' },
                  { key: 'Scheduled Delivery', label: 'Scheduled' },
                ]}
              />
            </Field>
            {evaluatedOffers.applied.length > 0 && (
              <Callout icon="BadgeCheck" tone="success">
                {evaluatedOffers.applied.map((o) => `${o.label} (${o.pct}%)`).join(' · ')} applies.
              </Callout>
            )}
            {scheduled && (
              <Field label="Dispatch date" required>
                <TextInput type="date" value={deliveryDate} onChange={setDeliveryDate} />
              </Field>
            )}
            <Field label="Transport">
              {partyTransport && !isPartyTransportInList && (
                <Callout icon="AlertTriangle" tone="pending">
                  Party&apos;s Tally transport &ldquo;{partyTransport}&rdquo; is not in the standard transporter list. Verify or select an option below.
                </Callout>
              )}
              {transportMode === 'preset' ? (
                <Select
                  value={chosenTransport}
                  onChange={(val) => {
                    if (val === '__custom__') {
                      setTransportMode('custom');
                      setTransport('');
                    } else {
                      setTransport(val);
                    }
                  }}
                  placeholder="Choose transport"
                  options={[
                    ...transportOptions.map((t) => ({ value: t, label: t })),
                    { value: '__custom__', label: 'Other (Type custom transporter)...' },
                  ]}
                />
              ) : (
                <Stack gap={4}>
                  <TextInput
                    value={transport ?? ''}
                    onChange={setTransport}
                    placeholder="Type transporter name"
                    autoFocus
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setTransportMode('preset');
                      setTransport(null);
                    }}
                  >
                    ← Back to known transporters
                  </Button>
                </Stack>
              )}
            </Field>
            <Field label="Delivery place">
              <TextInput
                value={deliveryPlace}
                onChange={setDeliveryPlace}
                placeholder="e.g. Godown, 12 Mill Road, Salem"
              />
            </Field>
          </FormGrid>
        </RuledSection>
        <Field label="Remarks for the mill">
          <TextArea
            value={remarks}
            onChange={setRemarks}
            rows={2}
            placeholder="e.g. Visited party in Nagpur — dispatch with the Salem lot"
          />
        </Field>
        {/* An order is placed at the value of its goods; tax is typed later, on the order. */}
        {lines.length > 0 && <TotalsBlock totals={totals} hideTax />}
      </Stack>
    </Modal>
  );
}

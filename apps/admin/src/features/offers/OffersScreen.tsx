'use client';

import type { Offer, ReminderSettings } from '@cz/contracts';
import { INR } from '@cz/domain';
import {
  Badge,
  Button,
  Card,
  type DataColumn,
  DataTable,
  EmptyState,
  Field,
  IconButton,
  Inline,
  ListRow,
  ReminderPill,
  RowActions,
  RuledSection,
  SearchBar,
  SectionTitle,
  Spacer,
  Split,
  Stack,
  Text,
  TextInput,
  Toggle,
  TogglePanel,
  useConfirm,
  useToast,
  SkeletonCard,
  SkeletonTable,
} from '@cz/ui';
import { useState } from 'react';
import { LoadState } from '../shell/LoadState';
import { OfferDialog } from './OfferDialog';
import { useDeleteOffer, useOfferActive, useOffers, useReminderSettings, useSaveOffer, useSaveReminders } from './queries';

const renderOfferLabelCell = (o: Offer) => (
  <Stack gap={0}>
    <Text weight="semi">{o.label}</Text>
    <Text size={10.5} tone="soft">
      {o.note || '—'}
    </Text>
  </Stack>
);
const OFFER_TYPE_LABELS: Record<Offer['type'], string> = {
  proforma: 'Proforma',
  volume: 'Volume',
  general: 'General',
};

const renderOfferTypeCell = (o: Offer) => <Badge tone="info">{OFFER_TYPE_LABELS[o.type] ?? 'Proforma'}</Badge>;
const renderMinOrderCell = (o: Offer) => INR(o.minAmount);
const renderDiscountCell = (o: Offer) => <Badge tone="ok">{`${o.pct}% off`}</Badge>;

interface OfferActiveToggleProps {
  offer: Offer;
  onToggle: (active: boolean) => void;
}
function OfferActiveToggle({ offer: o, onToggle }: Readonly<OfferActiveToggleProps>) {
  return <Toggle on={o.active} label={`${o.label} active`} onChange={onToggle} />;
}

interface OfferActionsProps {
  onEdit: () => void;
  onDelete: () => void;
}
function OfferActions({ onEdit, onDelete }: Readonly<OfferActionsProps>) {
  return (
    <RowActions>
      <IconButton name="Pencil" title="Edit offer" onClick={onEdit} />
      <IconButton name="Trash2" tone="danger" title="Delete offer" onClick={onDelete} />
    </RowActions>
  );
}

// Active automated offers on the left; the payment-reminder settings, with a live preview, on the right.
function buildOfferColumns(
  onToggleActive: (id: string, active: boolean) => void,
  onEdit: (o: Offer) => void,
  onDelete: (o: Offer) => void,
): DataColumn<Offer>[] {
  return [
    { header: 'Offer', cell: renderOfferLabelCell },
    { header: 'Type', cell: renderOfferTypeCell },
    { header: 'Min order value', right: true, cell: renderMinOrderCell },
    { header: 'Discount', right: true, cell: renderDiscountCell },
    {
      header: 'Active',
      cell: (o) => <OfferActiveToggle offer={o} onToggle={(active) => onToggleActive(o.id, active)} />,
    },
    {
      header: '',
      cell: (o) => <OfferActions onEdit={() => onEdit(o)} onDelete={() => onDelete(o)} />,
    },
  ];
}

export function OffersScreen() {
  const toast = useToast();
  const confirm = useConfirm();
  const offers = useOffers();
  const settings = useReminderSettings();
  const save = useSaveOffer();
  const setActive = useOfferActive();
  const remove = useDeleteOffer();
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Offer | 'new' | null>(null);
  const fail = (error: Error) => toast(error.message, 'err');

  const columns = buildOfferColumns(
    (id, active) => setActive.mutate({ id, active }, { onSuccess: () => toast(active ? 'Offer activated' : 'Offer paused'), onError: fail }),
    setEditing,
    (o) =>
      confirm({
        title: 'Delete offer?',
        danger: true,
        confirmLabel: 'Delete offer',
        body: `"${o.label}" will no longer be offered at proforma checkout.`,
        onConfirm: () => remove.mutate(o.id, { onSuccess: () => toast('Offer deleted'), onError: fail }),
      }),
  );

  return (
    <Split ratio={[1.5, 1]} align="start">
      <Stack gap={12}>
        <Inline gap={9} align="center">
          <SearchBar value={q} onChange={setQ} placeholder="Search offers" width={230} />
          <Spacer />
          <Button icon="Plus" onClick={() => setEditing('new')}>
            Add offer
          </Button>
        </Inline>
        <LoadState query={offers} loading={<SkeletonTable rows={5} cols={6} />}>
          {(list) => (
            <DataTable
              minWidth={640}
              columns={columns}
              rows={list.items.filter((o) => !q || o.label.toLowerCase().includes(q.toLowerCase()))}
              rowKey={(o) => o.id}
              empty={
                <EmptyState
                  icon="BadgePercent"
                  title="No offers configured"
                  body="Create offers here (Proforma, Volume, or General) to apply automatically on qualifying orders and Tally narrations."
                  action={
                    <Button size="sm" variant="outline" onClick={() => setQ('')}>
                      Clear search
                    </Button>
                  }
                />
              }
            />
          )}
        </LoadState>
        <Card>
          <SectionTitle>How automated offers work</SectionTitle>
          <Text size={12.5} tone="mid" leading="loose" block>
            Only active offers created here are applied automatically by offer type and minimum order value: <b>Proforma</b> offers apply on Proforma
            orders, while <b>Volume</b> and <b>General</b> offers apply automatically to any qualifying order. Their created names and percentages
            appear on order totals and Tally narrations with no hardcoded slabs.
          </Text>
        </Card>
      </Stack>
      <LoadState query={settings} loading={<SkeletonCard lines={4} />}>{(current) => <Reminders key={current.reminderDays} settings={current} />}</LoadState>
      {editing && (
        <OfferDialog
          offer={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSave={async (input) => {
            await save.mutateAsync({ id: editing === 'new' ? null : editing.id, input });
            setEditing(null);
            toast(editing === 'new' ? 'Offer created' : 'Offer updated');
          }}
        />
      )}
    </Split>
  );
}

export interface RemindersProps {
  settings: ReminderSettings;
}

function Reminders({ settings }: Readonly<RemindersProps>) {
  const toast = useToast();
  const save = useSaveReminders();
  const [days, setDays] = useState(String(settings.reminderDays));
  const update = (input: { remindersOn: boolean; reminderDays: number }, message: string) =>
    save.mutate(input, { onSuccess: () => toast(message), onError: (error) => toast(error.message, 'err') });
  return (
    <Card>
      <SectionTitle>Payment reminders</SectionTitle>
      <Stack gap={13}>
        <TogglePanel
          title="Send payment reminders"
          sub="Countdown shown to customers on each invoice"
          on={settings.remindersOn}
          onChange={(on) => update({ remindersOn: on, reminderDays: settings.reminderDays }, on ? 'Reminders enabled' : 'Reminders paused')}
        />
        <Field label="Credit period (days after invoice)" hint="Customers see “3 days left”, “1 day left”, then a due notification.">
          <TextInput type="number" value={days} onChange={setDays} />
        </Field>
        <Button
          icon="Check"
          disabled={!Number(days) || Number(days) === settings.reminderDays || save.isPending}
          onClick={() => update({ remindersOn: settings.remindersOn, reminderDays: Number(days) }, `Credit period set to ${days} days`)}
        >
          Save reminder settings
        </Button>
        <RuledSection stacked>
          <Stack gap={7}>
            <Text size={11.5} weight="bold" tone="mid" block>
              Live preview across open invoices
            </Text>
            <div>
              {settings.preview.map((p) => (
                <ListRow
                  key={p.id}
                  icon="ReceiptIndianRupee"
                  title={p.number}
                  sub={p.business}
                  right={p.reminder ? <ReminderPill tone={p.reminder.tone} text={p.reminder.text} size="sm" /> : undefined}
                />
              ))}
            </div>
          </Stack>
        </RuledSection>
      </Stack>
    </Card>
  );
}

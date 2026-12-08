import type { OrderDetail } from '@cz/contracts';
import { fmtDT } from '@cz/domain';
import { Badge, Card, KeyValueRow, SectionTitle, Text } from '@cz/ui';

const NOT_SENT: Partial<Record<OrderDetail['status'], string>> = {
  'Pending Approval': 'Goes to Tally as a Sales Order once Admin approves it. Nothing is sent before approval.',
  Rejected: 'This order was not approved, so it has no Sales Order in Tally.',
  Cancelled: 'This order was cancelled, so it has no Sales Order in Tally.',
  'On Hold': 'This order is on hold. It goes to Tally as a Sales Order once it is approved.',
};

export interface TallyOrderCardProps {
  order: OrderDetail;
}

function getTallyBadge(tally: OrderDetail['tally']) {
  if (!tally) {
    return <Badge tone="mute">Not sent</Badge>;
  }
  if (tally.state === 'in_tally') {
    return <Badge tone="ok">In Tally</Badge>;
  }
  if (tally.state === 'failed') {
    return <Badge tone="err">Held back</Badge>;
  }
  return <Badge tone="warn">Waiting to send</Badge>;
}

// What Tally holds for the order: the Sales Order's numbers, its Dispatch Details and the narration, exactly as written.
export function TallyOrderCard({ order }: Readonly<TallyOrderCardProps>) {
  const t = order.tally;
  const badge = getTallyBadge(t);
  return (
    <Card>
      <SectionTitle right={badge}>Tally sales order</SectionTitle>
      {!t ? (
        <Text size={12} tone="soft" leading="relaxed" block>
          {NOT_SENT[order.status] ?? 'Not sent to Tally.'}
        </Text>
      ) : (
        <>
          {t.state === 'failed' && (
            <Text size={12} tone="primary" leading="relaxed" block>
              {t.message || 'Tally refused it'}. Retry it from the Tally screen.
            </Text>
          )}
          <KeyValueRow label="Voucher type" value="Sales Order" />
          <KeyValueRow label="Voucher No" value={t.voucherNo || 'Tally numbers it when it arrives'} />
          <KeyValueRow label="Order No." value={t.orderNo} />
          <KeyValueRow label="Invoice No." value={t.invoiceNo || '—'} />
          <KeyValueRow label="Transporter name" value={t.transporterName || '—'} />
          <KeyValueRow label="Delivery place" value={t.deliveryPlace || '—'} />
          <KeyValueRow label="Line / Agent name" value={t.lineAgentName || '—'} />
          {t.sentAt && <KeyValueRow label="Sent" value={fmtDT(t.sentAt)} />}
          <Text size={12} tone="soft" block>
            Narration
          </Text>
          <Text size={12} leading="relaxed" block>
            {t.narration || '—'}
          </Text>
        </>
      )}
    </Card>
  );
}

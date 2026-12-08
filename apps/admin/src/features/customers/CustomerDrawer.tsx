'use client';

import type { Customer } from '@cz/contracts';
import { fmtDate, INR } from '@cz/domain';
import {
  Badge,
  Button,
  Card,
  Drawer,
  EmptyState,
  Figure,
  Grid,
  Inline,
  KeyValueRow,
  KpiCard,
  ListRow,
  RankedList,
  SectionTitle,
  Stack,
  StatusChip,
  Text,
  SkeletonDetail,
} from '@cz/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { TrendChart } from '../shell/charts';
import { LoadState } from '../shell/LoadState';
import { CustomerCompaniesDialog } from './CustomerCompaniesDialog';
import { useCustomer } from './queries';

export interface CustomerActions {
  onReset: () => void;
  onTransfer: () => void;
  onToggle: () => void;
}

const statusBadge = (status: Customer['status']) => (
  <Badge tone={status === 'active' ? 'ok' : 'mute'}>{status === 'active' ? 'Active' : 'Inactive'}</Badge>
);

export interface CustomerDrawerProps {
  customer: Customer;
  editable: boolean;
  actions: CustomerActions;
  onClose: () => void;
}

export function CustomerDrawer({ customer, editable, actions, onClose }: Readonly<CustomerDrawerProps>) {
  const router = useRouter();
  const detail = useCustomer(customer.id);
  const [managing, setManaging] = useState(false);
  const active = customer.status === 'active';
  const agentLabel = customer.agentId ? `Agent: ${customer.agentName}` : 'Direct party';
  const drawerSub = `${customer.loginId} · ${agentLabel}`;
  return (
    <Drawer title={customer.business} sub={drawerSub} width={540} onClose={onClose}>
      <Stack gap={16}>
        <Inline gap={8}>
          {editable ? (
            <>
              <Button size="sm" variant="outline" icon="KeyRound" onClick={actions.onReset}>
                Reset credentials
              </Button>
              <Button size="sm" variant="outline" icon="ArrowLeftRight" onClick={actions.onTransfer}>
                Transfer agent
              </Button>
              <Button
                size="sm"
                variant={active ? 'dangerGhost' : 'secondary'}
                icon={active ? 'Ban' : 'CheckCircle2'}
                onClick={actions.onToggle}
              >
                {active ? 'Deactivate' : 'Activate'}
              </Button>
            </>
          ) : (
            <Badge tone="mute" icon="Lock">
              View only for your role
            </Badge>
          )}
        </Inline>
        <div>
          <SectionTitle right={<Badge tone="mute">Mastered in Tally</Badge>}>Profile</SectionTitle>
          <KeyValueRow label="Contact" value={customer.contact} />
          <KeyValueRow label="Mobile" value={customer.mobile} />
          <KeyValueRow label="Email" value={customer.email ?? '—'} />
          <KeyValueRow label="GST no." value={customer.gstNo ?? '—'} />
          <KeyValueRow label="Address" value={customer.address} />
          <KeyValueRow label="Delivery place" value={customer.deliveryPlace || 'Not set'} />
          <KeyValueRow label="Transport name" value={customer.transportName || 'Not set'} />
          <KeyValueRow label="Status" value={statusBadge(customer.status)} />
        </div>
        <LoadState query={detail} loading={<SkeletonDetail rows={4} />}>
          {(c) => (
            <Stack gap={16}>
              <div>
                <SectionTitle
                  right={
                    editable && (
                      <Button size="sm" variant="outline" icon="Landmark" onClick={() => setManaging(true)}>
                        Manage companies
                      </Button>
                    )
                  }
                >
                  Companies
                </SectionTitle>
                {c.companies.map((a) => (
                  <KeyValueRow
                    key={a.companyId}
                    label={a.companyName}
                    value={
                      <Inline gap={6}>
                        {a.agentName ?? 'Direct party'}
                        <Badge tone={a.tallyGuid ? 'ok' : 'mute'}>
                          {a.tallyGuid ? 'In Tally' : 'Not in Tally yet'}
                        </Badge>
                      </Inline>
                    }
                  />
                ))}
                {managing && <CustomerCompaniesDialog customer={c} onClose={() => setManaging(false)} />}
              </div>
              <div>
                <SectionTitle>Analytics</SectionTitle>
                <Stack gap={10}>
                  <Grid columns={2} gap={10} stretch>
                    <KpiCard icon="ClipboardList" label="Orders" value={c.orders} />
                    <KpiCard icon="IndianRupee" label="Outstanding" value={INR(c.outstanding)} />
                    <KpiCard
                      icon="CalendarClock"
                      label="Avg. payment days"
                      value={c.avgPaymentDays ?? '—'}
                      sub={`Credit period ${c.creditDays} days`}
                    />
                    <KpiCard
                      icon={c.latePayer ? 'AlertTriangle' : 'ShieldCheck'}
                      label="Payment behaviour"
                      value={c.latePayer ? 'Late payer' : 'On time'}
                      sub={`${c.lateInvoices} late invoice(s)`}
                    />
                  </Grid>
                  <RankedList
                    title="Top 10 products purchased (by metre)"
                    empty="No purchases yet."
                    items={c.topProducts.map((p) => ({
                      key: p.id,
                      title: p.name,
                      sub: p.shortNo,
                      value: `${p.metres.toLocaleString('en-IN')} m`,
                    }))}
                  />
                  <Card pad={12}>
                    <Stack gap={4}>
                      <Text size={11.5} tone="soft" block>
                        Purchases — last 6 months
                      </Text>
                      <TrendChart
                        data={c.trend.map((point) => ({ label: point.month, value: point.value }))}
                        height={130}
                      />
                    </Stack>
                  </Card>
                </Stack>
              </div>
              <div>
                <SectionTitle>Order history</SectionTitle>
                {c.orderHistory.length === 0 ? (
                  <EmptyState icon="ShoppingCart" title="No orders yet" />
                ) : (
                  c.orderHistory.map((order) => (
                    <ListRow
                      key={order.id}
                      icon={order.numbered ? 'ClipboardList' : 'FileClock'}
                      title={order.ref}
                      sub={`${fmtDate(order.orderedAt ?? order.placedAt)} · ${order.itemCount} item${order.itemCount > 1 ? 's' : ''}`}
                      onClick={() => router.push(`/orders/${order.id}?from=customers`)}
                      right={
                        <Stack gap={3} align="end">
                          <Figure size={12.5} weight="bold">
                            {INR(order.value)}
                          </Figure>
                          <StatusChip state={order.status} size="sm" />
                        </Stack>
                      }
                    />
                  ))
                )}
              </div>
              <div>
                <SectionTitle>Invoices & outstanding</SectionTitle>
                {c.invoices.length === 0 ? (
                  <EmptyState icon="Receipt" title="No invoices yet" />
                ) : (
                  c.invoices.map((invoice) => (
                    <ListRow
                      key={invoice.id}
                      icon="Receipt"
                      title={invoice.ref}
                      sub={`${fmtDate(invoice.date)} · Paid ${INR(invoice.paid)}`}
                      right={
                        <Stack gap={3} align="end">
                          <Figure size={12.5} weight="bold">
                            {INR(invoice.total)}
                          </Figure>
                          <StatusChip kind="pay" state={invoice.payStatus} size="sm" />
                        </Stack>
                      }
                    />
                  ))
                )}
              </div>
            </Stack>
          )}
        </LoadState>
      </Stack>
    </Drawer>
  );
}

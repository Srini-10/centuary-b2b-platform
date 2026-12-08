'use client';

import type { Dashboard } from '@cz/contracts';
import { INR, INRc, type NavKey, type Unit } from '@cz/domain';
import {
  Avatar,
  Badge,
  Card,
  Figure,
  Grid,
  Icon,
  KpiCard,
  ListRow,
  Reveal,
  SectionTitle,
  SkeletonCard,
  SkeletonGrid,
  Split,
  Stack,
  Text,
} from '@cz/ui';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/session-context';
import { Sparkline, TrendChart } from '../shell/charts';
import { LoadState } from '../shell/LoadState';
import { useDashboard } from './queries';

const VIEW_LABELS = { sales: 'Salesperson view', packing: 'Package management view', finance: 'Finance view' } as const;

const UNIT_SUFFIX: Record<Unit, string> = {
  Kgs: 'kg',
  Pieces: 'pcs',
  Pairs: 'pair',
  Bundles: 'bdl',
  Meters: 'm',
};

const quantity = (value: number, unit: Unit) => {
  const suffix = UNIT_SUFFIX[unit] ?? 'm';
  return `${value.toLocaleString('en-IN')} ${suffix}`;
};

function Skeletons() {
  return (
    <Stack gap={16}>
      <SkeletonGrid count={6} lines={2} />
      <Split ratio={[1.7, 1]}>
        <SkeletonCard lines={7} height={296} />
        <SkeletonCard lines={7} height={296} />
      </Split>
      <SkeletonGrid count={3} lines={5} min={260} />
    </Stack>
  );
}

interface EmptyProps {
  children?: string;
}

function Empty({ children = 'No orders yet.' }: Readonly<EmptyProps>) {
  return (
    <Text size={12} tone="soft" block>
      {children}
    </Text>
  );
}

export function DashboardScreen() {
  const router = useRouter();
  const { role, nav } = useSession();
  const dashboard = useDashboard();
  // A failed load offers a retry instead of skeletons that never end.
  if (!dashboard.data) {
    return dashboard.isError && !dashboard.isFetching ? <LoadState query={dashboard}>{() => null}</LoadState> : <Skeletons />;
  }
  const d: Dashboard = dashboard.data;
  const go = (path: string) => () => router.push(path);
  const goIf = (key: NavKey, path: string) => (nav.includes(key) ? go(path) : undefined);
  const hasTrend = d.sales ? d.sales.trend.some((point) => point.value > 0) : false;

  return (
    <Stack gap={16}>
      <Reveal>
        <Grid min={260} phoneColumns={2} stretch>
          {d.sales && <KpiCard icon="TrendingUp" label="Sales — YTD" value={INRc(d.sales.ytd)} sub={`MTD ${INRc(d.sales.mtd)}`} onClick={goIf('reports', '/reports')} />}
          {d.sales && <KpiCard icon="IndianRupee" label="Revenue collected" value={INRc(d.sales.revenue)} sub="Verified receipts" onClick={goIf('payments', '/payments')} />}
          <KpiCard icon="Clock4" label="Pending approval" value={d.pendingApproval} sub="Awaiting your approval" onClick={goIf('requests', '/requests')} />
          <KpiCard icon="PackageOpen" label="Awaiting packing" value={d.awaitingPacking} sub="Approved, slip not raised" onClick={goIf('packing', '/packing')} />
          <KpiCard icon="Truck" label="Outstanding orders" value={d.pipelineCount} sub={`${INRc(d.pipelineValue)} in the pipeline`} onClick={goIf('orders', '/orders')} />
          <KpiCard icon="Wallet" label="Outstanding payments" value={INRc(d.outstanding)} sub={`${d.debtorCount} parties to collect from`} onClick={goIf('payments', '/payments')} />
          <KpiCard icon="Truck" label="Dispatched orders" value={d.dispatched} sub="LR entered in Tally" onClick={goIf('orders', '/orders')} />
          <KpiCard icon="Users" label="Active customers" value={d.customers.active} sub={`${d.customers.total} total`} onClick={goIf('customers', '/customers')} />
          {d.agents && <KpiCard icon="UserCog" label="Active agents" value={d.agents.active} sub={`${d.agents.territories} territories`} onClick={goIf('agents', '/agents')} />}
        </Grid>
      </Reveal>
      <Reveal delay={70}>
        {d.sales ? (
          <Split ratio={[1.7, 1]}>
            <Card>
              <SectionTitle>Monthly revenue trend</SectionTitle>
              {hasTrend ? (
                <TrendChart data={d.sales.trend.map((point) => ({ label: point.month, value: point.value }))} height={230} area />
              ) : (
                <Empty>No invoiced sales yet.</Empty>
              )}
            </Card>
            <Card>
              <SectionTitle>Outstanding summary</SectionTitle>
              <Figure hero>{INR(d.outstanding)}</Figure>
              <Stack gap={10}>
                <Text size={11.5} tone="soft">
                  Receivable across {d.debtorCount} customers
                </Text>
                <div>
                  {d.debtors.length === 0 && <Empty>No outstanding balances.</Empty>}
                  {d.debtors.slice(0, 4).map((debtor) => (
                    <ListRow
                      key={debtor.id}
                      leading={<Avatar name={debtor.business} />}
                      title={debtor.business}
                      sub={`${debtor.agentName ?? 'Direct party'} · ${debtor.city}`}
                      onClick={goIf('payments', '/payments')}
                      right={
                        <Figure size={12.5} weight="bold">
                          {INR(debtor.amount)}
                        </Figure>
                      }
                    />
                  ))}
                </div>
              </Stack>
            </Card>
          </Split>
        ) : (
          <Card>
            <SectionTitle right={<Badge tone="mute">{VIEW_LABELS[role as keyof typeof VIEW_LABELS] ?? 'Restricted'}</Badge>}>Outstanding to collect</SectionTitle>
            <Figure hero>{INR(d.outstanding)}</Figure>
            <Stack gap={10}>
              <Text size={11.5} tone="soft">
                Receivable across {d.debtorCount} parties
              </Text>
              <div>
                {d.debtors.length === 0 && <Empty>No outstanding balances.</Empty>}
                {d.debtors.slice(0, 5).map((debtor) => (
                  <ListRow
                    key={debtor.id}
                    leading={<Avatar name={debtor.business} />}
                    title={debtor.business}
                    sub={debtor.city}
                    onClick={goIf('payments', '/payments')}
                    right={
                      <Figure size={12.5} weight="bold">
                        {INR(debtor.amount)}
                      </Figure>
                    }
                  />
                ))}
              </div>
            </Stack>
          </Card>
        )}
      </Reveal>
      <Reveal delay={140}>
        <Grid min={260} stretch>
          <Card>
            <SectionTitle>Top products</SectionTitle>
            {d.topProducts.length === 0 && <Empty />}
            {d.topProducts.map((product, index) => (
              <ListRow
                key={product.id}
                icon="Package"
                title={product.name}
                sub={product.shortNo}
                onClick={goIf('products', '/products')}
                right={<Badge tone={index === 0 ? 'brand' : 'mute'}>{quantity(product.quantity, product.unit)}</Badge>}
              />
            ))}
          </Card>
          <Card>
            <SectionTitle>Top customers</SectionTitle>
            {d.topCustomers.length === 0 && <Empty />}
            {d.topCustomers.map((customer) => (
              <ListRow
                key={customer.id}
                leading={<Avatar name={customer.business} />}
                title={customer.business}
                sub={customer.city}
                onClick={goIf('customers', `/customers?c=${customer.id}`)}
                right={customer.trend ? <Sparkline data={customer.trend} /> : <Icon name="ChevronRight" size={15} tone="faint" />}
              />
            ))}
          </Card>
          {d.topAgents && (
            <Card>
              <SectionTitle>Top agents</SectionTitle>
              {d.topAgents.length === 0 && <Empty>No sales yet.</Empty>}
              {d.topAgents.map((agent) => (
                <ListRow
                  key={agent.id}
                  leading={<Avatar name={agent.name} />}
                  title={agent.name}
                  sub={agent.territory}
                  onClick={goIf('agents', `/agents/${agent.id}`)}
                  right={
                    <Figure size={12.5} weight="bold">
                      {INRc(agent.sales)}
                    </Figure>
                  }
                />
              ))}
            </Card>
          )}
        </Grid>
      </Reveal>
    </Stack>
  );
}

'use client';

import type { AgentDetail } from '@cz/contracts';
import { INR, INRc } from '@cz/domain';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Grid,
  Inline,
  KeyValueRow,
  KpiCard,
  ListRow,
  MultiSelect,
  ProfileHeader,
  ScrollArea,
  SectionTitle,
  Split,
  Stack,
  Text,
  useToast,
  SkeletonDetail,
} from '@cz/ui';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/session-context';
import { TrendChart } from '../shell/charts';
import { LoadState } from '../shell/LoadState';
import { useAgent, useSetAgentCompanies } from './queries';

export interface AgentDetailScreenProps {
  id: string;
}

export function AgentDetailScreen({ id }: Readonly<AgentDetailScreenProps>) {
  const router = useRouter();
  const agent = useAgent(id);
  return (
    <Stack gap={12}>
      <Inline>
        <Button variant="ghost" size="sm" icon="ArrowLeft" onClick={() => router.push('/agents')}>
          All agents
        </Button>
      </Inline>
      <LoadState query={agent} loading={<SkeletonDetail rows={4} />}>
        {(a) => (
          <Stack gap={12}>
            <ProfileHeader
              name={a.name}
              line={`${a.agency || a.name} · ${a.loginId} · ${a.territory} · ${a.mobile}`}
              detail={`GST/PAN ${a.gstPan || '—'} · ${a.address || '—'}`}
              status={
                <Inline gap={8}>
                  {a.tallyLedgerGroup && <Badge tone="mute">{a.tallyLedgerGroup}</Badge>}
                  <Badge tone="mute">Mastered in Tally</Badge>
                  <Badge tone={a.status === 'active' ? 'ok' : 'mute'}>
                    {a.status === 'active' ? 'Active' : 'Inactive'}
                  </Badge>
                </Inline>
              }
            />
            <div>
              <KeyValueRow label="Delivery place" value={a.deliveryPlace || a.address || 'Not set'} />
              <KeyValueRow label="Transport name" value={a.transportName || 'Not set'} />
            </div>
            <AgentCompanies agent={a} />
            <Grid min={170} phoneColumns={2} stretch>
              <KpiCard icon="TrendingUp" label="YTD sales" value={INRc(a.ytdSales)} />
              <KpiCard icon="ClipboardList" label="Orders" value={a.orders} />
              <KpiCard icon="Users" label="Customers" value={a.customerCount} />
              <KpiCard icon="IndianRupee" label="MTD sales" value={INRc(a.mtdSales)} />
              <KpiCard
                icon="Truck"
                label="Outstanding orders"
                value={a.pipelineCount}
                sub={`${INRc(a.pipelineValue)} in the pipeline`}
              />
              <KpiCard
                icon="Wallet"
                label="Outstanding payments"
                value={INR(a.outstanding)}
                sub={`${a.openInvoices} open invoice${a.openInvoices === 1 ? '' : 's'}`}
              />
              <KpiCard
                icon="HandCoins"
                label="Received value"
                value={INR(a.received)}
                sub={`of ${INRc(a.billed)} billed · ${INRc(a.pending)} to collect`}
              />
            </Grid>
            <Split ratio={[1.6, 1]}>
              <Card>
                <SectionTitle>Order value trend (6 months)</SectionTitle>
                <TrendChart
                  data={a.trend.map((point) => ({ label: point.month, value: point.value }))}
                  height={210}
                  area
                />
              </Card>
              <Card>
                <SectionTitle>Customers ({a.customers.length})</SectionTitle>
                <ScrollArea maxHeight={230}>
                  {a.customers.map((customer) => (
                    <ListRow
                      key={customer.id}
                      leading={<Avatar name={customer.business} />}
                      title={customer.business}
                      sub={customer.city}
                      right={
                        <Text size={11.5} tone="soft">
                          {customer.orders} orders
                        </Text>
                      }
                    />
                  ))}
                </ScrollArea>
              </Card>
            </Split>
            <Card>
              <SectionTitle right={<Badge tone="mute">{`${a.parties} part${a.parties === 1 ? 'y' : 'ies'}`}</Badge>}>
                Received value working
              </SectionTitle>
              <Stack gap={10}>
                <Text size={11.5} tone="soft" leading="relaxed" block>
                  Received value = Σ payments collected from the agent&apos;s parties (billed − pending)
                </Text>
                <div>
                  <KeyValueRow label="Billed to this agent's parties" value={INR(a.billed)} />
                  <KeyValueRow label="Received — payments collected" value={INR(a.received)} />
                  <KeyValueRow label="Pending collection" value={INR(a.pending)} />
                </div>
              </Stack>
            </Card>
          </Stack>
        )}
      </LoadState>
    </Stack>
  );
}

export interface AgentCompaniesProps {
  agent: AgentDetail;
}

// New in production (A11): the companies the agent works in; the agent app shows one of them at a time.
function AgentCompanies({ agent }: Readonly<AgentCompaniesProps>) {
  const { companies, can } = useSession();
  const toast = useToast();
  const save = useSetAgentCompanies();
  const names = companies.filter((c) => agent.companyIds.includes(c.id)).map((c) => c.name);
  return (
    <Card>
      <SectionTitle>Companies</SectionTitle>
      {can('manageMasters') ? (
        <MultiSelect
          label="Companies"
          value={agent.companyIds}
          options={companies.map((c) => ({ value: c.id, label: c.name }))}
          onChange={(companyIds) =>
            companyIds.length > 0 &&
            save.mutate(
              { id: agent.id, input: { companyIds } },
              { onSuccess: () => toast('Companies saved'), onError: (failure) => toast(failure.message, 'err') },
            )
          }
        />
      ) : (
        <Text size={12.5}>{names.join(', ') || '—'}</Text>
      )}
    </Card>
  );
}

'use client';

import type { CompanySummary, CustomerCompaniesInput, CustomerDetail } from '@cz/contracts';
import { Button, Callout, Card, Checkbox, Field, FormGrid, Modal, SearchSelect, Select, Stack, Text, useToast } from '@cz/ui';
import { useState } from 'react';
import { useSession } from '@/lib/session-context';
import { useAgentOptionsIn } from '../agents/queries';
import { useSetCustomerCompanies, useTallyParties } from './queries';

type Assignment = Omit<CustomerCompaniesInput['items'][number], 'companyId'>;

export interface CustomerCompaniesDialogProps {
  customer: CustomerDetail;
  onClose: () => void;
}

// New in production (A11): the companies a customer buys from, its agent in each and the Tally ledger it is booked under there.
export function CustomerCompaniesDialog({ customer, onClose }: Readonly<CustomerCompaniesDialogProps>) {
  const { companies } = useSession();
  const toast = useToast();
  const save = useSetCustomerCompanies();
  const [chosen, setChosen] = useState(() => new Map<string, Assignment>(customer.companies.map((c) => [c.companyId, { agentId: c.agentId, tallyPartyId: null }])));
  const [error, setError] = useState('');

  const change = (companyId: string, value: Assignment | null) =>
    setChosen((current) => {
      const next = new Map(current);
      if (value) next.set(companyId, value);
      else next.delete(companyId);
      return next;
    });

  const submit = () =>
    save.mutate(
      { id: customer.id, input: { items: [...chosen].map(([companyId, value]) => ({ companyId, ...value })) } },
      {
        onSuccess: () => {
          toast('Companies saved');
          onClose();
        },
        onError: (failure) => setError(failure.message),
      },
    );

  return (
    <Modal
      title="Companies"
      icon="Landmark"
      width={560}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button icon="Check" disabled={save.isPending || chosen.size === 0} onClick={submit}>
            Save companies
          </Button>
        </>
      }
    >
      <Stack gap={12}>
        <Text size={11.5} tone="soft" block>
          {customer.business} sees the products and orders of every company ticked here as one shop in the app.
        </Text>
        {companies.map((company) => (
          <CompanyRow
            key={company.id}
            company={company}
            linked={customer.companies.find((c) => c.companyId === company.id && c.tallyGuid)?.tallyLedgerName ?? null}
            value={chosen.get(company.id) ?? null}
            onChange={(value) => change(company.id, value)}
          />
        ))}
        {error && (
          <Callout icon="AlertTriangle" tone="error">
            {error}
          </Callout>
        )}
      </Stack>
    </Modal>
  );
}

export interface CompanyRowProps {
  company: CompanySummary;
  linked: string | null;
  value: Assignment | null;
  onChange: (value: Assignment | null) => void;
}

function CompanyRow({ company, linked, value, onChange }: Readonly<CompanyRowProps>) {
  const agents = useAgentOptionsIn(value ? company.id : null);
  const parties = useTallyParties(value && !linked ? company.id : null);
  return (
    <Card>
      <Stack gap={10}>
        <Checkbox on={Boolean(value)} onChange={(on) => onChange(on ? { agentId: null, tallyPartyId: null } : null)} label={company.name} />
        {value && (
          <FormGrid>
            <Field label="Agent in this company">
              <Select
                value={value.agentId ?? ''}
                onChange={(agentId) => onChange({ ...value, agentId: agentId || null })}
                placeholder="Direct party"
                options={(agents.data?.items ?? []).filter((a) => a.status === 'active').map((a) => ({ value: a.id, label: `${a.name} — ${a.territory}` }))}
              />
            </Field>
            <Field label="Tally ledger" hint={linked ? 'Linked by the Tally sync' : 'Link a party read from this company’s Tally'}>
              {linked ? (
                <Text size={12.5}>{linked}</Text>
              ) : (
                <SearchSelect
                  value={value.tallyPartyId ?? ''}
                  onChange={(tallyPartyId) => onChange({ ...value, tallyPartyId: tallyPartyId || null })}
                  placeholder="Not linked yet"
                  emptyText="No unlinked Tally parties"
                  options={(parties.data?.items ?? []).map((p) => ({ value: p.id, label: p.name, sub: p.gstin || p.address }))}
                />
              )}
            </Field>
          </FormGrid>
        )}
      </Stack>
    </Card>
  );
}

'use client';

import type { ReactNode } from 'react';
import { PAY_MODES, PAY_STATUSES } from '@cz/domain';
import { DateRange, FilterBar, MultiSelect, SearchBar, Select } from '@cz/ui';

export interface BillingFilterBarProps {
  activeFilters: number;
  onReset: () => void;
  q: string;
  onQChange: (v: string) => void;
  customerId: string;
  onCustomerChange: (v: string) => void;
  customers: { id: string; business: string }[];
  agentIds: string[];
  onAgentsChange: (v: string[]) => void;
  agents: { id: string; name: string }[];
  payStatus: string;
  onPayStatusChange: (v: string) => void;
  payMode: string;
  onPayModeChange: (v: string) => void;
  from: string;
  to: string;
  onDateChange: (from: string, to: string) => void;
  extra?: ReactNode;
}

export function BillingFilterBar({
  activeFilters,
  onReset,
  q,
  onQChange,
  customerId,
  onCustomerChange,
  customers,
  agentIds,
  onAgentsChange,
  agents,
  payStatus,
  onPayStatusChange,
  payMode,
  onPayModeChange,
  from,
  to,
  onDateChange,
  extra,
}: Readonly<BillingFilterBarProps>) {
  return (
    <FilterBar active={activeFilters} onReset={onReset}>
      <SearchBar value={q} onChange={onQChange} placeholder="Search invoice or customer" width={240} />
      {extra}
      <Select
        value={customerId}
        onChange={onCustomerChange}
        placeholder="All customers"
        width={180}
        options={customers.map((c) => ({ value: c.id, label: c.business }))}
      />
      <MultiSelect
        value={agentIds}
        onChange={onAgentsChange}
        placeholder="All agents"
        label="Agent"
        width={168}
        options={agents.map((agent) => ({ value: agent.id, label: agent.name }))}
      />
      <Select value={payStatus} onChange={onPayStatusChange} placeholder="Any payment status" width={196} options={PAY_STATUSES} />
      <Select value={payMode} onChange={onPayModeChange} placeholder="All payment modes" width={192} options={PAY_MODES} />
      <DateRange from={from} to={to} onChange={onDateChange} compact />
    </FilterBar>
  );
}

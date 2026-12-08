'use client';

import { calcTotals, withProforma } from '@cz/domain';
import { useState } from 'react';
import { BarChart } from '../../charts/BarChart';
import { DonutChart } from '../../charts/DonutChart';
import { Sparkline } from '../../charts/Sparkline';
import { TrendChart } from '../../charts/TrendChart';
import { Card } from '../../components/Card/Card';
import { DataTable } from '../../components/DataTable/DataTable';
import { DateRange } from '../../components/DateRange/DateRange';
import { FilterBar } from '../../components/FilterBar/FilterBar';
import { FilterChips } from '../../components/FilterChips/FilterChips';
import { KeyValueRow } from '../../components/KeyValueRow/KeyValueRow';
import { MultiSelect } from '../../components/MultiSelect/MultiSelect';
import { SearchSelect } from '../../components/SearchSelect/SearchSelect';
import { SectionTitle } from '../../components/SectionTitle/SectionTitle';
import { StatusChip } from '../../components/StatusChip/StatusChip';
import { Timeline } from '../../components/Timeline/Timeline';
import { TotalsBlock } from '../../components/TotalsBlock/TotalsBlock';
import { Grid } from '../../foundations/Grid/Grid';
import { SkeletonCard } from '../../foundations/Skeleton/Skeleton';
import { Stack } from '../../foundations/Stack/Stack';
import { sem } from '../../theme/tokens.gen';
import { DsSection } from '../parts/DsSection';

const FABRICS = [
  { value: 'P1', label: 'Premium Cotton Poplin 40s', sub: 'CP-40-PRM' },
  { value: 'P3', label: 'Cotton Voile 60s', sub: 'CV-60' },
  { value: 'P13', label: 'Poly Viscose Suiting', sub: 'ST-PV' },
];
const CATEGORIES = ['Cotton Poplin', 'Voile', 'Linen Blend', 'Rayon', 'Grey Fabric', 'Shirting', 'Suiting'].map((label) => ({ value: label, label }));
const ORDERS = [
  { ref: 'ORD-1041', party: 'Sri Lakshmi Textiles', value: '₹1,12,367', state: 'Pending Approval' },
  { ref: 'ORD-1039', party: 'Annapoorna Fabrics', value: '₹86,520', state: 'Dispatched' },
  { ref: 'ORD-1036', party: 'Murugan Textile Traders', value: '₹2,48,110', state: 'Invoice Generated' },
] as const;
const TREND = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'].map((label, i) => ({ label, value: [182000, 214000, 198000, 262000, 241000, 305000][i]! }));

const renderOrderRef = (o: (typeof ORDERS)[number]) => o.ref;
const renderOrderParty = (o: (typeof ORDERS)[number]) => o.party;
const renderOrderValue = (o: (typeof ORDERS)[number]) => o.value;
const renderOrderStatus = (o: (typeof ORDERS)[number]) => <StatusChip state={o.state} size="sm" />;
const getOrderKey = (o: (typeof ORDERS)[number]) => o.ref;
const handleRowClick = () => undefined;
const CART = withProforma(
  calcTotals(
    [
      { productId: 'P1', qty: 500, price: 118 },
      { productId: 'P13', qty: 600, price: 198 },
    ],
    [
      { id: 'P1', gstRate: 5 },
      { id: 'P13', gstRate: 12 },
    ],
  ),
  5,
);

export function DataSection() {
  const [fabric, setFabric] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [range, setRange] = useState(['', '']);
  const [width, setWidth] = useState('');
  const [state, setState] = useState('');
  const [category, setCategory] = useState('');
  const [colour, setColour] = useState('White');
  const active = [fabric, range[0] || range[1]].filter(Boolean).length + (categories.length ? 1 : 0);
  return (
    <DsSection id="data" number="11" title="Data & pickers" sub="Production additions to the catalogue: filters, tables, timelines, totals, charts and loading states, each shown in the active theme.">
      <Stack gap={12}>
        <Card>
          <SectionTitle>Filters</SectionTitle>
          <Stack gap={14}>
            <FilterBar
              active={active}
              onReset={() => {
                setFabric('');
                setCategories([]);
                setRange(['', '']);
              }}
            >
              <SearchSelect value={fabric} onChange={setFabric} options={FABRICS} placeholder="Fabric" width={240} />
              <MultiSelect value={categories} onChange={setCategories} options={CATEGORIES} placeholder="All categories" label="Category" width={190} />
              <DateRange from={range[0]!} to={range[1]!} onChange={(from, to) => setRange([from, to])} />
            </FilterBar>
            <FilterChips value={width} onChange={setWidth} options={['', '44"', '58"', '63"'].map((v) => ({ value: v, label: v || 'All widths' }))} />
            <FilterChips
              variant="status"
              value={state}
              onChange={setState}
              options={['', 'Pending Approval', 'Approved', 'Dispatched'].map((v) => ({ value: v, label: v || 'All' }))}
            />
            <FilterChips variant="category" value={category} onChange={setCategory} options={['', 'Cotton Poplin', 'Voile', 'Suiting'].map((v) => ({ value: v, label: v || 'All' }))} />
            <FilterChips variant="option" value={colour} onChange={setColour} options={['White', 'Sky Blue', 'Cream'].map((v) => ({ value: v, label: v }))} />
          </Stack>
        </Card>
        <DataTable
          columns={[
            { header: 'Order', cell: renderOrderRef },
            { header: 'Party', cell: renderOrderParty },
            { header: 'Value', cell: renderOrderValue, right: true },
            { header: 'Status', cell: renderOrderStatus },
          ]}
          rows={ORDERS}
          rowKey={getOrderKey}
          onRowClick={handleRowClick}
        />
        <Grid min={300} gap={12}>
          <Card>
            <SectionTitle>Timeline</SectionTitle>
            <Timeline
              steps={[
                { state: 'Pending Approval', done: true, current: false, at: '2026-09-20T05:10:00Z' },
                { state: 'Approved', done: true, current: false, at: '2026-09-21T06:40:00Z', notes: ['Approved with a partial line: Voile held for stock.'] },
                { state: 'Packed', done: true, current: true, at: '2026-09-24T09:05:00Z' },
                { state: 'Invoice Generated', done: false, current: false },
                { state: 'Dispatched', done: false, current: false },
              ]}
            />
          </Card>
          <Card>
            <SectionTitle>Totals</SectionTitle>
            <KeyValueRow label="Party" value="Sri Lakshmi Textiles" />
            <KeyValueRow label="Address" value="12/4 Brough Road, Erode – 638001" divider={false} />
            <TotalsBlock totals={CART} showSlab />
          </Card>
        </Grid>
        <Grid min={300} gap={12}>
          <Card>
            <SectionTitle>Trend</SectionTitle>
            <TrendChart data={TREND} area />
          </Card>
          <Card>
            <SectionTitle right={<Sparkline data={TREND.map((p) => p.value)} />}>Bars</SectionTitle>
            <BarChart data={TREND} />
          </Card>
          <Card>
            <SectionTitle>Share</SectionTitle>
            <DonutChart
              data={[
                { label: 'Cotton Poplin', value: 42, color: sem.info },
                { label: 'Suiting', value: 31, color: sem.success },
                { label: 'Voile', value: 27, color: sem.violet },
              ]}
            />
          </Card>
          <SkeletonCard lines={3} />
        </Grid>
      </Stack>
    </DsSection>
  );
}

'use client';

import { fmtDT } from '@cz/domain';
import { type DataColumn, DataTable, SkeletonTable, Text } from '@cz/ui';
import { LoadState } from '../shell/LoadState';
import { type AuditLog, useAuditLogs } from './queries';

const renderAuditUserCell = (row: AuditLog) => (
  <div>
    <Text weight="semi">{row.actorName}</Text> <Text tone="soft">({row.actorRole})</Text>
  </div>
);

const renderAuditActionCell = (row: AuditLog) => (
  <div>
    <Text wrap>{row.action}</Text> <Text tone="soft">in {row.module}</Text>
  </div>
);

const renderAuditChangesCell = (row: AuditLog) => (
  <Text size={12} tone="soft" wrap>
    {row.before === '—' ? `Added as: ${row.after}` : `${row.before} ➔ ${row.after}`}
  </Text>
);

const columns: DataColumn<AuditLog>[] = [
  { header: 'Time', cell: (row) => fmtDT(row.at) },
  { header: 'User', cell: renderAuditUserCell },
  { header: 'Action', cell: renderAuditActionCell },
  { header: 'Reference', cell: (row) => row.ref },
  { header: 'Changes', cell: renderAuditChangesCell },
];

export function AuditScreen() {
  const query = useAuditLogs();

  return (
    <LoadState query={query} loading={<SkeletonTable rows={10} cols={5} />}>
      {(data) => (
        <DataTable minWidth={900} columns={columns} rows={data.items} rowKey={(row) => row.id} />
      )}
    </LoadState>
  );
}

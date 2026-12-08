import type { KeyboardEvent, ReactNode } from 'react';
import { cx } from '../../cx';
import { Icon } from '../../foundations/Icon/Icon';
import styles from './DataTable.module.css';

export interface DataColumn<T> {
  header: string;
  cell: (row: T) => ReactNode;
  right?: boolean;
  // Set to the server's sort key when the column can reorder the list.
  sort?: string;
}

export interface DataTableProps<T> {
  columns: readonly DataColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  empty?: ReactNode;
  minWidth?: number;
  sort?: string;
  dir?: 'asc' | 'desc';
  onSort?: (key: string) => void;
}

// Phones get one card per row: the first column as the heading, the rest as label/value pairs.
export function DataTable<T>({ columns, rows, rowKey, onRowClick, empty, minWidth = 640, sort, dir, onSort }: Readonly<DataTableProps<T>>) {
  const activate = (row: T) => (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onRowClick?.(row);
  };
  const clickable = (row: T) =>
    onRowClick ? { onClick: () => onRowClick(row), onKeyDown: activate(row), tabIndex: 0, role: 'button' as const } : {};
  return (
    <>
      <div className={styles.frame}>
        <table className={styles.table} style={{ minWidth }}>
          <thead>
            <tr>
              {columns.map((column) => {
                const sorted = column.sort !== undefined && column.sort === sort;
                let ariaSort: 'ascending' | 'descending' | undefined;
                if (sorted) ariaSort = dir === 'asc' ? 'ascending' : 'descending';
                return (
                  <th
                    key={column.header}
                    className={cx(styles.th, column.right && styles.right)}
                    aria-sort={ariaSort}
                  >
                    {column.sort && onSort ? (
                      <button type="button" className={cx(styles.sort, sorted && styles.sorted)} onClick={() => onSort(column.sort!)}>
                        {column.header}
                        <span className={cx(styles.arrow, sorted && dir === 'asc' && styles.up)}>
                          <Icon name="ChevronDown" size={12} />
                        </span>
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>{empty}</td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={rowKey(row)} className={cx(styles.tr, onRowClick && styles.clickable)} {...clickable(row)}>
                  {columns.map((column) => (
                    <td key={column.header} className={cx(styles.td, column.right && styles.right)}>
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className={styles.cards}>
        {rows.length === 0 ? (
          <div className={styles.emptyCard}>{empty}</div>
        ) : (
          rows.map((row) => (
            <div key={rowKey(row)} className={cx(styles.card, onRowClick && styles.clickable)} {...clickable(row)}>
              <div className={styles.cardHead}>
                <span className={styles.cardTitle}>{columns[0]?.cell(row)}</span>
                {onRowClick && <Icon name="ChevronRight" size={15} color="var(--cz-color-text-faint)" />}
              </div>
              <div className={styles.pairs}>
                {columns.slice(1).map((column) => (
                  <div key={column.header} className={styles.pair}>
                    <span className={styles.pairLabel}>{column.header}</span>
                    <span className={styles.pairValue}>{column.cell(row)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}

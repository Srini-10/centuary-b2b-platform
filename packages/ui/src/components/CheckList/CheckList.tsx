import type { ReactNode } from 'react';
import { Checkbox } from '../Checkbox/Checkbox';
import styles from './CheckList.module.css';

export interface CheckListItem {
  key: string;
  label: ReactNode;
  on: boolean;
}

export interface CheckListProps {
  items: readonly CheckListItem[];
  onToggle: (key: string, on: boolean) => void;
}

// A bordered, scrolling list of checkboxes, like the category form's product mapping.
export function CheckList({ items, onToggle }: Readonly<CheckListProps>) {
  return (
    <div className={styles.box}>
      {items.map((item) => (
        <div key={item.key} className={styles.item}>
          <Checkbox on={item.on} label={item.label} onChange={(on) => onToggle(item.key, on)} />
        </div>
      ))}
    </div>
  );
}

'use client';

import { Select } from '../../components/Select/Select';
import styles from './CompanySwitcher.module.css';

export interface CompanySwitcherProps {
  companies: readonly { id: string; name: string }[];
  value: string;
  onChange: (id: string) => void;
}

// The company every screen works in, above the account card; with one company it stays on show but fixed.
export function CompanySwitcher({ companies, value, onChange }: Readonly<CompanySwitcherProps>) {
  return (
    <div className={styles.switcher}>
      <div className={styles.label}>COMPANY</div>
      <Select label="Company" value={value} onChange={onChange} options={companies.map((c) => ({ value: c.id, label: c.name }))} disabled={companies.length < 2} />
    </div>
  );
}

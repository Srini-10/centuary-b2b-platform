import type { ReactNode } from 'react';
import styles from './FormSection.module.css';

export interface FormSectionProps {
  title: string;
  children: ReactNode;
}

export function FormSection({ title, children }: Readonly<FormSectionProps>) {
  return (
    <div className={styles.section}>
      <div className={styles.title}>{title}</div>
      {children}
    </div>
  );
}

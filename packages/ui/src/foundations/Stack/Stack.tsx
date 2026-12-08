import type { ReactNode, SyntheticEvent } from 'react';
import { cx } from '../../cx';
import styles from './Stack.module.css';

export type StackGap = 0 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 16 | 18 | 22 | 26 | 34 | 42;

export interface StackProps {
  readonly gap?: StackGap;
  readonly align?: 'stretch' | 'start' | 'end';
  readonly as?: 'div' | 'form' | 'section';
  readonly onSubmit?: () => void;
  readonly children: ReactNode;
}

export function Stack({ gap = 12, align = 'stretch', as: Tag = 'div', onSubmit, children }: Readonly<StackProps>) {
  const submit = onSubmit
    ? (event: SyntheticEvent<Element>) => {
        event.preventDefault();
        onSubmit();
      }
    : undefined;
  return (
    <Tag className={cx(styles.stack, styles[align])} style={{ gap }} onSubmit={submit} noValidate={Tag === 'form' || undefined}>
      {children}
    </Tag>
  );
}

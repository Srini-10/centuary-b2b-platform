import { fmtDT } from '@cz/domain';
import type { CSSProperties } from 'react';
import { cx } from '../../cx';
import { Icon, type IconName } from '../../foundations/Icon/Icon';
import { status } from '../../theme/tokens.gen';
import { Badge } from '../Badge/Badge';
import styles from './Timeline.module.css';

export interface TimelineNoteItem {
  text: string;
  at?: string | null;
}

export interface TimelineStep {
  state: string;
  done: boolean;
  current: boolean;
  at?: string;
  notes?: readonly string[];
  noteEntries?: readonly TimelineNoteItem[];
}

export interface TimelineProps {
  steps: readonly TimelineStep[];
  compact?: boolean;
}

function stepNoteEntries(step: TimelineStep): readonly TimelineNoteItem[] {
  if (step.noteEntries?.length) return step.noteEntries;
  return (step.notes ?? []).map((text) => ({ text, at: null }));
}

// Modern fills completed nodes in brand red; Professional outlines them in the state colour.
export function Timeline({ steps, compact }: Readonly<TimelineProps>) {
  return (
    <div className={styles.timeline}>
      {steps.map((step, i) => {
        const meta = (status.order as Record<string, { icon: string; fg: string; bg: string }>)[step.state];
        const colors = { '--state-fg': meta?.fg, '--state-bg': meta?.bg } as CSSProperties;
        const last = i === steps.length - 1;
        const linked = step.done && steps[i + 1]?.done;
        const entries = stepNoteEntries(step);
        return (
          <div key={step.state} className={cx(styles.step, compact && styles.compact)} style={colors}>
            <div className={styles.rail}>
              <span className={cx(styles.node, step.done && styles.done, step.current && styles.current)}>
                {meta && <Icon name={meta.icon as IconName} size={step.current ? 13 : 11} strokeWidth={2.4} />}
              </span>
              {!last && <span className={cx(styles.line, linked && styles.linked)} />}
            </div>
            <div className={cx(styles.text, last && styles.lastText)}>
              <div className={cx(styles.title, step.done && styles.titleDone, step.current && styles.titleCurrent)}>
                {step.state}
                {step.current && (
                  <span className={styles.badge}>
                    <Badge tone="brand">Current</Badge>
                  </span>
                )}
              </div>
              {step.at && <div className={styles.at}>{fmtDT(step.at)}</div>}
              {entries.map((entry, idx) => (
                <div key={`${idx}-${entry.text}-${entry.at ?? ''}`} className={styles.note}>
                  <span>{entry.text}</span>
                  {entry.at && <span className={styles.noteAt}>{fmtDT(entry.at)}</span>}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

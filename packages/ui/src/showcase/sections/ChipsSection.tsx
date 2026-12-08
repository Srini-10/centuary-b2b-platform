import { ORDER_BRANCHES, ORDER_FLOW, PAY_STATUSES, PROFORMA_FLOW, SAMPLE_STATUSES } from '@cz/domain';
import type { ReactNode } from 'react';
import { Badge } from '../../components/Badge/Badge';
import { Card } from '../../components/Card/Card';
import { ReminderPill } from '../../components/ReminderPill/ReminderPill';
import { SectionTitle } from '../../components/SectionTitle/SectionTitle';
import { StatusChip } from '../../components/StatusChip/StatusChip';
import { Grid } from '../../foundations/Grid/Grid';
import { Inline } from '../../foundations/Inline/Inline';
import { statusValues, type StatusKind } from '../../theme/tokens.gen';
import { DsSection } from '../parts/DsSection';
import { Spec } from '../parts/Spec';
import styles from './sections.module.css';

const LIFECYCLE = [...new Set([...ORDER_FLOW, ...PROFORMA_FLOW, ...ORDER_BRANCHES])];

function getLifecycleBadge(state: string): ReactNode {
  if ((ORDER_BRANCHES as readonly string[]).includes(state)) {
    return <Badge tone="mute">branch</Badge>;
  }
  if (state === 'Payment Confirmed') {
    return <Badge tone="ok">proforma only</Badge>;
  }
  return undefined;
}

interface StateRowProps {
  kind: StatusKind;
  state: string;
  mode: 'light' | 'dark';
  extra?: ReactNode;
}

function StateRow({ kind, state, mode, extra }: Readonly<StateRowProps>) {
  const meta = (statusValues[kind] as Record<string, { icon: string; light: { fg: string }; dark: { fg: string } }>)[state]!;
  return (
    <div className={styles.stateRow}>
      <StatusChip kind={kind} state={state as never} />
      <span className={styles.stateSpecs}>
        <Spec>{meta[mode].fg}</Spec>
        <Spec>{meta.icon}</Spec>
        {extra}
      </span>
    </div>
  );
}

export interface ChipsSectionProps {
  mode: 'light' | 'dark';
}

export function ChipsSection({ mode }: Readonly<ChipsSectionProps>) {
  return (
    <DsSection
      id="chips"
      number="07"
      title="Status chips"
      sub="One state → one color + one icon, identical across Admin, Agent and Customer in both themes. An order starts at Pending Approval, is packed against a slip, invoiced from that slip, and becomes Dispatched when the accountant enters the LR number in Tally."
    >
      <Grid min={300} gap={12}>
        <Card pad={0}>
          <div className={styles.cardHead}>
            <SectionTitle>Order lifecycle (Normal + Proforma + branches)</SectionTitle>
          </div>
          {LIFECYCLE.map((state) => (
            <StateRow
              key={state}
              kind="order"
              state={state}
              mode={mode}
              extra={getLifecycleBadge(state)}
            />
          ))}
        </Card>
        <Card pad={0}>
          <div className={styles.cardHead}>
            <SectionTitle>Payment status</SectionTitle>
          </div>
          {PAY_STATUSES.map((state) => (
            <StateRow key={state} kind="pay" state={state} mode={mode} />
          ))}
          <div className={styles.cardHead}>
            <SectionTitle>Sample request status</SectionTitle>
          </div>
          {SAMPLE_STATUSES.map((state) => (
            <StateRow key={state} kind="sample" state={state} mode={mode} />
          ))}
          <div className={styles.cardHead}>
            <SectionTitle>Payment reminder pill</SectionTitle>
          </div>
          <div className={styles.cardBody}>
            <Inline gap={8}>
              <ReminderPill tone="ok" text="12 days left" />
              <ReminderPill tone="soon" text="2 days left" />
              <ReminderPill tone="urgent" text="Due today" />
              <ReminderPill tone="overdue" text="5 days overdue" />
            </Inline>
          </div>
          <div className={styles.cardFoot}>
            Payments happen outside the platform; these chips only reflect Admin-verified status. The reminder pill counts down from the Admin-configured credit
            period.
          </div>
        </Card>
      </Grid>
    </DsSection>
  );
}

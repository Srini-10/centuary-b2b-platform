'use client';

import { useState } from 'react';
import { Badge } from '../../components/Badge/Badge';
import { Button } from '../../components/Button/Button';
import { Card } from '../../components/Card/Card';
import { Drawer } from '../../components/Drawer/Drawer';
import { KpiCard } from '../../components/KpiCard/KpiCard';
import { ListRow } from '../../components/ListRow/ListRow';
import { Modal } from '../../components/Modal/Modal';
import { useToast } from '../../components/Overlay/OverlayProvider';
import { ProductImage } from '../../components/ProductImage/ProductImage';
import { StatusChip } from '../../components/StatusChip/StatusChip';
import { Stepper } from '../../components/Stepper/Stepper';
import { Avatar } from '../../foundations/Avatar/Avatar';
import { Grid } from '../../foundations/Grid/Grid';
import { Inline } from '../../foundations/Inline/Inline';
import { DsSection } from '../parts/DsSection';
import { Spec } from '../parts/Spec';
import type { ThemeTokens } from '../values';
import styles from './sections.module.css';

export interface CardsSectionProps {
  values: ThemeTokens;
}

export function CardsSection({ values }: Readonly<CardsSectionProps>) {
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [drawer, setDrawer] = useState(false);
  return (
    <DsSection
      id="cards"
      number="06"
      title="Cards & surfaces"
      sub={
        <>
          Card radius <Spec>{values.radius.card}px</Spec> · padding <Spec>{values.space.cardPad}px</Spec> · shadow <Spec>{values.shadow.card}</Spec> · modal
          radius <Spec>{values.radius.modal}px</Spec>
        </>
      }
    >
      <Grid min={250} gap={12}>
        <KpiCard icon="TrendingUp" label="KPI card" value="₹24,80,000" sub="White card · red-50 icon square" />
        <div className={styles.productCard}>
          <Card pad={10}>
            <ProductImage height={80} />
            <div className={styles.badges}>
              <Inline gap={4}>
                <Badge tone="brand">58&quot;</Badge>
                <Badge tone="mute">Meters</Badge>
              </Inline>
            </div>
            <div className={styles.productName}>Premium Cotton Poplin 40s</div>
            <div className={styles.priceRow}>
              <span className={styles.price}>₹118</span>
              <Stepper compact qty={0} onChange={() => toast('Product card ADD')} />
            </div>
          </Card>
        </div>
        <Card pad={6}>
          <ListRow
            leading={<Avatar name="Sri Lakshmi Textiles" />}
            title="List row"
            sub="Avatar · title · meta · right slot"
            right={<StatusChip state="Approved" size="sm" />}
          />
        </Card>
        <Card>
          <Inline gap={9}>
            <Button size="sm" variant="outline" onClick={() => setModal(true)}>
              Open modal
            </Button>
            <Button size="sm" variant="outline" onClick={() => setDrawer(true)}>
              Open drawer
            </Button>
            <Button size="sm" variant="outline" onClick={() => toast('Toasts confirm every action')}>
              Show toast
            </Button>
          </Inline>
          <div className={styles.note}>Modals centre on desktop and bottom-sheet on mobile; drawers slide from the right for admin detail views.</div>
        </Card>
      </Grid>
      {modal && (
        <Modal
          title="Modal sample"
          icon="Info"
          width={420}
          onClose={() => setModal(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setModal(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setModal(false);
                  toast('Confirmed');
                }}
              >
                Confirm
              </Button>
            </>
          }
        >
          <div className={styles.dialogText}>
            Radius {values.radius.modal}px, shadow from <Spec>shadow.modal</Spec>, header and footer separated by hairlines. Destructive confirmations pair a
            warning icon with a red confirm button.
          </div>
        </Modal>
      )}
      {drawer && (
        <Drawer title="Drawer sample" sub="Right-hand detail surface" onClose={() => setDrawer(false)}>
          <div className={styles.dialogText}>
            Used for customer and invoice detail in the Admin portal. Width 470–540px, full height, scrollable body, sticky header with close.
          </div>
        </Drawer>
      )}
    </DsSection>
  );
}

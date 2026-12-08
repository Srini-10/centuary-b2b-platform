'use client';

import { ROLES } from '@cz/domain';
import { useState } from 'react';
import { Button } from '../../components/Button/Button';
import { Card } from '../../components/Card/Card';
import { EmptyState } from '../../components/EmptyState/EmptyState';
import { useToast } from '../../components/Overlay/OverlayProvider';
import { SectionTitle } from '../../components/SectionTitle/SectionTitle';
import { Grid } from '../../foundations/Grid/Grid';
import { Inline } from '../../foundations/Inline/Inline';
import { PromoBanner } from '../../patterns/PromoBanner/PromoBanner';
import { QtyDialog } from '../../patterns/QtyPanel/QtyPanel';
import { themeValues } from '../../theme/tokens.gen';
import { DsSection } from '../parts/DsSection';
import styles from './sections.module.css';

const DARK = themeValues.professional.dark.color;
const SAMPLE_PRODUCT = { name: 'Premium Cotton Poplin 40s', price: 118, units: 'Meters', shortNo: 'CP-40-PRM' } as const;

export function ExtrasSection() {
  const toast = useToast();
  const [qty, setQty] = useState(false);
  return (
    <DsSection id="extras" number="10" title="Extras" sub="Theme signatures, admin roles, the quantity popup and the shared empty-state pattern.">
      <Grid min={270} gap={12}>
        <Card>
          <SectionTitle>Woven divider — Professional</SectionTitle>
          <div className={styles.woven} />
          <div className={styles.noteTight}>A warp-and-weft hairline used under the sidebar logo and on login screens. Subtle nod to the loom; never louder than 60% opacity.</div>
        </Card>
        <Card>
          <SectionTitle>Promo banner — Modern</SectionTitle>
          <PromoBanner compact eyebrow="VOLUME OFFER" title="Save up to 5% above ₹2.5L" />
          <div className={styles.note}>Customer-home only. Brand red gradient, {themeValues.modern.light.radius.card}px radius, soft red shadow.</div>
        </Card>
        <Card pad={0}>
          <EmptyState
            icon="Search"
            title="Empty-state pattern"
            body="Icon in an inset tile, one-line title, short help text, and always an action to recover."
            action={
              <Button size="sm" variant="outline" onClick={() => toast('Filters cleared (sample)')}>
                Clear filters
              </Button>
            }
          />
        </Card>
        <Card>
          <SectionTitle>Dark mode</SectionTitle>
          <div className={styles.darkText}>
            A light-surface swap layered on top of either theme — same components, same radii and spacing, dark neutrals + a brightened accent red for contrast.
            Switch it from Appearance.
          </div>
          <Inline gap={8}>
            {[DARK.bgSurface, DARK.bgSubtle, DARK.brand['700']].map((hex, i) => (
              <span key={hex} className={styles.darkChip} style={{ background: hex, borderColor: i < 2 ? DARK.border : hex }} />
            ))}
          </Inline>
        </Card>
        <Card pad={0}>
          <div className={styles.cardHead}>
            <SectionTitle>Admin roles</SectionTitle>
          </div>
          {Object.values(ROLES).map((role) => (
            <div key={role.label} className={styles.roleRow}>
              <div className={styles.roleName}>{role.label}</div>
              <div className={styles.roleDesc}>
                {role.desc} · {role.nav.length} modules
              </div>
            </div>
          ))}
        </Card>
        <Card>
          <SectionTitle>Quantity popup — by metre or by cut</SectionTitle>
          <div className={styles.darkText}>
            Customers and agents set order quantity either directly in metres, or as Tan × Cut piece — the popup computes the metres live and shows the cut
            instruction the mill will follow.
          </div>
          <Button size="sm" variant="outline" icon="Ruler" onClick={() => setQty(true)}>
            Preview popup
          </Button>
        </Card>
      </Grid>
      {qty && (
        <QtyDialog
          product={SAMPLE_PRODUCT}
          ctaLabel="Set quantity"
          onClose={() => setQty(false)}
          onConfirm={() => {
            setQty(false);
            toast('Quantity set');
          }}
        />
      )}
    </DsSection>
  );
}

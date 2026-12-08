import { Card } from '../../components/Card/Card';
import { Inline } from '../../foundations/Inline/Inline';
import { Logo } from '../../foundations/Logo/Logo';
import { DsSection } from '../parts/DsSection';
import { Spec } from '../parts/Spec';
import { Swatch } from '../parts/Swatch';
import type { ThemeTokens } from '../values';
import styles from './sections.module.css';

export interface BrandSectionProps {
  values: ThemeTokens;
}

export function BrandSection({ values }: Readonly<BrandSectionProps>) {
  return (
    <DsSection
      id="brand"
      number="01"
      title="Brand"
      sub={
        <>
          The official Centuary mark — red rounded square, white Atlas figure carrying the CENTUARY globe — rendered by the shared <b>&lt;Logo /&gt;</b>{' '}
          component. <b>Centuary Red {values.color.primary}</b> is the primary color of the entire platform in both themes.
        </>
      }
    >
      <Card>
        <Inline gap={34} align="end">
          <div>
            <Logo size={64} wordmark={false} />
            <div className={styles.specRow}>
              <Spec>64 px · login screens</Spec>
            </div>
          </div>
          <div>
            <Logo size={40} />
            <div className={styles.specRow}>
              <Spec>40 px + wordmark · sidebar</Spec>
            </div>
          </div>
          <div>
            <Logo size={30} wordmark={false} />
            <div className={styles.specRow}>
              <Spec>30 px tile · mobile headers</Spec>
            </div>
          </div>
          <div className={styles.brandColor}>
            <Swatch hex={values.color.primary} name="Centuary Red — primary" big />
            <div className={styles.note}>
              Primary buttons, active nav, key figures. Destructive actions use the deeper {values.color.error} so errors never masquerade as brand.
            </div>
          </div>
        </Inline>
      </Card>
    </DsSection>
  );
}

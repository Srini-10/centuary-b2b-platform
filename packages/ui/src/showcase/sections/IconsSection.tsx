import { Card } from '../../components/Card/Card';
import { Icon } from '../../foundations/Icon/Icon';
import { showcase } from '../../theme/tokens.gen';
import { DsSection } from '../parts/DsSection';
import { Spec } from '../parts/Spec';
import styles from './sections.module.css';

export function IconsSection() {
  return (
    <DsSection
      id="icons"
      number="08"
      title="Icons"
      sub={
        <>
          lucide, stroke 2. Sizing rule: <Spec>14–16px inside buttons</Spec> <Spec>18px default</Spec> <Spec>21px tab bar</Spec>.
        </>
      }
    >
      <Card>
        <div className={styles.iconGrid}>
          {showcase.icons.map((name) => (
            <div key={name} className={styles.iconTile}>
              <Icon name={name} size={19} color="var(--cz-color-text-mid)" />
              <span className={styles.iconName}>{name}</span>
            </div>
          ))}
        </div>
      </Card>
    </DsSection>
  );
}

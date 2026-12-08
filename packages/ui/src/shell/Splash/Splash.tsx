import { SELLER } from '@cz/domain';
import logo from '../../foundations/Logo/centuary-logo.jpg';
import styles from './Splash.module.css';

export function Splash() {
  return (
    <output className={styles.splash} aria-label="Loading">
      <div className={styles.mark}>
        <span className={styles.pulse} />
        <div className={styles.tile}>
          <img className={styles.image} src={logo.src} alt="Centuary" />
        </div>
      </div>
      <div className={styles.text}>
        <div className={styles.title}>Centuary B2B Ordering Platform</div>
        <div className={styles.sub}>{SELLER.name}</div>
      </div>
      <div className={styles.track}>
        <div className={styles.bar} />
      </div>
    </output>
  );
}

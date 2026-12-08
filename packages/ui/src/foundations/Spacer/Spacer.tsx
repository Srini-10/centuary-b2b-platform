import styles from './Spacer.module.css';

// Pushes the items after it to the far end of a row, like the prototype's flex: 1 divs.
export function Spacer() {
  return <span className={styles.spacer} aria-hidden />;
}

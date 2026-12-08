import type { ReactNode } from 'react';
import { cx } from '../../cx';
import { Icon, type IconName } from '../../foundations/Icon/Icon';
import styles from './ListRow.module.css';

export interface ListRowProps {
  icon?: IconName;
  leading?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  right?: ReactNode;
  chevron?: boolean;
  // Rows keep their rule, as in the prototype, unless one closes a card without it (the agent under a customer).
  divider?: boolean;
  onClick?: () => void;
}

export function ListRow({
  icon,
  leading,
  title,
  sub,
  right,
  chevron,
  divider = true,
  onClick,
}: Readonly<ListRowProps>) {
  const rowClassName = cx(styles.row, onClick && styles.clickable, !divider && styles.flat);

  const content = (
    <>
      {leading ??
        (icon && (
          <span className={styles.tile}>
            <Icon name={icon} size={16} />
          </span>
        ))}
      <div className={styles.text}>
        <div className={styles.title}>{title}</div>
        {sub && <div className={styles.sub}>{sub}</div>}
      </div>
      {right && <div className={styles.right}>{right}</div>}
      {chevron && <Icon name="ChevronRight" size={15} color="var(--cz-color-text-faint)" />}
    </>
  );

  if (onClick) {
    return (
      <button type="button" className={rowClassName} onClick={onClick}>
        {content}
      </button>
    );
  }

  return (
    <div className={rowClassName}>
      {content}
    </div>
  );
}

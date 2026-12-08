import { cx } from '../../cx';
import { Icon, type IconName } from '../../foundations/Icon/Icon';
import styles from './IconButton.module.css';

export interface IconButtonProps {
  name: IconName;
  title: string;
  onClick?: () => void;
  size?: number;
  tone?: 'danger';
}

export function IconButton({ name, title, onClick, size = 16, tone }: Readonly<IconButtonProps>) {
  return (
    <button type="button" title={title} aria-label={title} onClick={onClick} className={cx(styles.iconButton, tone === 'danger' && styles.danger)}>
      <Icon name={name} size={size} />
    </button>
  );
}

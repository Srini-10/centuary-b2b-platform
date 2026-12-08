import { cx } from '../../cx';
import { Icon } from '../../foundations/Icon/Icon';
import styles from './TagBadge.module.css';

export interface TagBadgeProps {
  tag: string;
  small?: boolean;
}

// Office-only order tags: urgent or hold tags read as errors, the rest in the icon-tile pair that stays legible in dark mode.
export function TagBadge({ tag, small }: Readonly<TagBadgeProps>) {
  const hot = /urgent|hold/i.test(tag);
  return (
    <span className={cx(styles.tag, hot ? styles.hot : styles.calm, small && styles.small)}>
      <Icon name="Tag" size={small ? 9 : 10} strokeWidth={2.6} />
      {tag}
    </span>
  );
}

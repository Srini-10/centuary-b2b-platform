import type { ReactNode } from 'react';
import { Badge } from '../../components/Badge/Badge';
import { Card } from '../../components/Card/Card';
import { Icon } from '../../foundations/Icon/Icon';
import styles from './CategoryCard.module.css';

export interface CategoryCardProps {
  name: string;
  description: string;
  productCount: number;
  actions?: ReactNode;
}

export function CategoryCard({ name, description, productCount, actions }: Readonly<CategoryCardProps>) {
  return (
    <Card hoverable>
      <div className={styles.row}>
        <span className={styles.tile}>
          <Icon name="Tags" size={17} />
        </span>
        <div className={styles.text}>
          <div className={styles.name}>{name}</div>
          <div className={styles.description}>{description}</div>
          <div>
            <Badge tone="mute">
              {productCount} product{productCount === 1 ? '' : 's'}
            </Badge>
          </div>
        </div>
        {actions && <span className={styles.actions}>{actions}</span>}
      </div>
    </Card>
  );
}

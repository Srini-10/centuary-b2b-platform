import type { CSSProperties } from 'react';
import { cx } from '../../cx';
import { Icon } from '../../foundations/Icon/Icon';
import styles from './ProductImage.module.css';

export interface ProductImageProps {
  height?: number;
  width?: number;
  src?: string | null;
  alt?: string;
}

// A striped placeholder until the product has a photo.
export function ProductImage({ height = 110, width, src, alt = '' }: Readonly<ProductImageProps>) {
  const size = { '--img-h': `${height}px`, ...(width ? { '--img-w': `${width}px` } : {}) } as CSSProperties;
  if (src) return <img className={cx(styles.box, styles.photo)} style={size} src={src} alt={alt} />;
  return (
    <div className={cx(styles.box, styles.placeholder)} style={size}>
      <Icon name="Image" size={Math.min(22, height * 0.24)} />
      <span className={styles.caption}>fabric photo</span>
    </div>
  );
}

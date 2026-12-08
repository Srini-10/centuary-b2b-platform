'use client';

import { useToast } from '../../components/Overlay/OverlayProvider';
import { copyText } from '../../copy';
import { cx } from '../../cx';
import { Icon } from '../../foundations/Icon/Icon';
import styles from './parts.module.css';

export interface SwatchProps {
  hex: string;
  name: string;
  big?: boolean;
}

export function Swatch({ hex, name, big }: Readonly<SwatchProps>) {
  const toast = useToast();
  const light = /^#F|^#E[0-9A-F]|^#fff/i.test(hex);
  const copy = () => {
    void copyText(hex);
    toast(`Copied ${hex}`);
  };
  return (
    <button type="button" title="Click to copy" className={cx(styles.swatch, big && styles.big)} onClick={copy}>
      <span className={cx(styles.chip, light && styles.lightChip)} style={{ background: hex }}>
        <Icon name="Copy" size={11} />
      </span>
      <span className={styles.swatchName}>{name}</span>
      <span className={styles.hex}>{hex}</span>
    </button>
  );
}

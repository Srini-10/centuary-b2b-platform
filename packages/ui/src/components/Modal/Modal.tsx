'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { type CSSProperties, type ReactNode, useRef } from 'react';
import { cx } from '../../cx';
import { Icon, type IconName } from '../../foundations/Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import styles from './Modal.module.css';

export interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
  icon?: IconName;
  sheet?: boolean;
}

// Centred on desktop; phones, and any modal opened as a sheet, rise from the bottom edge.
export function Modal({ title, onClose, children, footer, width = 520, icon, sheet }: Readonly<ModalProps>) {
  const content = useRef<HTMLDivElement>(null);
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={cx(styles.scrim, sheet && styles.sheetScrim)}>
          <Dialog.Content
            ref={content}
            aria-describedby={undefined}
            className={cx(styles.modal, sheet && styles.sheet)}
            style={{ '--modal-w': `${width}px` } as CSSProperties}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              content.current?.focus();
            }}
          >
            <div className={styles.header}>
              {icon && <Icon name={icon} size={18} color="var(--cz-color-primary)" />}
              <Dialog.Title className={styles.title}>{title}</Dialog.Title>
              <IconButton name="X" title="Close" onClick={onClose} />
            </div>
            <div className={styles.body}>{children}</div>
            {footer && <div className={styles.footer}>{footer}</div>}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

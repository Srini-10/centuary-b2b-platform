'use client';

import { createContext, type ReactNode, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { cx } from '../../cx';
import { Icon, type IconName } from '../../foundations/Icon/Icon';
import { Button } from '../Button/Button';
import { Modal } from '../Modal/Modal';
import styles from './OverlayProvider.module.css';

export type ToastTone = 'ok' | 'err' | 'info';

export interface ConfirmOptions {
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
}

interface Overlays {
  toast: (message: string, tone?: ToastTone) => void;
  confirm: (options: ConfirmOptions) => void;
}

const OverlayContext = createContext<Overlays | null>(null);
const TONE_ICONS: Record<ToastTone, IconName> = { ok: 'CheckCircle2', err: 'AlertTriangle', info: 'Info' };

export interface OverlayProviderProps {
  readonly children: ReactNode;
}

export function OverlayProvider({ children }: Readonly<OverlayProviderProps>) {
  const [toasts, setToasts] = useState<{ id: number; message: string; tone: ToastTone }[]>([]);
  const [pending, setPending] = useState<ConfirmOptions | null>(null);
  const nextId = useRef(0);

  const removeToast = useCallback((id: number) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message: string, tone: ToastTone = 'ok') => {
    const id = ++nextId.current;
    setToasts((current) => [...current, { id, message, tone }]);
    const delay = tone === 'err' ? 7000 : 2800;
    setTimeout(() => removeToast(id), delay);
  }, [removeToast]);

  const overlays = useMemo<Overlays>(
    () => ({
      toast: addToast,
      confirm: setPending,
    }),
    [addToast],
  );

  const accept = () => {
    const confirmed = pending;
    setPending(null);
    confirmed?.onConfirm();
  };

  return (
    <OverlayContext value={overlays}>
      {children}
      <div className={styles.toasts} role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={cx(styles.toast, styles[toast.tone])}>
            <span className={styles.icon}>
              <Icon name={TONE_ICONS[toast.tone]} size={15} />
            </span>
            {toast.message}
          </div>
        ))}
      </div>
      {pending && (
        <Modal
          title={pending.title}
          icon={pending.danger ? 'AlertTriangle' : 'Info'}
          width={400}
          onClose={() => setPending(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setPending(null)}>
                Cancel
              </Button>
              <Button variant={pending.danger ? 'destructive' : 'primary'} onClick={accept}>
                {pending.confirmLabel ?? 'Confirm'}
              </Button>
            </>
          }
        >
          <div className={styles.confirm}>{pending.body}</div>
        </Modal>
      )}
    </OverlayContext>
  );
}

function useOverlays(): Overlays {
  const overlays = useContext(OverlayContext);
  if (!overlays) throw new Error('Toasts and confirms need an <OverlayProvider>');
  return overlays;
}

export const useToast = () => useOverlays().toast;
export const useConfirm = () => useOverlays().confirm;

'use client';

import { Button } from '../../components/Button/Button';
import { Modal } from '../../components/Modal/Modal';
import { useToast } from '../../components/Overlay/OverlayProvider';
import { copyText } from '../../copy';
import styles from './CredentialsDialog.module.css';

export interface CredentialsDialogProps {
  title: string;
  loginId?: string;
  password?: string;
  // Any other one-time secret, such as the Tally connector key, with its own note.
  secret?: { label: string; value: string; note: string };
  onClose: () => void;
}

// Shown once after a login is issued or reset; the password is never retrievable again.
export function CredentialsDialog({ title, loginId = '', password = '', secret, onClose }: Readonly<CredentialsDialogProps>) {
  const toast = useToast();
  const copy = async (label: string, value: string) => {
    await copyText(value);
    toast(`${label} copied`, 'ok');
  };
  return (
    <Modal title={title} icon="KeyRound" width={420} onClose={onClose} footer={<Button onClick={onClose}>Done</Button>}>
      <div className={styles.body}>
        {(secret
          ? [[secret.label, secret.value]]
          : [
              ['Login ID', loginId],
              ['Temporary password', password],
            ]
        ).map(([label, value]) => (
          <div key={label} className={styles.row}>
            <div className={styles.text}>
              <div className={styles.label}>{label}</div>
              <div className={styles.value}>{value}</div>
            </div>
            <Button size="sm" variant="outline" icon="Copy" onClick={() => copy(label!, value!)}>
              Copy
            </Button>
          </div>
        ))}
        <div className={styles.note}>{secret?.note ?? 'Share these over a secure channel. The user is asked to change the password on first sign-in.'}</div>
      </div>
    </Modal>
  );
}

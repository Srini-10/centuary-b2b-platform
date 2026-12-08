'use client';

import { useState } from 'react';
import { Button } from '../../components/Button/Button';
import { Field } from '../../components/Field/Field';
import { Modal } from '../../components/Modal/Modal';
import { TextArea } from '../../components/TextArea/TextArea';
import type { IconName } from '../../foundations/Icon/Icon';

export interface ReasonDialogProps {
  title: string;
  icon: IconName;
  label: string;
  cta: string;
  danger?: boolean;
  busy?: boolean;
  // The LR entry reuses this dialog, so its hint and empty-field message can be its own.
  placeholder?: string;
  requiredMessage?: string;
  onClose: () => void;
  onDone: (reason: string) => void;
}

// Reject, hold and similar actions that need a reason the party will read.
export function ReasonDialog({
  title,
  icon,
  label,
  cta,
  danger,
  busy,
  placeholder = 'e.g. Requested shade unavailable until next dye lot',
  requiredMessage = 'A reason is required',
  onClose,
  onDone,
}: Readonly<ReasonDialogProps>) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const done = () => (reason.trim() ? onDone(reason.trim()) : setError(requiredMessage));
  return (
    <Modal
      title={title}
      icon={icon}
      width={440}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={danger ? 'destructive' : 'primary'} busy={busy} onClick={done}>
            {cta}
          </Button>
        </>
      }
    >
      <Field label={label} required error={error}>
        <TextArea
          value={reason}
          onChange={(value) => {
            setReason(value);
            setError('');
          }}
          rows={3}
          placeholder={placeholder}
        />
      </Field>
    </Modal>
  );
}

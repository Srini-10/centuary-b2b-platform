'use client';

import { useRef } from 'react';
import type { IconName } from '../../foundations/Icon/Icon';
import { Button, type ButtonSize, type ButtonVariant } from '../Button/Button';

export interface FileButtonProps {
  accept: string;
  onFile: (file: File) => void;
  children: string;
  icon?: IconName;
  size?: ButtonSize;
  variant?: ButtonVariant;
  disabled?: boolean;
}

export function FileButton({ accept, onFile, children, icon, size, variant, disabled }: Readonly<FileButtonProps>) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button size={size} variant={variant} icon={icon} disabled={disabled} onClick={() => input.current?.click()}>
        {children}
      </Button>
      <input
        ref={input}
        type="file"
        accept={accept}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) onFile(file);
        }}
      />
    </>
  );
}

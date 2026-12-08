'use client';

import { useRef } from 'react';
import styles from './DocumentFrame.module.css';

export interface DocumentFrameProps {
  html: string;
  title: string;
  autoPrint?: boolean;
}

// A printable page from the API, shown whole and handed to the browser's print dialog once it has drawn.
export function DocumentFrame({ html, title, autoPrint }: Readonly<DocumentFrameProps>) {
  const frame = useRef<HTMLIFrameElement>(null);
  return (
    <iframe
      ref={frame}
      className={styles.frame}
      title={title}
      srcDoc={html}
      // The page is static API HTML: no scripts run in it, so a stray tag in a printed field can't act with the staff session.
      // allow-same-origin lets the portal call print() on it; allow-modals lets that print dialog open.
      sandbox="allow-same-origin allow-modals"
      onLoad={() => {
        const view = frame.current?.contentWindow;
        if (autoPrint && view) setTimeout(() => view.print(), 400);
      }}
    />
  );
}

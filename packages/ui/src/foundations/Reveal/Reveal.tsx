'use client';

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { cx } from '../../cx';
import styles from './Reveal.module.css';

export interface RevealProps {
  children: ReactNode;
  delay?: number;
  y?: number;
}

// Fades and lifts a block the first time it scrolls into view; per-index delays give a gentle stagger.
export function Reveal({ children, delay = 0, y = 14 }: Readonly<RevealProps>) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -6% 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className={cx(styles.reveal, seen && styles.seen)} style={{ '--reveal-delay': `${delay}ms`, '--reveal-y': `${y}px` } as CSSProperties}>
      {children}
    </div>
  );
}

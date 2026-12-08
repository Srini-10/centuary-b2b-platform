'use client';

import { fmtTime, greeting, todayLine } from '@cz/domain';
import { type ComponentType, type ReactNode, useEffect, useState } from 'react';
import { IconButton } from '../../components/IconButton/IconButton';
import { cx } from '../../cx';
import { Icon, type IconName } from '../../foundations/Icon/Icon';
import { Logo } from '../../foundations/Logo/Logo';
import { WovenMotif } from '../../foundations/WovenMotif/WovenMotif';
import { useNow } from '../../hooks/useNow';
import styles from './AdminShell.module.css';
import { SidebarProfile } from './SidebarProfile';

export interface ShellNavItem {
  key: string;
  label: string;
  icon: IconName;
  href: string;
}

export interface ShellNavGroup {
  key: string;
  label: string;
  icon: IconName;
  items: readonly string[];
}

export type ShellLink = ComponentType<{ href: string; className?: string; onClick?: () => void; children: ReactNode }>;

const PlainLink: ShellLink = ({ children, ...props }) => <a {...props}>{children}</a>;

export interface AdminShellProps {
  readonly items: readonly ShellNavItem[];
  readonly groups: readonly ShellNavGroup[];
  readonly current: string;
  readonly title: string;
  readonly user: { readonly name: string; readonly roleLabel: string };
  readonly badges?: Readonly<Partial<Record<string, number>>>;
  readonly onSignOut: () => void;
  readonly onChangePassword?: () => void;
  readonly footer?: ReactNode;
  // Sits directly above the account card, such as the company switcher.
  readonly beforeProfile?: ReactNode;
  readonly link?: ShellLink;
  readonly children: ReactNode;
}

export function AdminShell({ items, groups, current, title, user, badges = {}, onSignOut, onChangePassword, footer, beforeProfile, link: Link = PlainLink, children }: Readonly<AdminShellProps>) {
  const now = useNow();
  const [navOpen, setNavOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [shownFor, setShownFor] = useState(current);
  const firstName = user.name.split(' ')[0];

  // The section holding the open screen always unfolds, even when navigation came from elsewhere.
  if (shownFor !== current) {
    setShownFor(current);
    const group = groups.find((g) => g.items.includes(current));
    if (group) setOpenGroups((state) => ({ ...state, [group.key]: true }));
  }

  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1024px)');
    const close = () => wide.matches && setNavOpen(false);
    wide.addEventListener('change', close);
    return () => wide.removeEventListener('change', close);
  }, []);

  const badge = (count: number, on: boolean) => count > 0 && <span className={cx(styles.badge, on && styles.badgeOn)}>{count}</span>;

  const navLink = (item: ShellNavItem, child: boolean) => {
    const on = item.key === current;
    return (
      <Link key={item.key} href={item.href} onClick={() => setNavOpen(false)} className={cx(styles.item, child && styles.child, on && styles.active)}>
        {!child && (
          <span className={styles.navIcon}>
            <Icon name={item.icon} strokeWidth={on ? 2.3 : 2} />
          </span>
        )}
        <span className={styles.label}>{item.label}</span>
        {badge(badges[item.key] ?? 0, on)}
      </Link>
    );
  };

  const byKey = new Map(items.map((item) => [item.key, item]));

  return (
    <div className={styles.root}>
      {navOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          className={styles.scrim}
          onClick={() => setNavOpen(false)}
        />
      )}
      <aside className={cx(styles.aside, navOpen && styles.open)}>
        <div className={styles.asideTop}>
          <Logo />
          <span className={styles.close}>
            <IconButton name="X" title="Close menu" onClick={() => setNavOpen(false)} />
          </span>
        </div>
        <WovenMotif className={styles.woven} />
        {beforeProfile}
        <SidebarProfile name={user.name} roleLabel={user.roleLabel} onSignOut={onSignOut} onChangePassword={onChangePassword} />
        <nav className={styles.nav}>
          {groups.map((group) => {
            const list = group.items.flatMap((key) => byKey.get(key) ?? []);
            if (!list.length) return null;
            if (list.length === 1) return navLink(list[0]!, false);
            const active = list.some((item) => item.key === current);
            const open = openGroups[group.key] ?? active;
            const groupBadge = list.reduce((sum, item) => sum + (badges[item.key] ?? 0), 0);
            return (
              <div key={group.key} className={styles.group}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenGroups({ ...openGroups, [group.key]: !open })}
                  className={cx(styles.groupButton, active && !open && styles.groupActive)}
                >
                  <span className={styles.navIcon}>
                    <Icon name={group.icon} strokeWidth={active ? 2.3 : 2} />
                  </span>
                  <span className={styles.label}>{group.label}</span>
                  {!open && badge(groupBadge, false)}
                  <span className={cx(styles.chevron, open && styles.chevronOpen)}>
                    <Icon name="ChevronDown" size={14} />
                  </span>
                </button>
                {open && <div className={styles.children}>{list.map((item) => navLink(item, true))}</div>}
              </div>
            );
          })}
        </nav>
        {footer && <div className={styles.footer}>{footer}</div>}
      </aside>
      <div className={styles.main}>
        <header className={styles.header}>
          <button type="button" className={styles.menu} title="Open menu" aria-label="Open menu" onClick={() => setNavOpen(true)}>
            <Icon name="Menu" size={21} />
          </button>
          <div className={styles.titleBlock}>
            <div className={styles.title}>{title}</div>
            <div className={styles.sub} suppressHydrationWarning>
              <span className={styles.subWide}>
                {greeting(now)}, {firstName} · {todayLine(now)} ·{' '}
              </span>
              <span className={styles.subPhone}>{firstName} · </span>
              {fmtTime(now)}
            </div>
          </div>
          <span className={styles.platform}>Centuary B2B Ordering Platform</span>
        </header>
        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}

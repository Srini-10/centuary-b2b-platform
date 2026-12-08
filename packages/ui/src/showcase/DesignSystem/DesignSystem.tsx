'use client';

import { SegmentedControl } from '../../components/SegmentedControl/SegmentedControl';
import { cx } from '../../cx';
import { Logo } from '../../foundations/Logo/Logo';
import { useResolvedMode } from '../../hooks/useResolvedMode';
import { COLOR_MODES } from '../../theme/preferences';
import { useTheme } from '../../theme/ThemeProvider';
import { themeValues } from '../../theme/tokens.gen';
import { BrandSection } from '../sections/BrandSection';
import { ButtonsSection } from '../sections/ButtonsSection';
import { CardsSection } from '../sections/CardsSection';
import { ChipsSection } from '../sections/ChipsSection';
import { ColorsSection } from '../sections/ColorsSection';
import { CompareSection } from '../sections/CompareSection';
import { DataSection } from '../sections/DataSection';
import { ExtrasSection } from '../sections/ExtrasSection';
import { FormsSection } from '../sections/FormsSection';
import { IconsSection } from '../sections/IconsSection';
import { TypeSection } from '../sections/TypeSection';
import styles from './DesignSystem.module.css';

const SECTIONS = [
  ['brand', 'Brand'],
  ['colors', 'Colors'],
  ['type', 'Typography'],
  ['buttons', 'Buttons'],
  ['forms', 'Forms'],
  ['cards', 'Cards & surfaces'],
  ['chips', 'Status chips'],
  ['icons', 'Icons'],
  ['compare', 'Theme comparison'],
  ['extras', 'Extras'],
  ['data', 'Data & pickers'],
] as const;

// The living catalogue: every section renders from the active theme's tokens and the shared components.
export function DesignSystem() {
  const { theme, mode, misc, setTheme, setMode } = useTheme();
  const resolved = useResolvedMode();
  const values = themeValues[theme][resolved];
  const solid = misc.headerStyle === 'solid';
  const jump = (id: string) => document.getElementById(`ds-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <div className={styles.page}>
      <header className={cx(styles.header, solid && styles.solid)}>
        <Logo size={34} wordmark={false} light={solid} />
        <div className={styles.titles}>
          <div className={styles.name}>Centuary Design System</div>
          <div className={styles.tagline}>
            Rendering live from the <b>{values.name}</b> theme tokens — flip the theme switcher to compare.
          </div>
        </div>
        <div className={styles.spacer} />
        <nav className={styles.jumps} aria-label="Sections">
          {SECTIONS.map(([id, label]) => (
            <button key={id} type="button" className={styles.jump} onClick={() => jump(id)}>
              {label}
            </button>
          ))}
        </nav>
        <div className={styles.switches}>
          <SegmentedControl
            label="Theme"
            value={theme}
            onChange={setTheme}
            options={[
              { key: 'professional', label: 'Professional' },
              { key: 'modern', label: 'Modern' },
            ]}
          />
          <SegmentedControl
            label="Colour mode"
            value={mode}
            onChange={setMode}
            options={COLOR_MODES.map((key) => ({ key, label: key[0]!.toUpperCase() + key.slice(1) }))}
          />
        </div>
      </header>
      <main className={styles.content}>
        <BrandSection values={values} />
        <ColorsSection values={values} />
        <TypeSection values={values} />
        <ButtonsSection values={values} />
        <FormsSection />
        <CardsSection values={values} />
        <ChipsSection mode={resolved} />
        <IconsSection />
        <CompareSection theme={theme} />
        <ExtrasSection />
        <DataSection />
      </main>
    </div>
  );
}

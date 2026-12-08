'use client';

import { useState } from 'react';
import { Button } from '../../components/Button/Button';
import { Card } from '../../components/Card/Card';
import { IconButton } from '../../components/IconButton/IconButton';
import { useToast } from '../../components/Overlay/OverlayProvider';
import { Stepper } from '../../components/Stepper/Stepper';
import { Inline } from '../../foundations/Inline/Inline';
import { Stack } from '../../foundations/Stack/Stack';
import { DsSection } from '../parts/DsSection';
import { Spec } from '../parts/Spec';
import type { ThemeTokens } from '../values';
import styles from './sections.module.css';

export interface ButtonsSectionProps {
  values: ThemeTokens;
}

export function ButtonsSection({ values }: Readonly<ButtonsSectionProps>) {
  const toast = useToast();
  const [qty, setQty] = useState(0);
  return (
    <DsSection
      id="buttons"
      number="04"
      title="Buttons"
      sub={
        <>
          Radius <Spec>{values.radius.button}px</Spec> · heights <Spec>28 / {values.space.controlH} / 46 px</Spec> · primary rests on {values.color.primary},
          hovers {values.color.primaryHover}.
        </>
      }
    >
      <Card>
        <Stack gap={16}>
          <Inline gap={10}>
            <Button onClick={() => toast('Primary action')}>Primary</Button>
            <Button variant="secondary" onClick={() => toast('Secondary action')}>
              Secondary
            </Button>
            <Button variant="outline" onClick={() => toast('Outline action')}>
              Outline
            </Button>
            <Button variant="ghost" onClick={() => toast('Ghost action')}>
              Ghost
            </Button>
            <Button variant="destructive" icon="Trash2" onClick={() => toast('Careful — destructive', 'err')}>
              Destructive
            </Button>
            <Button disabled>Disabled</Button>
            <IconButton name="Pencil" title="Icon-only" onClick={() => toast('Icon-only button')} />
          </Inline>
          <Inline gap={10}>
            <Button size="sm" icon="Plus" onClick={() => toast('Small')}>
              Small
            </Button>
            <Button size="md" icon="Plus" onClick={() => toast('Medium')}>
              Medium
            </Button>
            <Button size="lg" icon="Plus" onClick={() => toast('Large')}>
              Large
            </Button>
            <div className={styles.addDemo}>
              <Stepper compact qty={qty} step={50} onChange={(next) => setQty(next < 50 ? 0 : next)} />
              <Spec wrap>&quot;ADD&quot; → stepper — Modern: white ADD with red border, becomes a solid red stepper once added</Spec>
            </div>
          </Inline>
        </Stack>
      </Card>
    </DsSection>
  );
}

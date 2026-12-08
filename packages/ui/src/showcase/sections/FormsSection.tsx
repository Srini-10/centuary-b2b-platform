'use client';

import { useState } from 'react';
import { Card } from '../../components/Card/Card';
import { Checkbox } from '../../components/Checkbox/Checkbox';
import { Field } from '../../components/Field/Field';
import { useToast } from '../../components/Overlay/OverlayProvider';
import { SearchBar } from '../../components/SearchBar/SearchBar';
import { Select } from '../../components/Select/Select';
import { Stepper } from '../../components/Stepper/Stepper';
import { TextInput } from '../../components/TextInput/TextInput';
import { Toggle } from '../../components/Toggle/Toggle';
import { Grid } from '../../foundations/Grid/Grid';
import { Inline } from '../../foundations/Inline/Inline';
import { DsSection } from '../parts/DsSection';
import styles from './sections.module.css';

export function FormsSection() {
  const toast = useToast();
  const [name, setName] = useState('Sri Lakshmi Textiles');
  const [gst, setGst] = useState('33AAB-BAD');
  const [fabric, setFabric] = useState('Cotton Poplin');
  const [search, setSearch] = useState('');
  const [toggle, setToggle] = useState(true);
  const [stock, setStock] = useState(true);
  const [qty, setQty] = useState(500);
  return (
    <DsSection id="forms" number="05" title="Form elements" sub="Focus draws the brand ring; errors switch the border and message to the deep error red.">
      <Card>
        <Grid min={230} gap={16}>
          <Field label="Input (click to focus)">
            <TextInput value={name} onChange={setName} />
          </Field>
          <Field label="Input — error state" error="GST number looks invalid">
            <TextInput value={gst} onChange={setGst} />
          </Field>
          <Field label="Dropdown">
            <Select value={fabric} onChange={setFabric} options={['Cotton Poplin', 'Voile', 'Suiting']} />
          </Field>
          <Field label="Search bar">
            <SearchBar value={search} onChange={setSearch} placeholder="Search fabrics" />
          </Field>
          <Field label="Toggle & checkbox">
            <div className={styles.controlRow}>
              <Inline gap={18}>
                <Toggle
                  label="Toggle"
                  on={toggle}
                  onChange={(on) => {
                    setToggle(on);
                    toast('Toggled');
                  }}
                />
                <Checkbox
                  on={stock}
                  label="In stock only"
                  onChange={(on) => {
                    setStock(on);
                    toast('Checked');
                  }}
                />
              </Inline>
            </div>
          </Field>
          <Field label="Quantity stepper">
            <div className={styles.controlRow}>
              <Stepper qty={qty} step={50} onChange={setQty} />
            </div>
          </Field>
        </Grid>
      </Card>
    </DsSection>
  );
}

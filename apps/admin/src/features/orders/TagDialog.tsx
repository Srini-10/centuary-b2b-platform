'use client';

import type { OrderDetail } from '@cz/contracts';
import { ORDER_TAGS } from '@cz/domain';
import { AddInput, Button, Field, Icon, Inline, Modal, Stack, Text, ToggleChips } from '@cz/ui';
import { useState } from 'react';

export interface TagDialogProps {
  order: OrderDetail;
  busy: boolean;
  onClose: () => void;
  onSave: (tags: string[]) => void;
}

export function TagDialog({
  order,
  busy,
  onClose,
  onSave,
}: Readonly<TagDialogProps>) {
  const [tags, setTags] = useState<string[]>(order.tags ?? []);
  const [custom, setCustom] = useState('');
  const presets = [...ORDER_TAGS, ...tags.filter((tag) => !(ORDER_TAGS as readonly string[]).includes(tag))];
  const add = () => {
    const tag = custom.trim();
    if (!tag) return;
    if (!tags.includes(tag)) setTags([...tags, tag]);
    setCustom('');
  };
  return (
    <Modal
      title={`Tag ${order.ref}`}
      icon="Tag"
      width={440}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button icon="Check" busy={busy} onClick={() => onSave(tags)}>
            Save tags
          </Button>
        </>
      }
    >
      <Stack gap={13}>
        <Inline gap={7} align="start" nowrap>
          <Icon name="Lock" size={13} tone="mid" />
          <Text size={11.5} tone="mid" leading="relaxed">
            Internal only — tags help the office manage the order and are never shown to the party or agent.
          </Text>
        </Inline>
        <Field label="Tags">
          <ToggleChips label="Tags" options={presets} value={tags} onChange={setTags} />
        </Field>
        <Field label="Add your own" hint="Press Add or Enter">
          <AddInput value={custom} onChange={setCustom} onAdd={add} placeholder="e.g. Export lot" />
        </Field>
      </Stack>
    </Modal>
  );
}

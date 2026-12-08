'use client';

import { type Company, type CompanyInput, companyInputSchema } from '@cz/contracts';
import { fmtDT } from '@cz/domain';
import { Button, Callout, Drawer, Field, FormGrid, KeyValueRow, SectionTitle, Select, Stack, Text, TextInput, TogglePanel, useToast } from '@cz/ui';
import { useForm } from '@/lib/form';
import { inputOf, useUpdateCompany } from './queries';

type Letterhead = CompanyInput['letterhead'];
type LetterheadTextKey = Exclude<keyof Letterhead, 'bank'>;
type Ledgers = CompanyInput['tallyLedgers'];

const LETTERHEAD: { key: LetterheadTextKey; label: string; wide?: boolean }[] = [
  { key: 'name', label: 'Name as printed', wide: true },
  { key: 'office', label: 'Office line', wide: true },
  { key: 'addr', label: 'Address', wide: true },
  { key: 'gstin', label: 'GSTIN' },
  { key: 'cin', label: 'CIN' },
  { key: 'udyam', label: 'UDYAM Reg No.', wide: true },
  { key: 'phone', label: 'Phone' },
  { key: 'mobile', label: 'Mobile' },
  { key: 'offMobile', label: 'Office mobile' },
  { key: 'email', label: 'Email' },
  { key: 'jurisdiction', label: 'Jurisdiction line' },
];

// A ledger picked from the names Tally reported; the ones typed by hand stay editable until Tally has been read.
type ListKey = 'salesLedgers' | 'bankLedgers';
const LEDGERS: { key: keyof Ledgers; label: string; list?: ListKey; hint?: string }[] = [
  { key: 'sales', label: 'Seller ledger (sales ledger)', list: 'salesLedgers', hint: 'Optional — Sales Orders post to the party ledger; this is kept for reference' },
  { key: 'discount', label: 'Discount ledger' },
  { key: 'cgst', label: 'CGST ledger' },
  { key: 'sgst', label: 'SGST ledger' },
  { key: 'igst', label: 'IGST ledger' },
  { key: 'debtors', label: 'Party group' },
  { key: 'bank', label: 'Bank ledger', list: 'bankLedgers', hint: 'Payments by UPI, cheque or transfer are received here' },
  { key: 'cash', label: 'Cash ledger', list: 'bankLedgers', hint: 'Cash payments are received here' },
];

export interface CompanyDrawerProps {
  company: Company;
  onClose: () => void;
}

// A company's letterhead for its documents, and the Tally ledgers its Sales Orders book to.
export function CompanyDrawer({ company, onClose }: Readonly<CompanyDrawerProps>) {
  const toast = useToast();
  const update = useUpdateCompany();
  const form = useForm<CompanyInput>(inputOf(company), companyInputSchema);
  const { values, set, errors } = form;
  const setLetterhead = (key: LetterheadTextKey, value: string) => set('letterhead', { ...values.letterhead, [key]: value });
  const setBank = (key: 'name' | 'account' | 'branchIfsc', value: string) =>
    set('letterhead', {
      ...values.letterhead,
      bank: { ...(values.letterhead.bank ?? { name: '', account: '', branchIfsc: '' }), [key]: value },
    });
  const setLedger = (key: keyof Ledgers, value: string) => set('tallyLedgers', { ...values.tallyLedgers, [key]: value });
  const snap = company.snapshot;
  const fetched = company.tallyLists.fetchedAt;
  // What Tally says the company is, to start the letterhead from.
  const copyTallyDetails = () =>
    set('letterhead', {
      ...values.letterhead,
      name: snap.mailingName || snap.formalName || company.tallyName,
      addr: [...snap.address, [snap.state, snap.pin].filter(Boolean).join(' – ')].filter(Boolean).join(', '),
      gstin: snap.gstin,
      ...(snap.email ? { email: snap.email } : {}),
      ...(snap.cin ? { cin: snap.cin } : {}),
      ...(snap.udyam ? { udyam: snap.udyam } : {}),
      ...(snap.bank ? { bank: snap.bank } : {}),
    });

  const submit = () =>
    form.submit(async (input) => {
      await update.mutateAsync({ id: company.id, input });
      toast('Company saved');
      onClose();
    });

  return (
    <Drawer
      title={company.tallyName}
      sub={company.snapshot.formalName || 'As loaded in TallyPrime'}
      width={560}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button busy={form.busy} icon="Check" disabled={form.busy} onClick={submit}>
            Save company
          </Button>
        </>
      }
    >
      <Stack gap={14}>
        <TogglePanel
          title="Work with this company"
          sub={company.isDefault ? 'The default company stays switched on' : 'Adds it to the company switcher and syncs it with Tally'}
          on={values.enabled}
          disabled={company.isDefault}
          onChange={(on) => set('enabled', on)}
        />
        <TogglePanel
          title="Default company"
          sub="Opens first for staff and agents who haven't chosen one"
          on={values.isDefault}
          disabled={company.isDefault}
          onChange={(on) => set('isDefault', on)}
        />
        <SectionTitle right={<Button size="sm" variant="outline" icon="RefreshCw" onClick={copyTallyDetails}>Use Tally&apos;s details</Button>}>
          Seller details from Tally
        </SectionTitle>
        <div>
          <KeyValueRow label="Company" value={snap.mailingName || snap.formalName || company.tallyName} />
          <KeyValueRow label="Address" value={[...snap.address, [snap.state, snap.pin].filter(Boolean).join(' – ')].filter(Boolean).join(', ') || '—'} />
          <KeyValueRow label="GSTIN" value={snap.gstin || '—'} />
          {snap.email && <KeyValueRow label="Email" value={snap.email} />}
          {snap.cin && <KeyValueRow label="CIN" value={snap.cin} />}
          {snap.udyam && <KeyValueRow label="UDYAM" value={snap.udyam} />}
          <KeyValueRow
            label="Bank"
            value={snap.bank ? [snap.bank.name, snap.bank.account, snap.bank.branchIfsc].filter(Boolean).join(' · ') : '—'}
            divider={false}
          />
        </div>
        <Text size={11.5} tone="soft" block>
          Read from the company master in Tally. Press the button to copy them into the letterhead below, then save.
        </Text>
        <SectionTitle>Letterhead</SectionTitle>
        <Text size={11.5} tone="soft" block>
          Printed on this company&apos;s order forms, invoices, packing slips, proformas and pricelists. Blank fields start from what Tally reports.
        </Text>
        <FormGrid>
          {LETTERHEAD.map(({ key, label, wide }) => (
            <Field key={key} label={label} wide={wide} required={key === 'name'} error={errors[`letterhead.${key}`]}>
              <TextInput value={values.letterhead[key] ?? ''} onChange={(value) => setLetterhead(key, value)} />
            </Field>
          ))}
          <Field label="Bank Name">
            <TextInput value={values.letterhead.bank?.name ?? ''} onChange={(value) => setBank('name', value)} />
          </Field>
          <Field label="Bank A/c No.">
            <TextInput value={values.letterhead.bank?.account ?? ''} onChange={(value) => setBank('account', value)} />
          </Field>
          <Field label="Branch & IFS Code" wide>
            <TextInput value={values.letterhead.bank?.branchIfsc ?? ''} onChange={(value) => setBank('branchIfsc', value)} />
          </Field>
        </FormGrid>
        <SectionTitle>Tally ledgers for Sales Orders</SectionTitle>
        <Text size={11.5} tone="soft" block>
          {fetched ? `Ledger names were read from Tally on ${fmtDT(fetched)}; pick them from the lists.` : 'Named exactly as in this company\'s Tally. Once Tally has been read, the sales and bank ledgers become lists to pick from.'}
        </Text>
        <FormGrid>
          {LEDGERS.map(({ key, label, list, hint }) => {
            const names = list ? company.tallyLists[list] : [];
            // The saved name stays selectable even if Tally no longer lists it.
            const options = [...new Set([...names, ...(values.tallyLedgers[key] ? [values.tallyLedgers[key]] : [])])];
            return (
              <Field key={key} label={label} required={key !== 'bank' && key !== 'cash'} hint={hint} error={errors[`tallyLedgers.${key}`]}>
                {names.length ? (
                  <Select value={values.tallyLedgers[key]} onChange={(value) => setLedger(key, value)} options={options} />
                ) : (
                  <TextInput value={values.tallyLedgers[key]} onChange={(value) => setLedger(key, value)} />
                )}
              </Field>
            );
          })}
        </FormGrid>
        {errors.form && (
          <Callout icon="AlertTriangle" tone="error">
            {errors.form}
          </Callout>
        )}
      </Stack>
    </Drawer>
  );
}

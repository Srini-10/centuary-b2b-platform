'use client';
/* eslint-disable react/forbid-dom-props, react/forbid-component-props */

import { type TallyError, type TallyKey, type TallyRun, tallySettingsInputSchema, type TallyView } from '@cz/contracts';
import { fmtDate, fmtDT, TALLY_FLOWS } from '@cz/domain';
import {
  Badge,
  Button,
  Callout,
  Card,
  CredentialsDialog,
  type DataColumn,
  DataTable,
  Field,
  Inline,
  Modal,
  SectionTitle,
  SkeletonTally,
  Stack,
  SyncProgress,
  TableCard,
  Text,
  TextInput,
  TogglePanel,
  useConfirm,
  useToast,
} from '@cz/ui';
import { useState } from 'react';
import styles from './TallyScreen.module.css';
import { useForm } from '@/lib/form';
import { useSession } from '@/lib/session-context';
import { useInvoice, useInvoiceCommand } from '../invoices/queries';
import { RecordPaymentDialog } from '../payments/RecordPaymentDialog';
import { LoadState } from '../shell/LoadState';
import { ConfirmBrakeDialog } from './ConfirmBrakeDialog';
import { ManualInvoiceDialog } from './ManualInvoiceDialog';
import { useConfirmBrakeCancellations, useIssueConnectorKey, useIssueV2ConnectorToken, useManualInvoice, useResolveTallyError, useRetryTallyError, useSaveTallySettings, useSetConnectorKey, useSyncNow, useTally, type V2ConnectorTokenResult } from './queries';

const RUN_TONES = { Success: 'ok', Partial: 'warn', Failed: 'err', Running: 'info' } as const;
const seconds = (r: TallyRun) => (r.finishedAt ? Math.max(1, Math.round((Date.parse(r.finishedAt) - Date.parse(r.startedAt)) / 1000)) : 0);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

// The result of a finished sync, worded as the prototype's toast.
export function syncResult(run: TallyRun) {
  if (run.status === 'Failed') return `Tally sync failed — ${run.error || 'see the error log'}`;
  if (!run.invoices) {
    return `Tally sync completed — ${run.records} records updated`;
  }
  const orderWord = run.invoices === 1 ? 'order' : 'orders';
  return `Tally sync completed — ${plural(run.invoices, 'invoice')} pulled, ${orderWord} moved to Invoice Generated`;
}

const renderFlowDirCell = (f: (typeof TALLY_FLOWS)[number]) => (
  <Badge tone={f.dir === 'both' ? 'brand' : 'mute'}>{DIRECTION_LABELS[f.dir]}</Badge>
);

const flows: DataColumn<(typeof TALLY_FLOWS)[number]>[] = [
  { header: 'Data', cell: (f) => f.label },
  { header: 'Direction', cell: renderFlowDirCell },
  { header: 'What moves', cell: (f) => FLOW_NOTES[f.key] },
];

function buildErrorColumns(
  retrying: boolean,
  onRetry: (e: TallyError) => void,
  onManual: (e: TallyError) => void,
  onConfirmBrake: (e: TallyError) => void,
): DataColumn<TallyError>[] {
  return [
    { header: 'Time', cell: (e) => fmtDT(e.at) },
    { header: 'Reference', cell: (e) => e.ref },
    { header: 'Error', cell: renderErrorMessageCell },
    { header: 'Status', cell: renderErrorStatusCell },
    {
      header: 'Fallback',
      cell: (e) => (
        <ErrorFallbackCell
          error={e}
          retrying={retrying}
          onRetry={onRetry}
          onManual={onManual}
          onConfirmBrake={onConfirmBrake}
        />
      ),
    },
  ];
}

const renderRunStatusCell = (r: TallyRun) => <Badge tone={RUN_TONES[r.status]}>{r.status}</Badge>;

const runs: DataColumn<TallyRun>[] = [
  { header: 'Time', cell: (r) => fmtDT(r.finishedAt ?? r.startedAt) },
  { header: 'Type', cell: (r) => r.type },
  { header: 'Records', right: true, cell: (r) => r.records },
  { header: 'Duration', right: true, cell: (r) => `${seconds(r)}s` },
  { header: 'Status', cell: renderRunStatusCell },
];

const renderErrorMessageCell = (e: TallyError) => (
  <div style={{ minWidth: 320, whiteSpace: 'normal', wordBreak: 'break-word', lineHeight: 1.45 }}>
    <Text size={12}>{e.message}</Text>
  </div>
);

const renderErrorStatusCell = (e: TallyError) => (
  <Badge tone={e.resolved ? 'ok' : 'err'}>{e.resolved ? 'Resolved' : 'Open'}</Badge>
);

function ErrorFallbackCell({
  error,
  retrying,
  onRetry,
  onManual,
  onConfirmBrake,
}: Readonly<{
  error: TallyError;
  retrying: boolean;
  onRetry: (e: TallyError) => void;
  onManual: (e: TallyError) => void;
  onConfirmBrake: (e: TallyError) => void;
}>) {
  if (error.resolved) {
    return (
      <Text size={11} tone="faint">
        —
      </Text>
    );
  }
  if (error.ref === 'MASS_CANCEL_BRAKE') {
    return (
      <Button
        size="sm"
        variant="destructive"
        icon="AlertTriangle"
        onClick={() => onConfirmBrake(error)}
      >
        Review cancellations
      </Button>
    );
  }
  return (
    <Stack gap={5} align="start">
      <Button
        size="sm"
        variant="outline"
        icon="RefreshCcwDot"
        disabled={retrying}
        onClick={() => onRetry(error)}
      >
        Retry
      </Button>
      <Button size="sm" variant="secondary" icon="PenLine" onClick={() => onManual(error)}>
        Enter manually
      </Button>
    </Stack>
  );
}

export function TallyScreen() {
  const tally = useTally();
  return <LoadState query={tally} loading={<SkeletonTally />}>{(view) => <Tally view={view} />}</LoadState>;
}

function Tally({ view }: Readonly<{ view: TallyView }>) {
  const { can, companyId } = useSession();
  const toast = useToast();
  const confirm = useConfirm();
  const setup = can('manageMasters');
  const save = useSaveTallySettings();
  const issue = useIssueConnectorKey();
  const issueV2Token = useIssueV2ConnectorToken();
  const setConnectorKey = useSetConnectorKey();
  const retry = useRetryTallyError();
  const resolve = useResolveTallyError();
  const confirmBrake = useConfirmBrakeCancellations();
  const manual = useManualInvoice();
  const [key, setKey] = useState<TallyKey | null>(null);
  const [v2Token, setV2Token] = useState<V2ConnectorTokenResult | null>(null);
  const [manualKeyOpen, setManualKeyOpen] = useState(false);
  const [entering, setEntering] = useState<TallyError | null>(null);
  const [reviewingBrake, setReviewingBrake] = useState<TallyError | null>(null);
  const fail = (error: Error) => toast(error.message, 'err');
  const sync = useSyncNow((run) => toast(syncResult(run), run.status === 'Failed' ? 'err' : 'ok'));
  // The URL and sync user are saved together with a button, not on every keystroke (D20).
  const form = useForm({ url: view.url, syncUser: view.syncUser }, tallySettingsInputSchema, (v) => ({ ...v, autoSync: view.autoSync, intervalMinutes: view.intervalMinutes }));
  const dirty = form.values.url !== view.url || form.values.syncUser !== view.syncUser;
  const progress = view.running ?? (view.queued || sync.busy ? { step: view.online ? 'Waiting for the Tally PC to pick this up…' : 'Connector offline — the sync runs when the Tally PC is back', pct: 2 } : null);

  const newKey = () =>
    confirm({
      title: view.keyHint ? 'Replace the connector key?' : 'Generate a connector key?',
      confirmLabel: view.keyHint ? 'Replace key' : 'Generate key',
      danger: Boolean(view.keyHint),
      body: view.keyHint
        ? 'The connector on the Tally PC stops syncing until the new key is pasted into it.'
        : 'Paste the key into the connector on the Tally PC. It is shown only once.',
      onConfirm: () => issue.mutate(undefined, { onSuccess: setKey, onError: fail }),
    });

  // An invoice is typed in from its PDF, a receipt recorded on its invoice; anything else is marked as handled.
  const enterManually = (e: TallyError) => {
    if (e.receipt && !e.receipt.invoiceId) return toast(`${e.receipt.invoiceNumber} isn't in the platform yet — enter the invoice first`, 'err');
    if (e.invoice || e.receipt) return setEntering(e);
    confirm({
      title: `Mark ${e.ref} resolved?`,
      confirmLabel: 'Mark resolved',
      body: 'Use this once the value has been entered by hand in the platform.',
      onConfirm: () => resolve.mutate({ id: e.id, resolution: 'Entered manually' }, { onSuccess: () => toast(`Manual entry recorded for ${e.ref}`), onError: fail }),
    });
  };

  const handleRetry = (e: TallyError) =>
    retry.mutate(e.id, {
      onSuccess: () => toast(e.invoice || e.receipt ? `${e.ref} went through` : `Retrying ${e.ref} against Tally…`),
      onError: fail,
    });

  const errors = buildErrorColumns(retry.isPending, handleRetry, enterManually, setReviewingBrake);

  return (
    <>
      <div className={styles.grid}>
        <Card pad={0} className={styles.sectionCard}>
          <div className={styles.sectionHead}>
            <SectionTitle>Connection settings</SectionTitle>
          </div>
          <div className={styles.sectionBody}>
            <Stack gap={13}>
              <Field label="Tally server URL" error={form.errors.url}>
                <TextInput value={form.values.url} onChange={(v) => form.set('url', v)} disabled={!setup} error={Boolean(form.errors.url)} />
              </Field>
              <Field label="Sync user" error={form.errors.syncUser || form.errors.form}>
                <TextInput value={form.values.syncUser} onChange={(v) => form.set('syncUser', v)} disabled={!setup} error={Boolean(form.errors.syncUser)} />
              </Field>
              {dirty && (
                <Inline gap={8}>
                  <Button busy={form.busy} size="sm" icon="Check" disabled={form.busy} onClick={() => form.submit((input) => save.mutateAsync(input).then(() => toast('Tally settings saved')))}>
                    Save settings
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => form.setValues({ url: view.url, syncUser: view.syncUser })}>
                    Discard
                  </Button>
                </Inline>
              )}
              <Field label="API key" hint={view.keyHint ? `Issued ${fmtDate(view.keyIssuedAt!)} · ends …${view.keyHint}` : 'Generate a key or enter the key from the connector on the Tally PC'}>
                <TextInput type="password" value={view.keyHint ? `cztally_${view.keyHint.padStart(36, '•')}` : ''} onChange={() => undefined} placeholder="Not issued yet" />
              </Field>
              {setup && (
                <Inline gap={8}>
                  <Button size="sm" variant="outline" icon="KeyRound" disabled={issue.isPending || setConnectorKey.isPending} onClick={newKey}>
                    {view.keyHint ? 'Generate new key' : 'Generate key'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    icon="ShieldCheck"
                    disabled={!companyId || issueV2Token.isPending}
                    onClick={() =>
                      companyId &&
                      issueV2Token.mutate(
                        { companyId },
                        {
                          onSuccess: (res) => {
                            setV2Token(res);
                            toast('V2 connector token issued');
                          },
                          onError: fail,
                        },
                      )
                    }
                  >
                    Generate V2 token
                  </Button>
                  <Button size="sm" variant="outline" icon="Pencil" disabled={issue.isPending || setConnectorKey.isPending} onClick={() => setManualKeyOpen(true)}>
                    Enter key manually
                  </Button>
                  <Button size="sm" variant="outline" icon="Download" onClick={() => window.open('/centuary-tally-connector.cjs', '_blank')}>
                    Download connector (.cjs)
                  </Button>
                </Inline>
              )}
              {v2Token && (
                <Inline gap={8} align="center">
                  <Text size={12} tone="soft">
                    V2 Company ID: <code>{v2Token.companyId}</code> · Token: <code>{v2Token.token.slice(0, 24)}…</code>
                  </Text>
                  <Button
                    size="sm"
                    variant="outline"
                    icon="Copy"
                    onClick={() => {
                      navigator.clipboard
                        ?.writeText(JSON.stringify({ companyId: v2Token.companyId, key: v2Token.token }, null, 2))
                        .then(
                          () => toast('Copied V2 companyId & token'),
                          () => toast('Could not copy to clipboard', 'err'),
                        );
                    }}
                  >
                    Copy V2 credentials
                  </Button>
                </Inline>
              )}
              <TogglePanel
                title={`Auto-sync every ${view.intervalMinutes} minutes`}
                sub="Invoices, payments, stock and masters"
                on={view.autoSync}
                disabled={!setup || save.isPending}
                onChange={(on) =>
                  save.mutate(
                    { url: view.url, syncUser: view.syncUser, autoSync: on, intervalMinutes: view.intervalMinutes },
                    { onSuccess: () => toast(on ? 'Auto-sync enabled' : 'Auto-sync paused'), onError: fail },
                  )
                }
              />
              {progress ? (
                <SyncProgress step={progress.step} pct={progress.pct} />
              ) : (
                <Button icon="RefreshCw" disabled={!view.keyHint} onClick={() => sync.start().catch(fail)}>
                  Sync now
                </Button>
              )}
              <Stack gap={4}>
                <Text size={11} tone="soft">
                  Last synced {view.lastSyncAt ? fmtDT(view.lastSyncAt) : 'never'}
                </Text>
                <Text size={11} tone="soft">
                  {connectorLine(view)}
                </Text>
                {view.pendingPush > 0 && (
                  <Text size={11} tone="soft">
                    {`${view.pendingPush} change${view.pendingPush === 1 ? '' : 's'} waiting to reach Tally`}
                  </Text>
                )}
              </Stack>
              {!view.salesLedgerConfigured && (
                <Callout icon="AlertTriangle" tone="pending">
                  No sales ledger is configured for this company — orders will use the fallback ledger{' '}
                  <strong>Intra State Sales</strong> / <strong>Interstate Sales</strong>. Set{' '}
                  <strong>Seller ledger (sales ledger)</strong> under Companies → Tally ledgers.
                </Callout>
              )}
            </Stack>
          </div>
        </Card>

        <TableCard
          className={styles.sectionCard}
          title="Data direction"
          note="Orders and payments sync both ways; everything else moves one way. Orders reach Tally only after approval."
        >
          <DataTable minWidth={480} columns={flows} rows={TALLY_FLOWS} rowKey={(f) => f.key} empty={null} />
        </TableCard>

        <TableCard className={styles.sectionCard} title="Sync log">
          <DataTable minWidth={480} columns={runs} rows={view.runs} rowKey={(r) => r.id} empty={null} />
        </TableCard>

        <TableCard
          className={styles.sectionCard}
          title="Error log"
          note="Payment status syncs automatically; when a voucher fails, retry it or post the value manually here."
        >
          <DataTable minWidth={720} columns={errors} rows={view.errors} rowKey={(e) => e.id} empty={null} />
        </TableCard>
      </div>

      {key && (
        <CredentialsDialog
          title="Connector key"
          secret={{ label: 'Connector key', value: key.key, note: 'Paste it into the connector on the Tally PC. It is shown only now; generating another key replaces it.' }}
          onClose={() => setKey(null)}
        />
      )}
      {manualKeyOpen && (
        <ManualKeyDialog
          onClose={() => setManualKeyOpen(false)}
          onSave={async (manualKey) => {
            await setConnectorKey.mutateAsync(manualKey);
            toast('Connector key updated');
          }}
        />
      )}
      {entering?.invoice && (
        <ManualInvoiceDialog
          from={entering.invoice}
          onClose={() => setEntering(null)}
          onSave={async (input) => {
            await manual.mutateAsync({ ...input, errorId: entering.id });
            setEntering(null);
            toast(`Manual entry recorded for ${entering.ref}`);
          }}
        />
      )}
      {entering?.receipt && <ReceiptEntry error={entering} onClose={() => setEntering(null)} />}
      {reviewingBrake && (
        <ConfirmBrakeDialog
          error={reviewingBrake}
          onClose={() => setReviewingBrake(null)}
          onConfirm={async (input) => {
            await confirmBrake.mutateAsync({ id: reviewingBrake.id, input });
            setReviewingBrake(null);
          }}
        />
      )}
    </>
  );
}

const DIRECTION_LABELS = { both: 'Two-way ⇄', toTally: 'App → Tally', fromTally: 'Tally → App' } as const;
const FLOW_NOTES: Record<string, string> = {
  orders: 'App → Tally on approval, with dispatch details and a narration; the Sales Order number and the invoice, LR and dispatch come back',
  payments: 'Payments recorded in the app are written to Tally as receipts; receipts entered in Tally come back, matched so none is counted twice',
  products: "Sort no., Wth, Under, Category and Price are written onto the Tally stock item — the price into the price level these books hold for it; Sort no., Wth, Under, Category and that level's rate are read back. The Short number and the accountant's Part No. stay as they are",
  stockItems: 'Tally stock items become products',
  invoices: 'Raised in Tally, pulled into the app',
  ledgers: 'The sales and bank ledgers are picked from the ones Tally reports',
  categories: 'A category added or renamed in the app becomes a Tally stock category; a rename in Tally comes back',
  stock: 'Read-only in the app',
};

// Where the connector stands, from its last check-in.
function connectorLine(view: TallyView) {
  if (!view.keyHint) return 'No connector yet — generate a key and install the connector on the Tally PC.';
  if (!view.seenAt) return "Waiting for the connector's first check-in.";
  if (!view.online) return `Connector offline since ${fmtDT(view.seenAt)} — is the Tally PC on?`;
  if (!view.tallyReachable) return "Connector online, but TallyPrime isn't answering on the Tally PC — is it open with its server on?";
  return view.loaded ? `Connector online · ${view.company} loaded in Tally` : `Connector online, but ${view.company} isn't loaded in TallyPrime — load it there to sync`;
}

// A receipt that failed to sync is recorded on its invoice by hand, then marked as entered.
function ReceiptEntry({ error, onClose }: Readonly<{ error: TallyError; onClose: () => void }>) {
  const toast = useToast();
  const receipt = error.receipt!;
  const invoice = useInvoice(receipt.invoiceId);
  const command = useInvoiceCommand(receipt.invoiceId!);
  const resolve = useResolveTallyError();
  if (!invoice.data) return null;
  const inv = invoice.data;
  return (
    <RecordPaymentDialog
      invoice={{ number: inv.number ?? inv.ref, total: inv.figures.total, paid: inv.paid, version: inv.version }}
      initial={{ method: receipt.method, ref: receipt.ref, amount: receipt.amount }}
      onClose={onClose}
      onSave={async (input) => {
        await command.mutateAsync({ action: 'payments', body: input });
        await resolve.mutateAsync({ id: error.id, resolution: 'Entered manually' });
        onClose();
        toast(`Manual entry recorded for ${error.ref}`);
      }}
    />
  );
}

function ManualKeyDialog({ onClose, onSave }: Readonly<{ onClose: () => void; onSave: (key: string) => Promise<unknown> }>) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const trimmed = value.trim();
    if (!trimmed) {
      setError('Enter the connector key');
      return;
    }
    if (!trimmed.startsWith('cztally_') && trimmed.length < 16) {
      setError('Key should start with cztally_ or have at least 16 characters');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onSave(trimmed);
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Enter connector key manually"
      icon="KeyRound"
      width={480}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button busy={busy} icon="Check" disabled={busy || !value.trim()} onClick={submit}>
            Save key
          </Button>
        </>
      }
    >
      <Stack gap={13}>
        <Text size={13} tone="soft">
          Enter or paste the connector key already configured on the Tally PC (e.g. from connector.json). The platform stores its SHA-256 hash so the connector can authenticate immediately.
        </Text>
        <Field label="Connector key" required error={error ?? undefined}>
          <TextInput
            value={value}
            onChange={(val) => {
              setValue(val);
              if (error) setError(null);
            }}
            placeholder="cztally_..."
            error={Boolean(error)}
          />
        </Field>
      </Stack>
    </Modal>
  );
}

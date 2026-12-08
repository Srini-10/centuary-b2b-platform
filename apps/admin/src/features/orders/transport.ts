import { partyDefaults } from './party-defaults';

// Leave transport blank unless the party's Tally ledger (or prior order) supplies one so the salesperson selects it explicitly.
export const PREFERRED_TRANSPORT = '';

export const transportDefault = () => '';

export function computeTransportState(
  picked: { transport?: string | null; transportName?: string | null; lastTransport?: string | null; address?: string | null } | undefined,
  knownTransports: readonly string[],
  transport: string | null,
) {
  const partyTransport = picked ? partyDefaults(picked).transport : '';
  const isPartyTransportInList = partyTransport
    ? knownTransports.some((t) => t.trim().toLowerCase() === partyTransport.trim().toLowerCase())
    : false;
  const transportOptions = [
    ...new Set([
      ...knownTransports,
      ...(partyTransport ? [partyTransport] : []),
    ].filter(Boolean)),
  ];
  const chosenTransport = transport ?? partyTransport;
  return { partyTransport, isPartyTransportInList, transportOptions, chosenTransport };
}

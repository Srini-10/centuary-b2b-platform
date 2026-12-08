import { describe, expect, it } from 'vitest';
import { computeTransportState, transportDefault } from '../src/features/orders/transport';

const transports = ["Customer's own transporter", 'KPN Travels', 'Kataria Transport Company', 'VRL Transport'];

describe('The transporter a new party order starts on', () => {
  it('stays empty instead of auto-selecting Kataria Transport Company when none is fetched', () => {
    expect(transportDefault()).toBe('');
  });

  it('leaves chosenTransport empty and omits Kataria when not present in Tally transports', () => {
    const state = computeTransportState({ transportName: '', lastTransport: '' }, ['KPN Travels', 'VRL Transport'], null);
    expect(state.chosenTransport).toBe('');
    expect(state.transportOptions).toEqual(['KPN Travels', 'VRL Transport']);
    expect(state.transportOptions).not.toContain('Kataria Transport Company');
  });

  it('keeps Kataria selectable in options without auto-selecting it when party transport is empty', () => {
    const state = computeTransportState({ transportName: '', lastTransport: '' }, transports, null);
    expect(state.chosenTransport).toBe('');
    expect(state.transportOptions).toContain('Kataria Transport Company');
  });

  it('selects the party transport fetched from Tally when present', () => {
    const state = computeTransportState({ transportName: 'KPN Travels', lastTransport: '' }, transports, null);
    expect(state.chosenTransport).toBe('KPN Travels');
    expect(state.isPartyTransportInList).toBe(true);
  });
});

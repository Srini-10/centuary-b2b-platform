import { describe, expect, it } from 'vitest';
import { partyDefaults } from '../src/features/orders/party-defaults';

describe('How a new order for a party starts', () => {
  it('uses Tally ledger delivery place and transport strictly for delivery place, prioritizing Tally over last order', () => {
    expect(
      partyDefaults({
        city: 'Bangalore',
        address: '19, Dnojnnvdojnv, Bangalore – 560078',
        deliveryPlace: 'Salem Godown',
        transportName: 'Kataria Transport Company',
        lastDeliveryPlace: 'Hubli Depot',
        lastTransport: 'V-Trans Express',
      }),
    ).toEqual({ deliveryPlace: 'Salem Godown', transport: 'Kataria Transport Company' });
  });

  it('leaves delivery place empty when Tally delivery place is blank (never uses last order, city, or address)', () => {
    expect(
      partyDefaults({
        city: 'Bangalore',
        address: '19, Dnojnnvdojnv, Bangalore – 560078',
        deliveryPlace: '',
        transportName: '',
        lastDeliveryPlace: 'Hubli Depot',
        lastTransport: 'V-Trans Express',
      }),
    ).toEqual({ deliveryPlace: '', transport: 'V-Trans Express' });

    expect(
      partyDefaults({
        city: '',
        address: '19, Dnojnnvdojnv',
        deliveryPlace: '',
        transportName: '',
      }),
    ).toEqual({ deliveryPlace: '', transport: '' });
  });

  it('ignores blank spaces and dashes', () => {
    expect(
      partyDefaults({
        city: 'Salem',
        address: null,
        deliveryPlace: '   ',
        transportName: '—',
      }),
    ).toEqual({ deliveryPlace: '', transport: '' });
  });

  it('never starts on the em dash or en dash', () => {
    expect(partyDefaults({ city: '—', address: '—', deliveryPlace: '—', transportName: '–' })).toEqual({
      deliveryPlace: '',
      transport: '',
    });
  });
});

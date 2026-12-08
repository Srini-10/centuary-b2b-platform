import { describe, expect, it, vi } from 'vitest';
import { TallyMastersService } from './tally-masters.service.js';
import { cityOf, CustomersService } from '../customers/customers.service.js';

describe('Tally wins for deliveryPlace and transportName (new, changed, cleared)', () => {
  describe('TallyMastersService.ledger for Customers', () => {
    it('sets new values when customer had empty fields', async () => {
      let updatedFields: any = null;
      const mockTx: any = {
        select: vi.fn().mockImplementation(() => ({
          from: vi.fn().mockReturnValue({
            innerJoin: vi.fn().mockReturnValue({
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([]), // no agent match
              }),
            }),
            where: vi.fn().mockReturnValue({
              for: vi.fn().mockResolvedValue([
                {
                  customerId: 'cust-1',
                  tallyAlterId: 10,
                  tallyLedgerGroup: 'Sundry Debtors',
                  tallyDeliveryPlace: '',
                  tallyTransportName: '',
                },
              ]),
            }),
          }),
        })),
        update: vi.fn().mockReturnValue({
          set: vi.fn().mockImplementation((val) => {
            updatedFields = val;
            return { where: vi.fn().mockResolvedValue([]) };
          }),
        }),
      };

      const service = new TallyMastersService({} as any, {} as any, {} as any, {} as any);
      await (service as any).ledger(
        mockTx,
        'run-1',
        'comp-1',
        {
          guid: 'guid-1',
          name: 'Tirupur Knit Fashions',
          group: 'Sundry Debtors',
          gstin: '',
          alterId: 10,
          deliveryPlace: 'Tirupur',
          transportName: 'Kataria Transport Company',
        },
        { name: 'System', role: 'System' }
      );

      expect(updatedFields).toEqual({
        tallyDeliveryPlace: 'Tirupur',
        tallyTransportName: 'Kataria Transport Company',
      });
    });

    it('updates changed values when Tally sends new transport and place', async () => {
      let updatedFields: any = null;
      const mockTx: any = {
        select: vi.fn().mockImplementation(() => ({
          from: vi.fn().mockReturnValue({
            innerJoin: vi.fn().mockReturnValue({
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([]),
              }),
            }),
            where: vi.fn().mockReturnValue({
              for: vi.fn().mockResolvedValue([
                {
                  customerId: 'cust-1',
                  tallyAlterId: 10,
                  tallyLedgerGroup: 'Sundry Debtors',
                  tallyDeliveryPlace: 'Tirupur',
                  tallyTransportName: 'Kataria Transport Company',
                },
              ]),
            }),
          }),
        })),
        update: vi.fn().mockReturnValue({
          set: vi.fn().mockImplementation((val) => {
            updatedFields = val;
            return { where: vi.fn().mockResolvedValue([]) };
          }),
        }),
      };

      const service = new TallyMastersService({} as any, {} as any, {} as any, {} as any);
      await (service as any).ledger(
        mockTx,
        'run-1',
        'comp-1',
        {
          guid: 'guid-1',
          name: 'Tirupur Knit Fashions',
          group: 'Sundry Debtors',
          gstin: '',
          alterId: 10,
          deliveryPlace: 'Erode',
          transportName: 'V-Trans',
        },
        { name: 'System', role: 'System' }
      );

      expect(updatedFields).toEqual({
        tallyDeliveryPlace: 'Erode',
        tallyTransportName: 'V-Trans',
      });
    });

    it('clears fields to empty string when Tally clears deliveryPlace and transportName', async () => {
      let updatedFields: any = null;
      const mockTx: any = {
        select: vi.fn().mockImplementation(() => ({
          from: vi.fn().mockReturnValue({
            innerJoin: vi.fn().mockReturnValue({
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([]),
              }),
            }),
            where: vi.fn().mockReturnValue({
              for: vi.fn().mockResolvedValue([
                {
                  customerId: 'cust-1',
                  tallyAlterId: 10,
                  tallyLedgerGroup: 'Sundry Debtors',
                  tallyDeliveryPlace: 'Tirupur',
                  tallyTransportName: 'Kataria Transport Company',
                },
              ]),
            }),
          }),
        })),
        update: vi.fn().mockReturnValue({
          set: vi.fn().mockImplementation((val) => {
            updatedFields = val;
            return { where: vi.fn().mockResolvedValue([]) };
          }),
        }),
      };

      const service = new TallyMastersService({} as any, {} as any, {} as any, {} as any);
      await (service as any).ledger(
        mockTx,
        'run-1',
        'comp-1',
        {
          guid: 'guid-1',
          name: 'Tirupur Knit Fashions',
          group: 'Sundry Debtors',
          gstin: '',
          alterId: 10,
          deliveryPlace: '',
          transportName: '',
        },
        { name: 'System', role: 'System' }
      );

      expect(updatedFields).toEqual({
        tallyDeliveryPlace: '',
        tallyTransportName: '',
      });
    });

    it('retains existing values when fields are absent (undefined) in Tally sync', async () => {
      let updatedFields: any = null;
      const mockTx: any = {
        select: vi.fn().mockImplementation(() => ({
          from: vi.fn().mockReturnValue({
            innerJoin: vi.fn().mockReturnValue({
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([]),
              }),
            }),
            where: vi.fn().mockReturnValue({
              for: vi.fn().mockResolvedValue([
                {
                  customerId: 'cust-1',
                  tallyAlterId: 10,
                  tallyLedgerGroup: 'Sundry Debtors',
                  tallyDeliveryPlace: 'Tirupur',
                  tallyTransportName: 'Kataria Transport Company',
                },
              ]),
            }),
          }),
        })),
        update: vi.fn().mockReturnValue({
          set: vi.fn().mockImplementation((val) => {
            updatedFields = val;
            return { where: vi.fn().mockResolvedValue([]) };
          }),
        }),
      };

      const service = new TallyMastersService({} as any, {} as any, {} as any, {} as any);
      await (service as any).ledger(
        mockTx,
        'run-1',
        'comp-1',
        {
          guid: 'guid-1',
          name: 'Tirupur Knit Fashions',
          group: 'Sundry Debtors',
          gstin: '',
          alterId: 10,
          // deliveryPlace and transportName omitted (undefined)
        },
        { name: 'System', role: 'System' }
      );

      expect(updatedFields).toBeNull();
    });
  });

  describe('TallyMastersService.ledger for Agents', () => {
    it('retains existing agent values when fields are absent (undefined) in Tally sync', async () => {
      let updatedFields: any = null;
      const mockTx: any = {
        select: vi.fn().mockImplementation(() => ({
          from: vi.fn().mockReturnValue({
            innerJoin: vi.fn().mockReturnValue({
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([
                  {
                    id: 'agent-1',
                    currentGroup: 'Sundry Debtors',
                    deliveryPlace: 'Salem',
                    transportName: 'Shree Krishna Trans',
                  },
                ]),
              }),
            }),
          }),
        })),
        update: vi.fn().mockReturnValue({
          set: vi.fn().mockImplementation((val) => {
            updatedFields = val;
            return { where: vi.fn().mockResolvedValue([]) };
          }),
        }),
      };

      const service = new TallyMastersService({} as any, {} as any, {} as any, {} as any);
      await (service as any).ledger(
        mockTx,
        'run-1',
        'comp-1',
        {
          guid: 'guid-agent-1',
          name: 'Agent Party',
          group: 'Sundry Debtors',
          gstin: '',
          alterId: 15,
          // deliveryPlace and transportName omitted (undefined)
        },
        { name: 'System', role: 'System' }
      );

      expect(updatedFields).toBeNull();
    });
    it('updates agent deliveryPlace and transportName including clearing to empty', async () => {
      let updatedFields: any = null;
      const mockTx: any = {
        select: vi.fn().mockImplementation(() => ({
          from: vi.fn().mockReturnValue({
            innerJoin: vi.fn().mockReturnValue({
              where: vi.fn().mockReturnValue({
                limit: vi.fn().mockResolvedValue([
                  {
                    id: 'agent-1',
                    currentGroup: 'Sundry Debtors',
                    deliveryPlace: 'Salem',
                    transportName: 'Shree Krishna Trans',
                  },
                ]),
              }),
            }),
          }),
        })),
        update: vi.fn().mockReturnValue({
          set: vi.fn().mockImplementation((val) => {
            updatedFields = val;
            return { where: vi.fn().mockResolvedValue([]) };
          }),
        }),
      };

      const service = new TallyMastersService({} as any, {} as any, {} as any, {} as any);
      // Cleared in Tally:
      await (service as any).ledger(
        mockTx,
        'run-1',
        'comp-1',
        {
          guid: 'guid-agent-1',
          name: 'Agent Party',
          group: 'Sundry Debtors',
          gstin: '',
          alterId: 15,
          deliveryPlace: '',
          transportName: '',
        },
        { name: 'System', role: 'System' }
      );

      expect(updatedFields).toEqual({
        tallyDeliveryPlace: '',
        tallyTransportName: '',
      });
    });
  });

  describe('CustomersService.linkParty', () => {
    it('sets deliveryPlace and transportName including clearing to empty', async () => {
      let customerCompaniesUpdate: any = null;
      let selectCount = 0;
      const mockTx: any = {
        select: vi.fn().mockImplementation(() => ({
          from: vi.fn().mockReturnValue({
            where: vi.fn().mockImplementation(() => {
              selectCount++;
              if (selectCount === 1) {
                // party lookup
                return {
                  for: vi.fn().mockResolvedValue([
                    {
                      id: 'party-row-1',
                      name: 'Tirupur Knit Fashions',
                      tallyGuid: 'guid-1',
                      deliveryPlace: '',
                      transportName: '',
                    },
                  ]),
                };
              }
              if (selectCount === 2) {
                // taken lookup
                return Promise.resolve([]);
              }
              // before customer lookup
              return Promise.resolve([{ address: 'Some address' }]);
            }),
          }),
        })),
        update: vi.fn().mockImplementation(() => ({
          set: vi.fn().mockImplementation((val) => {
            if (val.tallyDeliveryPlace !== undefined || val.tallyTransportName !== undefined) {
              customerCompaniesUpdate = val;
            }
            return { where: vi.fn().mockResolvedValue([]) };
          }),
        })),
      };

      const customersService = new CustomersService({} as any, {} as any, {} as any, {} as any, {} as any);

      await (customersService as any).linkParty(mockTx, 'cust-1', 'comp-1', 'party-row-1');

      expect(customerCompaniesUpdate).toMatchObject({
        tallyDeliveryPlace: '',
        tallyTransportName: '',
      });
    });
  });

  describe('cityOf postal prefix cleanup', () => {
    it('strips Post prefix and 6-digit PIN from trailing Tally address lines while keeping normal city/PIN', () => {
      expect(cityOf('SF No: 135/5B, Mullamparappu (PO), Post : Erode-638115')).toBe('Erode');
      expect(cityOf('19,Thirunagar Colony, Post : Erode - 638003')).toBe('Erode');
      expect(cityOf('111/1a-1, Post : Tiruppur-641605')).toBe('Tiruppur');
      expect(cityOf('Corporate Services, Post : Coimbatore-541001 – 641001')).toBe('Coimbatore');
      expect(cityOf('5A Mill Lane, Gobi – 638452')).toBe('Gobi – 638452');
    });
  });
});

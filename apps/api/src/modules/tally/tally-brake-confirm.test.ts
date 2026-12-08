import { describe, expect, it, vi } from 'vitest';
import { TallyService } from './tally.service.js';

describe('TallyService.confirmBrakeCancellations', () => {
  it('throws validation error if confirmation token is not CONFIRM_CANCEL', async () => {
    const service = new TallyService({} as any, {} as any, {} as any, {} as any, {} as any, {} as any);
    vi.spyOn(service as any, 'openError').mockResolvedValue({
      id: 'err-1',
      ref: 'MASS_CANCEL_BRAKE',
      companyId: 'comp-1',
      payload: { orderIds: ['ord-1'] },
    });

    await expect(
      service.confirmBrakeCancellations(
        { id: 'user-1', name: 'Suresh Balan' } as any,
        'err-1',
        { confirmation: 'WRONG' as any, reason: 'Manual review', orderIds: ['ord-1'] }
      )
    ).rejects.toThrow();
  });

  it('throws error if the error item is not MASS_CANCEL_BRAKE', async () => {
    const service = new TallyService({} as any, {} as any, {} as any, {} as any, {} as any, {} as any);
    vi.spyOn(service as any, 'openError').mockResolvedValue({
      id: 'err-1',
      ref: '12/26-27',
      companyId: 'comp-1',
      payload: { orderIds: ['ord-1'] },
    });

    await expect(
      service.confirmBrakeCancellations(
        { id: 'user-1', name: 'Suresh Balan' } as any,
        'err-1',
        { confirmation: 'CONFIRM_CANCEL', reason: 'Manual review', orderIds: ['ord-1'] }
      )
    ).rejects.toThrow('This action is only valid for MASS_CANCEL_BRAKE errors');
  });

  it('refuses if the submitted order IDs do not match the stored list staff saw', async () => {
    const service = new TallyService({} as any, {} as any, {} as any, {} as any, {} as any, {} as any);
    vi.spyOn(service as any, 'openError').mockResolvedValue({
      id: 'err-1',
      ref: 'MASS_CANCEL_BRAKE',
      companyId: 'comp-1',
      payload: { orderIds: ['ord-1', 'ord-2'] },
    });

    await expect(
      service.confirmBrakeCancellations(
        { id: 'user-1', name: 'Suresh Balan' } as any,
        'err-1',
        { confirmation: 'CONFIRM_CANCEL', reason: 'Manual review', orderIds: ['ord-1', 'ord-different'] }
      )
    ).rejects.toThrow('The submitted order IDs do not match the orders flagged by the mass-cancel brake');
  });

  it('refuses if any order is not in the CANCELLABLE set (e.g. Invoice Generated)', async () => {
    const ordersState = [
      { id: 'ord-1', companyId: 'comp-1', status: 'Invoice Generated', orderNumber: 15, version: 1 },
    ];
    const mockTx: any = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue(ordersState),
        }),
      })),
    };
    const mockDb: any = {
      transaction: vi.fn().mockImplementation((callback) => callback(mockTx)),
    };
    const service = new TallyService(mockDb as any, {} as any, {} as any, {} as any, {} as any, {} as any);
    vi.spyOn(service as any, 'openError').mockResolvedValue({
      id: 'err-1',
      ref: 'MASS_CANCEL_BRAKE',
      companyId: 'comp-1',
      payload: { orderIds: ['ord-1'] },
    });

    await expect(
      service.confirmBrakeCancellations(
        { id: 'user-1', name: 'Suresh Balan' } as any,
        'err-1',
        { confirmation: 'CONFIRM_CANCEL', reason: 'Manual review', orderIds: ['ord-1'] }
      )
    ).rejects.toThrow("status is 'Invoice Generated' which cannot be cancelled automatically");
  });

  it('refuses if reason is less than 3 characters', async () => {
    const service = new TallyService({} as any, {} as any, {} as any, {} as any, {} as any, {} as any);
    vi.spyOn(service as any, 'openError').mockResolvedValue({
      id: 'err-1',
      ref: 'MASS_CANCEL_BRAKE',
      companyId: 'comp-1',
      payload: { orderIds: ['ord-1'] },
    });

    await expect(
      service.confirmBrakeCancellations(
        { id: 'user-1', name: 'Suresh Balan' } as any,
        'err-1',
        { confirmation: 'CONFIRM_CANCEL', reason: 'no', orderIds: ['ord-1'] }
      )
    ).rejects.toThrow('A reason with at least 3 characters must be provided.');
  });

  it('refuses if any order is Packed with documents (e.g. LR)', async () => {
    const ordersState = [
      { id: 'ord-1', companyId: 'comp-1', status: 'Packed', lr: 'LR-998877', orderNumber: 15, version: 1 },
    ];
    const mockTx: any = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([]),
        }),
      })),
    };
    // Specifically mock targetOrders query
    mockTx.select.mockImplementationOnce(() => ({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue(ordersState),
      }),
    }));

    const mockDb: any = {
      transaction: vi.fn().mockImplementation((callback) => callback(mockTx)),
    };
    const service = new TallyService(mockDb as any, {} as any, {} as any, {} as any, {} as any, {} as any);
    vi.spyOn(service as any, 'openError').mockResolvedValue({
      id: 'err-1',
      ref: 'MASS_CANCEL_BRAKE',
      companyId: 'comp-1',
      payload: { orderIds: ['ord-1'] },
    });

    await expect(
      service.confirmBrakeCancellations(
        { id: 'user-1', name: 'Suresh Balan' } as any,
        'err-1',
        { confirmation: 'CONFIRM_CANCEL', reason: 'Manual review', orderIds: ['ord-1'] }
      )
    ).rejects.toThrow('order is packed with documents (LR: LR-998877) and cannot be cancelled.');
  });

  it('refuses if order list is stale (count mismatch)', async () => {
    const ordersState = [
      { id: 'ord-1', companyId: 'comp-1', status: 'Approved', orderNumber: 15, version: 1 },
    ];
    const mockTx: any = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue(ordersState), // returns only 1 order while 2 were stored
        }),
      })),
    };
    const mockDb: any = {
      transaction: vi.fn().mockImplementation((callback) => callback(mockTx)),
    };
    const service = new TallyService(mockDb as any, {} as any, {} as any, {} as any, {} as any, {} as any);
    vi.spyOn(service as any, 'openError').mockResolvedValue({
      id: 'err-1',
      ref: 'MASS_CANCEL_BRAKE',
      companyId: 'comp-1',
      payload: { orderIds: ['ord-1', 'ord-2'] },
    });

    await expect(
      service.confirmBrakeCancellations(
        { id: 'user-1', name: 'Suresh Balan' } as any,
        'err-1',
        { confirmation: 'CONFIRM_CANCEL', reason: 'Manual review', orderIds: ['ord-1', 'ord-2'] }
      )
    ).rejects.toThrow('The order list is stale: some orders could not be found.');
  });

  it('cancels exact listed orders, records order_events with actor name, and resolves missing vouchers and brake error', async () => {
    const ordersState: Array<{ id: string; companyId: string; status: string; orderNumber: number; version: number }> = [
      { id: 'ord-1', companyId: 'comp-1', status: 'Approved', orderNumber: 15, version: 1 },
      { id: 'ord-2', companyId: 'comp-1', status: 'Approved', orderNumber: 18, version: 1 },
    ];
    const events: any[] = [];
    const missingVoucherUpdates: any[] = [];
    let tallyErrorResolved: any = null;

    let orderUpdateIdx = 0;
    const mockTx: any = {
      select: vi.fn().mockImplementation(() => ({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue(ordersState),
        }),
      })),
      insert: vi.fn().mockReturnValue({
        values: vi.fn().mockImplementation((val) => {
          events.push(val);
          return Promise.resolve([]);
        }),
      }),
      update: vi.fn().mockImplementation((table: any) => ({
        set: vi.fn().mockImplementation((val) => {
          if (val.rejectReason && orderUpdateIdx < ordersState.length) {
            const current = ordersState[orderUpdateIdx++];
            if (current) current.status = val.status;
          }
          if (val.resolution && !val.resolvedById) {
            missingVoucherUpdates.push(val);
          }
          if (val.resolvedById) {
            tallyErrorResolved = val;
          }
          return { where: vi.fn().mockResolvedValue([]) };
        }),
      })),
    };

    const mockDb: any = {
      transaction: vi.fn().mockImplementation((callback) => callback(mockTx)),
    };

    const service = new TallyService(mockDb as any, {} as any, {} as any, {} as any, {} as any, {} as any);
    vi.spyOn(service as any, 'openError').mockResolvedValue({
      id: 'brake-err-1',
      ref: 'MASS_CANCEL_BRAKE',
      companyId: 'comp-1',
      payload: { orderIds: ['ord-1', 'ord-2'] },
    });
    vi.spyOn(service, 'view').mockResolvedValue({ status: 'ok' } as any);

    const actor = { id: 'staff-user-1', name: 'Suresh Balan' } as any;
    await service.confirmBrakeCancellations(actor, 'brake-err-1', {
      confirmation: 'CONFIRM_CANCEL',
      reason: 'Confirmed deleted by mill accountant on Nov 19',
      orderIds: ['ord-1', 'ord-2'],
    });

    // 1. Orders marked Cancelled
    expect(ordersState[0]?.status).toBe('Cancelled');
    expect(ordersState[1]?.status).toBe('Cancelled');

    // 2. Order events recorded with user name in note
    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({
      orderId: 'ord-1',
      state: 'Cancelled',
      note: 'Deleted in Tally (confirmed by Suresh Balan): Confirmed deleted by mill accountant on Nov 19',
      actorId: 'staff-user-1',
    });
    expect(events[1]).toMatchObject({
      orderId: 'ord-2',
      state: 'Cancelled',
      note: 'Deleted in Tally (confirmed by Suresh Balan): Confirmed deleted by mill accountant on Nov 19',
      actorId: 'staff-user-1',
    });

    // 3. Missing vouchers marked resolved
    expect(missingVoucherUpdates).toHaveLength(1);
    expect(missingVoucherUpdates[0].resolution).toContain('confirmed by Suresh Balan');

    // 4. Brake tally_error resolved
    expect(tallyErrorResolved).toMatchObject({
      resolvedById: 'staff-user-1',
      resolution: 'Deleted in Tally (confirmed by Suresh Balan): Confirmed deleted by mill accountant on Nov 19',
    });
  });
});

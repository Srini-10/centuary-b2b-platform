import type { InvoiceDetail, ProformaDetail } from '@cz/contracts';
import { deliveryNoteDoc, invoiceDoc, orderForm, packingSlipDoc, pricelistDoc, proformaDoc } from '@cz/documents';
import { fmtDate, parseBaleDescription, variantText } from '@cz/domain';
import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { type AuthUser, companyOf } from '../../common/auth/tokens.service.js';
import { AppError, notFound } from '../../common/errors/app-error.js';
import type { Db } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { agents, customers, orderItems, orders, products, proformaOffers } from '../../database/schema/index.js';
import { letterheadFor } from '../companies/companies.service.js';
import { InvoicesService } from '../invoices/invoices.service.js';
import { MyInvoicesService } from '../invoices/my-invoices.service.js';
import { orderLabel } from '../orders/order-ref.js';
import { narrate } from '../tally/sales-order-fields.js';
import { PackingService } from '../packing/packing.service.js';
import { RequestsService } from '../requests/requests.service.js';

// Every printed document is built here from the same data the screens show, as a pure HTML page on its company's letterhead.
function formatOrderLineDesc(l: { name: string; color?: string | null; size?: string | null; tan?: number | null; cutPiece?: number | null; cutLen?: number | null }): string {
  const base = [l.name, variantText({ color: l.color, size: l.size })].filter(Boolean).join(' · ');
  let cutInfo = '';
  if (l.tan) {
    cutInfo = ` (${l.tan} cut × ${l.cutPiece} m)`;
  } else if (l.cutLen) {
    cutInfo = ` (cut ${l.cutLen} m)`;
  }
  return `${base}${cutInfo}`;
}

@Injectable()
export class DocumentsService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly invoices: InvoicesService,
    private readonly myInvoices: MyInvoicesService,
    private readonly packing: PackingService,
    private readonly requests: RequestsService,
  ) {}

  async orderForm(id: string, viewer: AuthUser) {
    const companyId = companyOf(viewer);
    const [{ order, customer, agent }, lines, seller] = await Promise.all([
      this.order(id, companyId),
      this.db
        .select({
          name: products.name,
          color: orderItems.color,
          size: orderItems.size,
          qty: orderItems.qty,
          tan: orderItems.tan,
          cutPiece: orderItems.cutPiece,
          cutLen: orderItems.cutLen,
          price: orderItems.price,
        })
        .from(orderItems)
        .innerJoin(products, eq(products.id, orderItems.productId))
        .where(and(eq(orderItems.orderId, id), eq(orderItems.lineStatus, 'approved')))
        .orderBy(asc(orderItems.position)),
      letterheadFor(this.db, companyId),
    ]);
    return orderForm({
      ref: orderLabel(order),
      placedAt: order.placedAt.toISOString(),
      orderedAt: order.orderedAt?.toISOString() ?? null,
      transport: order.transport,
      deliveryPlace: order.deliveryPlace,
      deliveryMode: order.deliveryMode,
      remarks: order.remarks,
      narration: narrate(order, {
        discountPct: order.discount > 0 || order.discountOfferId ? Number(order.discountPct) : 0,
        discountLabel: order.discountLabel,
        discountOfferId: order.discountOfferId,
        discount: Number(order.discount),
        proformaPct: Number(order.proformaPct),
        proformaLabel: order.proformaLabel,
        proformaOfferId: order.proformaOfferId,
        proformaDiscount: Number(order.proformaDiscount),
        appliedOffers: order.appliedOffers,
      }),
      // The party as this order booked it, not as its ledger stands today: a later correction in Tally must not restate a printed document.
      customer: { ...customer, mobile: order.bookedMobile || customer.mobile, gstNo: order.bookedGstNo || customer.gstNo },
      agent,
      seller,
      subtotal: Number(order.subtotal),
      discountPct: order.discount > 0 || order.discountOfferId ? Number(order.discountPct) : 0,
      discount: Number(order.discount),
      proformaPct: Number(order.proformaPct),
      proformaDiscount: Number(order.proformaDiscount),
      taxable: Number(order.taxable),
      cgst: Number(order.cgst),
      sgst: Number(order.sgst),
      igst: Number(order.igst ?? 0),
      total: Number(order.total),
      lines: lines.map((l) => ({
        desc: formatOrderLineDesc(l),
        qty: l.qty,
        tan: l.tan,
        price: l.price,
      })),
    });
  }

  async invoice(id: string, viewer: AuthUser) {
    return this.invoicePage(await this.invoices.get(id, viewer));
  }

  // The app opens only the party's own numbered invoices.
  async myInvoice(user: AuthUser, id: string) {
    const companyId = await this.myInvoices.companyOfOwn(user, id);
    return this.invoicePage(await this.invoices.detail(this.db, id, companyId));
  }

  private invoicePage(inv: InvoiceDetail) {
    return invoiceDoc({
      number: inv.number,
      orderRef: inv.order.ref,
      orderDate: inv.order.date ?? null,
      deliveryNote: inv.order.deliveryNote ?? inv.slipRef ?? null,
      deliveryNoteDate: inv.order.deliveryNoteDate ?? null,
      dispatchDocNo: inv.dispatchDocNo ?? inv.head.lr ?? null,
      baleNo: inv.order.baleNo ?? null,
      eWayBillNo: inv.eWayBillNo ?? null,
      paymentTerms: inv.paymentTerms ?? null,
      irn: inv.irn ?? null,
      ackNo: inv.ackNo ?? null,
      ackDate: inv.ackDate ?? null,
      qrCode: inv.qrCode ?? null,
      date: inv.date,
      customer: {
        business: inv.customer.business,
        address: inv.customer.address,
        gstNo: inv.customer.gstNo,
        agentName: inv.customer.agentName,
      },
      transport: inv.head.transport,
      bookedTo: inv.head.bookedTo,
      lr: inv.head.lr,
      lines: inv.lines,
      figures: inv.figures,
      total: inv.figures.total,
      narration: inv.narration,
      seller: inv.seller,
    });
  }

  // A proforma belongs to one packing slip or Tally PROFORMA voucher: its lines, bale number, advance and payment come from the same ProformaDetail view.
  async proforma(orderId: string, opts: string | { slipId?: string; proformaId?: string } | undefined, viewer: AuthUser) {
    return this.proformaPage(await this.invoices.proformaDetail(orderId, opts, viewer));
  }

  async myProforma(user: AuthUser, id: string, opts?: { slipId?: string; proformaId?: string }) {
    return this.proformaPage(await this.myInvoices.proformaDetail(user, id, opts));
  }

  private proformaPage(d: ProformaDetail) {
    return proformaDoc({
      orderRef: d.orderRef,
      placedAt: d.orderDate ?? d.date,
      orderedAt: d.orderDate,
      slipRef: d.slipRef,
      tallyNumber: d.tallyNumber ?? null,
      deliveryNote: d.deliveryNote,
      deliveryNoteDate: d.deliveryNoteDate,
      dispatchDocNo: d.dispatchDocNo ?? d.head.lr ?? null,
      bales: d.baleNo ?? '',
      eWayBillNo: d.eWayBillNo ?? null,
      paymentTerms: d.paymentTerms ?? null,
      customer: { business: d.customer.business, address: d.customer.address, gstNo: d.customer.gstNo },
      agentName: d.customer.agentName,
      transport: d.head.transport,
      destination: d.head.bookedTo,
      cutLength: null,
      deliveryMode: '',
      deliveryDate: null,
      lines: d.lines.map((l) => ({
        lNo: l.lNo,
        desc: l.desc,
        bale: l.bale,
        pieces: l.pieces,
        metres: l.metres,
        rate: l.rate,
        amount: l.amount,
        hsn: l.hsn,
      })),
      ledgerRows: d.figures.ledgerRows,
      roundOff: d.figures.roundOff,
      orderedMetres: d.orderedMetres,
      packedMetres: d.packedMetres,
      subtotal: d.figures.goods,
      discountPct: d.figures.discountPct,
      discount: d.figures.discount + d.figures.proformaDiscount,
      cgst: d.figures.cgst,
      sgst: d.figures.sgst,
      igst: d.figures.igst ?? 0,
      gst: d.figures.cgst + d.figures.sgst + (d.figures.igst ?? 0),
      total: d.figures.total,
      paid: d.paid,
      balanceDue: d.balanceDue,
      advanceNote: d.advance ? `${d.advance.method}${d.advance.ref ? ` ${d.advance.ref}` : ''}` : undefined,
      seller: d.seller,
    });
  }

  async packingSlip(id: string, viewer: AuthUser) {
    const slip = await this.packing.get(id, viewer);
    return packingSlipDoc({ ...slip, partyName: slip.order.business, contractNo: slip.contractNo || slip.order.ref });
  }

  async deliveryNote(id: string, viewer: AuthUser) {
    const slip = await this.packing.get(id, viewer);
    const { baleNo } = parseBaleDescription(slip.description);
    const lines = slip.qualities
      .map((q, idx) => {
        const metres = Math.round(q.pieces.reduce((sum, p) => sum + (Number(p.metres) || 0), 0) * 100) / 100;
        const rate = q.rate ?? null;
        return {
          slNo: idx + 1,
          desc: q.sortNos.length ? `${q.quality} (Sort: ${q.sortNos.join(', ')})` : q.quality,
          qty: metres,
          unit: 'Mtrs',
          rate,
          amount: rate != null ? Math.round(metres * rate * 100) / 100 : 0,
        };
      })
      .filter((l) => l.qty > 0 || l.desc.trim() !== '');
    const deliveryTerms = [
      slip.order.deliveryMode ?? '',
      slip.order.deliveryDate ? fmtDate(slip.order.deliveryDate) : '',
      slip.order.cutLength ? `Cut ${slip.order.cutLength} m` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    return deliveryNoteDoc({
      number: slip.tallyDnNumber || slip.serialNo || slip.ref,
      date: slip.date,
      packingSlipRef: slip.ref,
      orderRef: slip.contractNo || slip.order.ref,
      orderDate: slip.order.orderedAt ?? slip.order.placedAt ?? slip.date,
      paymentTerms: slip.order.payMode,
      dispatchDocNo: slip.order.lr ?? '',
      dispatchedThrough: slip.order.transport ?? '',
      destination: slip.order.deliveryPlace ?? '',
      deliveryTerms,
      baleNo,
      totalPieces: slip.totals.pieces,
      totalMetres: slip.totals.metres,
      packingType: slip.packingType,
      nettWt: slip.nettWt,
      grossWt: slip.grossWt,
      buyer: {
        business: slip.order.business,
        address: slip.order.address ?? '',
        gstNo: slip.order.gstNo ?? null,
      },
      lines,
      remarks: slip.order.narration ?? '',
      seller: slip.seller,
    });
  }

  async pricelist(categoryIds: string[], viewer: AuthUser) {
    const companyId = companyOf(viewer);
    const [card, seller, offers] = await Promise.all([
      this.requests.rateCard(this.db, companyId, categoryIds),
      letterheadFor(this.db, companyId),
      this.activeCompanyOffers(companyId),
    ]);
    return pricelistDoc({ effective: new Date().toISOString(), ...card, offers, seller });
  }

  // The rate card exactly as the office sent it to this party.
  async sentPricelist(user: AuthUser, id: string) {
    const list = await this.requests.sentList(user, id);
    const [seller, offers] = await Promise.all([
      letterheadFor(this.db, list.companyId),
      this.activeCompanyOffers(list.companyId),
    ]);
    return pricelistDoc({ effective: list.sentAt.toISOString(), categories: list.categories, offers, seller });
  }

  private activeCompanyOffers(companyId: string) {
    return this.db
      .select({ label: proformaOffers.label, minAmount: proformaOffers.minAmount, pct: proformaOffers.pct, type: proformaOffers.type })
      .from(proformaOffers)
      .where(and(eq(proformaOffers.companyId, companyId), eq(proformaOffers.active, true), isNull(proformaOffers.deletedAt)))
      .orderBy(asc(proformaOffers.minAmount));
  }

  private async order(id: string, companyId: string) {
    const [row] = await this.db
      .select({
        order: orders,
        customer: {
          contact: customers.contact,
          mobile: customers.mobile,
          business: customers.business,
          address: customers.address,
          city: customers.city,
          gstNo: customers.gstNo,
        },
        agentId: agents.id,
        agentName: agents.name,
        agency: agents.agency,
        territory: agents.territory,
        agentMobile: agents.mobile,
        gstPan: agents.gstPan,
      })
      .from(orders)
      .innerJoin(customers, eq(customers.id, orders.customerId))
      .leftJoin(agents, eq(agents.id, orders.agentId))
      .where(and(eq(orders.id, id), eq(orders.companyId, companyId)));
    if (!row) throw notFound('Order');
    if (row.order.withdrawnAt) throw new AppError('conflict', 409, `${orderLabel(row.order)} is being edited by the customer.`);
    return {
      order: row.order,
      customer: row.customer,
      agent: row.agentId ? { name: row.agentName!, agency: row.agency!, territory: row.territory!, mobile: row.agentMobile!, gstPan: row.gstPan! } : null,
    };
  }
}

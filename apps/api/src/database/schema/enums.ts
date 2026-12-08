import {
  DELIVERY_MODES,
  INVOICE_SOURCES,
  LINE_STATUSES,
  ORDER_STATUSES,
  PAY_METHODS,
  PAY_MODES,
  PAY_STATUSES,
  PRICELIST_STATUSES,
  SAMPLE_STATUSES,
  SLIP_STATUSES,
  TALLY_RUN_STATUSES,
} from '@cz/domain';
import { app } from './access.js';

// Kept apart from the tables so schema files that reference each other never read an enum before it exists.
export const orderStatus = app.enum('order_status', ORDER_STATUSES);
export const payMode = app.enum('pay_mode', PAY_MODES);
export const deliveryMode = app.enum('delivery_mode', DELIVERY_MODES);
export const lineStatus = app.enum('line_status', LINE_STATUSES);
export const slipStatus = app.enum('slip_status', SLIP_STATUSES);
export const payStatus = app.enum('pay_status', PAY_STATUSES);
export const payMethod = app.enum('pay_method', PAY_METHODS);
export const invoiceSource = app.enum('invoice_source', INVOICE_SOURCES);
export const sampleStatus = app.enum('sample_status', SAMPLE_STATUSES);
export const pricelistStatus = app.enum('pricelist_status', PRICELIST_STATUSES);
export const tallyRunStatus = app.enum('tally_run_status', TALLY_RUN_STATUSES);

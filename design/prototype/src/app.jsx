/* Centuary app shell: shared store, audit trail, theme + dark-mode switcher, role switcher, demo control bar */
const Z2 = () => window.CENTUARY;
const { useState, useEffect, useReducer, useRef, useMemo } = React;
const cryptoRand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;

function nowIso() { return new Date().toISOString(); }
function clone(x) { return JSON.parse(JSON.stringify(x)); }

/* ---------------- audit trail ----------------
   Every mutating dispatch is diffed against the previous state, so all admin CRUD /
   POST-style actions are captured (module, action, reference, old value, new value, user, timestamp)
   without each reducer case having to remember to log. */
const AUDIT_MODULES = {
  products: ["Products", "sku"], categories: ["Categories", "name"], agents: ["Agents", "name"],
  customers: ["Customers", "business"], orders: ["Orders", "id"], invoices: ["Invoices", "id"],
  notifications: ["Notifications", "title"], proformaOffers: ["Offers", "label"],
  packingSlips: ["Packing slips", "id"], samples: ["Sample requests", "id"], pricelists: ["Pricelist requests", "id"],
};
const AUDIT_VERB = {
  approveOrder: "Approve", partialApprove: "Partial approve", rejectOrder: "Reject", holdOrder: "Hold",
  editOrderLines: "Edit order lines", savePackingSlip: "Save packing slip", deletePackingSlip: "Delete packing slip", completePackingSlip: "Complete packing",
  setLR: "LR entered — dispatched", saveInvoiceEdit: "Edit invoice", setSampleStatus: "Sample status", addSample: "Sample request",
  advanceOrder: "Status change", generateInvoice: "Generate invoice copy", recordPayment: "Record payment",
  tallySyncInvoices: "Tally sync — invoice pulled", setOrderTags: "Tag order", addPricelist: "Pricelist request", setPricelistStatus: "Pricelist status",
  setPayStatus: "Payment status", confirmProformaPayment: "Confirm payment", transferCustomer: "Transfer",
  toggleCustomer: "Activate/Deactivate", toggleAgent: "Activate/Deactivate", toggleProduct: "Activate/Deactivate",
  toggleOffer: "Activate/Deactivate", cancelOrder: "Cancel", editOrderToCart: "Withdraw for edit",
  placeOrder: "Place order", sendNotification: "Send", setTally: "Update settings", setSettings: "Update settings",
};
/* Oct 11: hand an approved order to Tally as a Sales Order (or re-send it after an edit). Nothing goes before approval.
   Tally auto-numbers the voucher; with auto-numbering off the app numbers it seq/FY (1/26-27). */
function tallyPush(d, o, resend) {
  const Z = Z2();
  if (!Z.tallyPushable(o)) return;
  const at = nowIso();
  /* Tally rejects item names it does not know — hold the order back, say why, and let a later approval/edit retry it */
  const missing = Z.tallyUnlinked(d, o);
  if (missing.length) {
    const msg = "Not sent: link " + missing.join(", ") + " to a Tally stock item";
    o.tally = { ...(o.tally || {}), state: "blocked", reason: msg };
    d.tallyErrorLog.unshift({ id: "TE" + Date.now() + o.id, at, ref: Z.orderRef(o), error: msg, resolved: false });
    return;
  }
  const seqs = d.tally.voucherSeq || (d.tally.voucherSeq = {});
  let voucherNo = o.tally && o.tally.voucherNo;
  if (!voucherNo) { const fy = Z.tallyFY(at); seqs[fy] = (seqs[fy] || 0) + 1; voucherNo = seqs[fy] + "/" + fy; }
  const v = Z.tallySalesOrder(d, o, { voucherNo, date: at });
  o.tally = { state: "synced", voucherNo, orderNo: v.orderNo, sentAt: at, transporterName: v.dispatchDetails.transporterName, deliveryPlace: v.dispatchDetails.deliveryPlace, lineAgentName: v.dispatchDetails.lineAgentName, narration: v.narration };
  d.tallySyncLog.unshift({ id: "TS" + Date.now() + o.id, at, type: resend ? "Sales order (updated)" : "Sales order", records: 1, status: "Success", dur: "2s" });
}
// tally = the order's Tally record, voucherSeq = Tally's numbering counter: both are logged in the Tally sync log, not the audit trail
const SKIP_KEYS = { timeline: 1, payments: 1, items: 1, variants: 1, tally: 1, voucherSeq: 1 };
function shortVal(v) {
  if (v == null) return "—";
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "object") return Array.isArray(v) ? v.length + " item(s)" : "{…}";
  const s = String(v);
  return s.length > 40 ? s.slice(0, 39) + "…" : s;
}
function diffFields(a, b) {
  const out = [];
  Object.keys(b || {}).forEach((k) => {
    if (SKIP_KEYS[k] || k === "id") return;
    const va = a ? a[k] : undefined, vb = b[k];
    if (typeof vb === "object" && vb !== null) {
      if (JSON.stringify(va) !== JSON.stringify(vb)) out.push({ k, a: shortVal(va), b: shortVal(vb) });
    } else if (va !== vb) out.push({ k, a: shortVal(va), b: shortVal(vb) });
  });
  return out.slice(0, 4);
}
function auditEntries(prev, next, a, actor) {
  const out = [];
  const byId = (arr) => { const m = {}; (arr || []).forEach((x) => { m[x.id] = x; }); return m; };
  Object.keys(AUDIT_MODULES).forEach((key) => {
    const mod = AUDIT_MODULES[key][0], lk = AUDIT_MODULES[key][1];
    const ma = byId(prev[key]), mb = byId(next[key]);
    Object.keys(mb).forEach((id) => {
      const label = mb[id][lk] || id;
      if (!ma[id]) out.push({ module: mod, action: AUDIT_VERB[a.t] || "Create", ref: label, before: "—", after: "Created" });
      else {
        const ch = diffFields(ma[id], mb[id]);
        if (ch.length) out.push({
          module: mod, action: AUDIT_VERB[a.t] || "Update", ref: label,
          before: ch.map((c) => c.k + ": " + c.a).join(" · "), after: ch.map((c) => c.k + ": " + c.b).join(" · "),
        });
      }
    });
    Object.keys(ma).forEach((id) => { if (!mb[id]) out.push({ module: mod, action: AUDIT_VERB[a.t] || "Delete", ref: ma[id][lk] || id, before: "Existed", after: "Deleted" }); });
  });
  [["tally", "Tally Integration"], ["settings", "Settings"]].forEach((pair) => {
    const ch = diffFields(prev[pair[0]], next[pair[0]]);
    if (ch.length) out.push({
      module: pair[1], action: "Update", ref: pair[1],
      before: ch.map((c) => c.k + ": " + c.a).join(" · "), after: ch.map((c) => c.k + ": " + c.b).join(" · "),
    });
  });
  const at = nowIso();
  return out.slice(0, 6).map((e, i) => ({ id: "AU" + Date.now() + "-" + i, at, user: actor.name, role: actor.label, ...e }));
}

/* Keeps an already-raised invoice in step with its packing slip when the slip is edited */
function restateInvoiceFor(d, orderId) {
  const Z = Z2();
  // An order can carry one invoice copy per packing slip — every one of them is restated
  (d.invoices || []).filter((i) => i.orderId === orderId).forEach((inv) => {
    const fig = Z.invoiceFigures(d, inv);
    if (!fig.fromPacking) return;
    inv.subtotal = fig.subtotal; inv.discountPct = fig.discountPct; inv.discount = fig.discount;
    inv.taxable = fig.taxable; inv.cgst = fig.cgst; inv.sgst = fig.sgst; inv.total = fig.total;
    inv.proformaPct = fig.proformaPct; inv.proformaDiscount = fig.proformaDiscount;
    inv.paid = Math.min(inv.paid, inv.total);
  });
}

function reducer(state, a) {
  const d = clone(state);
  const Z = Z2();
  const order = (id) => d.orders.find((o) => o.id === id);
  const inv = (id) => d.invoices.find((i) => i.id === id);
  const push = (o, st, note) => { o.status = st; o.timeline.push({ state: st, at: nowIso(), note: note || "" }); };
  const bag = (k) => (k === "agentCart" ? d.agentCart : d.cart);
  let next = d;
  switch (a.t) {
    /* catalog */
    case "saveProduct": {
      if (a.p.id) { const i = d.products.findIndex((x) => x.id === a.p.id); d.products[i] = a.p; }
      else { a.p.id = "P" + (d.products.length + 1 + Math.floor(cryptoRand() * 90)); d.products.unshift(a.p); }
      /* an order held back for an unlinked product goes to Tally as soon as the link exists */
      d.orders.forEach((o) => { if (o.tally && o.tally.state === "blocked") tallyPush(d, o); });
      break;
    }
    case "deleteProduct": d.products = d.products.filter((p) => p.id !== a.id); break;
    case "toggleProduct": { const p = d.products.find((x) => x.id === a.id); p.active = !p.active; break; }
    case "assignProductCat": { const p = d.products.find((x) => x.id === a.id); p.cat = a.cat; break; }
    case "saveCategory": {
      if (a.c.id) { const i = d.categories.findIndex((x) => x.id === a.c.id); d.categories[i] = { ...d.categories[i], ...a.c }; }
      else d.categories.push({ ...a.c, id: "CAT" + (d.categories.length + 1 + Math.floor(cryptoRand() * 90)) });
      break;
    }
    case "deleteCategory": d.categories = d.categories.filter((c) => c.id !== a.id); break;
    /* people */
    case "saveAgent": {
      if (a.a.id) { const i = d.agents.findIndex((x) => x.id === a.a.id); d.agents[i] = { ...d.agents[i], ...a.a }; }
      else d.agents.push({ ...a.a, id: a.newId, loginId: a.loginId, status: "active", joined: nowIso() });
      break;
    }
    case "toggleAgent": { const ag = d.agents.find((x) => x.id === a.id); ag.status = ag.status === "active" ? "inactive" : "active"; break; }
    case "saveCustomer": { const i = d.customers.findIndex((x) => x.id === a.c.id); d.customers[i] = { ...d.customers[i], ...a.c }; break; }
    case "createCustomer": {
      d.customers.push({
        id: a.newId, business: a.c.business, contact: a.c.contact, mobile: a.c.mobile, email: a.c.email || "—",
        gstNo: a.c.gstNo || "", city: (a.c.address.split(",").pop() || "").trim() || "—", address: a.c.address,
        agentId: a.c.agentId || null, type: a.c.agentId ? "agent" : "direct", status: "active", loginId: a.loginId, created: nowIso(),
      });
      break;
    }
    case "toggleCustomer": { const c = d.customers.find((x) => x.id === a.id); c.status = c.status === "active" ? "inactive" : "active"; break; }
    case "transferCustomer": {
      const c = d.customers.find((x) => x.id === a.id); c.agentId = a.agentId;
      d.orders.forEach((o) => { if (o.customerId === a.id) o.agentId = a.agentId; });
      break;
    }
    /* orders */
    case "approveOrder": {
      const o = order(a.id);
      o.items.forEach((it) => (it.lineStatus = "approved"));
      o.partial = false;
      push(o, "Approved", "");
      tallyPush(d, o);
      break;
    }
    case "partialApprove": {
      const o = order(a.id);
      const allNo = a.lines.every((l) => !l.ok);
      o.items.forEach((it, i) => { it.lineStatus = a.lines[i].ok ? "approved" : "rejected"; it.rejectReason = a.lines[i].ok ? "" : a.lines[i].reason; });
      if (allNo) { o.rejectReason = "All lines rejected: " + a.lines.map((l) => l.reason).join("; "); push(o, "Rejected", o.rejectReason); }
      else {
        o.partial = a.lines.some((l) => !l.ok);
        push(o, "Approved", o.partial ? "Partially fulfilled — " + a.lines.filter((l) => !l.ok).length + " line(s) held back" : "");
        tallyPush(d, o);
      }
      break;
    }
    case "rejectOrder": { const o = order(a.id); o.rejectReason = a.reason; push(o, "Rejected", a.reason); break; }
    case "holdOrder": { const o = order(a.id); o.holdReason = a.reason; push(o, "On Hold", a.reason); break; }
    case "advanceOrder": push(order(a.id), a.status, a.note); break;
    /* Sep 22: internal tags on an approved order — office-only, never shown to the party or agent */
    case "setOrderTags": { const o = order(a.id); o.tags = (a.tags || []).slice(); break; }
    case "raiseProforma": {
      const o = order(a.id);
      // Sep 16: the proforma is raised against a specific packing slip, never the whole order
      if (a.slipId) o.proformaSlipId = a.slipId;
      push(o, "Proforma Invoice", "Proforma invoice raised" + (a.slipId ? " for " + a.slipId : "") + " — awaiting advance");
      break;
    }
    case "confirmProformaPayment": {
      const o = order(a.id);
      o.proformaPaid = { method: a.p.method, ref: a.p.ref, amount: a.p.amount, at: nowIso(), notes: a.p.notes || "" };
      push(o, "Payment Confirmed", a.p.method + " " + a.p.ref + " — " + Z.INR(a.p.amount) + " received");
      break;
    }
    case "generateInvoice": {
      const o = order(a.id);
      const advance = o.proformaPaid ? o.proformaPaid.amount : 0;
      // Seed the record, then restate it from the packing slip — the slip is the priced truth
      const draft = {
        id: a.invId, orderId: o.id, slipId: a.slipId || null, customerId: o.customerId, date: nowIso(),
        subtotal: 0, discountPct: 0, discount: 0, taxable: 0, cgst: 0, sgst: 0, total: 0, paid: 0,
        payStatus: "Pending Payment", proformaPct: o.proforma ? o.proforma.pct : 0, proformaDiscount: 0,
        // Sep 12: this is the office invoice COPY, not a numbered GST invoice. It stays on the
        // order for the accountant to draft from; only Tally-sourced records reach the Invoices book.
        source: "app", tallySynced: false,
        payMode: o.payMode || "Normal", payments: [],
      };
      d.invoices.unshift(draft);
      const fig = Z.invoiceFigures(d, draft);
      draft.subtotal = fig.subtotal; draft.discountPct = fig.discountPct; draft.discount = fig.discount;
      draft.taxable = fig.taxable; draft.cgst = fig.cgst; draft.sgst = fig.sgst; draft.total = fig.total;
      draft.proformaPct = fig.proformaPct; draft.proformaDiscount = fig.proformaDiscount;
      draft.paid = Math.min(advance, draft.total);
      draft.payStatus = draft.paid >= draft.total && draft.total > 0 ? "Fully Paid" : draft.paid > 0 ? "Partially Paid" : "Pending Payment";
      if (advance > 0) draft.payments = [{ method: o.proformaPaid.method, ref: o.proformaPaid.ref, amount: draft.paid, date: o.proformaPaid.at, notes: "Proforma advance" }];
      /* Sep 22: the office copy is a document only — the order's Invoice Generated step is set by the
         Tally sync, when the numbered GST invoice actually exists. */
      o.timeline.push({ state: o.status, at: nowIso(), note: "Invoice copy raised from " + (a.slipId || "packing") + " (office use)" });
      break;
    }
    /* Sep 22: Tally sync — every packed order with a completed slip gets its numbered GST invoice
       pulled in (priced from the slip) and moves to Invoice Generated. */
    case "tallySyncInvoices": {
      (a.pulls || []).forEach((pull) => {
        const o = order(pull.orderId);
        if (!o) return;
        const advance = o.proformaPaid ? o.proformaPaid.amount : 0;
        const rec = {
          id: pull.invId, orderId: o.id, slipId: null, customerId: o.customerId, date: nowIso(),
          subtotal: 0, discountPct: 0, discount: 0, taxable: 0, cgst: 0, sgst: 0, total: 0, paid: 0,
          payStatus: "Pending Payment", proformaPct: o.proforma ? o.proforma.pct : 0, proformaDiscount: 0,
          source: "tally", tallySynced: true, payMode: o.payMode || "Normal", payments: [],
        };
        d.invoices.unshift(rec);
        const fig = Z.invoiceFigures(d, rec);
        rec.subtotal = fig.subtotal; rec.discountPct = fig.discountPct; rec.discount = fig.discount;
        rec.taxable = fig.taxable; rec.cgst = fig.cgst; rec.sgst = fig.sgst; rec.total = fig.total;
        rec.proformaPct = fig.proformaPct; rec.proformaDiscount = fig.proformaDiscount;
        rec.paid = Math.min(advance, rec.total);
        rec.payStatus = rec.paid >= rec.total && rec.total > 0 ? "Fully Paid" : rec.paid > 0 ? "Partially Paid" : "Pending Payment";
        if (advance > 0) rec.payments = [{ method: o.proformaPaid.method, ref: o.proformaPaid.ref, amount: rec.paid, date: o.proformaPaid.at, notes: "Proforma advance" }];
        o.tallySynced = true;
        push(o, "Invoice Generated", "Invoice " + pull.invId + " generated in Tally — pulled by sync");
      });
      if ((a.pulls || []).length) d.tallySyncLog.unshift({ id: "TS" + Date.now(), at: nowIso(), type: "Invoices", records: a.pulls.length, status: "Success", dur: "6s" });
      break;
    }
    case "cancelOrder": push(order(a.id), "Cancelled", "Cancelled by customer"); break;
    case "editOrderLines": {
      const o = order(a.id);
      a.lines.forEach((l, i) => { if (o.items[i]) { o.items[i].qty = l.qty; o.items[i].price = l.price; } });
      if (a.cutLength) o.cutLength = a.cutLength;
      o.timeline.push({ state: o.status, at: nowIso(), note: "Order edited" });
      if (o.tally) tallyPush(d, o, true);
      restateInvoiceFor(d, o.id);
      break;
    }
    /* ---- packing slips ---- */
    case "savePackingSlip": {
      const i = d.packingSlips.findIndex((s) => s.id === a.slip.id);
      if (i >= 0) d.packingSlips[i] = a.slip; else d.packingSlips.unshift(a.slip);
      restateInvoiceFor(d, a.slip.orderId);
      break;
    }
    case "deletePackingSlip": d.packingSlips = d.packingSlips.filter((s) => s.id !== a.id); break;
    case "completePackingSlip": {
      const s = d.packingSlips.find((x) => x.id === a.id);
      s.status = "Completed";
      const o = order(s.orderId);
      // Packing completes the order stage once a slip is finalised
      if (o && o.status === "Approved") push(o, "Packed", "Packing slip " + s.id + " completed");
      break;
    }
    /* ---- invoice review / edit ---- */
    case "saveInvoiceEdit": { const i = inv(a.id); Object.assign(i, a.patch); i.editedAt = nowIso(); break; }
    /* ---- LR number entered in Tally is what marks an order Dispatched ---- */
    case "setLR": {
      const o = order(a.id);
      o.lr = a.lr;
      o.tallySynced = true;
      push(o, "Dispatched", "LR " + a.lr + " entered in Tally");
      d.tallySyncLog.unshift({ id: "TS" + Date.now(), at: nowIso(), type: "LR / Dispatch", records: 1, status: "Success", dur: "3s" });
      break;
    }
    /* ---- sample requests ---- */
    case "addSample": d.samples.unshift({ id: a.sampleId, at: nowIso(), status: "Requested", ...a.s }); break;
    case "setSampleStatus": { const s = d.samples.find((x) => x.id === a.id); s.status = a.status; if (a.notes) s.notes = a.notes; break; }
    /* ---- pricelist requests (Sep 22) ---- */
    case "addPricelist": d.pricelists.unshift({ id: a.plId, at: nowIso(), status: "Requested", ...a.s }); break;
    case "setPricelistStatus": { const s = d.pricelists.find((x) => x.id === a.id); s.status = a.status; if (a.notes) s.notes = a.notes; break; }
    case "editOrderToCart": {
      const o = order(a.id);
      d.cart = o.items.map((it) => ({ p: it.p, v: clone(it.v), qty: it.qty, price: it.price, tan: it.tan || null, cutPiece: it.cutPiece || null, cutLen: it.cutLen || null }));
      d.checkout = {
        remarks: o.remarks || "", expectedDelivery: o.expectedDelivery || "", transport: o.transport || "", deliveryPlace: o.deliveryPlace || "",
        payMode: o.payMode || "Normal", deliveryMode: (o.delivery && o.delivery.mode) || "Ready Delivery",
        deliveryDate: (o.delivery && o.delivery.date) || "",
      };
      d.orders = d.orders.filter((x) => x.id !== a.id);
      break;
    }
    case "placeOrder": {
      const t0 = nowIso();
      // cartKey "direct" carries its lines on the action itself (salesperson placing for a party)
      const src = a.cartKey === "direct" ? (a.items || []) : a.cartKey === "agentCart" ? d.agentCart : d.cart;
      /* Sep 22: the cut lives on each line (typed on the quantity screen or as cut piece). The order-level
         figure is only kept when every cut line agrees — otherwise the lines speak for themselves. */
      const cuts = src.map((c) => Number(c.cutLen) || Number(c.cutPiece) || 0).filter((v) => v > 0);
      const lineCut = cuts.length && cuts.every((v) => v === cuts[0]) ? cuts[0] : null;
      d.orders.unshift({
        id: a.orderId, orderNo: a.orderId, requestNo: "REQ-" + String(a.orderId).replaceAll(/\D/g, ""),
        tallySynced: false, lr: "", packingSlips: [], tags: [],
        cutLength: Number(a.meta.cutLength) > 0 ? Number(a.meta.cutLength) : lineCut,
        customerId: a.customerId, agentId: a.agentId, status: "Pending Approval",
        placedAt: t0, items: src.map((c) => ({ ...c, lineStatus: "approved", rejectReason: "" })),
        timeline: [{ state: "Pending Approval", at: t0, note: a.meta.placedBy === "Customer" ? "" : "Placed by " + a.meta.placedBy }],
        partial: false, rejectReason: "", holdReason: "",
        payMode: a.meta.payMode || "Normal", proforma: a.meta.proforma || null,
        remarks: a.meta.remarks || "", expectedDelivery: a.meta.expectedDelivery || "", transport: a.meta.transport || "", deliveryPlace: (a.meta.deliveryPlace || "").trim(),
        delivery: a.meta.delivery || { mode: "Ready Delivery", date: "" },
        placedBy: a.meta.placedBy || "Customer",
      });
      if (a.cartKey === "agentCart") { d.agentCart = []; d.agentCheckout = null; }
      else if (a.cartKey === "direct") { /* lines came with the action; nothing to clear */ }
      else { d.cart = []; d.checkout = null; }
      break;
    }
    /* payments */
    case "recordPayment": {
      const i = inv(a.id);
      /* Oct 11: payments travel both ways — one recorded here is posted to Tally as a Receipt voucher */
      i.payments.push({ method: a.p.method, ref: a.p.ref, amount: a.p.amount, date: nowIso(), notes: a.p.notes, tally: { state: "posted", voucher: "Receipt", at: nowIso() } });
      d.tallySyncLog.unshift({ id: "TS" + Date.now() + i.id, at: nowIso(), type: "Receipt (to Tally)", records: 1, status: "Success", dur: "2s" });
      i.paid = Math.min(i.total, i.paid + a.p.amount);
      i.payStatus = i.paid >= i.total ? "Fully Paid" : "Partially Paid";
      break;
    }
    case "setPayStatus": {
      const i = inv(a.id); i.payStatus = a.status;
      if (a.status === "Closed") { const o = order(i.orderId); if (o && o.status === "Invoice Generated") push(o, "Closed", "Payment settled & verified"); }
      break;
    }
    /* offers & settings */
    case "saveOffer": {
      if (a.o.id) { const i = d.proformaOffers.findIndex((x) => x.id === a.o.id); d.proformaOffers[i] = { ...d.proformaOffers[i], ...a.o }; }
      else d.proformaOffers.push({ ...a.o, id: "PO" + (d.proformaOffers.length + 1 + Math.floor(cryptoRand() * 90)) });
      break;
    }
    case "deleteOffer": d.proformaOffers = d.proformaOffers.filter((o) => o.id !== a.id); break;
    case "toggleOffer": { const o = d.proformaOffers.find((x) => x.id === a.id); o.active = !o.active; break; }
    case "setSettings": d.settings = { ...d.settings, ...a.cfg }; break;
    /* cart (customer cart + agent order-on-behalf cart) */
    case "cartAdd": {
      const c = bag(a.key);
      const same = c.findIndex((x) => x.p === a.item.p && (x.v || {}).color === (a.item.v || {}).color && (x.v || {}).size === (a.item.v || {}).size && (x.v || {}).gsm === (a.item.v || {}).gsm);
      if (same >= 0) { c[same].qty += a.item.qty; c[same].tan = a.item.tan; c[same].cutPiece = a.item.cutPiece; c[same].cutLen = a.item.cutLen || null; }
      else c.push(a.item);
      break;
    }
    case "cartSetQty": {
      const c = bag(a.key); c[a.i].qty = a.qty;
      if (a.tan !== undefined) { c[a.i].tan = a.tan; c[a.i].cutPiece = a.cutPiece; c[a.i].cutLen = a.cutLen || null; }
      break;
    }
    case "cartRemove": bag(a.key).splice(a.i, 1); break;
    case "cartClear": { if (a.key === "agentCart") d.agentCart = []; else d.cart = []; break; }
    case "cartRemoveByProduct": { if (a.key === "agentCart") d.agentCart = d.agentCart.filter((c) => c.p !== a.id); else d.cart = d.cart.filter((c) => c.p !== a.id); break; }
    case "cartSetQtyByProduct": { const it = bag(a.key).find((c) => c.p === a.id); if (it) it.qty = a.qty; break; }
    case "setCheckout": { if (a.key === "agentCart") d.agentCheckout = { ...(d.agentCheckout || {}), ...a.cfg }; else d.checkout = { ...(d.checkout || {}), ...a.cfg }; break; }
    /* misc */
    case "sendNotification": d.notifications.unshift({ id: "N" + Date.now(), at: nowIso(), ...a.n }); break;
    case "logLogin": d.loginLog.unshift({ id: "LG" + Date.now(), at: nowIso(), ok: true, ...a.l }); break;
    case "addTallyLog": d.tallySyncLog.unshift({ id: "TS" + Date.now(), at: nowIso(), ...a.l }); d.tally.lastSync = nowIso(); break;
    case "setTally": d.tally = { ...d.tally, ...a.cfg }; break;
    default: return state;
  }
  if (a.actor) {
    const entries = auditEntries(state, next, a, a.actor);
    if (entries.length) next.auditLog = entries.concat(next.auditLog || []).slice(0, 300);
  }
  return next;
}

/* ---------------- demo control bar ---------------- */
function ControlBar({ view, setView, theme, setTheme, dark, setDark, vp }) {
  const surface = dark ? "#1C1A19" : "#FFFFFF";
  const ink = dark ? "#F4F2F0" : "#1B1917";
  const line = dark ? "#332F2E" : "#E4E0DB";
  const track = dark ? "#282524" : "#F0EDEA";
  const idle = dark ? "#BCB6AF" : "#5D5850";
  const accent = "#A3161C";
  const seg = (opts, val, set) => (
    <div style={{ display: "flex", gap: 2, background: track, borderRadius: 999, padding: 2 }}>
      {opts.map(([k, label, icon]) => {
        const on = val === k;
        return (
          <button key={k} type="button" onClick={() => set(k)} title={label} style={{
            border: "none", cursor: "pointer", padding: icon ? "5px 9px" : "5px 12px", borderRadius: 999, fontSize: 11.5,
            fontWeight: on ? 700 : 500, background: on ? accent : "transparent", color: on ? "#fff" : idle,
            fontFamily: "Inter, sans-serif", whiteSpace: "nowrap", transition: "background 0.15s", display: "flex", alignItems: "center", gap: 5,
          }}>
            {icon && <window.CS.Icon name={icon} size={13} />}{label}
          </button>
        );
      })}
    </div>
  );
  return (
    <div style={{
      position: "fixed", top: 10, right: 12, zIndex: 500, display: "flex", gap: 8, alignItems: "center",
      background: surface, color: ink, border: `1px solid ${line}`, borderRadius: 999, padding: "6px 8px 6px 14px",
      boxShadow: dark ? "0 8px 26px rgba(0,0,0,0.6)" : "0 8px 26px rgba(27,25,23,0.16)", flexWrap: "wrap",
      justifyContent: "flex-end", maxWidth: "calc(100vw - 24px)", transition: "background 0.2s, border-color 0.2s",
    }}>
      <span style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: "0.1em", color: dark ? "#6F6862" : "#A9A29A", fontFamily: "Inter, sans-serif" }}>DEMO</span>
      {seg(vp.isPhone
        ? [["admin", "Admin"], ["agent", "Agent"], ["customer", "Cust."], ["design", "DS"]]
        : [["admin", "Admin"], ["agent", "Agent"], ["customer", "Customer"], ["design", "Design System"]], view, setView)}
      {seg(vp.isPhone ? [["professional", "Pro"], ["modern", "Modern"]] : [["professional", "Professional"], ["modern", "Modern"]], theme, setTheme)}
      {seg(vp && vp.isPhone ? [[false, "", "Sun"], [true, "", "Moon"]] : [[false, "Light", "Sun"], [true, "Dark", "Moon"]], dark, setDark)}
    </div>
  );
}

/* ---------------- animated splash ---------------- */
function Splash() {
  return (
    <div style={{
      height: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      gap: 18, background: "#F7F5F3", fontFamily: "Inter, sans-serif",
    }}>
      <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{
          position: "absolute", width: 108, height: 108, borderRadius: 30, background: "#A3161C",
          opacity: 0.16, animation: "czpulse 2.1s cubic-bezier(.4,0,.2,1) infinite",
        }} />
        <div style={{
          width: 74, height: 74, borderRadius: 20, background: "#A3161C", overflow: "hidden",
          boxShadow: "0 14px 34px rgba(163,22,28,0.32)", animation: "czpop 0.75s cubic-bezier(.16,1,.3,1) both",
        }}>
          {window.CENTUARY_LOGO && <img src={window.CENTUARY_LOGO} alt="Centuary" style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.12)", display: "block" }} />}
        </div>
      </div>
      <div style={{ textAlign: "center", animation: "czfade 0.7s ease 0.28s both" }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: "#1B1917", letterSpacing: "0.01em" }}>Centuary B2B Ordering Platform</div>
        <div style={{ fontSize: 11.5, color: "#7F7970", marginTop: 3 }}>{(window.CENTUARY && window.CENTUARY.SELLER.name) || "CENTUARY PROCESSIING MILL (INDIA) PVT. LTD."}</div>
      </div>
      <div style={{ width: 132, height: 3, borderRadius: 999, background: "#E4E0DB", overflow: "hidden" }}>
        <div style={{ width: "40%", height: "100%", borderRadius: 999, background: "#A3161C", animation: "czslide 1.15s ease-in-out infinite" }} />
      </div>
    </div>
  );
}

function App(props) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const ok = () => window.CS && window.CENTUARY && window.AdminUI && window.AgentUI && window.CustomerUI && window.DesignUI && window.Recharts && window.lucide;
    const done = () => setTimeout(() => setReady(true), 420); // let the splash reveal finish — no snap
    if (ok()) { done(); return; }
    const t = setInterval(() => { if (ok()) { done(); clearInterval(t); } }, 80);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { document.title = "Centuary B2B Ordering Platform"; }, []);
  if (!ready) return <Splash />;
  return <Ready {...props} />;
}

function Ready(props) {
  const Z = Z2();
  const S = window.CS;
  const [view, setView] = useState(props.defaultView || "admin");
  const [theme, setTheme] = useState(props.defaultTheme || "professional");
  const [dark, setDark] = useState(() => {
    try { return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches); } catch (e) { return false; }
  });
  const [role, setRole] = useState("admin");
  const [db, dispatch] = useReducer(reducer, undefined, () => ({ ...Z.makeDb(), cart: [], agentCart: [], checkout: null, agentCheckout: null }));
  const dbRef = useRef(db); dbRef.current = db;
  const roleRef = useRef(role); roleRef.current = role;
  const T = Z.theme(theme, dark);
  const vp = S.useViewport();

  // follow the OS preference until the user overrides it from the control bar
  const touched = useRef(false);
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = (e) => { if (!touched.current) setDark(e.matches); };
    if (mq.addEventListener) { mq.addEventListener("change", on); return () => mq.removeEventListener("change", on); }
  }, []);
  const setDarkManual = (v) => { touched.current = true; setDark(v); };

  const act = useMemo(() => {
    const nextNum = (arr) => {
      let mx = 1000;
      arr.forEach((x) => { const m = String(x.id || x.loginId).match(/(\d+)$/); if (m) mx = Math.max(mx, Number(m[1])); });
      return mx + 1;
    };
    const go = (action) => dispatch({ ...action, actor: Z.ROLES[roleRef.current] || Z.ROLES.admin });
    return {
      saveProduct: (p) => go({ t: "saveProduct", p }),
      deleteProduct: (id) => go({ t: "deleteProduct", id }),
      toggleProduct: (id) => go({ t: "toggleProduct", id }),
      assignProductCat: (id, cat) => go({ t: "assignProductCat", id, cat }),
      saveCategory: (c) => go({ t: "saveCategory", c }),
      deleteCategory: (id) => go({ t: "deleteCategory", id }),
      saveAgent: (a) => {
        if (a.id) { go({ t: "saveAgent", a }); return { loginId: a.loginId }; }
        const d = dbRef.current;
        const loginId = "AGT-" + nextNum(d.agents.map((x) => ({ id: x.loginId })));
        go({ t: "saveAgent", a, newId: "A" + (d.agents.length + 1), loginId });
        return { loginId };
      },
      toggleAgent: (id) => go({ t: "toggleAgent", id }),
      saveCustomer: (c) => go({ t: "saveCustomer", c }),
      createCustomer: (c) => {
        const d = dbRef.current;
        const loginId = "CUST-" + nextNum(d.customers.map((x) => ({ id: x.loginId })));
        go({ t: "createCustomer", c, newId: "C" + (d.customers.length + 1 + Math.floor(cryptoRand() * 50)), loginId });
        return { loginId };
      },
      toggleCustomer: (id) => go({ t: "toggleCustomer", id }),
      transferCustomer: (id, agentId) => go({ t: "transferCustomer", id, agentId }),
      approveOrder: (id) => { go({ t: "approveOrder", id }); return null; },
      partialApprove: (id, lines) => { go({ t: "partialApprove", id, lines }); return null; },
      rejectOrder: (id, reason) => go({ t: "rejectOrder", id, reason }),
      holdOrder: (id, reason) => go({ t: "holdOrder", id, reason }),
      advanceOrder: (id, status, note) => go({ t: "advanceOrder", id, status, note }),
      setOrderTags: (id, tags) => go({ t: "setOrderTags", id, tags }),
      /* Sep 22: what a Tally sync pulls — one numbered invoice per packed order with a completed slip
         that has no Tally invoice yet. Returns the pulls so the caller can report them. */
      tallySyncInvoices: () => {
        const d = dbRef.current;
        const isTally = (i) => (i.source || "tally") === "tally";
        const cands = d.orders.filter((o) => ["Packed", "Payment Confirmed"].includes(o.status)
          && Z.orderSlips(d, o.id).some((s) => s.status === "Completed")
          && !d.invoices.some((i) => isTally(i) && i.orderId === o.id));
        let n = nextNum(d.invoices);
        const pulls = cands.map((o) => ({ orderId: o.id, invId: "INV-" + (n++) }));
        if (pulls.length) go({ t: "tallySyncInvoices", pulls });
        return pulls;
      },
      confirmProformaPayment: (id, p) => go({ t: "confirmProformaPayment", id, p }),
      generateInvoice: (id, slipId) => {
        const d = dbRef.current;
        const invId = "INV-" + nextNum(d.invoices);
        go({ t: "generateInvoice", id, invId, slipId: slipId || null });
        return invId;
      },
      cancelOrder: (id) => go({ t: "cancelOrder", id }),
      editOrderLines: (id, lines, cutLength) => go({ t: "editOrderLines", id, lines, cutLength }),
      editOrderToCart: (id) => go({ t: "editOrderToCart", id }),
      placeOrder: (opts) => {
        const d = dbRef.current;
        const o = opts || {};
        const orderId = "ORD-" + nextNum(d.orders.map((x) => ({ id: x.orderNo || x.id })));
        const customerId = o.customerId || Z.CREDS.customer.id;
        const cust = d.customers.find((c) => c.id === customerId);
        go({
          t: "placeOrder", orderId, customerId, agentId: (cust && cust.agentId) || null,
          cartKey: o.cartKey || "cart", meta: o.meta || { placedBy: "Customer" },
        });
        return orderId;
      },
      /* Sep 12: a salesperson on tour places the order for a party (and optionally names the
         agent it belongs to). Lines travel with the action — no cart involved. */
      placeOrderFor: (opts) => {
        const d = dbRef.current;
        const o = opts || {};
        const orderId = "ORD-" + nextNum(d.orders.map((x) => ({ id: x.orderNo || x.id })));
        go({
          t: "placeOrder", orderId, customerId: o.customerId, agentId: o.agentId || null,
          cartKey: "direct", items: o.items || [], meta: o.meta || { placedBy: "Salesperson" },
        });
        return orderId;
      },
      recordPayment: (id, p) => go({ t: "recordPayment", id, p }),
      savePackingSlip: (slip) => go({ t: "savePackingSlip", slip }),
      deletePackingSlip: (id) => go({ t: "deletePackingSlip", id }),
      completePackingSlip: (id) => go({ t: "completePackingSlip", id }),
      newSlipSerial: () => {
        const d = dbRef.current;
        let mx = 505;
        d.packingSlips.forEach((s) => { const v = Number(s.serialNo); if (v > mx) mx = v; });
        return mx + 1;
      },
      saveInvoiceEdit: (id, patch) => go({ t: "saveInvoiceEdit", id, patch }),
      setLR: (id, lr) => go({ t: "setLR", id, lr }),
      raiseProforma: (id, slipId) => go({ t: "raiseProforma", id, slipId: slipId || null }),
      addSample: (s) => {
        const d = dbRef.current;
        const sampleId = "SMP-" + nextNum(d.samples);
        go({ t: "addSample", sampleId, s });
        return sampleId;
      },
      setSampleStatus: (id, status, notes) => go({ t: "setSampleStatus", id, status, notes }),
      addPricelist: (s) => {
        const d = dbRef.current;
        const plId = "PL-" + nextNum(d.pricelists || []);
        go({ t: "addPricelist", plId, s });
        return plId;
      },
      setPricelistStatus: (id, status, notes) => go({ t: "setPricelistStatus", id, status, notes }),
      setPayStatus: (id, status) => go({ t: "setPayStatus", id, status }),
      saveOffer: (o) => go({ t: "saveOffer", o }),
      deleteOffer: (id) => go({ t: "deleteOffer", id }),
      toggleOffer: (id) => go({ t: "toggleOffer", id }),
      setSettings: (cfg) => go({ t: "setSettings", cfg }),
      cartAdd: (item, key) => go({ t: "cartAdd", item, key }),
      cartSetQty: (i, qty, key, tan, cutPiece, cutLen) => go({ t: "cartSetQty", i, qty, key, tan, cutPiece, cutLen }),
      cartRemove: (i, key) => go({ t: "cartRemove", i, key }),
      cartClear: (key) => go({ t: "cartClear", key }),
      cartRemoveByProduct: (id, key) => go({ t: "cartRemoveByProduct", id, key }),
      cartSetQtyByProduct: (id, qty, key) => go({ t: "cartSetQtyByProduct", id, qty, key }),
      setCheckout: (cfg, key) => go({ t: "setCheckout", cfg, key }),
      sendNotification: (n) => go({ t: "sendNotification", n }),
      logLogin: (l) => dispatch({ t: "logLogin", l }),
      addTallyLog: (l) => go({ t: "addTallyLog", l }),
      setTally: (cfg) => go({ t: "setTally", cfg }),
    };
  }, []);

  const ctx = useMemo(() => ({ T, db, act, role, setRole, dark, setDark: setDarkManual, vp }), [T, db, role, dark, vp]);
  const { AdminPortal } = window.AdminUI, { AgentPortal } = window.AgentUI, { CustomerPortal } = window.CustomerUI, { DesignSystem } = window.DesignUI;
  const phoneWrap = (visible, child, label) => (
    <div style={{
      display: visible ? "flex" : "none", height: "100%", overflow: "auto", alignItems: "safe center",
      justifyContent: "center", padding: vp.isPhone ? "100px 8px 16px" : "64px 16px 26px", background: T.color.stageBg, transition: "background 0.25s",
    }} data-screen-label={label}>
      {child}
    </div>
  );
  return (
    <S.AppCtx.Provider value={ctx}>
      <div style={{ height: "100vh", overflow: "hidden", background: T.color.bgApp, transition: "background 0.25s" }}>
        <ControlBar view={view} setView={setView} theme={theme} setTheme={setTheme} dark={dark} setDark={setDarkManual} vp={vp} />
        <div style={{ display: view === "admin" ? "block" : "none", height: "100%", paddingTop: vp.isPhone ? 96 : 56, boxSizing: "border-box" }}><AdminPortal /></div>
        {phoneWrap(view === "agent", <AgentPortal />, "Agent app stage")}
        {phoneWrap(view === "customer", <CustomerPortal />, "Customer app stage")}
        <div style={{ display: view === "design" ? "block" : "none", height: "100%", paddingTop: vp.isPhone ? 96 : 56, boxSizing: "border-box" }}><DesignSystem /></div>
      </div>
    </S.AppCtx.Provider>
  );
}

module.exports = { App };

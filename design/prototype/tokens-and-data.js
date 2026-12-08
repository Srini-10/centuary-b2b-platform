/* Centuary B2B Ordering Platform — theme tokens + mock data (classic script, sets window.CENTUARY) */
(function () {
  // ---------- BRAND SCALES ----------
  var RED = { 50: "#FEF1F1", 100: "#FDE2E3", 200: "#FAC5C7", 300: "#F59A9E", 400: "#EE5F66", 500: "#E4232B", 600: "#C61B22", 700: "#A3161C", 800: "#7E1216", 900: "#5A0D10" };
  var NEUT = { 0: "#FFFFFF", 25: "#FCFBFA", 50: "#F7F5F3", 100: "#F0EDEA", 200: "#E4E0DB", 300: "#CFC9C2", 400: "#A9A29A", 500: "#7F7970", 600: "#5D5850", 700: "#443F3A", 800: "#2D2A26", 900: "#1B1917" };
  var SEM = {
    success: "#15803D", successBg: "#DCFCE7",
    pending: "#B45309", pendingBg: "#FEF3C7",
    info: "#2563EB", infoBg: "#DBEAFE",
    error: "#B91C1C", errorBg: "#FEE2E2",
    teal: "#0F766E", tealBg: "#CCFBF1",
    indigo: "#4338CA", indigoBg: "#E0E7FF",
    violet: "#6D28D9", violetBg: "#EDE9FE",
    cyan: "#0E7490", cyanBg: "#CFFAFE",
    orange: "#C2410C", orangeBg: "#FFEDD5",
    slate: "#334155", slateBg: "#E2E8F0",
    gray: "#5D5850", grayBg: "#F0EDEA",
  };

  // ---------- THEME TOKEN SETS ----------
  var THEME_PROFESSIONAL = {
    key: "professional", name: "Professional", dark: false,
    font: {
      family: 'Inter, "Helvetica Neue", Arial, sans-serif',
      display: 'Inter, "Helvetica Neue", Arial, sans-serif',
      wBody: 400, wMed: 500, wSemi: 600, wBold: 700, wKpi: 700,
    },
    type: {
      display: { s: 30, w: 700, lh: 1.15 }, h1: { s: 22, w: 700, lh: 1.25 }, h2: { s: 18, w: 650, lh: 1.3 },
      h3: { s: 15.5, w: 650, lh: 1.35 }, h4: { s: 13.5, w: 600, lh: 1.4 }, body: { s: 13.5, w: 400, lh: 1.55 },
      caption: { s: 11.5, w: 550, lh: 1.4 }, kpi: { s: 26, w: 700, lh: 1.1 },
    },
    color: {
      brand: RED, neutral: NEUT,
      primary: RED[700], primaryHover: RED[800], primaryDown: RED[900], onPrimary: "#FFFFFF",
      primarySoft: RED[50], primarySoftBorder: RED[200], primaryTint: RED[100],
      bgApp: NEUT[50], bgSurface: NEUT[0], bgSubtle: NEUT[25], bgInset: NEUT[100],
      border: NEUT[200], borderStrong: NEUT[300], focusRing: RED[300],
      text: NEUT[900], textMid: NEUT[600], textSoft: NEUT[500], textFaint: NEUT[400],
      headerBg: NEUT[0], headerText: NEUT[900], headerSub: NEUT[500], headerBorder: NEUT[200],
      sideBg: NEUT[0], sideText: NEUT[600], navActiveBg: RED[50], navActiveText: RED[700],
      tabBarBg: NEUT[0], tabActive: RED[700], tabIdle: NEUT[400],
      kpiIconBg: RED[50], kpiIconFg: RED[700],
      success: SEM.success, successBg: SEM.successBg, pending: SEM.pending, pendingBg: SEM.pendingBg,
      info: SEM.info, infoBg: SEM.infoBg, error: SEM.error, errorBg: SEM.errorBg,
      chartLine: RED[700], chartFill: RED[100], chartBar: RED[600], chartGrid: NEUT[200], chartAxis: NEUT[400],
      toastBg: NEUT[800], toastText: "#FFFFFF", skeleton: NEUT[100], skeletonHi: NEUT[200], stageBg: "#EAE8E4",
    },
    radius: { card: 10, button: 8, input: 8, chip: 999, modal: 12, phone: 44, image: 8 },
    shadow: {
      card: "0 1px 2px rgba(27,25,23,0.05)",
      cardHover: "0 4px 12px rgba(27,25,23,0.08)",
      modal: "0 20px 50px rgba(27,25,23,0.22)",
      header: "none",
      pop: "0 8px 24px rgba(27,25,23,0.12)",
      search: "none",
      cartBar: "0 8px 24px rgba(27,25,23,0.18)",
    },
    space: { pagePad: 24, cardPad: 16, gap: 12, controlH: 36, controlPadX: 14 },
    misc: { headerStyle: "flat", motif: "woven", banner: false, statCardStyle: "plain", timelineNode: "outline", searchStyle: "quiet" },
  };

  var THEME_MODERN = {
    key: "modern", name: "Modern", dark: false,
    font: {
      family: 'Inter, "Helvetica Neue", Arial, sans-serif',
      display: 'Inter, "Helvetica Neue", Arial, sans-serif',
      wBody: 450, wMed: 550, wSemi: 650, wBold: 750, wKpi: 800,
    },
    type: {
      display: { s: 32, w: 800, lh: 1.12 }, h1: { s: 23, w: 750, lh: 1.22 }, h2: { s: 19, w: 700, lh: 1.28 },
      h3: { s: 16, w: 700, lh: 1.32 }, h4: { s: 14, w: 650, lh: 1.38 }, body: { s: 13.5, w: 450, lh: 1.55 },
      caption: { s: 11.5, w: 600, lh: 1.4 }, kpi: { s: 30, w: 800, lh: 1.05 },
    },
    color: {
      brand: RED, neutral: NEUT,
      primary: RED[700], primaryHover: RED[800], primaryDown: RED[900], onPrimary: "#FFFFFF",
      primarySoft: RED[50], primarySoftBorder: RED[200], primaryTint: RED[100],
      bgApp: "#FAFAF9", bgSurface: "#FFFFFF", bgSubtle: "#FCFBFA", bgInset: "#F2F1EF",
      border: "#EBE9E6", borderStrong: "#D8D5D1", focusRing: RED[300],
      text: "#141210", textMid: NEUT[600], textSoft: NEUT[500], textFaint: NEUT[400],
      headerBg: RED[700], headerText: "#FFFFFF", headerSub: RED[100], headerBorder: RED[800],
      sideBg: "#FFFFFF", sideText: NEUT[600], navActiveBg: RED[50], navActiveText: RED[700],
      tabBarBg: "#FFFFFF", tabActive: RED[700], tabIdle: NEUT[400],
      kpiIconBg: RED[50], kpiIconFg: RED[700],
      success: SEM.success, successBg: SEM.successBg, pending: SEM.pending, pendingBg: SEM.pendingBg,
      info: SEM.info, infoBg: SEM.infoBg, error: SEM.error, errorBg: SEM.errorBg,
      chartLine: RED[700], chartFill: RED[100], chartBar: RED[700], chartGrid: "#EBE9E6", chartAxis: NEUT[400],
      toastBg: "#141210", toastText: "#FFFFFF", skeleton: "#F2F1EF", skeletonHi: "#E4E2DF", stageBg: "#EFEDEA",
    },
    radius: { card: 14, button: 10, input: 12, chip: 999, modal: 16, phone: 44, image: 12 },
    shadow: {
      card: "none",
      cardHover: "0 4px 14px rgba(20,18,16,0.08)",
      modal: "0 20px 55px rgba(20,18,16,0.25)",
      header: "0 2px 10px rgba(228,35,43,0.22)",
      pop: "0 8px 24px rgba(20,18,16,0.14)",
      search: "0 1px 4px rgba(20,18,16,0.10)",
      cartBar: "0 8px 22px rgba(228,35,43,0.35)",
    },
    space: { pagePad: 18, cardPad: 14, gap: 12, controlH: 40, controlPadX: 16 },
    misc: { headerStyle: "solid", motif: "none", banner: true, statCardStyle: "plain", timelineNode: "filled", searchStyle: "prominent" },
  };

  // ---------- DARK MODE ----------
  // Layered on top of either theme: same components, same tokens, dark surface values.
  var DNEUT = { app: "#121110", surface: "#1C1A19", subtle: "#232120", inset: "#2B2827", border: "#332F2E", borderStrong: "#443F3D" };
  var DSEM = {
    success: "#4ADE80", successBg: "#14301F", pending: "#FBBF24", pendingBg: "#332609",
    info: "#60A5FA", infoBg: "#132741", error: "#F87171", errorBg: "#3A1517",
    teal: "#2DD4BF", tealBg: "#0F2E2B", indigo: "#818CF8", indigoBg: "#1E1F3F",
    violet: "#A78BFA", violetBg: "#241C3D", cyan: "#22D3EE", cyanBg: "#0D2A33",
    orange: "#FB923C", orangeBg: "#331D0C", slate: "#94A3B8", slateBg: "#212630",
    gray: "#A9A29A", grayBg: "#282524",
  };
  function makeDark(base) {
    var t = JSON.parse(JSON.stringify(base));
    t.key = base.key; t.dark = true; t.name = base.name + " (dark)";
    t.font = base.font; t.type = base.type; t.misc = base.misc;
    var c = t.color;
    /* Sep 22: dark mode keeps the brand red itself — Red-500 as primary, 600 on hover, 700 pressed — with white ink */
    c.primary = RED[500]; c.primaryHover = RED[600]; c.primaryDown = RED[700]; c.onPrimary = "#FFFFFF";
    c.primarySoft = "#2E1517"; c.primaryTint = "#3B1A1D"; c.primarySoftBorder = "#5C2327";
    c.bgApp = DNEUT.app; c.bgSurface = DNEUT.surface; c.bgSubtle = DNEUT.subtle; c.bgInset = DNEUT.inset;
    c.border = DNEUT.border; c.borderStrong = DNEUT.borderStrong; c.focusRing = RED[700];
    c.text = "#F4F2F0"; c.textMid = "#BCB6AF"; c.textSoft = "#968F88"; c.textFaint = "#6F6862";
    c.headerBg = base.misc.headerStyle === "solid" ? RED[600] : DNEUT.surface;
    c.headerText = base.misc.headerStyle === "solid" ? "#FFFFFF" : "#F4F2F0";
    c.headerSub = base.misc.headerStyle === "solid" ? RED[100] : "#968F88";
    c.headerBorder = base.misc.headerStyle === "solid" ? RED[800] : DNEUT.border;
    c.sideBg = DNEUT.surface; c.sideText = "#BCB6AF";
    c.navActiveBg = base.misc.headerStyle === "solid" ? RED[700] : "#2E1517";
    c.navActiveText = base.misc.headerStyle === "solid" ? "#FFFFFF" : RED[500];
    c.tabBarBg = DNEUT.surface; c.tabActive = RED[700]; c.tabIdle = "#6F6862";
    // Sep 22: icon tiles sit on a light pink so the red glyph reads against the dark card
    c.kpiIconBg = RED[100]; c.kpiIconFg = RED[700];
    c.success = DSEM.success; c.successBg = DSEM.successBg; c.pending = DSEM.pending; c.pendingBg = DSEM.pendingBg;
    c.info = DSEM.info; c.infoBg = DSEM.infoBg; c.error = DSEM.error; c.errorBg = DSEM.errorBg;
    c.chartLine = RED[700]; c.chartFill = "#3B1A1D"; c.chartBar = RED[600]; c.chartGrid = DNEUT.border; c.chartAxis = "#6F6862";
    c.toastBg = "#332F2E"; c.toastText = "#F4F2F0"; c.skeleton = DNEUT.inset; c.skeletonHi = "#3A3634"; c.stageBg = "#0C0B0B";
    t.shadow = {
      card: base.shadow.card === "none" ? "none" : "0 1px 2px rgba(0,0,0,0.5)",
      cardHover: "0 4px 16px rgba(0,0,0,0.55)",
      modal: "0 24px 60px rgba(0,0,0,0.7)",
      header: base.misc.headerStyle === "solid" ? "0 2px 12px rgba(0,0,0,0.5)" : "none",
      pop: "0 8px 26px rgba(0,0,0,0.6)",
      search: base.shadow.search === "none" ? "none" : "0 1px 4px rgba(0,0,0,0.5)",
      cartBar: "0 8px 24px rgba(0,0,0,0.6)",
    };
    return t;
  }

  // ---------- STATE MACHINES ----------
  // 01 Sep: the Requested step is gone — an order is created straight into Pending Approval.
  // In Transit and Delivered are gone too; entering the LR number in Tally is what marks Dispatched.
  var ORDER_FLOW = ["Pending Approval", "Approved", "Packed", "Invoice Generated", "Dispatched", "Closed"];
  // Proforma: Order → Packing → Proforma Invoice → Payment Receipt → Final Invoice → Dispatch
  var PROFORMA_FLOW = ["Pending Approval", "Approved", "Packed", "Proforma Invoice", "Payment Confirmed", "Invoice Generated", "Dispatched", "Closed"];
  var ORDER_BRANCHES = ["Rejected", "On Hold", "Cancelled"];
  var STATE_META = {
    "Proforma Invoice": { c: SEM.cyan, bg: SEM.cyanBg, icon: "FileText" },
    "Pending Approval": { c: SEM.pending, bg: SEM.pendingBg, icon: "Clock4" },
    "Approved": { c: SEM.success, bg: SEM.successBg, icon: "CheckCircle2" },
    "Packed": { c: SEM.teal, bg: SEM.tealBg, icon: "Package" },
    "Dispatched": { c: SEM.indigo, bg: SEM.indigoBg, icon: "Truck" },
    "Invoice Generated": { c: SEM.cyan, bg: SEM.cyanBg, icon: "Receipt" },
    "Closed": { c: SEM.slate, bg: SEM.slateBg, icon: "Archive" },
    "Payment Confirmed": { c: SEM.teal, bg: SEM.tealBg, icon: "BadgeCheck" },
    "Rejected": { c: SEM.error, bg: SEM.errorBg, icon: "XCircle" },
    "On Hold": { c: SEM.orange, bg: SEM.orangeBg, icon: "PauseCircle" },
    "Cancelled": { c: SEM.gray, bg: SEM.grayBg, icon: "Ban" },
  };
  // dark-mode chip palette (same icons, legible on dark surfaces)
  var STATE_META_DARK = {};
  Object.keys(STATE_META).forEach(function (k) {
    var m = { "Pending Approval": [DSEM.pending, DSEM.pendingBg],
      "Approved": [DSEM.success, DSEM.successBg], "Payment Confirmed": [DSEM.teal, DSEM.tealBg], "Packed": [DSEM.teal, DSEM.tealBg],
      "Proforma Invoice": [DSEM.cyan, DSEM.cyanBg], "Dispatched": [DSEM.indigo, DSEM.indigoBg],
      "Invoice Generated": [DSEM.cyan, DSEM.cyanBg], "Closed": [DSEM.slate, DSEM.slateBg], "Rejected": [DSEM.error, DSEM.errorBg],
      "On Hold": [DSEM.orange, DSEM.orangeBg], "Cancelled": [DSEM.gray, DSEM.grayBg] }[k];
    STATE_META_DARK[k] = { c: m[0], bg: m[1], icon: STATE_META[k].icon };
  });
  var PAY_FLOW = ["Pending Payment", "Partially Paid", "Fully Paid", "Verified", "Closed"];
  var PAY_META = {
    "Pending Payment": { c: SEM.pending, bg: SEM.pendingBg, icon: "Hourglass" },
    "Partially Paid": { c: SEM.info, bg: SEM.infoBg, icon: "IndianRupee" },
    "Fully Paid": { c: SEM.success, bg: SEM.successBg, icon: "Banknote" },
    "Verified": { c: SEM.teal, bg: SEM.tealBg, icon: "ShieldCheck" },
    "Closed": { c: SEM.slate, bg: SEM.slateBg, icon: "Archive" },
  };
  var PAY_META_DARK = {
    "Pending Payment": { c: DSEM.pending, bg: DSEM.pendingBg, icon: "Hourglass" },
    "Partially Paid": { c: DSEM.info, bg: DSEM.infoBg, icon: "IndianRupee" },
    "Fully Paid": { c: DSEM.success, bg: DSEM.successBg, icon: "Banknote" },
    "Verified": { c: DSEM.teal, bg: DSEM.tealBg, icon: "ShieldCheck" },
    "Closed": { c: DSEM.slate, bg: DSEM.slateBg, icon: "Archive" },
  };
  var PAY_METHODS = ["Bank Transfer", "UPI", "NEFT", "RTGS", "Cheque", "Cash"];
  var PAY_MODES = ["Normal", "Proforma"];

  // ---------- ADMIN ROLES ----------
  var ROLES = {
    admin: {
      key: "admin", label: "Admin", user: "admin@centuary.in", name: "Suresh Balan",
      desc: "Full access to every module",
      nav: ["dashboard", "products", "categories", "agents", "customers", "requests", "orders", "packing", "invoices", "payments", "samples", "pricelists", "offers", "notifications", "reports", "audit", "tally"],
      can: { edit: true, approve: true, verifyPayment: true, dispatch: true, manageMasters: true, placeOrder: true },
    },
    finance: {
      key: "finance", label: "Finance Admin", user: "finance@centuary.in", name: "Lakshmi Narayan",
      desc: "Payments, invoices and finance reports",
      nav: ["dashboard", "customers", "invoices", "payments", "offers", "tally", "reports"],
      can: { edit: false, approve: false, verifyPayment: true, dispatch: false, manageMasters: false, placeOrder: false },
    },
    sales: {
      key: "sales", label: "Salesperson", user: "sales@centuary.in", name: "Vignesh Raj",
      desc: "Field sales — places orders for agents and parties; no sales or revenue figures",
      nav: ["dashboard", "requests", "orders", "packing", "payments", "samples", "pricelists", "products", "customers"],
      can: { edit: false, approve: false, verifyPayment: false, dispatch: false, manageMasters: false, placeOrder: true },
    },
    packing: {
      key: "packing", label: "Package Management", user: "packing@centuary.in", name: "Dinesh Kumar",
      desc: "Order processing, packing and dispatch",
      /* Sep 16: package management works the same books as the office — requests, orders,
         packing and invoices — so the module carries those four menus too. */
      nav: ["dashboard", "requests", "orders", "packing", "invoices", "products", "customers"],
      can: { edit: false, approve: false, verifyPayment: false, dispatch: true, manageMasters: false, placeOrder: false },
    },
  };
  /* Sep 16: an order is raised in a salesperson's name — generic office logins are shared, so the
     person is chosen on the form rather than taken from the login. */
  var SALESPERSONS = [
    "Vignesh Raj", "Karthik Subramani", "Aravind Natarajan", "Deepa Krishnan", "Mohan Raj",
  ];
  var DISCOUNT_SLABS = [
    { min: 250000, pct: 5 }, { min: 120000, pct: 3 }, { min: 60000, pct: 2 },
  ];
  /* Sep 22: internal tags the office pins on an approved order — never shown to the party or agent */
  var ORDER_TAGS = ["Urgent order", "Priority party", "Hold dispatch", "Follow up"];

  // ---------- HELPERS ----------
  function INR(n) { var neg = n < 0; n = Math.round(Math.abs(n)); return (neg ? "−₹" : "₹") + n.toLocaleString("en-IN"); }
  function fmtDate(iso) { var d = new Date(iso); return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); }
  function fmtDT(iso) { var d = new Date(iso); return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) + ", " + d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }); }
  function slabFor(subtotal) { for (var i = 0; i < DISCOUNT_SLABS.length; i++) { if (subtotal >= DISCOUNT_SLABS[i].min) return DISCOUNT_SLABS[i].pct; } return 0; }
  function productById(db, id) { return db.products.find(function (p) { return p.id === id; }); }
  // items: [{p, v:{color,size,gsm}, qty, price, lineStatus}] — rejected lines excluded from money
  function calcTotals(db, items) {
    var subtotal = 0, gst = 0;
    items.forEach(function (it) {
      if (it.lineStatus === "rejected") return;
      var line = it.qty * it.price; subtotal += line;
      var prod = productById(db, it.p); var rate = prod ? prod.gst : 5;
      gst += line * rate / 100;
    });
    var pct = slabFor(subtotal);
    var discount = Math.round(subtotal * pct / 100);
    var taxable = subtotal - discount;
    var gstAdj = Math.round(gst * (subtotal ? taxable / subtotal : 1));
    var cgst = Math.round(gstAdj / 2), sgst = gstAdj - cgst;
    return { subtotal: subtotal, discountPct: pct, discount: discount, taxable: taxable, cgst: cgst, sgst: sgst, gst: gstAdj, total: taxable + gstAdj };
  }
  // ---------- PROFORMA OFFERS (configured by Admin; used both at seed-time and at runtime) ----------
  var proformaOffers = [
    { id: "PO1", label: "Proforma advance — 5% off", minAmount: 100000, pct: 5, active: true, note: "On full advance against proforma invoice" },
    { id: "PO2", label: "Bulk proforma — 7% off", minAmount: 300000, pct: 7, active: true, note: "Orders above ₹3,00,000 paid in advance" },
    { id: "PO3", label: "Festive proforma — 9% off", minAmount: 600000, pct: 9, active: false, note: "Seasonal campaign, currently paused" },
  ];
  function proformaOfferFor(db, subtotal) {
    var best = null;
    (db.proformaOffers || []).forEach(function (o) {
      if (o.active && subtotal >= o.minAmount && (!best || o.pct > best.pct)) best = o;
    });
    return best;
  }
  // Applies an additional proforma % on top of an already volume-discounted totals object (from calcTotals)
  function withProforma(t, pct) {
    if (!pct) return Object.assign({}, t, { proformaPct: 0, proformaDiscount: 0 });
    var extra = Math.round(t.taxable * pct / 100);
    var taxable2 = t.taxable - extra;
    var gst2 = Math.round(t.gst * (t.taxable ? taxable2 / t.taxable : 1));
    var cgst2 = Math.round(gst2 / 2), sgst2 = gst2 - cgst2;
    return Object.assign({}, t, { proformaPct: pct, proformaDiscount: extra, taxable: taxable2, cgst: cgst2, sgst: sgst2, gst: gst2, total: taxable2 + gst2 });
  }
  // Meter = Cut × Cut piece, when the customer orders by cut rather than by metre
  function metresFor(cut, cutPiece) { return Math.max(0, Math.round((Number(cut) || 0) * (Number(cutPiece) || 0))); }
  /* ---------- AGENT RECEIVED VALUE ----------
     The client's own worked example (29 Aug): an agent with four parties who have bought
     ₹1 lakh each is carrying ₹4 lakh billed; if ₹1 lakh is still to be collected, the agent's
     received value is the ₹3 lakh those parties have actually paid us.
         billed   = Σ invoice total across the agent's parties
         received = Σ invoice paid
         pending  = billed − received      (so the three always reconcile on screen)
     Only numbered Tally invoices count — office copies are not money owed or received. */
  var AGENT_COMMISSION_FORMULA = "Received value = Σ payments collected from the agent's parties (billed − pending)";
  function agentReceived(db, agentId) {
    var ids = (db.customers || []).filter(function (c) { return c.agentId === agentId; }).map(function (c) { return c.id; });
    var billed = 0, received = 0;
    (db.invoices || []).forEach(function (i) {
      if ((i.source || "tally") !== "tally") return;
      if (ids.indexOf(i.customerId) === -1) return;
      billed += i.total || 0;
      received += Math.min(i.paid || 0, i.total || 0);
    });
    return { billed: Math.round(billed), received: Math.round(received), pending: Math.round(billed - received), parties: ids.length };
  }
  function nextStates(status) {
    var i = ORDER_FLOW.indexOf(status);
    if (i === -1 || i === ORDER_FLOW.length - 1) return [];
    return [ORDER_FLOW[i + 1]];
  }
  function seededTrend(seed, n, base, spread) {
    var out = [], x = 0; for (var i = 0; i < seed.length; i++) x = (x * 31 + seed.charCodeAt(i)) % 9973;
    for (var k = 0; k < n; k++) { x = (x * 137 + 71) % 9973; out.push(Math.round(base + (x / 9973) * spread)); }
    return out;
  }

  // ---------- CATALOG ----------
  var categories = [
    { id: "CAT1", name: "Cotton Poplin", desc: "Combed cotton poplin, 40s–60s counts" },
    { id: "CAT2", name: "Voile", desc: "Fine lightweight cotton voile" },
    { id: "CAT3", name: "Linen Blend", desc: "Linen and linen-cotton blends" },
    { id: "CAT4", name: "Rayon", desc: "Rayon challis and slub weaves" },
    { id: "CAT5", name: "Grey Fabric", desc: "Unprocessed loom-state fabric" },
    { id: "CAT6", name: "Shirting", desc: "Oxford and yarn-dyed shirting" },
    { id: "CAT7", name: "Suiting", desc: "Poly-viscose and wool blend suiting" },
  ];
  // Field names follow the Aug 28 review: shortNo (was SKU), wth (was CM), units dropdown (was Cut),
  // batch (was HSN code), benchmark = stock threshold that drives In/Low stock. MOQ was removed entirely.
  function P(id, name, shortNo, cat, wth, units, price, gst, batch, benchmark, stock, active, colors, sizes, gsm, desc) {
    return {
      id: id, name: name, shortNo: shortNo, cat: cat, wth: wth, units: units, price: price, gst: gst,
      sortNo: "", tallyCat: "", tallyItem: name, batchOn: !!batch, batch: batch, benchmark: benchmark, stock: stock, active: active,
      variants: { colors: colors, sizes: sizes, gsm: gsm }, desc: desc,
    };
  }
  var products = [
    P("P1", "Premium Cotton Poplin 40s", "CP-40-PRM", "CAT1", 2.4, "Meters", 118, 5, "5208", 800, "in", true, ["White", "Sky Blue", "Beige"], ['44"', '58"'], [95, 105], "Combed 40s count poplin with soft finish, ideal for shirting and kurtas."),
    P("P2", "Cotton Poplin 60s Fine", "CP-60-FIN", "CAT1", 2.2, "Meters", 142, 5, "5208", 800, "in", true, ["White", "Ivory", "Powder Pink"], ['44"', '58"'], [88, 96], "Fine 60s poplin with a smooth drape for premium apparel."),
    P("P3", "Cotton Voile 80s", "VL-80", "CAT2", 1.8, "Meters", 96, 5, "5208", 960, "in", true, ["White", "Cream"], ['44"'], [68, 74], "Sheer 80s voile, loom finished, suited to dupattas and linings."),
    P("P4", "Dyed Voile Prints", "VL-DP", "CAT2", 1.8, "Meters", 124, 5, "5208", 960, "low", true, ["Indigo", "Rust", "Olive"], ['44"'], [72], "Reactive dyed printed voile in seasonal shades."),
    P("P5", "Linen Blend 25 Lea", "LB-25", "CAT3", 2.9, "Meters", 210, 5, "5309", 640, "in", true, ["Natural", "Ecru", "Charcoal"], ['58"'], [135], "25 lea linen-viscose blend with slub texture."),
    P("P6", "Linen Cotton 40 Lea", "LB-40", "CAT3", 2.7, "Meters", 265, 5, "5309", 640, "in", true, ["Natural", "White"], ['58"'], [128], "40 lea linen-cotton, enzyme washed for softness."),
    P("P7", "Rayon Challis 140 GSM", "RY-140", "CAT4", 2.0, "Meters", 88, 5, "5408", 1280, "in", true, ["Mustard", "Teal", "Maroon", "Black"], ['44"'], [140], "Fluid rayon challis for dresses and ethnic wear."),
    P("P8", "Rayon Slub Dyed", "RY-SLB", "CAT4", 2.1, "Meters", 104, 5, "5408", 1280, "in", true, ["Bottle Green", "Wine", "Navy"], ['44"', '58"'], [150], "Slub-textured dyed rayon with matte finish."),
    P("P9", 'Grey Fabric 63" PC', "GF-63", "CAT5", 3.1, "Meters", 72, 5, "5210", 1600, "low", true, ["Grey (loom state)"], ['63"'], [110], "Poly-cotton grey fabric for processing and job work."),
    P("P10", 'Grey Sheeting 96"', "GF-96", "CAT5", 3.4, "Meters", 85, 5, "5210", 1600, "in", true, ["Grey (loom state)"], ['96"'], [125], "Wide-width grey sheeting for home textiles."),
    P("P11", "Oxford Shirting", "SH-OXF", "CAT6", 2.5, "Meters", 156, 5, "5513", 800, "in", true, ["Sky", "Lilac", "Mint"], ['58"'], [130], "Classic oxford weave shirting with two-tone effect."),
    P("P12", "Yarn Dyed Checks Shirting", "SH-YDC", "CAT6", 2.5, "Meters", 172, 5, "5513", 800, "out", true, ["Blue Check", "Green Check"], ['58"'], [125], "Yarn-dyed twill checks for premium shirting lines."),
    P("P13", "Poly Viscose Suiting", "ST-PV", "CAT7", 3.0, "Meters", 198, 12, "5515", 480, "in", true, ["Charcoal", "Navy", "Steel Grey"], ['58"'], [210], "PV suiting with crease-resistant finish."),
    P("P14", "Premium Wool Blend Suiting", "ST-WB", "CAT7", 3.2, "Meters", 340, 12, "5515", 480, "low", false, ["Espresso", "Midnight"], ['58"'], [240], "Wool-rich suiting for winter institutional orders."),
  ];

  // ---------- PEOPLE ----------
  var agents = [
    { id: "A1", name: "Ramesh Kumar", agency: "Ramesh Textile Agency", gstPan: "33AAGCR4471F1Z9", mobile: "+91 98430 12345", territory: "Erode", address: "42 Brough Road, Erode – 638001", status: "active", loginId: "AGT-1001", joined: "2024-04-10" , commissionPct: 2 },
    { id: "A2", name: "Priya Shankar", agency: "Shankar Fabrics Agency", gstPan: "AFKPS8823L", mobile: "+91 98421 55870", territory: "Tirupur", address: "9 Kumaran Road, Tirupur – 641601", status: "active", loginId: "AGT-1002", joined: "2024-06-02" , commissionPct: 1.75 },
    { id: "A3", name: "Mohammed Faisal", agency: "Faisal Trading Co", gstPan: "33AAHCF9012M1ZB", mobile: "+91 99446 20981", territory: "Salem", address: "16 Omalur Main Road, Salem – 636009", status: "active", loginId: "AGT-1003", joined: "2024-09-18" , commissionPct: 1.5 },
    { id: "A4", name: "Karthik Velu", agency: "Velu Textile Marketing", gstPan: "33AAJCV5567K1ZP", mobile: "+91 97904 77302", territory: "Coimbatore", address: "88 Avinashi Road, Coimbatore – 641018", status: "active", loginId: "AGT-1004", joined: "2025-01-27" , commissionPct: 1.5 },
  ];
  // agentId null => direct party billed by Centuary itself (Aug 28: registration distinguishes direct vs agent)
  function C(id, business, contact, mobile, email, gst, city, addr, agentId, status, loginId, created) {
    return {
      id: id, business: business, contact: contact, mobile: mobile, email: email, gstNo: gst, city: city,
      address: addr, agentId: agentId, type: agentId ? "agent" : "direct", status: status, loginId: loginId, created: created,
    };
  }
  var customers = [
    C("C1", "Sri Lakshmi Textiles", "Venkatesh R", "+91 94433 18276", "srilakshmitex@gmail.com", "33AABFS1429B1Z5", "Erode", "12/4 Brough Road, Erode – 638001", "A1", "active", "CUST-2001", "2025-02-14"),
    C("C2", "Annapoorna Fabrics", "Meenakshi S", "+91 98652 40911", "annapoornafab@gmail.com", "33AACFA8812C1ZT", "Erode", "88 Gandhiji Road, Erode – 638002", "A1", "active", "CUST-2002", "2025-03-02"),
    C("C3", "KVR Garments", "K V Rajan", "+91 96297 73348", "kvrgarments@yahoo.in", "33AAGFK5521D1Z2", "Gobichettipalayam", "5A Mill Lane, Gobi – 638452", "A1", "active", "CUST-2003", "2025-05-19"),
    C("C4", "Murugan Textile Traders", "P Murugan", "+91 90032 61458", "murugantex@gmail.com", "33AADFM9034E1ZK", "Erode", "31 Texvalley Market Rd, Erode – 638012", "A1", "active", "CUST-2004", "2025-08-01"),
    C("C5", "Tirupur Knit Fashions", "Anitha K", "+91 98944 12007", "tkfknits@gmail.com", "33AAHFT2218F1Z8", "Tirupur", "14 Avinashi Road, Tirupur – 641603", "A2", "active", "CUST-2005", "2025-02-28"),
    C("C6", "Sakthi Apparels", "S Sakthivel", "+91 95973 88264", "sakthiapparels@gmail.com", "33AAJFS7745G1ZQ", "Tirupur", "77 Kangeyam Road, Tirupur – 641604", "A2", "active", "CUST-2006", "2025-04-11"),
    C("C7", "Green Cotton Co", "Ilango M", "+91 97878 30492", "greencottonco@gmail.com", "33AAKFG3310H1Z1", "Tirupur", "2/19 PN Road, Tirupur – 641602", "A2", "inactive", "CUST-2007", "2025-06-23"),
    C("C8", "Salem Silk House", "R Dhanalakshmi", "+91 94875 22619", "salemsilkhouse@gmail.com", "33AALFS0187J1ZC", "Salem", "40 Bazaar Street, Salem – 636001", "A3", "active", "CUST-2008", "2025-03-15"),
    C("C9", "Kandan Fabrics", "T Kandan", "+91 99655 74830", "kandanfabrics@gmail.com", "33AAMFK6642K1ZW", "Salem", "9 Attur Main Road, Salem – 636102", "A3", "active", "CUST-2009", "2025-07-08"),
    C("C10", "Coimbatore Textile Mart", "G Palanisamy", "+91 98430 99175", "cbetexmart@gmail.com", "33AANFC4429L1ZN", "Coimbatore", "120 Oppanakara St, Coimbatore – 641001", "A4", "active", "CUST-2010", "2025-05-05"),
    C("C11", "PSG Cotton Traders", "B Saravanan", "+91 96559 04412", "psgcotton@gmail.com", "33AAPFP8873M1ZE", "Coimbatore", "56 DB Road, RS Puram, Coimbatore – 641002", "A4", "active", "CUST-2011", "2025-09-12"),
    C("C12", "Velan Weaves", "N Velan", "+91 90474 36688", "velanweaves@gmail.com", "33AAQFV1206N1Z7", "Pollachi", "18 Palladam Road, Pollachi – 642001", "A4", "active", "CUST-2012", "2026-01-20"),
    // Direct parties — billed by Centuary with no agent in between (agentId null)
    C("C13", "Bharathi Mills Stores", "A Bharathi", "+91 94422 65310", "bharathimills@gmail.com", "33AARFB5590P1Z3", "Erode", "7 Mettur Road, Erode – 638011", null, "active", "CUST-2013", "2025-04-04"),
    C("C14", "Ambal Textile Agency", "M Chandrasekar", "+91 98421 09984", "ambaltextile@gmail.com", "33AASFA2274Q1ZM", "Karur", "23 Jawahar Bazaar, Karur – 639001", null, "active", "CUST-2014", "2025-11-16"),
    C("C15", "Bengaluru Apparels & Textiles", "Rajesh Kumar", "+91 98450 12345", "bengaluruapparels@gmail.com", "29AABCB4321A1ZK", "Bengaluru", "45 Industrial Suburb, Yeshwanthpur, Bengaluru – 560022, Karnataka", "A1", "active", "CUST-2015", "2025-10-01"),
  ];

  // ---------- ORDERS ----------
  var DAY = 86400000;
  function iso(t) { return new Date(t).toISOString(); }
  function mkTimeline(status, placedMs, opts) {
    opts = opts || {};
    var tl = [], chain;
    if (status === "Rejected" || status === "On Hold") chain = ["Pending Approval", status];
    else if (status === "Cancelled") chain = ["Pending Approval", status];
    else chain = ORDER_FLOW.slice(0, ORDER_FLOW.indexOf(status) + 1);
    chain.forEach(function (st, i) {
      var note = "";
      if (st === "Rejected") note = opts.rejectReason || "";
      if (st === "On Hold") note = opts.holdReason || "";
      if (st === "Approved" && opts.partial) { st = "Approved"; note = "Partially approved — " + (opts.partialNote || "1 line rejected"); }
      tl.push({ state: st, at: iso(placedMs + i * (0.8 * DAY)), note: note });
    });
    return tl;
  }
  function I(p, color, size, gsm, qty, price, lineStatus, rejectReason) {
    return { p: p, v: { color: color, size: size, gsm: gsm }, qty: qty, price: price, lineStatus: lineStatus || "approved", rejectReason: rejectReason || "" };
  }
  var T0 = new Date("2026-06-05T10:00:00").getTime();
  function O(id, custId, status, dayOffset, items, extra) {
    extra = extra || {};
    var cust = customers.find(function (c) { return c.id === custId; });
    var placed = T0 + dayOffset * DAY;
    return Object.assign({
      id: id, customerId: custId, agentId: cust.agentId, status: status,
      placedAt: iso(placed), items: items,
      timeline: mkTimeline(status, placed, extra),
      partial: !!extra.partial, rejectReason: extra.rejectReason || "", holdReason: extra.holdReason || "",
      lr: extra.lr || "", packingSlips: [], cutLength: 30, tags: extra.tags || [],
      // request number is issued on submission; the ORD number only exists once Admin approves
      orderNo: id, // order numbers are issued at creation now that the request step is gone
      delivery: extra.delivery || { mode: "Ready Delivery", date: "" },
    }, {});
  }
  var orders = [
    O("ORD-1041", "C1", "Pending Approval", 68, [I("P1", "White", '58"', 105, 600, 118), I("P3", "Cream", '44"', 74, 400, 96)]),
    O("ORD-1040", "C1", "Pending Approval", 67, [I("P7", "Teal", '44"', 140, 900, 88)]),
    O("ORD-1039", "C2", "Pending Approval", 66, [I("P2", "Ivory", '44"', 96, 700, 142), I("P4", "Rust", '44"', 72, 650, 124)]),
    O("ORD-1038", "C5", "Pending Approval", 65, [I("P11", "Sky", '58"', 130, 800, 156)]),
    O("ORD-1037", "C1", "Approved", 62, [I("P5", "Natural", '58"', 135, 450, 210), I("P4", "Olive", '44"', 72, 600, 124, "rejected", "Olive shade out of stock till 28 Aug"), I("P8", "Navy", '58"', 150, 500, 104)], { partial: true, partialNote: "Dyed Voile line rejected" }),
    O("ORD-1036", "C3", "Packed", 60, [I("P9", "Grey (loom state)", '63"', 110, 1500, 72)], { tags: ["Urgent order"] }),
    O("ORD-1035", "C6", "Dispatched", 58, [I("P7", "Maroon", '44"', 140, 1000, 88), I("P8", "Wine", '44"', 150, 700, 104)]),
    O("ORD-1034", "C1", "Dispatched", 55, [I("P13", "Navy", '58"', 210, 350, 198)], { lr: "TN-LR-448120" }),
    O("ORD-1033", "C8", "Packed", 50, [I("P6", "Natural", '58"', 128, 420, 265)]),
    O("ORD-1032", "C4", "Invoice Generated", 45, [I("P1", "Sky Blue", '44"', 95, 800, 118), I("P10", "Grey (loom state)", '96"', 125, 1100, 85)]),
    O("ORD-1031", "C1", "Invoice Generated", 40, [I("P2", "White", '58"', 88, 650, 142), I("P11", "Mint", '58"', 130, 400, 156)]),
    O("ORD-1030", "C10", "Invoice Generated", 36, [I("P13", "Charcoal", '58"', 210, 500, 198), I("P5", "Charcoal", '58"', 135, 300, 210)]),
    O("ORD-1029", "C9", "Rejected", 33, [I("P12", "Blue Check", '58"', 125, 600, 172)], { rejectReason: "Credit limit exceeded — please clear outstanding of ₹1,18,000 before new orders." }),
    O("ORD-1028", "C2", "On Hold", 30, [I("P3", "White", '44"', 68, 900, 96)], { holdReason: "Awaiting stock confirmation for Voile 80s from processing unit." }),
    O("ORD-1027", "C5", "Closed", 20, [I("P7", "Black", '44"', 140, 1200, 88), I("P1", "Beige", '58"', 105, 500, 118)]),
    O("ORD-1026", "C11", "Closed", 12, [I("P6", "White", '58"', 128, 500, 265)]),
    O("ORD-1025", "C1", "Closed", 4, [I("P8", "Bottle Green", '58"', 150, 800, 104)]),
    // Forward booking — customer locks today's price for a later dispatch (Aug 29 decision)
    O("ORD-1024", "C13", "Pending Approval", 64, [I("P11", "Lilac", '58"', 130, 900, 156)], { delivery: { mode: "Scheduled Delivery", date: "2026-10-05" } }),
    O("ORD-1023", "C14", "Approved", 57, [I("P5", "Ecru", '58"', 135, 600, 210)], { delivery: { mode: "Scheduled Delivery", date: "2026-09-22" } }),
  ].map(function (o) { return Object.assign({ payMode: "Normal", proforma: null, proformaPaid: null, remarks: "", expectedDelivery: "", transport: "", placedBy: "Customer" }, o); });
  // Proforma-payment sample: advance settled and confirmed by Admin — demonstrates the Payment Confirmed state.
  (function seedProformaOrder() {
    var pfItems = [I("P13", "Steel Grey", '58"', 210, 700, 198)];
    var pfBase = calcTotals({ products: products }, pfItems);
    var pfOffer = proformaOfferFor({ proformaOffers: proformaOffers }, pfBase.subtotal);
    var pfTotals = withProforma(pfBase, pfOffer ? pfOffer.pct : 0);
    var placed = T0 + 34 * DAY;
    orders.push({
      id: "ORD-1042", customerId: "C4", agentId: "A1", status: "Payment Confirmed", placedAt: iso(placed), items: pfItems,
      timeline: [
        { state: "Pending Approval", at: iso(placed + 0.3 * DAY), note: "" },
        { state: "Approved", at: iso(placed + 1 * DAY), note: "" },
        { state: "Payment Confirmed", at: iso(placed + 1.5 * DAY), note: "UPI UPI/774102239 — " + INR(pfTotals.total) + " received" },
      ],
      partial: false, rejectReason: "", holdReason: "", payMode: "Proforma", tags: [],
      orderNo: "ORD-1042", delivery: { mode: "Ready Delivery", date: "" }, lr: "",
      proforma: pfOffer ? { offerId: pfOffer.id, pct: pfOffer.pct, label: pfOffer.label } : null,
      proformaPaid: { method: "UPI", ref: "UPI/774102239", amount: pfTotals.total, at: iso(placed + 1.5 * DAY), notes: "Full advance" },
      remarks: "Please pack in 2 rolls of 350 m each.", expectedDelivery: iso(placed + 6 * DAY).slice(0, 10), transport: "Customer's own transporter", placedBy: "Customer",
    });
  })();

  // ---------- INVOICES (derived from orders so figures reconcile) ----------
  // Verbatim from the client's printed stationery (packing slip / invoice / order form)
  var SELLER = {
    name: "CENTUARY PROCESSIING MILL (INDIA) PVT. LTD.",
    office: "Regd. Office \"CENTUARY BHAVAN\"",
    addr: "19, Thirunagar Colony, 4th Street, Erode – 638 003 (TN)",
    gstin: "33AACCC6966G1ZM",
    phone: "0424 - 2211943, 2211963",
    mobile: "94433 63369, 98940 11196",
    offMobile: "86678 88296",
    email: "centuaryprocessingmills@gmail.com",
    jurisdiction: "Subject to Erode Jurisdiction",
  };
  function mkInvoice(id, orderId, dayOffset, payStatus, paidFraction, payments) {
    var o = orders.find(function (x) { return x.id === orderId; });
    var t = calcTotals({ products: products }, o.items);
    var paid = Math.round(t.total * paidFraction);
    return {
      id: id, orderId: orderId, customerId: o.customerId, date: iso(T0 + dayOffset * DAY),
      subtotal: t.subtotal, discountPct: t.discountPct, discount: t.discount, taxable: t.taxable,
      cgst: t.cgst, sgst: t.sgst, total: t.total, paid: paid, payStatus: payStatus,
      // Seeded invoices are the real numbered GST invoices pulled from Tally
      source: "tally", tallySynced: true,
      payments: payments || [],
    };
  }
  var invoices = [
    mkInvoice("INV-8801", "ORD-1025", 6, "Verified", 1, [{ method: "RTGS", ref: "RTGS/ICIC/774213", amount: 0, date: iso(T0 + 8 * DAY), notes: "Full settlement" }]),
    mkInvoice("INV-8802", "ORD-1027", 22, "Closed", 1, [{ method: "NEFT", ref: "NEFT/SBIN/551928", amount: 0, date: iso(T0 + 25 * DAY), notes: "" }]),
    mkInvoice("INV-8803", "ORD-1032", 47, "Pending Payment", 0, []),
    mkInvoice("INV-8804", "ORD-1030", 38, "Partially Paid", 0.4, [{ method: "UPI", ref: "UPI/430912887745", amount: 0, date: iso(T0 + 42 * DAY), notes: "Advance 40%" }]),
    mkInvoice("INV-8805", "ORD-1031", 42, "Partially Paid", 0.5, [{ method: "Bank Transfer", ref: "IMPS/HDFC/220841", amount: 0, date: iso(T0 + 44 * DAY), notes: "Part payment" }]),
    mkInvoice("INV-8806", "ORD-1026", 14, "Fully Paid", 1, [{ method: "Cheque", ref: "CHQ 004512 (KVB)", amount: 0, date: iso(T0 + 18 * DAY), notes: "Awaiting verification" }]),
  ];
  invoices.forEach(function (inv) { if (inv.payments.length) inv.payments[0].amount = inv.paid; });

  // ---------- NOTIFICATIONS ----------
  var notifications = [
    { id: "N1", type: "New Product", audience: "All Customers", title: "New arrival: Oxford Shirting", body: "Oxford Shirting now available in Sky, Lilac and Mint — MOQ 500 m.", at: iso(T0 + 52 * DAY) },
    { id: "N2", type: "Price Update", audience: "All Customers", title: "Rayon Challis price revised", body: "RY-140 revised to ₹88/m effective 1 Aug.", at: iso(T0 + 56 * DAY) },
    { id: "N3", type: "Outstanding Reminder", audience: "Segment: Overdue > 30 days", title: "Payment reminder", body: "Invoices overdue beyond 30 days attract order holds. Kindly arrange payment.", at: iso(T0 + 60 * DAY) },
    { id: "N4", type: "Offer", audience: "All Agents", title: "Monsoon volume push", body: "Extra 1% incentive on Grey Fabric orders above ₹2,50,000 this month.", at: iso(T0 + 63 * DAY) },
    { id: "N5", type: "Order Update", audience: "All Agents", title: "Dispatch cut-off change", body: "Daily dispatch cut-off moved to 3:30 PM from 18 Aug.", at: iso(T0 + 66 * DAY) },
  ];

  // ---------- TALLY ----------
  var tallySyncLog = [
    { id: "TS6", at: iso(T0 + 69 * DAY), type: "Invoices", records: 3, status: "Success", dur: "14s" },
    { id: "TS5", at: iso(T0 + 68 * DAY), type: "Payments", records: 2, status: "Success", dur: "9s" },
    { id: "TS4", at: iso(T0 + 67 * DAY), type: "Ledgers (Customers)", records: 12, status: "Success", dur: "22s" },
    { id: "TS3", at: iso(T0 + 65 * DAY), type: "Invoices", records: 4, status: "Partial", dur: "31s" },
    { id: "TS2", at: iso(T0 + 62 * DAY), type: "Stock Items", records: 14, status: "Success", dur: "18s" },
  ];
  var tallyErrorLog = [
    { id: "TE2", at: iso(T0 + 65 * DAY), ref: "INV-8804", error: "Ledger 'Coimbatore Textile Mart' voucher class mismatch", resolved: false },
    { id: "TE1", at: iso(T0 + 58 * DAY), ref: "ORD-1035", error: "HSN 5408 missing GST rate in Tally master", resolved: true },
  ];

  // ---------- DASHBOARD STATS (period figures for charts/top lists) ----------
  var STATS = {
    revenueTrend: [
      { m: "Jan", v: 1480000 }, { m: "Feb", v: 1725000 }, { m: "Mar", v: 2110000 }, { m: "Apr", v: 1890000 },
      { m: "May", v: 2340000 }, { m: "Jun", v: 2620000 }, { m: "Jul", v: 2980000 }, { m: "Aug", v: 1860000 },
    ],
    totalSalesFY: 16005000, revenueFY: 14210000,
    topProducts: [{ id: "P7", units: "9,400 m" }, { id: "P1", units: "7,850 m" }, { id: "P9", units: "6,900 m" }, { id: "P13", units: "3,150 m" }],
    topCustomers: ["C1", "C5", "C10", "C2"],
    topAgents: ["A1", "A2", "A4"],
    agentStats: {
      A1: { sales: 5260000, orders: 46, mtd: 1240000 }, A2: { sales: 4110000, orders: 38, mtd: 980000 },
      A3: { sales: 2130000, orders: 21, mtd: 410000 }, A4: { sales: 4505000, orders: 33, mtd: 1105000 },
    },
    agentTrend: function (id) { return seededTrend(id, 6, 500000, 700000); },
    customerTrend: function (id) { return seededTrend(id, 6, 60000, 240000); },
    months6: ["Mar", "Apr", "May", "Jun", "Jul", "Aug"],
  };

  // ---------- ICONS USED (for the Design System icon grid) ----------
  var ICONS_USED = [
    "LayoutDashboard", "Package", "FolderTree", "UserCog", "Users", "ClipboardList", "ReceiptIndianRupee", "Wallet", "BadgePercent", "BellRing", "ChartNoAxesColumn", "ScrollText", "RefreshCcwDot",
    "Home", "Search", "SlidersHorizontal", "Plus", "Minus", "Pencil", "Trash2", "Copy", "Share2", "KeyRound", "ArrowLeftRight", "Ruler", "Lock",
    "Phone", "LogOut", "ChevronRight", "X", "Check", "CheckCircle2", "XCircle", "Clock4", "PauseCircle", "Send", "Truck",
    "Navigation", "PackageCheck", "PenLine", "Archive", "Ban", "Hourglass", "IndianRupee", "Banknote", "ShieldCheck", "BadgeCheck", "Globe",
    "AlertTriangle", "Info", "Download", "Filter", "FileText", "AlarmClock", "CalendarClock", "Sun", "Moon", "Hand",
  ];

  // ---------- TOKEN DOC (Design System comparison rows) ----------
  var TOKEN_DOC = [
    { g: "Color", label: "Primary / brand", path: "color.primary", kind: "color" },
    { g: "Color", label: "App background", path: "color.bgApp", kind: "color" },
    { g: "Color", label: "Surface", path: "color.bgSurface", kind: "color" },
    { g: "Color", label: "Border", path: "color.border", kind: "color" },
    { g: "Color", label: "Header background", path: "color.headerBg", kind: "color" },
    { g: "Color", label: "Header text", path: "color.headerText", kind: "color" },
    { g: "Color", label: "Nav active bg", path: "color.navActiveBg", kind: "color" },
    { g: "Color", label: "Nav active text", path: "color.navActiveText", kind: "color" },
    { g: "Color", label: "KPI icon chip", path: "color.kpiIconBg", kind: "color" },
    { g: "Radius", label: "Card radius", path: "radius.card", kind: "px" },
    { g: "Radius", label: "Button radius", path: "radius.button", kind: "px" },
    { g: "Radius", label: "Input radius", path: "radius.input", kind: "px" },
    { g: "Radius", label: "Modal radius", path: "radius.modal", kind: "px" },
    { g: "Shadow", label: "Card shadow", path: "shadow.card", kind: "text" },
    { g: "Shadow", label: "Header shadow", path: "shadow.header", kind: "text" },
    { g: "Shadow", label: "Modal shadow", path: "shadow.modal", kind: "text" },
    { g: "Spacing", label: "Page padding", path: "space.pagePad", kind: "px" },
    { g: "Spacing", label: "Card padding", path: "space.cardPad", kind: "px" },
    { g: "Spacing", label: "Control height", path: "space.controlH", kind: "px" },
    { g: "Type", label: "Font family", path: "font.family", kind: "font" },
    { g: "Type", label: "Body weight", path: "font.wBody", kind: "text" },
    { g: "Type", label: "KPI numeral", path: "type.kpi.s", kind: "px" },
    { g: "Type", label: "KPI weight", path: "type.kpi.w", kind: "text" },
    { g: "Treatment", label: "Header treatment", path: "misc.headerStyle", kind: "text" },
    { g: "Treatment", label: "Signature motif", path: "misc.motif", kind: "text" },
    { g: "Treatment", label: "Stat card style", path: "misc.statCardStyle", kind: "text" },
    { g: "Treatment", label: "Timeline nodes", path: "misc.timelineNode", kind: "text" },
    { g: "Treatment", label: "Promo banner", path: "misc.banner", kind: "text" },
  ];

  function getPath(obj, path) { return path.split(".").reduce(function (a, k) { return a == null ? a : a[k]; }, obj); }

  function flowFor(order) { return order && order.payMode === "Proforma" ? PROFORMA_FLOW : ORDER_FLOW; }

  // An order lives as a numbered REQUEST until Admin approves it; approval mints the ORD number
  // and is the only point at which the order is handed to Tally (Aug 28 + Aug 29 decisions).
  function orderRef(o) { return o.orderNo || o.id; }
  /* Sep 16: the request phase carries its OWN number — the order number belongs to the order book */
  function requestNo(o) { return (o && o.requestNo) || (o ? "REQ-" + String(o.orderNo || o.id).replace(/\D/g, "") : ""); }
  var DELIVERY_MODES = ["Ready Delivery", "Scheduled Delivery"];
  // Fields lifted from the printed packing slip; a slip holds at most four qualities (client rule)
  var PACKING_TYPES = ["Bale", "Roll", "Than", "Loose Pack", "Carton"];
  var BALE_TYPES = ["Full Bale", "Half Bale", "Mini Bale"];
  var SHIFTS = ["Shift A", "Shift B", "Shift C"];
  /* Sep 22: a slip runs to 20 qualities over pages of four — one serial number, several printed pages */
  var MAX_QUALITIES = 20;
  var PAGE_QUALITIES = 4;
  var DEFAULT_CUT_LENGTH = 30; // metres — optional per order, defaults to 30
  /* Sep 22: a quality may carry several sort numbers, and every piece names the sort it was cut from —
     pieces are { s: sortNo, m: metres }. Older drafts stored bare metres; these readers accept both. */
  function pieceM(x) { return x != null && typeof x === "object" ? (Number(x.m) || 0) : (Number(x) || 0); }
  function pieceSort(x) { return x != null && typeof x === "object" ? String(x.s == null ? "" : x.s) : ""; }
  function sortNosOf(qq) {
    var a = Array.isArray(qq && qq.sortNos) ? qq.sortNos : [];
    if (!a.length && qq && qq.sortNo) a = [qq.sortNo];
    return a.map(function (s) { return String(s).trim(); }).filter(Boolean);
  }
  // Metres per sort number inside one quality, in first-seen order — the copy invoice prints one line per sort
  function sortTotals(qq) {
    var groups = {}, order = [], sorts = sortNosOf(qq);
    (qq && qq.pieces || []).forEach(function (pc) {
      var m = pieceM(pc); if (!(m > 0)) return;
      var s = pieceSort(pc) || (sorts.length === 1 ? sorts[0] : "");
      if (!groups[s]) { groups[s] = { sortNo: s, pieces: 0, metres: 0 }; order.push(s); }
      groups[s].pieces++; groups[s].metres += m;
    });
    return order.map(function (s) { var g = groups[s]; g.metres = Math.round(g.metres * 100) / 100; return g; });
  }
  function emptyQuality() { return { sortNos: [], quality: "", rate: "", pieces: [] }; }
  /* Sep 12: a new slip arrives pre-filled — one quality row per live order line, carrying the
     product's name and the agreed rate, so the mill never retypes them. */
  function qualitiesForOrder(db, order) {
    if (!order) return [emptyQuality()];
    var live = (order.items || []).filter(function (it) { return it.lineStatus !== "rejected"; });
    var rows = live.slice(0, MAX_QUALITIES).map(function (it) {
      var p = (db && db.products || []).find(function (x) { return x.id === it.p; });
      // Sep 22: the quality names its shade — "Cotton Poplin 60s Fine · White"; sort nos. stay blank for the packer
      var shade = it.v && it.v.color ? " · " + it.v.color : "";
      return { sortNos: [], quality: (p ? p.name : it.p) + shade, rate: it.price, pieces: [] };
    });
    return rows.length ? rows : [emptyQuality()];
  }
  function emptySlip(order, serialNo, db) {
    return {
      id: "PS-" + serialNo, serialNo: String(serialNo), orderId: order ? order.id : "", orderNo: order ? order.orderNo : "",
      date: new Date().toISOString().slice(0, 10), shift: "Shift A", category: "", baleType: "Full Bale", packingType: "Bale",
      frGroup: "", collectorNo: "", contractNo: order ? (order.orderNo || order.id) : "", sampleLength: "", flags: "", fentsRags: "", description: "",
      nettWt: "", grossWt: "", qualities: qualitiesForOrder(db, order), status: "Draft",
    };
  }
  // Totals are computed, never typed: pieces count and metre sum roll up from the quality rows
  function slipTotals(slip) {
    var pieces = 0, metres = 0;
    (slip.qualities || []).forEach(function (q) {
      (q.pieces || []).forEach(function (pc) { var v = pieceM(pc); if (v > 0) { pieces++; metres += v; } });
    });
    return { pieces: pieces, metres: Math.round(metres * 100) / 100, sqMtr: Math.round(metres * 1.15 * 100) / 100 };
  }
  function orderSlips(db, orderId) { return (db.packingSlips || []).filter(function (s) { return s.orderId === orderId; }); }
  function invoiceOrder(db, inv) {
    return (db.orders || []).find(function (x) { return x.id === inv.orderId || x.orderNo === inv.orderId; });
  }
  /* Maps a slip quality back to the order line it was woven for, so the rate is the agreed rate.
     Sep 12 fix: matching on the first word alone made "Cotton Voile" collide with "Cotton Poplin"
     and priced it at the wrong rate. Order of preference is now sort no. → full name → first word. */
  function lineForQuality(db, order, qq) {
    var live = order.items.filter(function (it) { return it.lineStatus !== "rejected"; });
    var prodOf = function (it) { return (db.products || []).find(function (x) { return x.id === it.p; }); };
    var sorts = sortNosOf(qq).map(function (s) { return s.toLowerCase(); });
    var name = String(qq.quality || "").trim().toLowerCase();
    var bySort = sorts.length && live.find(function (it) { var p = prodOf(it); return p && sorts.indexOf(String(p.shortNo).toLowerCase()) !== -1; });
    if (bySort) return bySort;
    var byName = name && live.find(function (it) { var p = prodOf(it); return p && p.name.toLowerCase() === name; });
    if (byName) return byName;
    // Sep 22: the quality carries its shade ("… · White") — among lines of one product, the shade decides
    var partial = name ? live.filter(function (it) {
      var p = prodOf(it);
      return p && (p.name.toLowerCase().indexOf(name) !== -1 || name.indexOf(p.name.toLowerCase()) !== -1);
    }) : [];
    if (partial.length) {
      var byShade = partial.find(function (it) { return it.v && it.v.color && name.indexOf(String(it.v.color).toLowerCase()) !== -1; });
      return byShade || partial[0];
    }
    var key = name.split(" ")[0];
    var byWord = key && live.find(function (it) { var p = prodOf(it); return p && p.name.toLowerCase().indexOf(key) !== -1; });
    return byWord || live[0] || null;
  }
  /* The invoice IS the packing slip priced at catalogue rates (01 Sep decision).
     Rows AND totals come from this one place so the two halves can never disagree. */
  function invoiceRows(db, inv) {
    var o = invoiceOrder(db, inv);
    /* Sep 16: an invoice copy is raised per packing slip — when the record names its slip, only
       that slip is priced; older whole-order copies keep every completed slip. */
    var slips = o ? orderSlips(db, o.id).filter(function (s) { return s.status === "Completed"; }) : [];
    if (inv.slipId) slips = slips.filter(function (s) { return s.id === inv.slipId; });
    var rows = [];
    if (o && slips.length) {
      slips.forEach(function (s) {
        (s.qualities || []).forEach(function (qq) {
          var groups = sortTotals(qq);
          if (!groups.length) return;
          var line = lineForQuality(db, o, qq);
          var prod = line ? (db.products || []).find(function (x) { return x.id === line.p; }) : null;
          // the rate carried on the slip row wins — it was populated (and may have been corrected) at packing
          var price = Number(qq.rate) > 0 ? Number(qq.rate) : (line ? line.price : 0);
          /* Sep 22: one invoice line per sort number within the quality — that sort's metres summed */
          groups.forEach(function (g) {
            rows.push({
              lNo: g.sortNo || "—", orderNo: o.orderNo, desc: qq.quality || (prod ? prod.name : "—"),
              bale: s.serialNo, pieces: g.pieces, metres: g.metres, rate: price,
              amount: Math.round(g.metres * price * 100) / 100, gstRate: prod ? prod.gst : 5,
            });
          });
        });
      });
    } else if (o) {
      o.items.filter(function (it) { return it.lineStatus !== "rejected"; }).forEach(function (it) {
        var p = (db.products || []).find(function (x) { return x.id === it.p; });
        rows.push({
          lNo: p ? p.shortNo : "—", orderNo: o.orderNo, desc: (p ? p.name : it.p) + (variantText(it, false) ? " · " + variantText(it, false) : ""),
          bale: "—", pieces: it.tan || "—", metres: it.qty, rate: it.price,
          amount: it.qty * it.price, gstRate: p ? p.gst : 5,
        });
      });
    }
    /* Sep 23: rows of the same quality merge into one line — sort nos. and bale nos. listed together,
       pieces / metres / amount added, rate = weighted average (amount ÷ metres) */
    if (o && slips.length) {
      var merged = [], byKey = {};
      var addList = function (list, v) { v = String(v); if (v && v !== "—" && list.indexOf(v) === -1) list.push(v); };
      rows.forEach(function (r) {
        var k = String(r.desc).trim().toLowerCase();
        var m = byKey[k];
        if (!m) {
          m = byKey[k] = { orderNo: r.orderNo, desc: r.desc, gstRate: r.gstRate, lNos: [], bales: [], pieces: 0, piecesKnown: false, metres: 0, amount: 0, parts: [], partBy: {} };
          merged.push(m);
        }
        // Sep 24: keep one line per sort no. for the L. No. / Metres / Pieces columns
        var pk = String(r.lNo || "—"), part = m.partBy[pk];
        if (!part) { part = m.partBy[pk] = { lNo: pk, pieces: 0, piecesKnown: false, metres: 0 }; m.parts.push(part); }
        if (Number(r.pieces) > 0) { part.pieces += Number(r.pieces); part.piecesKnown = true; }
        part.metres += Number(r.metres) || 0;
        addList(m.lNos, r.lNo); addList(m.bales, r.bale);
        if (Number(r.pieces) > 0) { m.pieces += Number(r.pieces); m.piecesKnown = true; }
        m.metres += Number(r.metres) || 0; m.amount += Number(r.amount) || 0;
      });
      rows = merged.map(function (m) {
        var metres = Math.round(m.metres * 100) / 100, amount = Math.round(m.amount * 100) / 100;
        return {
          lNo: m.lNos.join(", ") || "—", orderNo: m.orderNo, desc: m.desc,
          bale: m.bales.join(", ") || "—", pieces: m.piecesKnown ? m.pieces : "—", metres: metres,
          rate: metres ? Math.round(amount / metres * 100) / 100 : 0, amount: amount, gstRate: m.gstRate,
          parts: m.parts.map(function (p) { return { lNo: p.lNo, pieces: p.piecesKnown ? p.pieces : "—", metres: Math.round(p.metres * 100) / 100 }; }),
        };
      });
    }
    return { rows: rows, order: o, fromPacking: !!(o && slips.length) };
  }
  // Money for an invoice, from its own rows: goods → slab discount → proforma → taxable → GST
  function invoiceFigures(db, inv) {
    var r = invoiceRows(db, inv);
    if (!r.rows.length) {
      return {
        rows: r.rows, order: r.order, fromPacking: r.fromPacking, goods: 0,
        subtotal: inv.subtotal, discountPct: inv.discountPct, discount: inv.discount, taxable: inv.taxable,
        cgst: inv.cgst, sgst: inv.sgst, total: inv.total,
        proformaPct: inv.proformaPct || 0, proformaDiscount: inv.proformaDiscount || 0,
      };
    }
    var goods = 0, gst = 0;
    r.rows.forEach(function (x) { goods += x.amount; gst += x.amount * x.gstRate / 100; });
    var goodsExact = Math.round(goods * 100) / 100; // paise-accurate sum for the printed paper
    goods = Math.round(goods);                      // aggregate figures settle in whole rupees
    var slabPct = slabFor(goods);
    var discount = Math.round(goods * slabPct / 100);
    var afterSlab = goods - discount;
    var proPct = inv.proformaPct || (r.order && r.order.proforma ? r.order.proforma.pct : 0) || 0;
    var proDiscount = Math.round(afterSlab * proPct / 100);
    var taxable = afterSlab - proDiscount;
    var gstAdj = Math.round(gst * (goods ? taxable / goods : 1));
    var cgst = Math.round(gstAdj / 2), sgst = gstAdj - cgst;
    return {
      rows: r.rows, order: r.order, fromPacking: r.fromPacking, goods: goods, goodsExact: goodsExact,
      subtotal: goods, discountPct: slabPct, discount: discount, taxable: taxable,
      cgst: cgst, sgst: sgst, total: taxable + gstAdj, proformaPct: proPct, proformaDiscount: proDiscount,
    };
  }
  function orderPacked(db, orderId) {
    var t = { pieces: 0, metres: 0 };
    orderSlips(db, orderId).forEach(function (s) { var x = slipTotals(s); t.pieces += x.pieces; t.metres += x.metres; });
    t.metres = Math.round(t.metres * 100) / 100;
    return t;
  }
  var UNIT_OPTIONS = ["Meters", "Kgs"];
  // Fabric widths available for the width filter that replaced the stock filter
  // Orders no longer ask for colour / size / GSM. Older orders still carry them, so show them only when present.
  function variantText(it, withGsm) {
    var v = (it && it.v) || {};
    return [v.color, v.size, v.gsm && withGsm !== false ? v.gsm + " GSM" : ""].filter(Boolean).join(" · ");
  }
  function widthOptions(db) {
    // The width filter reads each product's own Wth, so products added without the old size list still filter
    var set = {};
    (db.products || []).forEach(function (p) { if (p.wth) set[String(p.wth)] = 1; });
    return Object.keys(set).sort(function (a, b) { return parseFloat(a) - parseFloat(b); });
  }
  // Stock status is derived from the per-product benchmark and is ADMIN-ONLY (hidden from agents/customers)
  function stockLabel(p) { return p.stock === "in" ? "In stock" : p.stock === "low" ? "Low stock" : "Out of stock"; }

  // Late payer = missed the credit period on three or more invoices
  function latePaymentCount(db, cid) {
    var days = (db.settings && db.settings.reminderDays) || 30;
    return (db.invoices || []).filter(function (i) {
      if (i.customerId !== cid) return false;
      var settledAt = i.payments.length ? new Date(i.payments[i.payments.length - 1].date).getTime() : Date.now();
      return (settledAt - new Date(i.date).getTime()) / 86400000 > days;
    }).length;
  }
  function isLatePayer(db, cid) { return latePaymentCount(db, cid) >= 3; }
  // Average days between invoice date and payment received
  function avgPaymentDays(db, cid) {
    var spans = [];
    (db.invoices || []).forEach(function (i) {
      if (i.customerId !== cid || !i.payments.length) return;
      var last = new Date(i.payments[i.payments.length - 1].date).getTime();
      spans.push((last - new Date(i.date).getTime()) / 86400000);
    });
    if (!spans.length) return null;
    return Math.round(spans.reduce(function (a, b) { return a + b; }, 0) / spans.length);
  }
  // Top products a customer has bought, ranked by metres (Aug 28: top 10 by meter count)
  function topProductsFor(db, cid, n) {
    var tally = {};
    (db.orders || []).forEach(function (o) {
      if (o.customerId !== cid) return;
      o.items.forEach(function (it) {
        if (it.lineStatus === "rejected") return;
        tally[it.p] = (tally[it.p] || 0) + it.qty;
      });
    });
    return Object.keys(tally).map(function (pid) {
      var p = (db.products || []).find(function (x) { return x.id === pid; });
      return { id: pid, name: p ? p.name : pid, shortNo: p ? p.shortNo : "", metres: tally[pid] };
    }).sort(function (a, b) { return b.metres - a.metres; }).slice(0, n || 10);
  }
  function todayLine(dt) {
    var d0 = dt || new Date();
    return d0.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }
  function stateMeta(T, name, kind) {
    var dark = T && T.dark;
    if (kind === "pay") return (dark ? PAY_META_DARK : PAY_META)[name];
    return (dark ? STATE_META_DARK : STATE_META)[name];
  }
  // Invoice payment-reminder countdown (days configured by Admin)
  function reminderFor(db, inv, today) {
    if (!inv || inv.payStatus === "Verified" || inv.payStatus === "Closed" || inv.paid >= inv.total) return null;
    var days = (db.settings && db.settings.reminderDays) || 30;
    var due = new Date(inv.date).getTime() + days * 86400000;
    var left = Math.ceil((due - (today || Date.now())) / 86400000);
    var tone = left < 0 ? "overdue" : left <= 1 ? "urgent" : left <= 3 ? "soon" : "ok";
    var text = left < 0 ? Math.abs(left) + " day" + (Math.abs(left) === 1 ? "" : "s") + " overdue"
      : left === 0 ? "Due today" : left === 1 ? "1 day left" : left + " days left";
    return { days: days, left: left, tone: tone, text: text, dueAt: new Date(due).toISOString(), amount: inv.total - inv.paid };
  }

  var loginSeed = [
    { id: "LG6", at: iso(T0 + 69.4 * DAY), user: "Ramesh Kumar", role: "Agent", loginId: "AGT-1001", device: "Android · Centuary Agent 1.4", ip: "49.207.184.22", place: "Erode, Tamil Nadu", ok: true },
    { id: "LG5", at: iso(T0 + 69.2 * DAY), user: "Sri Lakshmi Textiles", role: "Customer", loginId: "CUST-2001", device: "Android · Centuary 1.4", ip: "106.51.72.10", place: "Erode, Tamil Nadu", ok: true },
    { id: "LG4", at: iso(T0 + 68.8 * DAY), user: "Priya Shankar", role: "Agent", loginId: "AGT-1002", device: "iOS · Centuary Agent 1.4", ip: "157.49.19.204", place: "Tirupur, Tamil Nadu", ok: true },
    { id: "LG3", at: iso(T0 + 68.5 * DAY), user: "Tirupur Knit Fashions", role: "Customer", loginId: "CUST-2005", device: "Android · Centuary 1.3", ip: "49.37.155.88", place: "Coimbatore, Tamil Nadu", ok: true, flag: "Location differs from registered city" },
    { id: "LG2", at: iso(T0 + 67.9 * DAY), user: "Mohammed Faisal", role: "Agent", loginId: "AGT-1003", device: "Android · Centuary Agent 1.3", ip: "182.66.40.7", place: "Salem, Tamil Nadu", ok: true },
    { id: "LG1", at: iso(T0 + 67.1 * DAY), user: "Unknown", role: "Customer", loginId: "CUST-2007", device: "Web · Chrome", ip: "103.240.35.19", place: "Bengaluru, Karnataka", ok: false, flag: "Failed sign-in — 3 attempts" },
  ];

  // Two slips already raised against packed/invoiced orders
  var packingSlipsSeed = [
    {
      id: "PS-506", serialNo: "506", orderId: "ORD-1036", orderNo: "ORD-1036", date: "2026-08-18", shift: "Shift B",
      category: "Processed", baleType: "Full Bale", packingType: "Bale", frGroup: "FR-2", collectorNo: "C-114",
      contractNo: "ORD-1036", sampleLength: "1.5", flags: "", fentsRags: "", description: "Grey fabric — mill finish",
      nettWt: "212", grossWt: "228", status: "Completed",
      qualities: [
        { sortNos: ["1050", "1052"], quality: "Sunga 121 · Grey", pieces: [{ s: "1050", m: 33.5 }, { s: "1050", m: 32.75 }, { s: "1052", m: 26.5 }, { s: "1052", m: 29 }] },
        { sortNos: ["1034"], quality: "C. Vivelle 121 · Grey", pieces: [{ s: "1034", m: 30 }, { s: "1034", m: 30 }] },
        { sortNos: ["1037"], quality: "Light Rax · Grey", pieces: [{ s: "1037", m: 30 }, { s: "1037", m: 30 }, { s: "1037", m: 30 }, { s: "1037", m: 30 }, { s: "1037", m: 30 }, { s: "1037", m: 35 }] },
        { sortNos: ["1042"], quality: "Butterfly 112 · Grey", pieces: [{ s: "1042", m: 24 }, { s: "1042", m: 18 }, { s: "1042", m: 20 }, { s: "1042", m: 19.5 }, { s: "1042", m: 19 }] },
      ],
    },
    {
      id: "PS-505", serialNo: "505", orderId: "ORD-1032", orderNo: "ORD-1032", date: "2026-07-19", shift: "Shift A",
      category: "Processed", baleType: "Full Bale", packingType: "Roll", frGroup: "FR-1", collectorNo: "C-108",
      contractNo: "ORD-1032", sampleLength: "1.5", flags: "", fentsRags: "", description: "Poplin & grey sheeting",
      nettWt: "305", grossWt: "324", status: "Completed",
      qualities: [
        { sortNos: ["1021"], quality: "Poplin Sky 44 · Sky Blue", pieces: [{ s: "1021", m: 40 }, { s: "1021", m: 40 }, { s: "1021", m: 40 }, { s: "1021", m: 38.5 }, { s: "1021", m: 41 }] },
        { sortNos: ["1029"], quality: "Grey Sheeting 96 · Grey (loom state)", pieces: [{ s: "1029", m: 55 }, { s: "1029", m: 55 }, { s: "1029", m: 52.5 }] },
      ],
    },
  ];

  // Sample requests — a separate menu for agents and customers
  var SAMPLE_STATUS = ["Requested", "Approved", "Dispatched", "Closed", "Rejected"];
  var SAMPLE_META = {
    "Requested": { c: SEM.pending, bg: SEM.pendingBg, icon: "FlaskConical" },
    "Approved": { c: SEM.success, bg: SEM.successBg, icon: "CheckCircle2" },
    "Dispatched": { c: SEM.indigo, bg: SEM.indigoBg, icon: "Truck" },
    "Closed": { c: SEM.slate, bg: SEM.slateBg, icon: "Archive" },
    "Rejected": { c: SEM.error, bg: SEM.errorBg, icon: "XCircle" },
  };
  var sampleSeed = [
    { id: "SMP-3012", customerId: "C1", agentId: "A1", forSelf: false, productId: "P11", productIds: ["P11", "P7"], metres: 3, status: "Requested", at: iso(T0 + 68 * DAY), notes: "Buyer wants to check the shade before a bulk order.", raisedBy: "Sri Lakshmi Textiles" },
    { id: "SMP-3011", customerId: "", agentId: "A2", forSelf: true, productId: "P7", productIds: ["P7", "P13", "P5"], metres: 2, status: "Approved", at: iso(T0 + 65 * DAY), notes: "Swatch for export buyer.", raisedBy: "Ramesh Kumar" },
    { id: "SMP-3010", customerId: "C10", agentId: "A4", forSelf: false, productId: "P5", productIds: ["P5"], metres: 5, status: "Dispatched", at: iso(T0 + 61 * DAY), notes: "Courier: Professional, docket 88421.", raisedBy: "Karthik Velu" },
    { id: "SMP-3009", customerId: "C2", agentId: "A1", forSelf: false, productId: "P13", productIds: ["P13"], metres: 2, status: "Closed", at: iso(T0 + 52 * DAY), notes: "Converted to ORD-1039.", raisedBy: "Annapoorna Fabrics" },
  ];

  /* Sep 22: pricelist requests — raised beside sample requests by parties and agents, worked by the office */
  var PRICELIST_STATUS = ["Requested", "Sent", "Closed", "Rejected"];
  var PRICELIST_META = {
    "Requested": { c: SEM.pending, bg: SEM.pendingBg, icon: "FileSpreadsheet" },
    "Sent": { c: SEM.indigo, bg: SEM.indigoBg, icon: "Send" },
    "Closed": { c: SEM.slate, bg: SEM.slateBg, icon: "Archive" },
    "Rejected": { c: SEM.error, bg: SEM.errorBg, icon: "XCircle" },
  };
  var pricelistSeed = [
    { id: "PL-4003", customerId: "C5", agentId: "A2", forSelf: false, categoryIds: ["CAT1", "CAT2"], status: "Requested", at: iso(T0 + 68.5 * DAY), notes: "Buyer is comparing poplin and voile rates for the festive range.", raisedBy: "Tirupur Knit Fashions" },
    { id: "PL-4002", customerId: "", agentId: "A1", forSelf: true, categoryIds: [], status: "Sent", at: iso(T0 + 63 * DAY), notes: "Full rate card for the Erode round.", raisedBy: "Ramesh Kumar" },
    { id: "PL-4001", customerId: "C10", agentId: "A4", forSelf: false, categoryIds: ["CAT7"], status: "Closed", at: iso(T0 + 50 * DAY), notes: "", raisedBy: "Karthik Velu" },
  ];

  var auditSeed = [
    { id: "AU3", at: iso(T0 + 69 * DAY), user: "Suresh Balan", role: "Admin", module: "Products", action: "Update", ref: "RY-140", before: "price: 92", after: "price: 88" },
    { id: "AU2", at: iso(T0 + 67 * DAY), user: "Suresh Balan", role: "Admin", module: "Orders", action: "Approve", ref: "ORD-1037", before: "Pending Approval", after: "Approved (partial)" },
    { id: "AU1", at: iso(T0 + 64 * DAY), user: "Lakshmi Narayan", role: "Finance Admin", module: "Payments", action: "Verify", ref: "INV-8801", before: "Fully Paid", after: "Verified" },
  ];


  /* ---------- TALLY ORDER HAND-OFF (Oct 11) ----------
     An order reaches Tally only once Admin has approved it, as a SALES ORDER voucher (not a Sales voucher).
     The app's order number goes in the voucher header's "Order no." (Tally fills it with the voucher number otherwise); the voucher number is
     Tally's own auto-numbering, written back to the order. Where a company turns auto-numbering off the app
     numbers the voucher itself as seq/FY, e.g. 1/26-27. The sales ledger is read from Tally, never typed. */
  // Indian financial year (April–March) of an instant, as Tally prints it: Oct 2026 -> "26-27"
  function tallyFY(when) {
    var d = new Date(when); var y = d.getFullYear(); if (d.getMonth() < 3) y -= 1;
    return String(y).slice(-2) + "-" + String(y + 1).slice(-2);
  }
  function tallyVoucherNo(seq, when) { return seq + "/" + tallyFY(when); }
  // Only approved orders (and everything after approval) are sent; Pending, Rejected, Cancelled and On Hold are not
  function tallyPushable(order) {
    if (!order || order.status === "Rejected" || order.status === "Cancelled") return false;
    var i = flowFor(order).indexOf(order.status);
    return i >= 1 && (order.items || []).some(function (it) { return it.lineStatus !== "rejected"; });
  }
  function tallyMoney(n) { return "Rs. " + Math.round(n).toLocaleString("en-IN"); }
  /* Narration = the order's Fulfilment details + every discount. Same text in Tally and on the app's invoice.
     fig is anything carrying discountPct / discount / proformaPct / proformaDiscount (calcTotals, withProforma, an invoice). */
  function tallyNarration(order, fig) {
    var lines = [];
    var dl = order && order.delivery;
    if (dl && dl.mode) lines.push("Delivery: " + dl.mode);
    if (dl && dl.date) lines.push("Scheduled dispatch: " + fmtDate(dl.date));
    if (order && order.expectedDelivery) lines.push("Expected delivery: " + fmtDate(order.expectedDelivery));
    if (order && order.transport) lines.push("Transport: " + order.transport);
    if (order && order.remarks) lines.push("Customer remarks: " + order.remarks);
    if (fig && fig.discount > 0) lines.push("Volume discount (" + fig.discountPct + "%): " + tallyMoney(fig.discount));
    if (fig && fig.proformaDiscount > 0) lines.push("Proforma advance discount (" + fig.proformaPct + "%): " + tallyMoney(fig.proformaDiscount));
    return { lines: lines, text: lines.join(" | ") };
  }
  // "No preference" and "pickup" are not carriers, so Tally's Transporter name stays blank for them
  function tallyTransporter(order) {
    var t = (order && order.transport) || "";
    return t === "No preference" || t === "Customer pickup at mill" ? "" : t;
  }
  // The Sales Order voucher exactly as the connector posts it. Rejected lines never go.
  function tallySalesOrder(db, order, opts) {
    opts = opts || {};
    var c = db.customers.find(function (x) { return x.id === order.customerId; });
    var ag = order.agentId ? db.agents.find(function (x) { return x.id === order.agentId; }) : null;
    var live = order.items.filter(function (it) { return it.lineStatus !== "rejected"; });
    var t = calcTotals(db, live);
    var fig = order.proforma && order.payMode === "Proforma" ? withProforma(t, order.proforma.pct) : withProforma(t, 0);
    var nar = tallyNarration(order, fig);
    var date = opts.date || (order.timeline.filter(function (x) { return x.state === "Approved"; })[0] || { at: order.placedAt }).at;
    return {
      voucherType: "Sales Order",
      voucherNo: opts.voucherNo || null,
      date: date,
      // Tally wants a "due on" for each ordered line: the scheduled dispatch, else the expected delivery, else the order date
      dueDate: (order.delivery && order.delivery.date) || order.expectedDelivery || date,
      orderNo: orderRef(order),
      partyLedger: c ? c.business : "",
      salesLedger: (db.tally && db.tally.salesLedger) || "",
      dispatchDetails: { transporterName: tallyTransporter(order), deliveryPlace: order.deliveryPlace || (c ? c.address : ""), lineAgentName: ag ? ag.name : "" },
      narration: nar.text,
      items: live.map(function (it) {
        var p = productById(db, it.p);
        return { stockItem: p ? (p.tallyItem || p.name) : it.p, qty: it.qty, unit: p && p.units === "Kgs" ? "Kgs" : "Mtrs", rate: it.price, amount: it.qty * it.price, gstRate: p ? p.gst : 5 };
      }),
      volumeDiscount: fig.discount, otherDiscount: fig.proformaDiscount || 0,
    };
  }
  // Tally rejects a line whose item name it does not know, so an order is held back until every live line's product is linked
  function tallyUnlinked(db, order) {
    return order.items.filter(function (it) { return it.lineStatus !== "rejected"; }).map(function (it) { return productById(db, it.p); })
      .filter(function (p) { return !p || !p.tallyItem; }).map(function (p) { return p ? p.name : "(deleted product)"; });
  }
  // Direction of every Tally data flow. Orders and payments travel both ways; everything else one way.
  var TALLY_FLOWS = [
    { key: "orders", label: "Orders (Sales Orders)", dir: "both", note: "App → Tally on approval; Tally edits and cancellations come back" },
    { key: "payments", label: "Payments (Receipts)", dir: "both", note: "Receipts recorded in the app post to Tally; receipts entered in Tally come back" },
    { key: "products", label: "Products (Sort no., Category)", dir: "toTally", note: "Written onto the linked Tally stock item; Short number stays in the app" },
    { key: "stockItems", label: "Stock item list", dir: "fromTally", note: "Feeds the product form's Tally item dropdown" },
    { key: "invoices", label: "GST invoices", dir: "fromTally", note: "Raised in Tally, pulled into the app" },
    { key: "ledgers", label: "Sales ledger", dir: "fromTally", note: "Chosen from the ledgers fetched from Tally" },
    { key: "categories", label: "Stock categories", dir: "fromTally", note: "Feed the product form's Category dropdown" },
    { key: "stock", label: "Stock quantity and ledger balances", dir: "fromTally", note: "Read-only in the app" },
  ];
  // Orders approved before today already exist in Tally: number them in approval order, per financial year
  function approvedAt(o) { return (o.timeline.filter(function (x) { return x.state === "Approved"; })[0] || { at: o.placedAt }).at; }
  function seedTallyOrders(db) {
    var seq = {};
    db.orders.slice().sort(function (a, b) { return approvedAt(a) < approvedAt(b) ? -1 : 1; }).forEach(function (o) {
      if (!tallyPushable(o)) return;
      var at = approvedAt(o);
      var fy = tallyFY(at); seq[fy] = (seq[fy] || 0) + 1;
      var v = tallySalesOrder(db, o, { voucherNo: seq[fy] + "/" + fy, date: at });
      o.tally = { state: "synced", voucherNo: v.voucherNo, orderNo: v.orderNo, sentAt: at, transporterName: v.dispatchDetails.transporterName, deliveryPlace: v.dispatchDetails.deliveryPlace, lineAgentName: v.dispatchDetails.lineAgentName, narration: v.narration };
    });
    db.tally.voucherSeq = seq;
  }

  function makeDbRaw() {
    return JSON.parse(JSON.stringify({
      products: products, categories: categories, agents: agents, customers: customers,
      orders: orders, invoices: invoices, notifications: notifications,
      tallySyncLog: tallySyncLog, tallyErrorLog: tallyErrorLog,
      tally: { url: "https://tally.centuary.local:9000", user: "sync_bot", autoSync: true, lastSync: iso(T0 + 69 * DAY),
        // Stock categories pulled from Tally on sync; they feed the product form's Category dropdown
        categories: ["Cotton", "Blended", "Synthetic", "Grey", "Finished Goods"],
        // Stock items read from Tally; a product is linked to one of these by name
        stockItems: products.map(function (x) { return x.name; }).concat(["Prince-91 (P)"]),
        // Seller (sales) ledger: the list is read from Tally, the choice is saved here
        ledgers: ["Intra State Sales", "Inter State Sales", "Sales"],
        salesLedger: "Intra State Sales", ledgersFetchedAt: iso(T0 + 69 * DAY), voucherNumbering: "auto",
        // Seller details are read from the Tally company master, not typed or hard-coded in the app
        company: { name: SELLER.name, addr: SELLER.addr, gstin: SELLER.gstin, phone: SELLER.phone, email: SELLER.email } },
      proformaOffers: proformaOffers,
      settings: { reminderDays: 30, remindersOn: true },
      auditLog: auditSeed,
      packingSlips: packingSlipsSeed,
      samples: sampleSeed,
      pricelists: pricelistSeed,
      loginLog: loginSeed,
    }));
  }
  /* Seeded invoices whose order was already packed are restated from their slip at load, so the
     paper, the tables and outstanding all agree from the first render. */
  // The letterhead's name, address, GSTIN, phone and email come from Tally; the rest (jurisdiction etc.) is the app's
  function applyTallyCompany(c) { ["name", "addr", "gstin", "phone", "email"].forEach(function (k) { if (c && c[k]) SELLER[k] = c[k]; }); }
  function makeDb() {
    var db = makeDbRaw();
    applyTallyCompany(db.tally.company);
    seedTallyOrders(db);
    db.invoices.forEach(function (inv) {
      var f = invoiceFigures(db, inv);
      if (!f.fromPacking) return;
      inv.subtotal = f.subtotal; inv.discountPct = f.discountPct; inv.discount = f.discount;
      inv.taxable = f.taxable; inv.cgst = f.cgst; inv.sgst = f.sgst; inv.total = f.total;
      inv.proformaPct = f.proformaPct; inv.proformaDiscount = f.proformaDiscount;
      inv.paid = Math.min(inv.paid, inv.total);
      if (inv.paid >= inv.total && inv.payStatus === "Partially Paid") inv.payStatus = "Fully Paid";
      if (inv.paid > 0 && inv.paid < inv.total && inv.payStatus === "Pending Payment") inv.payStatus = "Partially Paid";
    });
    return db;
  }

  window.CENTUARY = {
    THEMES: { professional: THEME_PROFESSIONAL, modern: THEME_MODERN },
    makeDark: makeDark,
    theme: function (key, dark) {
      var base = (key === "modern" ? THEME_MODERN : THEME_PROFESSIONAL);
      if (!dark) return base;
      if (!base.__dark) base.__dark = makeDark(base);
      return base.__dark;
    },
    NAV_ICONS: { dashboard: "LayoutDashboard", products: "Package", categories: "FolderTree", agents: "UserCog", customers: "Users", orders: "ClipboardList", packing: "PackageOpen", invoices: "ReceiptIndianRupee", payments: "Wallet", samples: "FlaskConical", pricelists: "FileSpreadsheet", offers: "BadgePercent", notifications: "BellRing", reports: "ChartNoAxesColumn", audit: "ScrollText", tally: "RefreshCcwDot" },
    RED: RED, NEUT: NEUT, SEM: SEM, SELLER: SELLER,
    ORDER_FLOW: ORDER_FLOW, PROFORMA_FLOW: PROFORMA_FLOW, ORDER_BRANCHES: ORDER_BRANCHES,
    STATE_META: STATE_META, STATE_META_DARK: STATE_META_DARK,
    PAY_FLOW: PAY_FLOW, PAY_META: PAY_META, PAY_META_DARK: PAY_META_DARK,
    PAY_METHODS: PAY_METHODS, PAY_MODES: PAY_MODES, ROLES: ROLES,
    DISCOUNT_SLABS: DISCOUNT_SLABS, STATS: STATS, ICONS_USED: ICONS_USED, TOKEN_DOC: TOKEN_DOC,
    INR: INR, fmtDate: fmtDate, fmtDT: fmtDT, slabFor: slabFor, calcTotals: calcTotals,
    nextStates: nextStates, getPath: getPath, makeDb: makeDb,
    proformaOfferFor: proformaOfferFor, withProforma: withProforma, metresFor: metresFor, flowFor: flowFor,
    PACKING_TYPES: PACKING_TYPES, BALE_TYPES: BALE_TYPES, SHIFTS: SHIFTS, MAX_QUALITIES: MAX_QUALITIES, PAGE_QUALITIES: PAGE_QUALITIES,
    DEFAULT_CUT_LENGTH: DEFAULT_CUT_LENGTH, emptySlip: emptySlip, emptyQuality: emptyQuality, slipTotals: slipTotals,
    qualitiesForOrder: qualitiesForOrder, pieceM: pieceM, pieceSort: pieceSort, sortNosOf: sortNosOf, sortTotals: sortTotals,
    orderSlips: orderSlips, orderPacked: orderPacked, SAMPLE_STATUS: SAMPLE_STATUS, SAMPLE_META: SAMPLE_META,
    PRICELIST_STATUS: PRICELIST_STATUS, PRICELIST_META: PRICELIST_META, ORDER_TAGS: ORDER_TAGS,
    agentReceived: agentReceived, AGENT_COMMISSION_FORMULA: AGENT_COMMISSION_FORMULA,
    invoiceOrder: invoiceOrder, invoiceRows: invoiceRows, invoiceFigures: invoiceFigures, lineForQuality: lineForQuality,
    orderRef: orderRef, requestNo: requestNo, SALESPERSONS: SALESPERSONS,
    tallyFY: tallyFY, tallyVoucherNo: tallyVoucherNo, tallyPushable: tallyPushable, tallyNarration: tallyNarration,
    tallyTransporter: tallyTransporter, tallySalesOrder: tallySalesOrder, applyTallyCompany: applyTallyCompany, tallyUnlinked: tallyUnlinked, TALLY_FLOWS: TALLY_FLOWS,
    DELIVERY_MODES: DELIVERY_MODES, UNIT_OPTIONS: UNIT_OPTIONS,
    widthOptions: widthOptions, variantText: variantText, stockLabel: stockLabel, latePaymentCount: latePaymentCount, isLatePayer: isLatePayer,
    avgPaymentDays: avgPaymentDays, topProductsFor: topProductsFor, todayLine: todayLine,
    stateMeta: stateMeta, reminderFor: reminderFor,
    CREDS: {
      admin: { user: "admin@centuary.in", pass: "Admin@123" },
      agent: { user: "AGT-1001", pass: "Agent@123", id: "A1" },
      customer: { user: "CUST-2001", pass: "Cust@123", id: "C1" },
    },
  };
})();

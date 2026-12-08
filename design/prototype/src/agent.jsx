/* Centuary Agent Mobile App — agent A1; sees ONLY their own customers/orders.
   Navigation standardised (Aug 29): Home · Products · Cart · Orders · Account, with alerts on every page.
   Agents can no longer issue logins (Aug 28: credential creation is admin-only). */
const S = new Proxy({}, { get: (t, k) => window.CS[k] });
const Z = new Proxy({}, { get: (t, k) => window.CENTUARY[k] });
const { useState, useMemo } = React;

const AG = () => Z.CREDS.agent.id;
const myCust = (db) => db.customers.filter((c) => c.agentId === AG());
const myOrders = (db) => db.orders.filter((o) => o.agentId === AG()).sort((a, b) => b.placedAt.localeCompare(a.placedAt));
const myInvoices = (db) => {
  const ids = myCust(db).map((c) => c.id);
  return db.invoices.filter((i) => (i.source || "tally") === "tally" && ids.indexOf(i.customerId) !== -1);
};
const tallyInv = (i) => (i.source || "tally") === "tally";
const outOf = (db, cid) => db.invoices.filter((i) => tallyInv(i) && i.customerId === cid).reduce((s, i) => s + Math.max(0, i.total - i.paid), 0);
const receiptsOf = (db, cid) => db.invoices.filter((i) => tallyInv(i) && i.customerId === cid).reduce((s, i) => s + i.paid, 0);
const oVal = (db, o) => Z.calcTotals(db, o.items).total;
const INRc = (v) => (v >= 1e7 ? "₹" + (v / 1e7).toFixed(2) + " Cr" : v >= 1e5 ? "₹" + (v / 1e5).toFixed(1) + " L" : Z.INR(v));
const cartTotals = (db) => Z.calcTotals(db, db.agentCart.map((c) => ({ ...c, lineStatus: "approved" })));
const sameMonth = (iso, ref) => {
  const a = new Date(iso), b = new Date(ref);
  return a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
};

function AgentPortal() {
  const { T, db, act } = S.useApp();
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState("home");
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [orderFilter, setOrderFilter] = useState("");
  const ov = S.useOverlays(true);
  const solid = T.misc.headerStyle === "solid";
  const alertCount = db.notifications.filter((n) => n.audience === "All Agents" || n.audience.indexOf("Agent") !== -1).length + myOrders(db).filter((o) => o.status === "Pending Approval").length;
  const openOrders = (f) => { setOrderFilter(f || ""); setTab("orders"); };
  const bell = <S.AlertBell count={alertCount} light={solid} onClick={() => setAlertsOpen(true)} />;
  return (
    <S.PhoneFrame statusLight={authed && solid}>
      {!authed ? (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }} data-screen-label="Agent login">
          <S.LoginShell portal="Centuary Agent" sub="Field sales for Centuary agents" userLabel="Agent login ID"
            defUser={Z.CREDS.agent.user} defPass={Z.CREDS.agent.pass}
            onLogin={() => {
              const ag = db.agents.find((a) => a.id === AG());
              act.logLogin({ user: ag.name, role: "Agent", loginId: ag.loginId, device: "Android · Centuary Agent 1.4", ip: "49.207.184.22", place: ag.territory + ", Tamil Nadu" });
              setAuthed(true);
            }} />
        </div>
      ) : (
        <S.OvCtx.Provider value={{ toast: ov.toast, confirm: ov.confirm }}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, position: "relative" }} data-screen-label={"Agent – " + tab}>
            {tab === "home" && <AgHome bell={bell} onLogout={() => setAuthed(false)} openOrders={openOrders} goCustomers={() => setTab("account")} goProducts={() => setTab("products")} />}
            {tab === "products" && <AgProducts bell={bell} goCart={() => setTab("cart")} />}
            {tab === "cart" && <AgCart bell={bell} goProducts={() => setTab("products")} openOrders={openOrders} />}
            {tab === "orders" && <AgOrders bell={bell} initialFilter={orderFilter} />}
            {tab === "account" && <AgAccount bell={bell} onLogout={() => setAuthed(false)} />}
            <S.TabBar val={tab} onChange={setTab} tabs={[
              { key: "home", icon: "Home", label: "Home" },
              { key: "products", icon: "Package", label: "Products" },
              { key: "cart", icon: "ShoppingCart", label: "Cart", badge: db.agentCart.length },
              { key: "orders", icon: "ClipboardList", label: "Orders" },
              { key: "account", icon: "UserRound", label: "Account" },
            ]} />
            {alertsOpen && <AgAlertsSheet onClose={() => setAlertsOpen(false)} />}
            {ov.host}
          </div>
        </S.OvCtx.Provider>
      )}
    </S.PhoneFrame>
  );
}

/* ================= HOME ================= */
function AgHome({ bell, onLogout, openOrders, goCustomers, goProducts }) {
  const { T, db } = S.useApp();
  const agent = db.agents.find((a) => a.id === AG());
  const custs = myCust(db);
  const active = custs.filter((c) => c.status === "active").length;
  const orders = myOrders(db);
  const ref = orders.length ? orders[0].placedAt : new Date().toISOString();
  const monthOrders = orders.filter((o) => sameMonth(o.placedAt, ref)).length;
  /* Received value, per the client's worked example: what this agent's parties have actually
     paid us. billed − pending = received, so the three figures reconcile on screen. */
  const rec = Z.agentReceived(db, AG());
  const receipts = rec.received;
  const pendCollect = rec.pending;
  const st = Z.STATS.agentStats[AG()];
  const trend = Z.STATS.agentTrend(AG()).map((v, i) => ({ m: Z.STATS.months6[i], v }));
  const debtors = custs.map((c) => ({ c, v: outOf(db, c.id) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  // Top customers shown as explicit numbers rather than a sparkline (Aug 29 decision)
  const top = custs.map((c) => ({ c, v: db.orders.filter((o) => o.customerId === c.id).reduce((s, o) => s + oVal(db, o), 0) }))
    .sort((a, b) => b.v - a.v).slice(0, 4);
  return (
    <React.Fragment>
      <S.MobileHeader logo title="Centuary Agent" sub={agent.name + " · " + agent.territory}
        right={<React.Fragment>{bell}<S.IconBtn name="LogOut" title="Sign out" onClick={onLogout} style={{ color: "inherit" }} /></React.Fragment>} />
      <div style={{ flex: 1, overflowY: "auto", padding: T.space.pagePad - 6, display: "flex", flexDirection: "column", gap: T.space.gap }}>
        {/* Sep 22: one tap from home into the catalogue to start an order for a party */}
        <S.Btn size="lg" full icon="Plus" iconRight="ChevronRight" onClick={goProducts} style={{ height: 52, flexShrink: 0, fontSize: 15 }}>New order</S.Btn>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: T.space.gap - 2 }}>
          <div onClick={goCustomers} style={{ cursor: "pointer" }}><S.KPI icon="Users" label="My customers" value={custs.length} sub={active + " active"} tint={1} /></div>
          <div onClick={() => openOrders("")} style={{ cursor: "pointer" }}><S.KPI icon="ClipboardList" label="Orders this month" value={monthOrders} sub="Tap to view orders" tint={4} /></div>
          <S.KPI icon="TrendingUp" label="Monthly sales" value={INRc(st.mtd)} tint={0} />
          <S.KPI icon="Banknote" label="Total receipts" value={INRc(receipts)} sub={"of " + INRc(rec.billed) + " billed"} tint={2} />
        </div>
        <S.Card onClick={goCustomers} hoverable>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <div>
              <div style={{ fontSize: T.type.caption.s, fontWeight: T.type.caption.w, color: T.color.textMid }}>Pending collections</div>
              <div style={{ fontSize: T.type.kpi.s, fontWeight: T.type.kpi.w, color: T.color.primary, fontVariantNumeric: "tabular-nums", marginTop: 2 }}>{Z.INR(pendCollect)}</div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: T.key === "modern" ? 14 : 10, background: T.color.kpiIconBg, color: T.color.kpiIconFg, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <S.Icon name="IndianRupee" size={19} /></div>
          </div>
          <div style={{ marginTop: 8, borderTop: `1px dashed ${T.color.border}`, paddingTop: 4 }}>
            {debtors.slice(0, 4).map(({ c, v }) => (
              <S.KV key={c.id} k={<span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>{c.business}{Z.isLatePayer(db, c.id) && <S.Badge tone="err">Late payer</S.Badge>}</span>} v={Z.INR(v)} />
            ))}
            {debtors.length === 0 && <div style={{ fontSize: 12, color: T.color.textSoft, padding: "6px 0" }}>All invoices settled — nothing to collect.</div>}
          </div>
          <div style={{ marginTop: 8, borderTop: `1px solid ${T.color.border}`, paddingTop: 7, fontSize: 11, color: T.color.textSoft, lineHeight: 1.5 }}>
            {Z.INR(rec.billed)} billed to {rec.parties} part{rec.parties === 1 ? "y" : "ies"} · {Z.INR(rec.received)} received · {Z.INR(rec.pending)} to collect
          </div>
        </S.Card>
        <S.Card pad={0}>
          <div style={{ padding: `${T.space.cardPad}px ${T.space.cardPad}px 2px` }}>
            <S.SectionTitle style={{ margin: 0 }}>Top customers</S.SectionTitle>
          </div>
          {top.map(({ c, v }, i) => (
            <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 11, padding: `9px ${T.space.cardPad}px`, borderTop: `1px solid ${T.color.border}` }}>
              <span style={{ width: 20, fontSize: 12, fontWeight: T.font.wBold, color: T.color.textFaint, fontVariantNumeric: "tabular-nums" }}>{i + 1}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: T.font.wSemi, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.business}</div>
                <div style={{ fontSize: 10.5, color: T.color.textSoft }}>{db.orders.filter((o) => o.customerId === c.id).length} orders · {c.city}</div>
              </div>
              <span style={{ fontSize: 13, fontWeight: T.font.wBold, fontVariantNumeric: "tabular-nums" }}>{INRc(v)}</span>
            </div>
          ))}
        </S.Card>
        <S.Card>
          <S.SectionTitle>Purchase trend</S.SectionTitle>
          <S.TrendLine data={trend} h={150} area />
        </S.Card>
      </div>
    </React.Fragment>
  );
}

/* ================= PRODUCTS (browse + add to the agent cart) ================= */
function AgProducts({ bell, goCart }) {
  const { T, db, act } = S.useApp();
  const { toast } = S.useOv();
  const [q, setQ] = useState(""); const [cat, setCat] = useState(""); const [wth, setWth] = useState("");
  const [openId, setOpenId] = useState(null);
  const widths = Z.widthOptions(db);
  const prods = db.products.filter((p) => p.active && (!cat || p.cat === cat) &&
    (!wth || String(p.wth) === wth) &&
    (!q || (p.name + p.shortNo).toLowerCase().includes(q.toLowerCase())));
  const cartQty = (pid) => { const it = db.agentCart.find((x) => x.p === pid); return it ? it.qty : 0; };
  if (openId) return <AgProductDetail id={openId} onBack={() => setOpenId(null)} goCart={goCart} />;
  return (
    <React.Fragment>
      <S.MobileHeader title="Products" sub="Build an order for any of your customers" right={bell} />
      <div style={{ padding: `10px ${T.space.pagePad - 6}px 0`, background: T.misc.headerStyle === "solid" ? T.color.headerBg : "transparent", paddingBottom: 10 }}>
        <S.SearchBar value={q} onChange={setQ} placeholder="Search fabrics, short no." prominent />
        <div style={{ marginTop: 9 }}><S.WidthFilter widths={widths} value={wth} onChange={setWth} scroll /></div>
      </div>
      <div style={{ display: "flex", gap: 7, overflowX: "auto", padding: `8px ${T.space.pagePad - 6}px 2px`, scrollbarWidth: "none", flexShrink: 0 }}>
        {[{ id: "", name: "All" }].concat(db.categories).map((cc) => (
          <CatChip key={cc.id || "all"} on={cat === cc.id} label={cc.name} onClick={() => setCat(cat === cc.id ? "" : cc.id)} />
        ))}
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: `8px ${T.space.pagePad - 6}px ${db.agentCart.length ? 76 : 16}px`, display: "flex", flexDirection: "column", gap: 10 }}>
        {prods.length === 0 ? (
          <S.EmptyState icon="Package" title="No fabrics match" body="Try another search, category or width."
            action={<S.Btn size="sm" variant="outline" onClick={() => { setQ(""); setCat(""); setWth(""); }}>Clear filters</S.Btn>} />
        ) : prods.map((p) => {
          const qty = cartQty(p.id);
          return (
            <S.Card key={p.id} pad={12} hoverable onClick={() => setOpenId(p.id)}>
              <div style={{ display: "flex", gap: 11 }}>
                <S.ProdImg product={p} h={60} style={{ width: 60, flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: T.font.wBold, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
                  <div style={{ fontSize: 10.5, color: T.color.textSoft, marginTop: 1 }}>{p.shortNo} · Wth {p.wth} · {p.units}</div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8, gap: 8 }}>
                    <span style={{ fontSize: 14, fontWeight: T.font.wBold }}>{Z.INR(p.price)}<span style={{ fontSize: 10.5, fontWeight: 400, color: T.color.textSoft }}>/{p.units === "Kgs" ? "kg" : "m"}</span></span>
                    {qty > 0
                      ? <S.Badge tone="ok">{qty} {p.units === "Kgs" ? "kg" : "m"} in cart</S.Badge>
                      : <S.Btn size="sm" variant={T.key === "modern" ? "primary" : "secondary"} style={{ minWidth: 62, letterSpacing: "0.04em" }}>ADD</S.Btn>}
                  </div>
                </div>
              </div>
            </S.Card>
          );
        })}
      </div>
      {db.agentCart.length > 0 && (
        <div style={{ position: "absolute", left: 14, right: 14, bottom: 82, zIndex: 30 }}>
          <S.Btn size="lg" full icon="ShoppingCart" onClick={goCart} style={{ boxShadow: T.shadow.cartBar }}>
            View cart — {db.agentCart.length} item{db.agentCart.length > 1 ? "s" : ""} · {Z.INR(cartTotals(db).total)}
          </S.Btn>
        </div>
      )}
    </React.Fragment>
  );
}
function CatChip({ on, label, onClick }) {
  const { T } = S.useApp();
  const modern = T.key === "modern";
  return (
    <button type="button" onClick={onClick} style={{
      border: `1px solid ${on ? T.color.primary : T.color.border}`,
      background: on ? (modern ? T.color.primarySoft : T.color.primary) : T.color.bgSurface,
      color: on ? (modern ? T.color.primary : T.color.onPrimary) : T.color.textMid, borderRadius: 999, padding: "6px 13px",
      fontSize: 12, fontWeight: on ? T.font.wBold : T.font.wMed, whiteSpace: "nowrap", cursor: "pointer", flexShrink: 0, fontFamily: T.font.family,
    }}>{label}</button>
  );
}
/* Product detail screen — the tan × cut-piece calculator lives here, not in a pop-up */
function AgProductDetail({ id, onBack, goCart }) {
  const { T, db, act } = S.useApp();
  const { toast } = S.useOv();
  const p = db.products.find((x) => x.id === id);
  return (
    <React.Fragment>
      <S.MobileHeader back onBack={onBack} title={p.name} sub={p.shortNo + (p.batch ? " · Batch " + p.batch : "")} />
      <div style={{ flex: 1, overflowY: "auto", padding: T.space.pagePad - 6, display: "flex", flexDirection: "column", gap: 14 }}>
        <S.ProdImg product={p} h={150} />
        <div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <span style={{ fontSize: 24, fontWeight: T.font.wBold }}>{Z.INR(p.price)}</span>
            <span style={{ fontSize: 11.5, color: T.color.textSoft }}>per {p.units === "Kgs" ? "kg" : "metre"} · +{p.gst}% GST</span>
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 7, flexWrap: "wrap" }}>
            <S.Badge tone="brand">Wth {p.wth}</S.Badge>
            <S.Badge tone="mute">{p.units}</S.Badge>
            {p.batch && <S.Badge tone="mute">Batch {p.batch}</S.Badge>}
          </div>
          <div style={{ fontSize: 12.5, color: T.color.textMid, lineHeight: 1.55, marginTop: 9 }}>{p.desc}</div>
        </div>
        <S.Card>
          <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
            <div style={{ borderTop: `1px solid ${T.color.border}`, paddingTop: 13 }}>
              <div style={{ fontSize: 11.5, fontWeight: T.font.wBold, color: T.color.textMid, marginBottom: 9 }}>Quantity</div>
              <S.QtyPanel product={p} ctaLabel="Add to cart" onConfirm={(res) => {
                act.cartAdd({ p: p.id, v: {}, qty: res.qty, price: p.price, tan: res.tan, cutPiece: res.cutPiece, cutLen: res.cutLen }, "agentCart");
                toast("Added " + res.qty + (p.units === "Kgs" ? " kg" : " m") + " to cart");
                goCart();
              }} />
            </div>
          </div>
        </S.Card>
      </div>
    </React.Fragment>
  );
}

/* ================= CART (customer chosen here, per Aug 29) ================= */
function AgCart({ bell, goProducts, openOrders }) {
  const { T, db, act } = S.useApp();
  const { toast, confirm } = S.useOv();
  const cart = db.agentCart;
  const ck = db.agentCheckout || { customerId: "", remarks: "", transport: "", payMode: "Normal", deliveryMode: "Ready Delivery", deliveryDate: "" };
  const setCk = (patch) => act.setCheckout(patch, "agentCart");
  const [qtyIdx, setQtyIdx] = useState(null);
  const [placed, setPlaced] = useState(null);
  const scheduled = ck.deliveryMode === "Scheduled Delivery";
  const custs = myCust(db).filter((c) => c.status === "active");
  const cust = db.customers.find((c) => c.id === ck.customerId);
  const t0 = cartTotals(db);
  const offer = ck.payMode === "Proforma" ? Z.proformaOfferFor(db, t0.subtotal) : null;
  const t = offer ? Z.withProforma(t0, offer.pct) : t0;
  const blocked = !ck.customerId || (scheduled && !ck.deliveryDate);

  if (placed) {
    return (
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 28, gap: 10, textAlign: "center" }}>
        <div style={{ width: 74, height: 74, borderRadius: 999, background: T.color.successBg, color: T.color.success, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <S.Icon name="CheckCircle2" size={36} />
        </div>
        <div style={{ fontSize: T.type.h1.s, fontWeight: T.type.h1.w }}>Request sent</div>
        <div style={{ fontSize: 13, color: T.color.textMid }}>For {placed.business}</div>
        <div style={{ fontSize: 12, color: T.color.textMid }}>Request number <span style={{ fontWeight: 800, color: T.color.primary, fontFamily: "ui-monospace, monospace" }}>{placed.id}</span></div>
        <div style={{ fontSize: 12, color: T.color.textSoft, maxWidth: 265, lineHeight: 1.5 }}>Centuary admin will review it and issue an order number on approval.</div>
        <div style={{ display: "flex", gap: 9, marginTop: 8 }}>
          <S.Btn variant="outline" onClick={() => { setPlaced(null); goProducts(); }}>New order</S.Btn>
          <S.Btn icon="ClipboardList" onClick={() => { setPlaced(null); openOrders(""); }}>View orders</S.Btn>
        </div>
      </div>
    );
  }
  return (
    <React.Fragment>
      <S.MobileHeader title="Cart" sub={cart.length ? cart.length + " line item" + (cart.length > 1 ? "s" : "") : "Empty"} right={bell} />
      <div style={{ flex: 1, overflowY: "auto", padding: T.space.pagePad - 6, display: "flex", flexDirection: "column", gap: 12 }}>
        {cart.length === 0 ? (
          <S.EmptyState icon="ShoppingCart" title="Cart is empty" body="Add fabrics from Products to raise an order for a customer."
            action={<S.Btn size="sm" icon="Package" onClick={goProducts}>Browse products</S.Btn>} />
        ) : (
          <React.Fragment>
            {/* Customer selection happens at cart level (Aug 29 decision) */}
            <S.Card style={{ border: `1px solid ${ck.customerId ? T.color.border : T.color.primary}` }}>
              <S.SectionTitle>Ordering for</S.SectionTitle>
              <S.Field label="Select customer" required error={!ck.customerId ? "Choose which customer this order is for" : ""}>
                <S.Select value={ck.customerId} onChange={(v) => setCk({ customerId: v })} placeholder="Choose customer"
                  options={custs.map((c) => ({ value: c.id, label: c.business + " — " + c.city }))} />
              </S.Field>
              {cust && (
                <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px dashed ${T.color.border}` }}>
                  <S.KV k="Contact" v={cust.contact + " · " + cust.mobile} />
                  <S.KV k="GST no." v={cust.gstNo || "—"} />
                  <S.KV k="Outstanding" v={<b style={{ color: outOf(db, cust.id) > 0 ? T.color.primary : T.color.success }}>{Z.INR(outOf(db, cust.id))}</b>} style={{ borderBottom: "none" }} />
                  {Z.isLatePayer(db, cust.id) && (
                    <div style={{ marginTop: 8, fontSize: 11.5, color: T.color.error, background: T.color.errorBg, borderRadius: 8, padding: "6px 10px", display: "flex", gap: 6, alignItems: "center" }}>
                      <S.Icon name="AlertTriangle" size={12} />Flagged as a late payer — approval may be held
                    </div>
                  )}
                </div>
              )}
            </S.Card>
            {cart.map((it, i) => {
              const p = db.products.find((x) => x.id === it.p);
              return (
                <S.Card key={i} pad={12}>
                  <div style={{ display: "flex", gap: 10 }}>
                    <S.ProdImg product={p} h={56} style={{ width: 56, flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                        <div style={{ flex: 1, fontSize: 13, fontWeight: T.font.wBold, lineHeight: 1.3 }}>{p.name}</div>
                        <S.IconBtn name="Ruler" title="Edit quantity" onClick={() => setQtyIdx(i)} />
                        <S.IconBtn name="Trash2" tone="danger" title="Remove line" onClick={() => confirm({
                          title: "Remove from cart?", danger: true, confirmLabel: "Remove",
                          body: p.name + " (" + it.qty + " m) will be removed.",
                          onYes: () => { act.cartRemove(i, "agentCart"); toast("Removed from cart"); },
                        })} />
                      </div>
                      <div style={{ fontSize: 10.5, color: T.color.textSoft }}>{[Z.variantText(it), it.tan ? it.tan + " tan × " + it.cutPiece + " m" : it.cutLen ? "Cut " + it.cutLen + " m" : ""].filter(Boolean).join(" · ")}</div>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8, gap: 8 }}>
                        <S.Stepper qty={it.qty} step={50} min={0} onSet={(q) => (q <= 0 ? act.cartRemove(i, "agentCart") : act.cartSetQty(i, q, "agentCart"))} />
                        <span style={{ fontSize: 13, fontWeight: T.font.wBold, fontVariantNumeric: "tabular-nums" }}>{Z.INR(it.qty * it.price)}</span>
                      </div>
                    </div>
                  </div>
                  {qtyIdx === i && (
                    <S.QtyDialog product={p} initial={{ qty: it.qty, tan: it.tan, cutPiece: it.cutPiece, cutLen: it.cutLen }} ctaLabel="Update quantity" title="Edit quantity"
                      onClose={() => setQtyIdx(null)} onConfirm={(res) => { act.cartSetQty(i, res.qty, "agentCart", res.tan, res.cutPiece, res.cutLen); setQtyIdx(null); }} />
                  )}
                </S.Card>
              );
            })}
            <S.Card>
              <S.SectionTitle>Payment mode</S.SectionTitle>
              <S.Seg tabs={[{ key: "Normal", label: "Normal payment" }, { key: "Proforma", label: "Proforma (advance)" }]} val={ck.payMode} onChange={(v) => setCk({ payMode: v })} />
              {ck.payMode === "Proforma" && offer && (
                <div style={{ marginTop: 10, background: T.color.successBg, color: T.color.success, borderRadius: T.radius.input, padding: "8px 12px", fontSize: 12, fontWeight: T.font.wSemi }}>{offer.label} applies.</div>
              )}
            </S.Card>
            <S.Card>
              <S.SectionTitle>Delivery details</S.SectionTitle>
              <div style={{ background: T.color.bgSubtle, border: `1px solid ${T.color.border}`, borderRadius: T.radius.input, padding: "10px 12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: T.font.wBold }}>Ready delivery</div>
                    <div style={{ fontSize: 11, color: T.color.textSoft }}>Dispatch as soon as the order is approved</div>
                  </div>
                  {!scheduled && <S.Badge tone="ok">Default</S.Badge>}
                </div>
                <div style={{ borderTop: `1px dashed ${T.color.border}`, marginTop: 10, paddingTop: 10 }}>
                  <S.Checkbox on={scheduled} label="Schedule delivery for a later date (forward booking)"
                    onChange={(on) => setCk({ deliveryMode: on ? "Scheduled Delivery" : "Ready Delivery", deliveryDate: on ? ck.deliveryDate : "" })} />
                  {scheduled && (
                    <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                      <S.Field label="Scheduled dispatch date" required><S.Input type="date" value={ck.deliveryDate} onChange={(v) => setCk({ deliveryDate: v })} /></S.Field>
                      <div style={{ fontSize: 11.5, color: T.color.info, background: T.color.infoBg, borderRadius: 8, padding: "7px 10px", lineHeight: 1.5, display: "flex", gap: 6 }}>
                        <S.Icon name="Lock" size={13} style={{ marginTop: 1 }} />Today's prices are locked in for this booking.
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 11, marginTop: 11 }}>
                <S.Field label="Transport preference">
                  <S.Select value={ck.transport} onChange={(v) => setCk({ transport: v })} placeholder="Select transport"
                    options={["Centuary logistics", "Customer's own transporter", "Customer pickup at mill", "No preference"]} />
                </S.Field>
                <S.Field label="Delivery place (optional)" hint="Leave blank to use the party's address">
                  <S.Input value={ck.deliveryPlace || ""} onChange={(v) => setCk({ deliveryPlace: v })} placeholder="e.g. Godown, 12 Mill Road, Salem" />
                </S.Field>
                <S.Field label="Remarks (optional)"><S.TextArea value={ck.remarks} onChange={(v) => setCk({ remarks: v })} rows={2} placeholder="Instructions for the mill" /></S.Field>
              </div>
            </S.Card>
            <S.Card>
              <S.SectionTitle>Summary</S.SectionTitle>
              <S.TotalsBlock t={t} showSlab />
            </S.Card>
          </React.Fragment>
        )}
      </div>
      {cart.length > 0 && (
        <div style={{ padding: `10px ${T.space.pagePad - 6}px 14px`, borderTop: `1px solid ${T.color.border}`, background: T.color.bgSurface, flexShrink: 0 }}>
          <S.Btn size="lg" full icon="Send" disabled={blocked} onClick={() => confirm({
            title: "Send this order request?", confirmLabel: "Send request",
            body: `Request for ${cust.business} — ${Z.INR(t.total)} — goes to Centuary admin for approval.`,
            onYes: () => {
              const agent = db.agents.find((a) => a.id === AG());
              const id = act.placeOrder({ customerId: cust.id, cartKey: "agentCart", meta: {
                placedBy: agent.name, payMode: ck.payMode, remarks: ck.remarks, transport: ck.transport, deliveryPlace: ck.deliveryPlace,
                delivery: { mode: ck.deliveryMode, date: ck.deliveryDate || "" },
                proforma: offer ? { offerId: offer.id, pct: offer.pct, label: offer.label } : null,
              } });
              setPlaced({ id, business: cust.business });
              toast("Request sent for " + cust.business);
            },
          })}>{!ck.customerId ? "Select a customer to continue" : "Send order request — " + Z.INR(t.total)}</S.Btn>
        </div>
      )}
    </React.Fragment>
  );
}

/* ================= ORDERS ================= */
function AgOrders({ bell, initialFilter }) {
  const { T, db } = S.useApp();
  const [q, setQ] = useState(""); const [stF, setStF] = useState(initialFilter || "");
  const [sel, setSel] = useState(null);
  const orders = myOrders(db).filter((o) =>
    (!stF || o.status === stF) &&
    (!q || (Z.orderRef(o) + custBiz(db, o.customerId)).toLowerCase().includes(q.toLowerCase())));
  const selO = sel && db.orders.find((o) => o.id === sel);
  if (selO) return <AgOrderDetail o={selO} onBack={() => setSel(null)} />;
  return (
    <React.Fragment>
      <S.MobileHeader title="Orders" sub={orders.length + " for your customers"} right={bell} />
      <div style={{ padding: `10px ${T.space.pagePad - 6}px 0`, display: "flex", flexDirection: "column", gap: 9, flexShrink: 0 }}>
        <S.SearchBar value={q} onChange={setQ} placeholder="Search order, request or customer" prominent />
        <div style={{ display: "flex", gap: 7, overflowX: "auto", scrollbarWidth: "none", paddingBottom: 2 }}>
          {["", "Pending Approval", "Approved", "Packed", "Invoice Generated", "Dispatched", "Closed"].map((st) => (
            <CatChip key={st || "all"} on={stF === st} label={st || "All"} onClick={() => setStF(stF === st ? "" : st)} />
          ))}
        </div>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: `10px ${T.space.pagePad - 6}px ${T.space.pagePad}px` }}>
        {orders.length === 0 ? (
          <S.EmptyState icon="ClipboardList" title="No orders match" body="Try another status or clear the search."
            action={<S.Btn size="sm" variant="outline" onClick={() => { setQ(""); setStF(""); }}>Clear filters</S.Btn>} />
        ) : (
          <S.Card pad={6}>
            {orders.map((o) => (
              <S.ListRow key={o.id} icon={o.orderNo ? "ClipboardList" : "FileClock"} title={Z.orderRef(o)}
                sub={custBiz(db, o.customerId) + " · " + Z.fmtDate(o.placedAt)}
                onClick={() => setSel(o.id)}
                right={<div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3 }}>
                  <span style={{ fontSize: 12.5, fontWeight: T.font.wBold, fontVariantNumeric: "tabular-nums" }}>{Z.INR(oVal(db, o))}</span>
                  <S.Chip state={o.status} size="sm" />
                </div>} />
            ))}
          </S.Card>
        )}
      </div>
    </React.Fragment>
  );
}
const custBiz = (db, cid) => { const c = db.customers.find((x) => x.id === cid); return c ? c.business : cid; };
function AgOrderDetail({ o, onBack }) {
  const { T, db } = S.useApp();
  const t = Z.calcTotals(db, o.items);
  const c = db.customers.find((x) => x.id === o.customerId);
  return (
    <React.Fragment>
      <S.MobileHeader back onBack={onBack} title={Z.orderRef(o)} sub={Z.fmtDate(o.placedAt) + (o.lr ? " · LR " + o.lr : "")} />
      <div style={{ flex: 1, overflowY: "auto", padding: T.space.pagePad - 6, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", gap: 7, flexWrap: "wrap", alignItems: "center" }}>
          <S.Chip state={o.status} />
          {o.partial && <S.Badge tone="warn">Partial</S.Badge>}
          <S.Badge tone={o.payMode === "Proforma" ? "ok" : "mute"}>{o.payMode}</S.Badge>
          {!o.orderNo && <S.Badge tone="info">Awaiting order number</S.Badge>}
        </div>
        <S.Card pad={12}>
          <S.SectionTitle>{c.business}</S.SectionTitle>
          <S.KV k="Contact" v={c.contact + " · " + c.mobile} />
          <S.KV k="Ship to" v={c.address} style={{ borderBottom: "none" }} />
        </S.Card>
        <S.Card pad={12}>
          <S.SectionTitle>Items</S.SectionTitle>
          {o.items.map((it, i) => {
            const p = db.products.find((x) => x.id === it.p);
            const rej = it.lineStatus === "rejected";
            return (
              <div key={i} style={{ padding: "8px 0", borderBottom: `1px solid ${T.color.border}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: T.font.wSemi, textDecoration: rej ? "line-through" : "none" }}>{p.name}</div>
                    <div style={{ fontSize: 10.5, color: T.color.textSoft }}>{[Z.variantText(it, false), it.qty + " m × " + Z.INR(it.price) + (it.tan ? " (" + it.tan + " tan × " + it.cutPiece + " m)" : it.cutLen ? " · Cut " + it.cutLen + " m" : "")].filter(Boolean).join(" · ")}</div>
                  </div>
                  <span style={{ fontSize: 12.5, fontWeight: T.font.wBold, textDecoration: rej ? "line-through" : "none" }}>{Z.INR(it.qty * it.price)}</span>
                </div>
                {rej && <div style={{ fontSize: 11, color: T.color.error, background: T.color.errorBg, borderRadius: 7, padding: "4px 8px", marginTop: 5 }}>Rejected: {it.rejectReason}</div>}
              </div>
            );
          })}
          <div style={{ marginTop: 6 }}><S.TotalsBlock t={o.payMode === "Proforma" && o.proforma ? Z.withProforma(t, o.proforma.pct) : t} /></div>
        </S.Card>
        {(o.delivery || o.remarks || o.transport) && (
          <S.Card>
            <S.SectionTitle>Fulfilment</S.SectionTitle>
            {o.delivery && <S.KV k="Delivery type" v={o.delivery.mode} />}
            {o.delivery && o.delivery.date && <S.KV k="Scheduled dispatch" v={Z.fmtDate(o.delivery.date)} />}
            {(o.cutLength || o.items.some((it) => it.cutLen || it.cutPiece)) && <S.KV k="Cut length" v={o.cutLength ? o.cutLength + " m" : "As per line items"} />}
            {o.transport && <S.KV k="Transport" v={o.transport} />}
            {o.deliveryPlace && <S.KV k="Delivery place" v={o.deliveryPlace} />}
            {o.remarks && <S.KV k="Remarks" v={o.remarks} style={{ borderBottom: "none" }} />}
          </S.Card>
        )}
        <S.Card>
          <S.SectionTitle>Status timeline</S.SectionTitle>
          <S.Timeline order={o} compact />
        </S.Card>
      </div>
    </React.Fragment>
  );
}

/* ================= ACCOUNT (customers, invoices, outstanding, profile) ================= */
function AgAccount({ bell, onLogout }) {
  const { T, db } = S.useApp();
  const { toast } = S.useOv();
  const [tab, setTab] = useState("customers");
  const [q, setQ] = useState("");
  const [invCust, setInvCust] = useState(""); const [invPay, setInvPay] = useState("");
  const [invFrom, setInvFrom] = useState(""); const [invTo, setInvTo] = useState("");
  const [sel, setSel] = useState(null);
  const [invSel, setInvSel] = useState(null);
  const agent = db.agents.find((a) => a.id === AG());
  const custs = myCust(db);
  const invs = myInvoices(db);
  const selC = sel && db.customers.find((c) => c.id === sel);
  if (selC) return <AgCustomerDetail c={selC} onBack={() => setSel(null)} />;

  const listCustomers = () => {
    const rows = custs.filter((c) => !q || (c.business + c.contact + c.city).toLowerCase().includes(q.toLowerCase()));
    return rows.length === 0
      ? <S.EmptyState icon="Users" title="No customers match" body="Try a different search." action={<S.Btn size="sm" variant="outline" onClick={() => setQ("")}>Clear search</S.Btn>} />
      : (
        <S.Card pad={6}>
          {rows.map((c) => (
            <S.ListRow key={c.id} iconEl={<S.Ava name={c.business} />} title={c.business}
              sub={c.city + (c.status === "inactive" ? " · Inactive" : "")} onClick={() => setSel(c.id)}
              right={<div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                {outOf(db, c.id) > 0 && <b style={{ fontSize: 11.5, color: T.color.primary, fontVariantNumeric: "tabular-nums" }}>{Z.INR(outOf(db, c.id))}</b>}
                <S.Icon name="ChevronRight" size={15} color={T.color.textFaint} />
              </div>} />
          ))}
        </S.Card>
      );
  };
  const resetInv = () => { setQ(""); setInvCust(""); setInvPay(""); setInvFrom(""); setInvTo(""); };
  const invFilters = (q ? 1 : 0) + (invCust ? 1 : 0) + (invPay ? 1 : 0) + (invFrom || invTo ? 1 : 0);
  const listInvoices = () => {
    const rows = invs.filter((i) =>
      (!q || (i.id + custBiz(db, i.customerId)).toLowerCase().includes(q.toLowerCase())) &&
      (!invCust || i.customerId === invCust) &&
      (!invPay || i.payStatus === invPay) &&
      (!invFrom || i.date.slice(0, 10) >= invFrom) && (!invTo || i.date.slice(0, 10) <= invTo));
    return (
      <React.Fragment>
        <div style={{ display: "flex", flexDirection: "column", gap: 9, marginBottom: 12 }}>
          <div style={{ display: "flex", gap: 8 }}>
            <S.Select value={invCust} onChange={setInvCust} placeholder="All customers" style={{ flex: 1 }}
              options={myCust(db).map((c) => ({ value: c.id, label: c.business }))} />
            <S.Select value={invPay} onChange={setInvPay} placeholder="Any status" style={{ flex: 1 }} options={Z.PAY_FLOW} />
          </div>
          <S.DateRange from={invFrom} to={invTo} onFrom={setInvFrom} onTo={setInvTo} compact />
          {invFilters > 0 && (
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <S.Badge tone="brand">{invFilters} filter{invFilters > 1 ? "s" : ""} on</S.Badge>
              <S.Btn size="sm" variant="ghost" icon="RotateCcw" onClick={resetInv}>Reset</S.Btn>
            </div>
          )}
        </div>
        {rows.length === 0
          ? <S.EmptyState icon="ReceiptIndianRupee" title="No invoices match" body="Try another customer, status or date range."
            action={<S.Btn size="sm" variant="outline" onClick={resetInv}>Clear filters</S.Btn>} />
          : (
        <S.Card pad={6}>
          {rows.map((i) => (
            <S.ListRow key={i.id} icon="ReceiptIndianRupee" title={i.id} sub={custBiz(db, i.customerId) + " · " + Z.fmtDate(i.date)}
              onClick={() => setInvSel(i.id)}
              right={<div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3 }}>
                <span style={{ fontSize: 12.5, fontWeight: T.font.wBold, fontVariantNumeric: "tabular-nums" }}>{Z.INR(i.total)}</span>
                <S.Chip state={i.payStatus} kind="pay" size="sm" />
              </div>} />
          ))}
        </S.Card>
          )}
      </React.Fragment>
    );
  };
  const listOutstanding = () => {
    const rows = custs.map((c) => ({ c, v: outOf(db, c.id) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
    const total = rows.reduce((s, r) => s + r.v, 0);
    // Average days a customer takes to settle, across this agent's book
    const spans = custs.map((c) => Z.avgPaymentDays(db, c.id)).filter((v) => v != null);
    const avgDays = spans.length ? Math.round(spans.reduce((s, v) => s + v, 0) / spans.length) : null;
    return (
      <React.Fragment>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
          <S.KPI icon="IndianRupee" label="Outstanding" value={Z.INR(total)} tint={0} />
          <S.KPI icon="Banknote" label="Receipts" value={INRc(custs.reduce((s, c) => s + receiptsOf(db, c.id), 0))} tint={2} />
          <S.KPI icon="CalendarClock" label="Avg. outstanding days" value={avgDays == null ? "—" : avgDays + " days"} sub={"Credit period " + db.settings.reminderDays + " days"} tint={3} />
          <S.KPI icon="AlertTriangle" label="Late payers" value={custs.filter((c) => Z.isLatePayer(db, c.id)).length} sub="3+ late invoices" tint={0} />
        </div>
        {rows.length === 0 ? <S.EmptyState icon="CheckCircle2" title="Nothing outstanding" body="All your customers are settled." /> : (
          <S.Card pad={6}>
            {rows.map(({ c, v }) => {
              const open = db.invoices.filter((i) => i.customerId === c.id && i.total > i.paid);
              const worst = open.map((i) => Z.reminderFor(db, i)).filter(Boolean).sort((a, b) => a.left - b.left)[0];
              return (
                <S.ListRow key={c.id} iconEl={<S.Ava name={c.business} />} title={c.business}
                  sub={open.length + " open invoice" + (open.length > 1 ? "s" : "")} onClick={() => setSel(c.id)}
                  right={<div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3 }}>
                    <b style={{ fontSize: 12.5, fontVariantNumeric: "tabular-nums" }}>{Z.INR(v)}</b>
                    {Z.avgPaymentDays(db, c.id) != null && <span style={{ fontSize: 10, color: T.color.textSoft }}>avg {Z.avgPaymentDays(db, c.id)} days</span>}
                    {db.settings.remindersOn && worst && <S.ReminderPill rem={worst} size="sm" />}
                  </div>} />
              );
            })}
          </S.Card>
        )}
      </React.Fragment>
    );
  };
  return (
    <React.Fragment>
      <S.MobileHeader logo title="Account" sub={agent.name + " · " + agent.territory}
        right={<React.Fragment>{bell}<S.IconBtn name="LogOut" title="Sign out" onClick={onLogout} style={{ color: "inherit" }} /></React.Fragment>} />
      <div style={{ padding: `10px ${T.space.pagePad - 6}px 0`, flexShrink: 0 }}>
        <S.Seg tabs={[{ key: "customers", label: "Customers" }, { key: "samples", label: "Samples" }, { key: "invoices", label: "Invoices" }, { key: "outstanding", label: "Outstanding" }, { key: "profile", label: "Profile" }]}
          val={tab} onChange={(v) => { setTab(v); setQ(""); }} style={{ width: "100%" }} />
        {tab !== "profile" && tab !== "outstanding" && tab !== "samples" && <div style={{ marginTop: 10 }}><S.SearchBar value={q} onChange={setQ} placeholder={tab === "customers" ? "Search customers" : "Search invoices"} /></div>}
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: `12px ${T.space.pagePad - 6}px ${T.space.pagePad}px` }}>
        {tab === "customers" && (
          <React.Fragment>
            <div style={{ fontSize: 11.5, color: T.color.textSoft, background: T.color.bgSubtle, border: `1px solid ${T.color.border}`, borderRadius: T.radius.input, padding: "8px 11px", marginBottom: 11, display: "flex", gap: 7, lineHeight: 1.5 }}>
              <S.Icon name="Info" size={13} color={T.color.info} style={{ marginTop: 1 }} />New customer logins are created by Centuary admin. Ask the office to onboard a party.
            </div>
            {listCustomers()}
          </React.Fragment>
        )}
        {tab === "samples" && <AgSamples />}
        {tab === "invoices" && listInvoices()}
        {tab === "outstanding" && listOutstanding()}
        {tab === "profile" && (
          <React.Fragment>
            <S.Card style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <S.Ava name={agent.name} size={48} />
                <div>
                  <div style={{ fontSize: 15, fontWeight: T.font.wBold }}>{agent.name}</div>
                  <div style={{ fontSize: 11.5, color: T.color.textSoft }}>{agent.loginId} · {agent.territory}</div>
                </div>
              </div>
            </S.Card>
            <S.Card>
              <S.SectionTitle>Agency details</S.SectionTitle>
              <S.KV k="Agency name" v={agent.agency || agent.name + " Textiles Agency"} />
              <S.KV k="GST / PAN" v={agent.gstPan || "33AAGCA1234F1Z9"} />
              <S.KV k="Mobile" v={agent.mobile} />
              <S.KV k="Territory" v={agent.territory} />
              <S.KV k="Agency address" v={agent.address || agent.territory + ", Tamil Nadu"} />
              <S.KV k="Customers" v={custs.length} style={{ borderBottom: "none" }} />
            </S.Card>
          </React.Fragment>
        )}
      </div>
      {invSel && <AgInvoiceSheet inv={db.invoices.find((i) => i.id === invSel)} onClose={() => setInvSel(null)} />}
    </React.Fragment>
  );
}
function AgInvoiceSheet({ inv, onClose }) {
  const { T, db } = S.useApp();
  const { toast } = S.useOv();
  const o = db.orders.find((x) => x.id === inv.orderId) || db.orders.find((x) => x.orderNo === inv.orderId);
  const c = db.customers.find((x) => x.id === inv.customerId);
  return (
    <S.Modal title={inv.id} icon="ReceiptIndianRupee" pos="bottom" onClose={onClose}
      footer={<S.Btn icon="Download" onClick={() => { toast("Invoice PDF downloaded (demo)"); onClose(); }}>Download PDF</S.Btn>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
        <div style={{ background: T.color.bgSubtle, border: `1px solid ${T.color.border}`, borderRadius: T.radius.input, padding: 12, fontSize: 11.5, lineHeight: 1.6, color: T.color.textMid }}>
          <div style={{ fontWeight: T.font.wBold, color: T.color.text, fontSize: 12.5 }}>{Z.SELLER.name}</div>
          {Z.SELLER.addr}<br />GSTIN: {Z.SELLER.gstin}
        </div>
        <div>
          <S.KV k="Billed to" v={c.business} />
          <S.KV k="GST no." v={c.gstNo || "—"} />
          <S.KV k="Invoice date" v={Z.fmtDate(inv.date)} />
          <S.KV k="Linked order" v={o ? Z.orderRef(o) : inv.orderId} />
        </div>
        <div>
          <S.SectionTitle>GST breakdown</S.SectionTitle>
          <S.TotalsBlock t={inv} />
          <S.KV k="Paid" v={Z.INR(inv.paid)} />
          <S.KV k="Balance" v={<b style={{ color: inv.total - inv.paid > 0 ? T.color.primary : T.color.success }}>{Z.INR(inv.total - inv.paid)}</b>} style={{ borderBottom: "none" }} />
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <S.Chip state={inv.payStatus} kind="pay" />
          {db.settings.remindersOn && <S.ReminderPill rem={Z.reminderFor(db, inv)} size="sm" />}
        </div>
      </div>
    </S.Modal>
  );
}
function AgCustomerDetail({ c, onBack }) {
  const { T, db } = S.useApp();
  const orders = db.orders.filter((o) => o.customerId === c.id).sort((a, b) => b.placedAt.localeCompare(a.placedAt));
  const out = outOf(db, c.id);
  const avg = Z.avgPaymentDays(db, c.id);
  const topP = Z.topProductsFor(db, c.id, 5);
  return (
    <React.Fragment>
      <S.MobileHeader back onBack={onBack} title={c.business} sub={c.loginId + " · " + c.city} />
      <div style={{ flex: 1, overflowY: "auto", padding: T.space.pagePad - 6, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
          <S.Badge tone={c.status === "active" ? "ok" : "mute"}>{c.status === "active" ? "Active" : "Inactive"}</S.Badge>
          {Z.isLatePayer(db, c.id) && <S.Badge tone="err">Late payer · {Z.latePaymentCount(db, c.id)} invoices</S.Badge>}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <S.KPI icon="ClipboardList" label="Orders" value={orders.length} tint={1} />
          <S.KPI icon="IndianRupee" label="Outstanding" value={Z.INR(out)} tint={0} />
        </div>
        <S.Card>
          <S.SectionTitle>Profile</S.SectionTitle>
          <S.KV k="Contact" v={c.contact} />
          <S.KV k="Mobile" v={c.mobile} />
          <S.KV k="GST no." v={c.gstNo || "—"} />
          <S.KV k="Address" v={c.address} />
          <S.KV k="Avg. payment days" v={avg == null ? "—" : avg + " days"} style={{ borderBottom: "none" }} />
        </S.Card>
        <S.Card pad={0}>
          <div style={{ padding: `${T.space.cardPad}px ${T.space.cardPad}px 2px` }}><S.SectionTitle style={{ margin: 0 }}>Top products by metres</S.SectionTitle></div>
          {topP.length === 0 ? <div style={{ padding: T.space.cardPad, fontSize: 12, color: T.color.textSoft }}>No purchases yet.</div> : topP.map((p, i) => (
            <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: `8px ${T.space.cardPad}px`, borderTop: `1px solid ${T.color.border}` }}>
              <span style={{ width: 18, fontSize: 11.5, fontWeight: T.font.wBold, color: T.color.textFaint }}>{i + 1}</span>
              <div style={{ flex: 1, minWidth: 0, fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
              <b style={{ fontSize: 12, fontVariantNumeric: "tabular-nums" }}>{p.metres.toLocaleString("en-IN")} m</b>
            </div>
          ))}
        </S.Card>
        <S.Card pad={6}>
          <div style={{ padding: "8px 10px 2px" }}><S.SectionTitle style={{ margin: 0 }}>Order history</S.SectionTitle></div>
          {orders.length === 0 ? <S.EmptyState icon="ClipboardList" title="No orders yet" /> : orders.map((o) => (
            <S.ListRow key={o.id} icon={o.orderNo ? "ClipboardList" : "FileClock"} title={Z.orderRef(o)} sub={Z.fmtDate(o.placedAt)}
              right={<div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3 }}>
                <b style={{ fontSize: 12, fontVariantNumeric: "tabular-nums" }}>{Z.INR(oVal(db, o))}</b>
                <S.Chip state={o.status} size="sm" />
              </div>} />
          ))}
        </S.Card>
      </div>
    </React.Fragment>
  );
}

/* ================= ALERTS (reachable from every page) ================= */
function AgAlertsSheet({ onClose }) {
  const { T, db } = S.useApp();
  const notes = db.notifications.filter((n) => n.audience === "All Agents" || n.audience.indexOf("Agent") !== -1 || n.audience.indexOf("Segment") === 0);
  const orderAlerts = myOrders(db).slice(0, 5);
  const typeIcon = { "New Product": "Package", "Offer": "BadgePercent", "Price Update": "IndianRupee", "Order Update": "ClipboardList", "Invoice": "ReceiptIndianRupee", "Outstanding Reminder": "AlertTriangle" };
  return (
    <S.Modal title="Alerts" icon="Bell" pos="bottom" onClose={onClose} footer={<S.Btn variant="ghost" onClick={onClose}>Close</S.Btn>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div>
          <S.SectionTitle>Announcements</S.SectionTitle>
          {notes.length === 0 ? <S.EmptyState icon="Bell" title="No announcements" /> : notes.map((n) => (
            <div key={n.id} style={{ display: "flex", gap: 10, padding: "9px 0", borderBottom: `1px solid ${T.color.border}` }}>
              <div style={{ width: 32, height: 32, borderRadius: T.key === "modern" ? 11 : 8, background: T.color.kpiIconBg, color: T.color.kpiIconFg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <S.Icon name={typeIcon[n.type] || "Bell"} size={15} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: T.font.wBold }}>{n.title}</div>
                <div style={{ fontSize: 11.5, color: T.color.textMid, lineHeight: 1.45, marginTop: 2 }}>{n.body}</div>
                <div style={{ fontSize: 10, color: T.color.textFaint, marginTop: 3 }}>{Z.fmtDT(n.at)}</div>
              </div>
            </div>
          ))}
        </div>
        <div>
          <S.SectionTitle>Customer activity</S.SectionTitle>
          {orderAlerts.map((o) => (
            <S.ListRow key={o.id} icon={o.orderNo ? "ClipboardList" : "FileClock"}
              title={Z.orderRef(o) + " · " + o.status.toLowerCase()}
              sub={custBiz(db, o.customerId) + " · " + Z.fmtDT(o.timeline[o.timeline.length - 1].at)}
              right={<S.Chip state={o.status} size="sm" />} />
          ))}
        </div>
      </div>
    </S.Modal>
  );
}

/* ================= SAMPLE & PRICELIST REQUESTS (agent) ================= */
function AgSamples() {
  const { T, db, act } = S.useApp();
  const { toast } = S.useOv();
  const [form, setForm] = useState(null);
  const [plForm, setPlForm] = useState(null);
  const agent = db.agents.find((a) => a.id === AG());
  const mine = db.samples.filter((s2) => s2.agentId === AG());
  const myPl = (db.pricelists || []).filter((s2) => s2.agentId === AG());
  const custs = myCust(db).filter((c) => c.status === "active");
  const catName = (id) => { const c = db.categories.find((x) => x.id === id); return c ? c.name : id; };
  return (
    <React.Fragment>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <S.Btn full icon="FlaskConical" onClick={() => setForm({ forSelf: false, customerId: "", productIds: [], notes: "" })}>Request a sample</S.Btn>
        {/* Sep 22: the rate card can be asked for right beside the swatch */}
        <S.Btn full variant="secondary" icon="FileSpreadsheet" onClick={() => setPlForm({ forSelf: false, customerId: "", categoryIds: [], notes: "" })}>Request pricelist</S.Btn>
      </div>
      <S.SectionTitle>Sample requests</S.SectionTitle>
      {mine.length === 0 ? (
        <S.EmptyState icon="FlaskConical" title="No sample requests" body="Ask the mill for a swatch before your customer commits to a bulk order." />
      ) : (
        <S.Card pad={6}>
          {mine.map((s2) => {
            const ids = s2.productIds && s2.productIds.length ? s2.productIds : [s2.productId];
            return (
              <S.ListRow key={s2.id} icon="FlaskConical" title={s2.id + " · " + ids.map((p) => prodNameA(db, p)).join(", ")}
                sub={s2.forSelf ? "Self" : custBiz(db, s2.customerId)}
                right={<S.SampleChip state={s2.status} size="sm" />} />
            );
          })}
        </S.Card>
      )}
      <S.SectionTitle style={{ marginTop: 14 }}>Pricelist requests</S.SectionTitle>
      {myPl.length === 0 ? (
        <S.EmptyState icon="FileSpreadsheet" title="No pricelist requests" body="Ask for the current rate card for yourself or a party." />
      ) : (
        <S.Card pad={6}>
          {myPl.map((s2) => (
            <S.ListRow key={s2.id} icon="FileSpreadsheet" title={s2.id + " · " + (s2.categoryIds && s2.categoryIds.length ? s2.categoryIds.map(catName).join(", ") : "All categories")}
              sub={(s2.forSelf ? "Self" : custBiz(db, s2.customerId)) + " · " + Z.fmtDate(s2.at)}
              right={<S.SampleChip state={s2.status} kind="pricelist" size="sm" />} />
          ))}
        </S.Card>
      )}
      {plForm && (
        <S.Modal title="Request pricelist" icon="FileSpreadsheet" pos="bottom" onClose={() => setPlForm(null)}
          footer={<React.Fragment><S.Btn variant="ghost" onClick={() => setPlForm(null)}>Cancel</S.Btn>
            <S.Btn icon="Send" disabled={!plForm.forSelf && !plForm.customerId}
              onClick={() => {
                const id = act.addPricelist({ ...plForm, agentId: AG(), raisedBy: agent.name, customerId: plForm.forSelf ? "" : plForm.customerId });
                setPlForm(null); toast("Pricelist request " + id + " sent");
              }}>Send request</S.Btn></React.Fragment>}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <S.Field label="Requesting for" required>
              <S.Select value={plForm.forSelf ? "__self" : plForm.customerId} placeholder="Choose party or Self"
                onChange={(v) => setPlForm({ ...plForm, forSelf: v === "__self", customerId: v === "__self" ? "" : v })}
                options={[{ value: "__self", label: "Self (" + agent.name + ")" }].concat(custs.map((c) => ({ value: c.id, label: c.business })))} />
            </S.Field>
            <S.Field label="Categories" hint="Leave empty for the full rate card">
              <S.MultiSelect value={plForm.categoryIds} placeholder="All categories" label="Category"
                onChange={(v) => setPlForm({ ...plForm, categoryIds: v })}
                options={db.categories.map((c) => ({ value: c.id, label: c.name }))} />
            </S.Field>
            <S.Field label="Notes"><S.TextArea value={plForm.notes} onChange={(v) => setPlForm({ ...plForm, notes: v })} rows={2} placeholder="Why the party needs the rate card" /></S.Field>
          </div>
        </S.Modal>
      )}
      {form && (
        <S.Modal title="Request a sample" icon="FlaskConical" pos="bottom" onClose={() => setForm(null)}
          footer={<React.Fragment><S.Btn variant="ghost" onClick={() => setForm(null)}>Cancel</S.Btn>
            <S.Btn icon="Send" disabled={(!form.forSelf && !form.customerId) || !form.productIds.length}
              onClick={() => {
                const id = act.addSample({
                  ...form, agentId: AG(), raisedBy: agent.name,
                  customerId: form.forSelf ? "" : form.customerId,
                  productId: form.productIds[0],
                });
                setForm(null); toast("Sample request " + id + " sent");
              }}>Send request</S.Btn></React.Fragment>}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {/* Sep 12: agents can request swatches for themselves — "Self" replaces the party name */}
            <S.Field label="Requesting for" required>
              <S.Select value={form.forSelf ? "__self" : form.customerId} placeholder="Choose party or Self"
                onChange={(v) => setForm({ ...form, forSelf: v === "__self", customerId: v === "__self" ? "" : v })}
                options={[{ value: "__self", label: "Self (" + agent.name + ")" }].concat(custs.map((c) => ({ value: c.id, label: c.business })))} />
            </S.Field>
            <S.Field label="Fabrics" required hint="Pick as many qualities as you need — search by name">
              <S.MultiSelect value={form.productIds} placeholder="Choose fabrics" label="Fabric"
                onChange={(v) => setForm({ ...form, productIds: v })}
                options={db.products.filter((p) => p.active).map((p) => ({ value: p.id, label: p.name }))} />
            </S.Field>
            <S.Field label="Notes"><S.TextArea value={form.notes} onChange={(v) => setForm({ ...form, notes: v })} rows={2} placeholder="Why the buyer needs this swatch" /></S.Field>
          </div>
        </S.Modal>
      )}
    </React.Fragment>
  );
}
const prodNameA = (db, id) => { const p = db.products.find((x) => x.id === id); return p ? p.name : id; };

window.AgentUI = { AgentPortal };
function AgentReady() { return null; }
module.exports = { AgentReady };

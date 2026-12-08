/* Centuary Customer Mobile App (customer C1 — sees only their own data) */
const S = new Proxy({}, { get: (t, k) => window.CS[k] });
const Z = new Proxy({}, { get: (t, k) => window.CENTUARY[k] });
const { useState } = React;

const CU = () => Z.CREDS.customer.id;
const me = (db) => db.customers.find((c) => c.id === CU());
const myOrders = (db) => db.orders.filter((o) => o.customerId === CU()).sort((a, b) => b.placedAt.localeCompare(a.placedAt));
const myInvs = (db) => db.invoices.filter((i) => (i.source || "tally") === "tally" && i.customerId === CU());
const oVal = (db, o) => Z.calcTotals(db, o.items).total;
const cartTotals = (db) => Z.calcTotals(db, db.cart.map((c) => ({ ...c, lineStatus: "approved" })));

function CustomerPortal() {
  const { T, db, act } = S.useApp();
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState("home");
  const [prodSel, setProdSel] = useState(null);
  const [orderSel, setOrderSel] = useState(null);
  const [placed, setPlaced] = useState(null); // order id after placing
  const [acctView, setAcctView] = useState("account"); // account | invoices | outstanding | alerts
  const ov = S.useOverlays(true);
  const solid = T.misc.headerStyle === "solid";
  const cartCount = db.cart.length;
  const go = (t) => { setProdSel(null); setOrderSel(null); setPlaced(null); setTab(t); if (t === "account") setAcctView("account"); };
  return (
    <S.PhoneFrame statusLight={authed && solid}>
      {!authed ? (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }} data-screen-label="Customer login">
          <S.LoginShell portal="Centuary" sub="B2B Ordering" userLabel="Customer login ID"
            defUser={Z.CREDS.customer.user} defPass={Z.CREDS.customer.pass} onLogin={() => {
              const me = db.customers.find((x) => x.id === Z.CREDS.customer.id);
              act.logLogin({ user: me.business, role: "Customer", loginId: me.loginId, device: "Android · Centuary 1.4", ip: "198.51.100.10", place: me.city + ", Tamil Nadu" });
              setAuthed(true);
            }}
            helper="Accounts are issued by your sales agent. Contact your agent for credentials." />
        </div>
      ) : (
        <S.OvCtx.Provider value={{ toast: ov.toast, confirm: ov.confirm }}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, position: "relative" }} data-screen-label={"Customer – " + tab}>
            {tab === "home" && <CuHome goProducts={() => go("products")} goOutstanding={() => { go("account"); setAcctView("outstanding"); }} goAlerts={() => { go("account"); setAcctView("alerts"); }} openProd={setProdSel} onLogout={() => setAuthed(false)} goOrders={() => go("orders")} />}
            {tab === "products" && !prodSel && <CuProducts openProd={setProdSel} />}
            {tab === "products" && prodSel && <CuProductDetail id={prodSel} onBack={() => setProdSel(null)} goCart={() => go("cart")} />}
            {tab === "cart" && !placed && <CuCart onPlaced={setPlaced} goProducts={() => go("products")} />}
            {tab === "cart" && placed && <CuPlaced id={placed} goOrders={() => { setPlaced(null); go("orders"); setOrderSel(placed); }} goHome={() => go("home")} />}
            {tab === "orders" && !orderSel && <CuOrders openOrder={setOrderSel} />}
            {tab === "orders" && orderSel && <CuOrderDetail id={orderSel} onBack={() => setOrderSel(null)} goCart={() => go("cart")} />}
            {tab === "account" && acctView === "account" && <CuAccount onLogout={() => setAuthed(false)} setView={setAcctView} />}
            {tab === "account" && acctView === "invoices" && <CuInvoices onBack={() => setAcctView("account")} />}
            {tab === "account" && acctView === "outstanding" && <CuOutstanding onBack={() => setAcctView("account")} />}
            {tab === "account" && acctView === "alerts" && <CuAlerts onBack={() => setAcctView("account")} />}
            {tab === "account" && acctView === "samples" && <CuSamples onBack={() => setAcctView("account")} />}
            {T.key === "modern" && cartCount > 0 && tab !== "cart" && !prodSel && <FloatingCartBar goCart={() => go("cart")} />}
            <S.TabBar val={tab} onChange={go} tabs={[
              { key: "home", icon: "Home", label: "Home" },
              { key: "products", icon: "Package", label: "Products" },
              { key: "cart", icon: "ShoppingCart", label: "Cart", badge: cartCount },
              { key: "orders", icon: "FileText", label: "Orders" },
              { key: "account", icon: "CircleUserRound", label: "Account" },
            ]} />
            {ov.host}
          </div>
        </S.OvCtx.Provider>
      )}
    </S.PhoneFrame>
  );
}

/* ---- shared bits ---- */
/* Blinkit-signature floating cart bar — Modern theme only, shown while the cart has items */
function FloatingCartBar({ goCart }) {
  const { T, db } = S.useApp();
  const t = cartTotals(db);
  return (
    <div onClick={goCart} style={{
      position: "absolute", left: 14, right: 14, bottom: 78, zIndex: 40, cursor: "pointer",
      background: T.color.primary, color: T.color.onPrimary, borderRadius: 14, padding: "11px 16px",
      display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
      boxShadow: T.shadow.cartBar,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
        <S.Icon name="ShoppingCart" size={17} sw={2.4} />
        <div style={{ fontSize: 12.5, fontWeight: T.font.wBold, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {db.cart.length} item{db.cart.length > 1 ? "s" : ""} · {Z.INR(t.total)}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 13, fontWeight: T.font.wBold, flexShrink: 0 }}>
        View cart<S.Icon name="ChevronRight" size={16} sw={2.6} />
      </div>
    </div>
  );
}
function CatChips({ cat, setCat }) {
  const { T, db } = S.useApp();
  const modern = T.key === "modern";
  return (
    <div style={{ display: "flex", gap: 7, overflowX: "auto", padding: "10px 2px 4px", scrollbarWidth: "none" }}>
      {[{ id: "", name: "All" }, ...db.categories].map((c) => {
        const on = cat === c.id;
        return (
          <button key={c.id} type="button" onClick={() => setCat(c.id)} style={{
            border: `1px solid ${on ? T.color.primary : T.color.border}`,
            background: on ? (modern ? T.color.primarySoft : T.color.primary) : T.color.bgSurface,
            color: on ? (modern ? T.color.brand[700] : T.color.onPrimary) : T.color.textMid, borderRadius: 999, padding: "6px 13px", fontSize: 12,
            fontWeight: on ? T.font.wBold : T.font.wMed, whiteSpace: "nowrap", cursor: "pointer", flexShrink: 0, fontFamily: T.font.family,
          }}>{c.name}</button>
        );
      })}
    </div>
  );
}
function cartQtyFor(db, pid) {
  const it = db.cart.find((c) => c.p === pid);
  return it ? it.qty : 0;
}
function QuickAdd({ p, onOpen }) {
  const { T, db, act } = S.useApp();
  const { toast } = S.useOv();
  const qty = cartQtyFor(db, p.id);
  // "ADD" routes to the product detail screen (Aug 29) instead of adding silently from the grid
  if (qty === 0) return <S.Btn size="sm" variant={T.key === "modern" ? "primary" : "secondary"} onClick={onOpen} style={{ minWidth: 64, letterSpacing: "0.04em" }}>ADD</S.Btn>;
  return (
    <S.Stepper compact qty={qty} step={50} onSet={(q) => {
      if (q <= 0) { act.cartRemoveByProduct(p.id); toast("Removed from cart"); }
      else act.cartSetQtyByProduct(p.id, q);
    }} />
  );
}
function ProdCard({ p, onOpen }) {
  const { T } = S.useApp();
  const modern = T.key === "modern";
  const offPct = Z.slabFor(600 * p.price); // indicative volume slab on a typical order size
  return (
    <S.Card pad={10} hoverable style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
      <div onClick={onOpen} style={{ cursor: "pointer" }}>
        <div style={{ position: "relative" }}>
          <S.ProdImg product={p} h={86} />
          {modern && offPct > 0 && (
            <span style={{
              position: "absolute", top: 0, left: 0, background: T.color.brand[800], color: "#fff",
              fontSize: 10, fontWeight: 800, letterSpacing: "0.03em", padding: "3px 8px", lineHeight: 1.4,
              borderTopLeftRadius: T.radius.image, borderBottomRightRadius: 8,
            }}>SAVE {offPct}% ON VOLUME</span>
          )}
        </div>
        <div style={{ display: "flex", gap: 5, marginTop: 7, flexWrap: "wrap" }}>
          <S.Badge tone={modern ? "mute" : "brand"}>Wth {p.wth}</S.Badge>
          <S.Badge tone="mute">{p.units}</S.Badge>
        </div>
        <div style={{ fontSize: 12.5, fontWeight: T.font.wBold, color: T.color.text, marginTop: 6, lineHeight: 1.3, minHeight: 32, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{p.name}</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, marginTop: "auto" }}>
        <div>
          <div style={{ fontSize: 14.5, fontWeight: T.font.wBold, color: T.color.text }}>{Z.INR(p.price)}</div>
          <div style={{ fontSize: 9.5, color: T.color.textSoft }}>/metre · +{p.gst}% GST</div>
        </div>
        <QuickAdd p={p} onOpen={onOpen} />
      </div>
    </S.Card>
  );
}

/* ---- Home ---- */
function CuHome({ goProducts, goOutstanding, goAlerts, openProd, onLogout, goOrders }) {
  const { T, db } = S.useApp();
  const c = me(db);
  const orders = myOrders(db);
  const activeOrders = orders.filter((o) => !["Closed", "Rejected", "Cancelled"].includes(o.status));
  const out = myInvs(db).reduce((s, i) => s + Math.max(0, i.total - i.paid), 0);
  const latest = db.products.filter((p) => p.active).slice(0, 6);
  return (
    <React.Fragment>
      <S.MobileHeader logo title="Centuary" sub="B2B Ordering"
        right={<React.Fragment>
          <S.IconBtn name="BellRing" title="Alerts" onClick={goAlerts} style={{ color: "inherit" }} />
          <S.IconBtn name="LogOut" title="Sign out" onClick={onLogout} style={{ color: "inherit" }} />
        </React.Fragment>} />
      <div style={{ flex: 1, overflowY: "auto", padding: T.space.pagePad - 6, display: "flex", flexDirection: "column", gap: T.space.gap }}>
        <div style={{ fontSize: T.type.h2.s, fontWeight: T.type.h2.w, lineHeight: 1.3 }}>Namaste, {c.contact.split(" ")[0]}</div>
        {/* Sep 22: one tap from home into the catalogue to start an order */}
        <S.Btn size="lg" full icon="Plus" iconRight="ChevronRight" onClick={goProducts} style={{ height: 52, flexShrink: 0, fontSize: 15 }}>New order</S.Btn>
        {T.misc.banner && (
          <div style={{ background: `linear-gradient(105deg, ${T.color.primary}, ${T.color.brand[900]})`, borderRadius: T.radius.card, padding: "16px 18px", color: "#fff", boxShadow: T.shadow.cardHover, position: "relative", overflow: "hidden", flexShrink: 0 }}>
            <div style={{ position: "absolute", right: -18, top: -18, width: 110, height: 110, borderRadius: 999, background: "rgba(255,255,255,0.12)" }} />
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.08em", opacity: 0.9 }}>VOLUME OFFER</div>
            <div style={{ fontSize: 17, fontWeight: 800, marginTop: 3, lineHeight: 1.25 }}>Save up to 5% on orders above ₹2.5L</div>
            <div style={{ fontSize: 11.5, opacity: 0.9, marginTop: 3 }}>Slab discounts apply automatically in your cart.</div>
          </div>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: T.space.gap - 2 }}>
          <div onClick={goOrders} style={{ cursor: "pointer" }}><S.KPI icon="Package" label="Active orders" value={activeOrders.length} sub="Tap to track" tint={1} /></div>
          <div onClick={goOutstanding} style={{ cursor: "pointer" }}><S.KPI icon="IndianRupee" label="Outstanding due" value={Z.INR(out)} sub="Tap for details" tint={0} /></div>
        </div>
        <div>
          <S.SectionTitle right={<S.Btn size="sm" variant="ghost" iconRight="ChevronRight" onClick={goProducts} style={T.key === "modern" ? { color: T.color.primary, fontWeight: T.font.wBold } : {}}>All products</S.Btn>}>Latest products</S.SectionTitle>
          <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 6, scrollbarWidth: "none" }}>
            {latest.map((p) => (
              <div key={p.id} style={{ width: 168, flexShrink: 0 }}><ProdCard p={p} onOpen={() => { goProducts(); setTimeout(() => openProd(p.id), 0); }} /></div>
            ))}
          </div>
        </div>
        <div>
          <S.SectionTitle>Recent orders</S.SectionTitle>
          <S.Card pad={6}>
            {orders.slice(0, 4).map((o) => (
              <S.ListRow key={o.id} icon="ShoppingCart" title={Z.orderRef(o)} sub={Z.fmtDate(o.placedAt)} onClick={goOrders}
                right={<div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3 }}>
                  <span style={{ fontSize: 12, fontWeight: T.font.wBold }}>{Z.INR(oVal(db, o))}</span><S.Chip state={o.status} size="sm" /></div>} />
            ))}
          </S.Card>
        </div>
      </div>
    </React.Fragment>
  );
}

/* ---- Products ---- */
function CuProducts({ openProd }) {
  const { T, db } = S.useApp();
  const [q, setQ] = useState(""); const [cat, setCat] = useState(""); const [wth, setWth] = useState("");
  const widths = Z.widthOptions(db);
  // Stock status is admin-only now (Aug 28) — customers filter by fabric width instead
  const prods = db.products.filter((p) => p.active && (!cat || p.cat === cat) &&
    (!wth || String(p.wth) === wth) &&
    (!q || (p.name + p.shortNo).toLowerCase().includes(q.toLowerCase())));
  return (
    <React.Fragment>
      <S.MobileHeader title="Products" sub="Prices per metre, GST extra" />
      <div style={{ padding: `0 ${T.space.pagePad - 6}px`, background: T.misc.headerStyle === "solid" ? T.color.headerBg : "transparent", paddingTop: T.misc.headerStyle === "solid" ? 0 : 10, paddingBottom: T.misc.headerStyle === "solid" ? 14 : 0, boxShadow: T.misc.headerStyle === "solid" ? T.shadow.header : "none", zIndex: 3 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <S.SearchBar value={q} onChange={setQ} placeholder="Search fabrics, short no." prominent style={{ flex: 1 }} />
        </div>
        <div style={{ marginTop: 9 }}><S.WidthFilter widths={widths} value={wth} onChange={setWth} scroll /></div>
      </div>
      <div style={{ padding: `0 ${T.space.pagePad - 6}px` }}>
        <CatChips cat={cat} setCat={setCat} />
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: `6px ${T.space.pagePad - 6}px ${T.space.pagePad}px` }}>
        {prods.length === 0 ? (
          <S.EmptyState icon="Package" title="No fabrics match" body="Try another search, category or width."
            action={<S.Btn size="sm" variant="outline" onClick={() => { setQ(""); setCat(""); setWth(""); }}>Clear filters</S.Btn>} />
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {prods.map((p) => <ProdCard key={p.id} p={p} onOpen={() => openProd(p.id)} />)}
          </div>
        )}
      </div>
    </React.Fragment>
  );
}
function CuProductDetail({ id, onBack, goCart }) {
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
            <span style={{ fontSize: 11.5, color: T.color.textSoft }}>per {p.units === "Kgs" ? "kg" : "metre"} · +{p.gst}% GST at checkout</span>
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
            <div>
              <div style={{ fontSize: 11.5, fontWeight: T.font.wBold, color: T.color.textMid, marginBottom: 9 }}>Quantity</div>
              <S.QtyPanel product={p} ctaLabel="Add to cart" onConfirm={(res) => {
                act.cartAdd({ p: p.id, v: {}, qty: res.qty, price: p.price, tan: res.tan, cutPiece: res.cutPiece, cutLen: res.cutLen }, "cart");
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

/* ---- Cart ---- */
function CuCart({ onPlaced, goProducts }) {
  const { T, db, act } = S.useApp();
  const { toast, confirm } = S.useOv();
  const cart = db.cart;
  const ck = db.checkout || { remarks: "", expectedDelivery: "", transport: "", deliveryPlace: "", payMode: "Normal", deliveryMode: "Ready Delivery", deliveryDate: "" };
  const scheduled = ck.deliveryMode === "Scheduled Delivery";
  const setCk = (patch) => act.setCheckout(patch, "cart");
  const [qtyIdx, setQtyIdx] = useState(null);
  const t0 = cartTotals(db);
  const offer = ck.payMode === "Proforma" ? Z.proformaOfferFor(db, t0.subtotal) : null;
  const t = offer ? Z.withProforma(t0, offer.pct) : t0;
  const slabs = Z.DISCOUNT_SLABS.slice().reverse();
  const next = slabs.find((s2) => t0.subtotal < s2.min);
  const minProforma = Math.min.apply(null, db.proformaOffers.filter((o) => o.active).map((o) => o.minAmount));
  return (
    <React.Fragment>
      <S.MobileHeader title="Cart" sub={cart.length ? cart.length + " line item" + (cart.length > 1 ? "s" : "") : "Empty"} />
      <div style={{ flex: 1, overflowY: "auto", padding: T.space.pagePad - 6, display: "flex", flexDirection: "column", gap: 12 }}>
        {cart.length === 0 ? (
          <S.EmptyState icon="ShoppingCart" title="Your cart is empty" body="Browse the catalog and add fabrics to order."
            action={<S.Btn size="sm" icon="Package" onClick={goProducts}>Browse products</S.Btn>} />
        ) : (
          <React.Fragment>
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
                          body: p.name + " (" + it.qty + " m) will be removed from your cart.",
                          onYes: () => { act.cartRemove(i, "cart"); toast("Removed from cart"); },
                        })} />
                      </div>
                      <div style={{ fontSize: 10.5, color: T.color.textSoft }}>{[Z.variantText(it), it.tan ? it.tan + " tan × " + it.cutPiece + " m" : it.cutLen ? "Cut " + it.cutLen + " m" : ""].filter(Boolean).join(" · ")}</div>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8, gap: 8 }}>
                        <S.Stepper qty={it.qty} step={50} min={0} onSet={(q) => act.cartSetQty(i, q, "cart")} />
                        <span style={{ fontSize: 13, fontWeight: T.font.wBold, fontVariantNumeric: "tabular-nums" }}>{Z.INR(it.qty * it.price)}</span>
                      </div>
                    </div>
                  </div>
                  {qtyIdx === i && (
                    <S.QtyDialog product={p} initial={{ qty: it.qty, tan: it.tan, cutPiece: it.cutPiece, cutLen: it.cutLen }} ctaLabel="Update quantity" title="Edit quantity"
                      onClose={() => setQtyIdx(null)} onConfirm={(res) => { act.cartSetQty(i, res.qty, "cart", res.tan, res.cutPiece, res.cutLen); setQtyIdx(null); }} />
                  )}
                </S.Card>
              );
            })}
            {next && (
              <div style={{ background: T.color.infoBg, color: T.color.info, borderRadius: T.radius.input, padding: "8px 12px", fontSize: 12, fontWeight: T.font.wSemi, display: "flex", gap: 7, alignItems: "center" }}>
                <S.Icon name="BadgePercent" size={14} />Add {Z.INR(next.min - t0.subtotal)} more to unlock {next.pct}% volume discount
              </div>
            )}
            <S.Card>
              <S.SectionTitle>Payment mode</S.SectionTitle>
              <S.Seg tabs={[{ key: "Normal", label: "Normal payment" }, { key: "Proforma", label: "Proforma (advance)" }]} val={ck.payMode} onChange={(v) => setCk({ payMode: v })} />
              {ck.payMode === "Proforma" && (
                offer ? (
                  <div style={{ marginTop: 10, background: T.color.successBg, color: T.color.success, borderRadius: T.radius.input, padding: "8px 12px", fontSize: 12, fontWeight: T.font.wSemi, display: "flex", gap: 7, alignItems: "center" }}>
                    <S.Icon name="BadgeCheck" size={14} />{offer.label} applies — pay the full advance now against a proforma invoice.
                  </div>
                ) : (
                  <div style={{ marginTop: 10, fontSize: 11.5, color: T.color.textSoft, lineHeight: 1.5 }}>No proforma offer applies yet — minimum order value {Z.INR(minProforma)}. You'll still pay 100% in advance against a proforma invoice.</div>
                )
              )}
            </S.Card>
            <S.Card>
              <S.SectionTitle>Delivery details</S.SectionTitle>
              <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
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
                        <S.Field label="Scheduled dispatch date" required>
                          <S.Input type="date" value={ck.deliveryDate} onChange={(v) => setCk({ deliveryDate: v })} />
                        </S.Field>
                        <div style={{ fontSize: 11.5, color: T.color.info, background: T.color.infoBg, borderRadius: 8, padding: "7px 10px", lineHeight: 1.5, display: "flex", gap: 6 }}>
                          <S.Icon name="Lock" size={13} style={{ marginTop: 1 }} />Today's prices are locked in for this booking, even if rates rise before dispatch.
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <S.Field label="Transport preference">
                  <S.Select value={ck.transport} onChange={(v) => setCk({ transport: v })} placeholder="Select transport"
                    options={["Centuary logistics", "Customer's own transporter", "Customer pickup at mill", "No preference"]} />
                </S.Field>
                <S.Field label="Delivery place (optional)" hint="Leave blank to deliver to your registered address">
                  <S.Input value={ck.deliveryPlace || ""} onChange={(v) => setCk({ deliveryPlace: v })} placeholder="e.g. Godown, 12 Mill Road, Salem" />
                </S.Field>
                {/* Sep 22: the cut is given per fabric on the quantity screen — no order-level cut field here */}
                <S.Field label="Remarks for Centuary (optional)"><S.TextArea value={ck.remarks} onChange={(v) => setCk({ remarks: v })} rows={2} placeholder="e.g. Pack in 2 rolls, deliver after 10am" /></S.Field>
              </div>
            </S.Card>
            <S.Card>
              <S.SectionTitle>Summary</S.SectionTitle>
              <S.TotalsBlock t={t} showSlab />
            </S.Card>
            <div style={{ fontSize: 11, color: T.color.textSoft, display: "flex", gap: 6, lineHeight: 1.5 }}>
              <S.Icon name="Info" size={13} style={{ marginTop: 1 }} />No payment is collected in the app. Pay by bank transfer, UPI or cheque against the invoice.
            </div>
          </React.Fragment>
        )}
      </div>
      {cart.length > 0 && (
        <div style={{ padding: `10px ${T.space.pagePad - 6}px 14px`, borderTop: `1px solid ${T.color.border}`, background: T.color.bgSurface, flexShrink: 0 }}>
          {scheduled && !ck.deliveryDate && <div style={{ fontSize: 11.5, color: T.color.error, marginBottom: 7, textAlign: "center" }}>Choose a scheduled dispatch date to continue</div>}
          <S.Btn size="lg" full icon="Send" disabled={scheduled && !ck.deliveryDate} onClick={() => {
            const id = act.placeOrder({ cartKey: "cart", meta: {
              placedBy: "Customer", payMode: ck.payMode, remarks: ck.remarks, expectedDelivery: ck.expectedDelivery, transport: ck.transport, deliveryPlace: ck.deliveryPlace,
              delivery: { mode: ck.deliveryMode || "Ready Delivery", date: ck.deliveryDate || "" },
              proforma: offer ? { offerId: offer.id, pct: offer.pct, label: offer.label } : null,
            } });
            onPlaced(id);
          }}>{"Place order — " + Z.INR(t.total)}</S.Btn>
        </div>
      )}
    </React.Fragment>
  );
}
function CuPlaced({ id, goOrders, goHome }) {
  const { T } = S.useApp();
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 28, gap: 10, textAlign: "center" }}>
      <div style={{ width: 74, height: 74, borderRadius: 999, background: T.color.successBg, color: T.color.success, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <S.Icon name="CheckCircle2" size={36} />
      </div>
      <div style={{ fontSize: T.type.h1.s, fontWeight: T.type.h1.w }}>Order placed</div>
      <div style={{ fontSize: 13, color: T.color.textMid, lineHeight: 1.55 }}>Your order number is<br /><span style={{ fontSize: 17, fontWeight: 800, color: T.color.primary, fontFamily: "ui-monospace, monospace" }}>{id}</span></div>
      <div style={{ fontSize: 12, color: T.color.textSoft, maxWidth: 260, lineHeight: 1.5 }}>It is now with Centuary for approval. You can edit or cancel until it is approved.</div>
      <div style={{ display: "flex", gap: 9, marginTop: 10 }}>
        <S.Btn variant="outline" onClick={goHome}>Back home</S.Btn>
        <S.Btn icon="FileText" onClick={goOrders}>Track order</S.Btn>
      </div>
    </div>
  );
}

/* ---- Orders ---- */
function CuOrders({ openOrder }) {
  const { T, db } = S.useApp();
  const [stF, setStF] = useState("");
  const orders = myOrders(db).filter((o) => !stF || o.status === stF);
  const states = [...Z.ORDER_FLOW, ...Z.ORDER_BRANCHES];
  return (
    <React.Fragment>
      <S.MobileHeader title="My orders" sub="Track every order to delivery" />
      <div style={{ padding: `10px ${T.space.pagePad - 6}px 0` }}>
        <div style={{ display: "flex", gap: 7, overflowX: "auto", paddingBottom: 8, scrollbarWidth: "none" }}>
          {["", ...states].map((st) => {
            const on = stF === st;
            return (
              <button key={st || "all"} type="button" onClick={() => setStF(st)} style={{
                border: `1px solid ${on ? T.color.primary : T.color.border}`, background: on ? T.color.primary : T.color.bgSurface,
                color: on ? T.color.onPrimary : T.color.textMid, borderRadius: 999, padding: "5px 12px", fontSize: 11.5,
                fontWeight: on ? T.font.wBold : T.font.wMed, whiteSpace: "nowrap", cursor: "pointer", flexShrink: 0, fontFamily: T.font.family,
              }}>{st || "All"}</button>
            );
          })}
        </div>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: `4px ${T.space.pagePad - 6}px ${T.space.pagePad}px` }}>
        {orders.length === 0 ? (
          <S.EmptyState icon="FileText" title="No orders in this status" action={<S.Btn size="sm" variant="outline" onClick={() => setStF("")}>Show all</S.Btn>} />
        ) : (
          <S.Card pad={6}>
            {orders.map((o) => (
              <S.ListRow key={o.id} icon="ShoppingCart" title={Z.orderRef(o)} sub={Z.fmtDate(o.placedAt) + " · " + o.items.length + " item" + (o.items.length > 1 ? "s" : "")}
                onClick={() => openOrder(o.id)}
                right={<div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3 }}>
                  <span style={{ fontSize: 12, fontWeight: T.font.wBold }}>{Z.INR(oVal(db, o))}</span><S.Chip state={o.status} size="sm" /></div>} />
            ))}
          </S.Card>
        )}
      </div>
    </React.Fragment>
  );
}
function CuOrderDetail({ id, onBack, goCart }) {
  const { T, db, act } = S.useApp();
  const { toast, confirm } = S.useOv();
  const o = db.orders.find((x) => x.id === id);
  if (!o) return <React.Fragment><S.MobileHeader back onBack={onBack} title="Order" /><S.EmptyState icon="FileText" title="Order no longer exists" /></React.Fragment>;
  const editable = o.status === "Pending Approval";
  const proforma = o.payMode === "Proforma";
  const t = Z.calcTotals(db, o.items);
  const agent = db.agents.find((a) => a.id === o.agentId);
  return (
    <React.Fragment>
      <S.MobileHeader back onBack={onBack} title={Z.orderRef(o)} sub={Z.fmtDate(o.placedAt) + (o.lr ? " · LR " + o.lr : "")} />
      <div style={{ flex: 1, overflowY: "auto", padding: T.space.pagePad - 6, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", gap: 7, alignItems: "center", flexWrap: "wrap" }}>
          <S.Chip state={o.status} />
          {o.partial && <S.Badge tone="warn">Partially approved</S.Badge>}
          {proforma && <S.Badge tone="ok">Proforma advance</S.Badge>}
        </div>
        {o.status === "Rejected" && (
          <div style={{ background: T.color.errorBg, color: T.color.error, borderRadius: T.radius.input, padding: "9px 12px", fontSize: 12.5, lineHeight: 1.5 }}>
            <b>Rejected by Centuary:</b> {o.rejectReason}
          </div>
        )}
        {o.status === "On Hold" && (
          <div style={{ background: Z.SEM.orangeBg, color: Z.SEM.orange, borderRadius: T.radius.input, padding: "9px 12px", fontSize: 12.5, lineHeight: 1.5 }}>
            <b>On hold:</b> {o.holdReason}
          </div>
        )}
        {editable ? (
          <div style={{ display: "flex", gap: 8 }}>
            <S.Btn size="sm" variant="outline" icon="Pencil" full onClick={() => { act.editOrderToCart(o.id); toast("Order moved to cart for editing"); goCart(); }}>Edit order</S.Btn>
            <S.Btn size="sm" variant="dangerGhost" icon="Ban" full onClick={() => confirm({
              title: "Cancel this order?", danger: true, confirmLabel: "Cancel order",
              body: Z.orderRef(o) + " will be cancelled. This cannot be undone.",
              onYes: () => { act.cancelOrder(o.id); toast("Order cancelled"); },
            })}>Cancel order</S.Btn>
          </div>
        ) : !["Rejected", "Cancelled", "Closed"].includes(o.status) && (
          <div style={{ fontSize: 11.5, color: T.color.textSoft, background: T.color.bgSubtle, border: `1px solid ${T.color.border}`, borderRadius: T.radius.input, padding: "8px 11px", display: "flex", gap: 7, lineHeight: 1.5 }}>
            <S.Icon name="Lock" size={13} style={{ marginTop: 1 }} />Approved orders are locked. For changes, contact your agent {agent ? agent.name : ""} or Centuary admin.
          </div>
        )}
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
                {rej && <div style={{ fontSize: 11, color: T.color.error, background: T.color.errorBg, borderRadius: 7, padding: "4px 8px", marginTop: 5 }}>Line rejected: {it.rejectReason}</div>}
              </div>
            );
          })}
          <div style={{ marginTop: 6 }}><S.TotalsBlock t={proforma && o.proforma ? Z.withProforma(t, o.proforma.pct) : t} showSlab /></div>
        </S.Card>
        {(o.remarks || o.expectedDelivery || o.transport || o.delivery) && (
          <S.Card>
            <S.SectionTitle>Fulfilment details</S.SectionTitle>
            {o.delivery && <S.KV k="Delivery type" v={<span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
              <S.Icon name={o.delivery.mode === "Scheduled Delivery" ? "CalendarClock" : "Zap"} size={13} color={T.color.primary} />{o.delivery.mode}
            </span>} />}
            {o.delivery && o.delivery.date && <S.KV k="Scheduled dispatch" v={Z.fmtDate(o.delivery.date)} />}
            {o.expectedDelivery && <S.KV k="Expected delivery" v={Z.fmtDate(o.expectedDelivery)} />}
            <S.KV k="Cut length" v={o.cutLength ? o.cutLength + " m" : o.items.some((it) => it.cutLen || it.cutPiece) ? "As per line items" : "Not specified"} />
            {o.lr && <S.KV k="LR number" v={o.lr} />}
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

/* ---- Invoices ---- */
function CuInvoices({ onBack }) {
  const { T, db } = S.useApp();
  const { toast } = S.useOv();
  const [sel, setSel] = useState(null);
  const invs = myInvs(db);
  const selInv = sel && invs.find((i) => i.id === sel);
  return (
    <React.Fragment>
      <S.MobileHeader back onBack={onBack} title="Invoices" sub="GST invoices from Centuary" />
      <div style={{ flex: 1, overflowY: "auto", padding: T.space.pagePad - 6 }}>
        {invs.length === 0 ? <S.EmptyState icon="Receipt" title="No invoices yet" body="Invoices appear once orders are billed." /> : (
          <S.Card pad={6}>
            {invs.map((i) => (
              <S.ListRow key={i.id} icon="Receipt" title={i.id} sub={Z.fmtDate(i.date) + " · Order " + i.orderId} onClick={() => setSel(i.id)}
                right={<div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3 }}>
                  <span style={{ fontSize: 12, fontWeight: T.font.wBold }}>{Z.INR(i.total)}</span><S.Chip state={i.payStatus} kind="pay" size="sm" /></div>} />
            ))}
          </S.Card>
        )}
      </div>
      {selInv && (
        <S.Modal title={selInv.id} pos="bottom" onClose={() => setSel(null)}
          footer={<S.Btn variant="outline" icon="Download" onClick={() => toast("Invoice PDF downloaded (demo)")}>Download PDF</S.Btn>}>
          <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
            <div style={{ background: T.color.bgSubtle, border: `1px solid ${T.color.border}`, borderRadius: T.radius.input + 2, padding: 12, fontSize: 11, lineHeight: 1.6, color: T.color.textMid }}>
              <div style={{ fontWeight: T.font.wBold, color: T.color.text, fontSize: 12 }}>{Z.SELLER.name}</div>
              {Z.SELLER.addr}<br />GSTIN: {Z.SELLER.gstin}
            </div>
            <S.TotalsBlock t={selInv} />
            <S.KV k="Paid so far" v={Z.INR(selInv.paid)} />
            <S.KV k="Balance due" v={<b style={{ color: selInv.total - selInv.paid > 0 ? T.color.primary : T.color.success }}>{Z.INR(selInv.total - selInv.paid)}</b>} style={{ borderBottom: "none" }} />
            <div style={{ display: "flex", justifyContent: "center" }}><S.Chip state={selInv.payStatus} kind="pay" /></div>
          </div>
        </S.Modal>
      )}
    </React.Fragment>
  );
}

/* ---- Outstanding ---- */
function CuOutstanding({ onBack }) {
  const { T, db } = S.useApp();
  const invs = myInvs(db);
  const total = invs.reduce((s, i) => s + i.total, 0);
  const paid = invs.reduce((s, i) => s + i.paid, 0);
  const due = total - paid;
  return (
    <React.Fragment>
      <S.MobileHeader back onBack={onBack} title="Outstanding" sub="Balances against your invoices" />
      <div style={{ flex: 1, overflowY: "auto", padding: T.space.pagePad - 6, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <S.KPI icon="Receipt" label="Total billed" value={Z.INR(total)} tint={1} />
          <S.KPI icon="Banknote" label="Paid amount" value={Z.INR(paid)} tint={2} />
        </div>
        <S.Card style={{ borderColor: T.color.primarySoftBorder, background: T.key === "modern" ? T.color.bgSubtle : T.color.primarySoft }}>
          <div style={{ fontSize: T.type.caption.s, fontWeight: T.type.caption.w, color: T.color.textMid }}>Outstanding amount</div>
          <div style={{ fontSize: T.type.kpi.s + 4, fontWeight: T.type.kpi.w, color: T.color.primary, fontVariantNumeric: "tabular-nums", marginTop: 2 }}>{Z.INR(due)}</div>
        </S.Card>
        <S.Card pad={6}>
          <div style={{ padding: "8px 10px 2px" }}><S.SectionTitle style={{ margin: 0 }}>Invoice-wise status</S.SectionTitle></div>
          {invs.map((i) => (
            <S.ListRow key={i.id} icon="Receipt" title={i.id} sub={"Balance " + Z.INR(Math.max(0, i.total - i.paid))}
              right={<div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                <S.Chip state={i.payStatus} kind="pay" size="sm" />
                {db.settings.remindersOn && <S.ReminderPill rem={Z.reminderFor(db, i)} size="sm" />}
              </div>} />
          ))}
        </S.Card>
        <S.Card>
          <S.SectionTitle>How to pay</S.SectionTitle>
          <div style={{ fontSize: 12, color: T.color.textMid, lineHeight: 1.6, marginBottom: 8 }}>
            Payments are settled outside the app and verified by Centuary accounts. Accepted methods:
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {Z.PAY_METHODS.map((m) => <S.Badge key={m} tone="mute" style={{ fontSize: 11.5, padding: "5px 11px" }}>{m}</S.Badge>)}
          </div>
          <div style={{ fontSize: 11, color: T.color.textSoft, marginTop: 10, lineHeight: 1.5 }}>Quote your invoice number in the payment reference. Your agent can help with bank details.</div>
        </S.Card>
      </div>
    </React.Fragment>
  );
}

/* ---- Sample & pricelist requests: a swatch or the rate card before committing to a bulk order ---- */
function CuSamples({ onBack }) {
  const { T, db, act } = S.useApp();
  const { toast } = S.useOv();
  const me = db.customers.find((x) => x.id === Z.CREDS.customer.id);
  const mine = db.samples.filter((s2) => s2.customerId === me.id);
  const myPl = (db.pricelists || []).filter((s2) => s2.customerId === me.id);
  const [form, setForm] = useState(null);
  const [plForm, setPlForm] = useState(null);
  const catName = (id) => { const c = db.categories.find((x) => x.id === id); return c ? c.name : id; };
  return (
    <React.Fragment>
      <S.MobileHeader back onBack={onBack} title="Samples & pricelist" sub={mine.length + " sample" + (mine.length === 1 ? "" : "s") + " · " + myPl.length + " pricelist request" + (myPl.length === 1 ? "" : "s")} />
      <div style={{ flex: 1, overflowY: "auto", padding: T.space.pagePad - 6, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <S.Btn full icon="FlaskConical" onClick={() => setForm({ productIds: [], notes: "" })}>Request a sample</S.Btn>
          {/* Sep 22: the rate card can be asked for right beside the swatch */}
          <S.Btn full variant="secondary" icon="FileSpreadsheet" onClick={() => setPlForm({ categoryIds: [], notes: "" })}>Request pricelist</S.Btn>
        </div>
        <div>
          <S.SectionTitle>Sample requests</S.SectionTitle>
          {mine.length === 0 ? (
            <S.EmptyState icon="FlaskConical" title="No sample requests yet" body="Ask Centuary for a swatch of any fabric before placing a bulk order." />
          ) : (
            <S.Card pad={6}>
              {mine.map((s2) => {
                const ids = s2.productIds && s2.productIds.length ? s2.productIds : [s2.productId];
                const p = db.products.find((x) => x.id === ids[0]);
                return (
                  <S.ListRow key={s2.id} icon="FlaskConical" title={(p ? p.name : ids[0]) + (ids.length > 1 ? " +" + (ids.length - 1) + " more" : "")}
                    sub={s2.id + " · " + Z.fmtDate(s2.at)}
                    right={<S.SampleChip state={s2.status} size="sm" />} />
                );
              })}
            </S.Card>
          )}
        </div>
        <div>
          <S.SectionTitle>Pricelist requests</S.SectionTitle>
          {myPl.length === 0 ? (
            <S.EmptyState icon="FileSpreadsheet" title="No pricelist requests yet" body="Ask for the current rate card — for all fabrics or just the categories you buy." />
          ) : (
            <S.Card pad={6}>
              {myPl.map((s2) => (
                <S.ListRow key={s2.id} icon="FileSpreadsheet" title={s2.categoryIds && s2.categoryIds.length ? s2.categoryIds.map(catName).join(", ") : "All categories"}
                  sub={s2.id + " · " + Z.fmtDate(s2.at)}
                  right={<S.SampleChip state={s2.status} kind="pricelist" size="sm" />} />
              ))}
            </S.Card>
          )}
        </div>
        <div style={{ fontSize: 11, color: T.color.textSoft, display: "flex", gap: 6, lineHeight: 1.5 }}>
          <S.Icon name="Info" size={13} style={{ marginTop: 1 }} />Samples are dispatched free of cost. Your agent is notified of every request.
        </div>
      </div>
      {plForm && (
        <S.Modal title="Request pricelist" icon="FileSpreadsheet" pos="bottom" onClose={() => setPlForm(null)}
          footer={<React.Fragment><S.Btn variant="ghost" onClick={() => setPlForm(null)}>Cancel</S.Btn>
            <S.Btn icon="Send" onClick={() => {
              const id = act.addPricelist({ ...plForm, customerId: me.id, agentId: me.agentId, forSelf: false, raisedBy: me.business });
              setPlForm(null); toast("Pricelist request " + id + " sent");
            }}>Send request</S.Btn></React.Fragment>}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <S.Field label="Categories" hint="Leave empty for the full rate card">
              <S.MultiSelect value={plForm.categoryIds} placeholder="All categories" label="Category"
                onChange={(v) => setPlForm({ ...plForm, categoryIds: v })}
                options={db.categories.map((c) => ({ value: c.id, label: c.name }))} />
            </S.Field>
            <S.Field label="Notes"><S.TextArea value={plForm.notes} onChange={(v) => setPlForm({ ...plForm, notes: v })} rows={2} placeholder="e.g. Need rates for the festive season order" /></S.Field>
          </div>
        </S.Modal>
      )}
      {form && (
        <S.Modal title="Request a sample" icon="FlaskConical" pos="bottom" onClose={() => setForm(null)}
          footer={<React.Fragment><S.Btn variant="ghost" onClick={() => setForm(null)}>Cancel</S.Btn>
            <S.Btn icon="Send" disabled={!form.productIds.length}
              onClick={() => {
                const id = act.addSample({ ...form, customerId: me.id, agentId: me.agentId, productId: form.productIds[0], raisedBy: me.business });
                setForm(null); toast("Sample request " + id + " sent");
              }}>Send request</S.Btn></React.Fragment>}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <S.Field label="Fabrics" required hint="Pick as many qualities as you need — search by name">
              <S.MultiSelect value={form.productIds} placeholder="Choose fabrics" label="Fabric"
                onChange={(v) => setForm({ ...form, productIds: v })}
                options={db.products.filter((p) => p.active).map((p) => ({ value: p.id, label: p.name }))} />
            </S.Field>
            <S.Field label="Notes"><S.TextArea value={form.notes} onChange={(v) => setForm({ ...form, notes: v })} rows={2} placeholder="Anything the mill should know" /></S.Field>
          </div>
        </S.Modal>
      )}
    </React.Fragment>
  );
}

/* ---- Account & Alerts ---- */
function CuAccount({ onLogout, setView }) {
  const { T, db } = S.useApp();
  const { toast } = S.useOv();
  const c = me(db);
  const agent = db.agents.find((a) => a.id === c.agentId);
  return (
    <React.Fragment>
      <S.MobileHeader title="Account" sub={c.business} />
      <div style={{ flex: 1, overflowY: "auto", padding: T.space.pagePad - 6, display: "flex", flexDirection: "column", gap: 12 }}>
        <S.Card>
          <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 8 }}>
            <S.Ava name={c.business} size={46} />
            <div>
              <div style={{ fontSize: 15, fontWeight: T.font.wBold }}>{c.business}</div>
              <div style={{ fontSize: 11.5, color: T.color.textSoft }}>{c.loginId} · Member since {Z.fmtDate(c.created)}</div>
            </div>
          </div>
          <S.KV k="Contact" v={c.contact} />
          <S.KV k="Mobile" v={c.mobile} />
          <S.KV k="Email" v={c.email} />
          <S.KV k="GST no." v={c.gstNo} />
          <S.KV k="Address" v={c.address} style={{ borderBottom: "none" }} />
          <div style={{ fontSize: 10.5, color: T.color.textFaint, marginTop: 6 }}>Profile details are managed by your agent.</div>
        </S.Card>
        <S.Card>
          <S.SectionTitle>Your sales agent</S.SectionTitle>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <S.Ava name={agent.name} size={42} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13.5, fontWeight: T.font.wBold }}>{agent.name}</div>
              <div style={{ fontSize: 11.5, color: T.color.textSoft }}>{agent.territory} territory · {agent.mobile}</div>
            </div>
            <S.Btn size="sm" icon="Phone" onClick={() => toast("Calling " + agent.name + " (demo)")}>Call</S.Btn>
          </div>
        </S.Card>
        <S.Card pad={6}>
          <S.ListRow icon="FlaskConical" title="Samples & pricelist" sub="Ask for a swatch or the rate card" onClick={() => setView("samples")} right={<S.Icon name="ChevronRight" size={15} color={T.color.textFaint} />} />
          <S.ListRow icon="Receipt" title="Invoices" sub="GST invoices & downloads" onClick={() => setView("invoices")} right={<S.Icon name="ChevronRight" size={15} color={T.color.textFaint} />} />
          <S.ListRow icon="IndianRupee" title="Outstanding" sub="Balances & payment status" onClick={() => setView("outstanding")} right={<S.Icon name="ChevronRight" size={15} color={T.color.textFaint} />} />
          <S.ListRow icon="BellRing" title="Alerts" sub="Product & order notifications" onClick={() => setView("alerts")} right={<S.Icon name="ChevronRight" size={15} color={T.color.textFaint} />} style={{ borderBottom: "none" }} />
        </S.Card>
        <S.Btn variant="dangerGhost" icon="LogOut" onClick={onLogout}>Sign out</S.Btn>
      </div>
    </React.Fragment>
  );
}
function CuAlerts({ onBack }) {
  const { T, db } = S.useApp();
  const feed = db.notifications.filter((n) => n.audience === "All Customers" || n.audience.startsWith("Segment"));
  const typeIcon = { "New Product": "Package", "Offer": "BadgePercent", "Price Update": "IndianRupee", "Order Update": "ShoppingCart", "Invoice": "Receipt", "Outstanding Reminder": "AlertTriangle" };
  const orderAlerts = myOrders(db).slice(0, 3);
  return (
    <React.Fragment>
      <S.MobileHeader back onBack={onBack} title="Alerts" sub="Order updates & announcements" />
      <div style={{ flex: 1, overflowY: "auto", padding: T.space.pagePad - 6, display: "flex", flexDirection: "column", gap: 12 }}>
        <S.Card pad={6}>
          <div style={{ padding: "8px 10px 2px" }}><S.SectionTitle style={{ margin: 0 }}>Your orders</S.SectionTitle></div>
          {orderAlerts.map((o) => (
            <S.ListRow key={o.id} icon="ShoppingCart" title={Z.orderRef(o) + " is " + o.status.toLowerCase()} sub={Z.fmtDT(o.timeline[o.timeline.length - 1].at)}
              right={<S.Chip state={o.status} size="sm" />} />
          ))}
        </S.Card>
        <S.Card pad={6}>
          <div style={{ padding: "8px 10px 2px" }}><S.SectionTitle style={{ margin: 0 }}>From Centuary</S.SectionTitle></div>
          {feed.length === 0 ? <S.EmptyState icon="BellRing" title="Nothing yet" /> :
            feed.map((n) => (
              <S.ListRow key={n.id} icon={typeIcon[n.type] || "BellRing"} title={n.title} sub={n.body}
                right={<span style={{ fontSize: 10.5, color: T.color.textSoft }}>{Z.fmtDate(n.at)}</span>} />
            ))}
        </S.Card>
      </div>
    </React.Fragment>
  );
}

window.CustomerUI = { CustomerPortal };
function CustomerReady() { return null; }
module.exports = { CustomerReady };

/* Centuary Admin Web Portal */
const S = new Proxy({}, { get: (t, k) => window.CS[k] });
const Z = new Proxy({}, { get: (t, k) => window.CENTUARY[k] });
const { useState, useMemo, useEffect, useRef } = React;
// Only Tally-sourced invoices are receivables; app-generated office copies are excluded everywhere
const isTallyInv = (i) => (i.source || "tally") === "tally";
const outstandingOf = (db, cid) => db.invoices.filter((i) => isTallyInv(i) && i.customerId === cid).reduce((s, i) => s + Math.max(0, i.total - i.paid), 0);
const totalOutstanding = (db) => db.customers.reduce((s, c) => s + outstandingOf(db, c.id), 0);
const orderValue = (db, o) => Z.calcTotals(db, o.items).total;
const INRc = (v) => (v >= 1e7 ? "₹" + (v / 1e7).toFixed(2) + " Cr" : v >= 1e5 ? "₹" + (v / 1e5).toFixed(1) + " L" : Z.INR(v));
const custName = (db, id) => { const c = db.customers.find((x) => x.id === id); return c ? c.business : id; };
const agentName = (db, id) => { const a = db.agents.find((x) => x.id === id); return a ? a.name : id; };
const prodName = (db, id) => { const p = db.products.find((x) => x.id === id); return p ? p.name : id; };
const cryptoRand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const genPass = (pre) => pre + "@" + Math.floor(1000 + cryptoRand() * 9000);

const NAV = [
  { key: "dashboard", label: "Dashboard", icon: "LayoutDashboard" },
  { key: "products", label: "Products", icon: "Package" },
  { key: "categories", label: "Categories", icon: "FolderTree" },
  { key: "agents", label: "Agents", icon: "UserCog" },
  { key: "customers", label: "Customers", icon: "Users" },
  { key: "requests", label: "Order requests", icon: "Inbox" },
  { key: "orders", label: "Orders", icon: "ClipboardList" },
  { key: "packing", label: "Packing slips", icon: "PackageOpen" },
  { key: "invoices", label: "Invoices", icon: "ReceiptIndianRupee" },
  { key: "payments", label: "Payments", icon: "Wallet" },
  { key: "samples", label: "Sample requests", icon: "FlaskConical" },
  { key: "pricelists", label: "Pricelist requests", icon: "FileSpreadsheet" },
  { key: "offers", label: "Offers & reminders", icon: "BadgePercent" },
  { key: "notifications", label: "Notifications", icon: "BellRing" },
  { key: "reports", label: "Reports", icon: "ChartColumnIncreasing" },
  { key: "audit", label: "Audit logs", icon: "ScrollText" },
  { key: "tally", label: "Tally Integration", icon: "RefreshCcwDot" },
];
/* Sep 22: the menu is grouped into collapsible sections; a section with a single allowed item renders flat */
const NAV_GROUPS = [
  { key: "dashboard", label: "Dashboard", icon: "LayoutDashboard", items: ["dashboard"] },
  { key: "catalog", label: "Catalog", icon: "Package", items: ["products", "categories"] },
  { key: "parties", label: "Parties", icon: "Users", items: ["agents", "customers"] },
  { key: "sales", label: "Sales", icon: "ClipboardList", items: ["requests", "orders", "packing", "samples", "pricelists"] },
  { key: "finance", label: "Finance", icon: "Wallet", items: ["invoices", "payments", "offers"] },
  { key: "comms", label: "Communication", icon: "BellRing", items: ["notifications"] },
  { key: "system", label: "Insights & system", icon: "ChartColumnIncreasing", items: ["reports", "audit", "tally"] },
];

/* Own component so its interval hook never sits behind AdminPortal's auth early-return */
function HeaderClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  return <React.Fragment>{now.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</React.Fragment>;
}

function AdminPortal() {
  const { T, db, act, role, setRole } = S.useApp();
  const vp = S.useVp();
  const [authed, setAuthed] = useState(false);
  const [nav, setNav] = useState("dashboard");
  const [navOpen, setNavOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState({});
  const ov = S.useOverlays(false);
  const R = Z.ROLES[role] || Z.ROLES.admin;
  // route protection: a role that loses access to the open screen falls back to its first allowed one
  useEffect(() => { if (!R.nav.includes(nav)) setNav(R.nav[0]); }, [role]);
  useEffect(() => { if (!vp.isNarrow) setNavOpen(false); }, [vp.isNarrow]);
  // the section holding the open screen always unfolds, even when navigation came from a dashboard card
  useEffect(() => { const g = NAV_GROUPS.find((x) => x.items.includes(nav)); if (g) setOpenGroups((s2) => ({ ...s2, [g.key]: true })); }, [nav]);
  if (!authed) {
    return (
      <div style={{ height: "100%", position: "relative", display: "flex", flexDirection: "column", fontFamily: T.font.family }} data-screen-label="Admin login">
        <AdminLogin onLogin={() => setAuthed(true)} role={role} setRole={setRole} />
      </div>
    );
  }
  const allowed = NAV.filter((n) => R.nav.includes(n.key));
  const reqCount = db.orders.filter((o) => o.status === "Pending Approval").length;
  const sampleCount = db.samples.filter((s2) => s2.status === "Requested").length;
  const plCount = (db.pricelists || []).filter((s2) => s2.status === "Requested").length;
  const badges = { requests: reqCount, samples: sampleCount, pricelists: plCount };
  const current = allowed.find((n) => n.key === nav) || allowed[0];
  const navLabel = current.label;
  const render = () => {
    if (!R.nav.includes(current.key)) return <S.EmptyState icon="Lock" title="No access" body={`The ${R.label} role cannot open this module.`} />;
    switch (current.key) {
      case "dashboard": return <AdmDashboard goNav={(k) => setNav(k)} />;
      case "products": return <AdmProducts />;
      case "categories": return <AdmCategories />;
      case "agents": return <AdmAgents />;
      case "customers": return <AdmCustomers />;
      case "requests": return <AdmRequests />;
      case "orders": return <AdmOrders />;
      case "packing": return <AdmPacking />;
      case "samples": return <AdmSamples />;
      case "pricelists": return <AdmPricelists />;
      case "invoices": return <AdmInvoices />;
      case "payments": return <AdmPayments />;
      case "offers": return <AdmOffers />;
      case "notifications": return <AdmNotifications />;
      case "reports": return <AdmReports />;
      case "audit": return <AdmAudit />;
      case "tally": return <AdmTally />;
      default: return null;
    }
  };
  return (
    <S.OvCtx.Provider value={{ toast: ov.toast, confirm: ov.confirm }}>
      <div style={{ height: "100%", display: "flex", background: T.color.bgApp, position: "relative", overflow: "hidden", fontFamily: T.font.family, color: T.color.text }} data-screen-label={"Admin – " + navLabel}>
        {vp.isNarrow && navOpen && (
          <div onClick={() => setNavOpen(false)} style={{ position: "absolute", inset: 0, background: "rgba(27,25,23,0.45)", zIndex: 45 }} />
        )}
        <aside style={{
          width: 232, background: T.color.sideBg, borderRight: `1px solid ${T.color.border}`, display: "flex", flexDirection: "column", flexShrink: 0,
          ...(vp.isNarrow ? {
            position: "absolute", top: 0, bottom: 0, left: 0, zIndex: 46, boxShadow: navOpen ? T.shadow.modal : "none",
            transform: navOpen ? "translateX(0)" : "translateX(-104%)", transition: "transform 0.22s cubic-bezier(.3,.7,.3,1)",
          } : {}),
        }}>
          <div style={{ padding: vp.isShort ? "10px 14px 8px" : "16px 16px 12px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexShrink: 0 }}>
            {/* Real Centuary logo asset via the shared <CentuaryLogo /> component */}
            <S.CentuaryLogo size={vp.isShort ? 30 : 38} />
            {vp.isNarrow && <S.IconBtn name="X" title="Close menu" onClick={() => setNavOpen(false)} />}
          </div>
          {/* Short laptop screens: the woven motif and the greeting line give their height to the menu */}
          {!vp.isShort && <S.Woven style={{ margin: "0 16px 10px" }} />}
          <S.SidebarProfile name={R.name} roleLabel={R.label} onSignOut={() => setAuthed(false)} compact={vp.isShort} />
          <nav style={{ flex: 1, overflowY: "auto", padding: "2px 10px 6px", display: "flex", flexDirection: "column", gap: vp.isShort ? 1 : 2 }}>
            {(() => {
              const padY = vp.isTouch ? 13 : vp.isVeryShort ? 6 : vp.isShort ? 7 : 9;
              const badgeEl = (n, on) => n > 0 && (
                <span style={{
                  minWidth: 19, height: 18, borderRadius: 999, padding: "0 5px", fontSize: 10.5, fontWeight: 800,
                  background: on ? "rgba(255,255,255,0.22)" : T.color.primary, color: on ? T.color.navActiveText : "#fff",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>{n}</span>
              );
              const navBtn = (n, child) => {
                const on = current.key === n.key;
                return (
                  <button key={n.key} type="button" onClick={() => { setNav(n.key); if (vp.isNarrow) setNavOpen(false); }} style={{
                    display: "flex", alignItems: "center", gap: 10, padding: child ? `${Math.max(5, padY - 2)}px 10px` : `${padY}px 12px`, minHeight: vp.isTouch ? 46 : 0, border: "none", cursor: "pointer",
                    background: on ? T.color.navActiveBg : "transparent", color: on ? T.color.navActiveText : T.color.sideText,
                    borderRadius: T.radius.button === 999 ? 999 : T.radius.button, fontSize: child ? (vp.isShort ? 12 : 12.5) : (vp.isShort ? 12.3 : 12.8), fontWeight: on ? T.font.wBold : T.font.wMed,
                    fontFamily: T.font.family, textAlign: "left", transition: "background 0.15s, color 0.15s", width: "100%",
                  }}>
                    {!child && <S.Icon name={n.icon} size={vp.isShort ? 15 : 16} sw={on ? 2.3 : 2} />}
                    <span style={{ flex: 1 }}>{n.label}</span>
                    {badgeEl(badges[n.key] || 0, on)}
                  </button>
                );
              };
              return NAV_GROUPS.map((g) => {
                const items = allowed.filter((n) => g.items.includes(n.key));
                if (!items.length) return null;
                if (items.length === 1) return navBtn(items[0], false);
                const grpOn = items.some((n) => n.key === current.key);
                const open = openGroups[g.key] !== undefined ? openGroups[g.key] : grpOn;
                const grpBadge = items.reduce((s2, n) => s2 + (badges[n.key] || 0), 0);
                return (
                  <div key={g.key} style={{ display: "flex", flexDirection: "column", gap: 1 }}>
                    <button type="button" onClick={() => setOpenGroups({ ...openGroups, [g.key]: !open })} style={{
                      display: "flex", alignItems: "center", gap: 10, padding: `${padY}px 12px`, minHeight: vp.isTouch ? 46 : 0, border: "none", cursor: "pointer",
                      background: "transparent", color: grpOn && !open ? T.color.navActiveText : T.color.sideText,
                      borderRadius: T.radius.button === 999 ? 999 : T.radius.button, fontSize: vp.isShort ? 12.3 : 12.8, fontWeight: T.font.wSemi,
                      fontFamily: T.font.family, textAlign: "left", width: "100%",
                    }}>
                      <S.Icon name={g.icon} size={vp.isShort ? 15 : 16} sw={grpOn ? 2.3 : 2} />
                      <span style={{ flex: 1 }}>{g.label}</span>
                      {!open && badgeEl(grpBadge, false)}
                      <S.Icon name="ChevronDown" size={14} color={T.color.textFaint} style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 0.15s" }} />
                    </button>
                    {open && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 1, marginLeft: 19, paddingLeft: 8, borderLeft: `1px solid ${T.color.borderStrong}`, marginBottom: 3 }}>
                        {items.map((n) => navBtn(n, true))}
                      </div>
                    )}
                  </div>
                );
              });
            })()}
          </nav>
          <div style={{ padding: vp.isShort ? "8px 10px" : 12, borderTop: `1px solid ${T.color.border}`, flexShrink: 0 }}>
            <div style={{ fontSize: 10, fontWeight: T.font.wBold, color: T.color.textFaint, letterSpacing: "0.08em", marginBottom: 6 }}>SIGNED IN AS</div>
            <S.Select value={role} onChange={setRole} options={Object.keys(Z.ROLES).map((k) => ({ value: k, label: Z.ROLES[k].label }))} style={vp.isTouch ? { fontSize: 13 } : { height: vp.isShort ? 30 : 32, fontSize: 12 }} />
            {!vp.isShort && <div style={{ fontSize: 10.5, color: T.color.textSoft, marginTop: 6, lineHeight: 1.45 }}>{R.desc}</div>}
          </div>
        </aside>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
          <header style={{
            background: T.color.headerBg, color: T.color.headerText, borderBottom: `1px solid ${T.color.headerBorder}`,
            boxShadow: T.shadow.header, padding: vp.isPhone ? "0 12px" : "0 24px", minHeight: 56,
            display: "flex", alignItems: "center", gap: vp.isPhone ? 9 : 14, flexShrink: 0, zIndex: 10,
          }}>
            {vp.isNarrow && (
              <button type="button" onClick={() => setNavOpen(true)} title="Open menu" style={{
                border: "none", background: "transparent", color: "inherit", cursor: "pointer",
                width: 44, height: 44, margin: "0 -8px 0 -8px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
              }}><S.Icon name="Menu" size={21} /></button>
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: T.type.h2.s, fontWeight: T.type.h2.w, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{navLabel}</div>
              <div style={{ fontSize: 11, color: T.misc.headerStyle === "solid" ? T.color.headerSub : T.color.textSoft, fontWeight: T.font.wMed, marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {vp.isPhone
                  ? <React.Fragment>{R.name.split(" ")[0]} · <HeaderClock /></React.Fragment>
                  : <React.Fragment>{S.greeting()}, {R.name.split(" ")[0]} · {Z.todayLine()} · <HeaderClock /></React.Fragment>}
              </div>
            </div>
            {!vp.isNarrow && <span style={{ fontSize: 11.5, color: T.misc.headerStyle === "solid" ? T.color.headerSub : T.color.textSoft, fontWeight: T.font.wMed }}>Centuary B2B Ordering Platform</span>}
          </header>
          <main style={{ flex: 1, overflowY: "auto", padding: vp.isPhone ? 12 : T.space.pagePad, minWidth: 0 }}>
            {render()}
          </main>
        </div>
        {ov.host}
      </div>
    </S.OvCtx.Provider>
  );
}

/* role picker sits on the login screen so the demo can enter as any admin persona */
function AdminLogin({ onLogin, role, setRole }) {
  const { T } = S.useApp();
  const R = Z.ROLES[role] || Z.ROLES.admin;
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
      <S.LoginShell portal="Centuary Admin Portal" sub="Orders, catalog, payments and reports" userLabel="Email"
        defUser={R.user} defPass={Z.CREDS.admin.pass} onLogin={onLogin}
        extra={
          <S.Field label="Sign in as" hint={R.desc}>
            <S.Select value={role} onChange={setRole} options={Object.keys(Z.ROLES).map((k) => ({ value: k, label: Z.ROLES[k].label }))} />
          </S.Field>
        } />
    </div>
  );
}

/* ================= DASHBOARD ================= */
const R_LABEL = { sales: "Salesperson view", packing: "Package management view", finance: "Finance view" };
function AdmDashboard({ goNav }) {
  const { T, db, role } = S.useApp();
  const vp = S.useVp();
  const booting = S.useBoot(600);
  const pending = db.orders.filter((o) => o.status === "Pending Approval").length;
  // Outstanding orders = approved but not yet delivered/closed (Aug 28: two new dashboard cards)
  const outOrders = db.orders.filter((o) => ["Approved", "Packed", "Proforma Invoice", "Payment Confirmed", "Invoice Generated"].includes(o.status));
  const outOrderValue = outOrders.reduce((s, o) => s + orderValue(db, o), 0);
  const dispatched = db.orders.filter((o) => ["Dispatched", "Closed"].includes(o.status)).length;
  const activeCust = db.customers.filter((c) => c.status === "active").length;
  const activeAg = db.agents.filter((a) => a.status === "active").length;
  const out = totalOutstanding(db);
  const debtors = db.customers.map((c) => ({ c, v: outstandingOf(db, c.id) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  /* Sep 12 permissions: Salesperson and Package Management lose the two sales metrics
     (Sales YTD, Revenue collected); Salesperson also loses the revenue trend and top-agent
     boards. Both keep pending approvals, packing, outstanding, dispatch and party counts. */
  const seesSales = role !== "sales" && role !== "packing";
  const seesAgents = role !== "sales";
  if (booting) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap + 4 }}>
        <S.SkeletonGrid n={6} lines={2} />
        <div style={{ display: "grid", gridTemplateColumns: S.gridCols(vp, "minmax(0,1.7fr) minmax(0,1fr)"), gap: T.space.gap }}>
          <S.SkeletonCard lines={7} h={296} /><S.SkeletonCard lines={7} h={296} />
        </div>
        <S.SkeletonGrid n={3} cols="repeat(auto-fit, minmax(260px, 1fr))" lines={5} />
      </div>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap + 4 }}>
      <S.Reveal style={{ display: "grid", gridTemplateColumns: vp.isPhone ? "1fr 1fr" : "repeat(auto-fit, minmax(170px, 1fr))", gap: T.space.gap }}>
        {seesSales && <S.KPI icon="TrendingUp" label="Sales — YTD" value={INRc(Z.STATS.totalSalesFY)} sub={"MTD " + INRc(Z.STATS.revenueTrend[Z.STATS.revenueTrend.length - 1].v)} tint={0} onClick={() => goNav("reports")} />}
        {seesSales && <S.KPI icon="IndianRupee" label="Revenue collected" value={INRc(Z.STATS.revenueFY)} sub="Verified receipts" tint={2} onClick={() => goNav("payments")} />}
        <S.KPI icon="Clock4" label="Pending approval" value={pending} sub="Awaiting your approval" tint={3} onClick={() => goNav("requests")} />
        <S.KPI icon="PackageOpen" label="Awaiting packing" value={db.orders.filter((o) => o.status === "Approved").length} sub="Approved, slip not raised" tint={1} onClick={() => goNav("packing")} />
        <S.KPI icon="Truck" label="Outstanding orders" value={outOrders.length} sub={INRc(outOrderValue) + " in the pipeline"} tint={5} onClick={() => goNav("orders")} />
        <S.KPI icon="Wallet" label="Outstanding payments" value={INRc(out)} sub={debtors.length + " parties to collect from"} tint={0} onClick={() => goNav("payments")} />
        <S.KPI icon="Truck" label="Dispatched orders" value={dispatched} sub="LR entered in Tally" tint={5} onClick={() => goNav("orders")} />
        <S.KPI icon="Users" label="Active customers" value={activeCust} sub={db.customers.length + " total"} tint={1} onClick={() => goNav("customers")} />
        {seesAgents && <S.KPI icon="UserCog" label="Active agents" value={activeAg} sub={db.agents.length + " territories"} tint={4} onClick={() => goNav("agents")} />}
      </S.Reveal>
      {seesSales ? (
        <S.Reveal delay={70} style={{ display: "grid", gridTemplateColumns: S.gridCols(vp, "minmax(0,1.7fr) minmax(0,1fr)"), gap: T.space.gap }}>
          <S.Card>
            <S.SectionTitle>Monthly revenue trend</S.SectionTitle>
            <S.TrendLine data={Z.STATS.revenueTrend} h={230} area />
          </S.Card>
          <S.Card>
            <S.SectionTitle>Outstanding summary</S.SectionTitle>
            <div style={{ fontSize: T.type.kpi.s + 4, fontWeight: T.type.kpi.w, color: T.color.primary, fontVariantNumeric: "tabular-nums" }}>{Z.INR(out)}</div>
            <div style={{ fontSize: 11.5, color: T.color.textSoft, marginBottom: 10 }}>Receivable across {debtors.length} customers</div>
            {debtors.slice(0, 4).map(({ c, v }) => (
              <S.ListRow key={c.id} iconEl={<S.Ava name={c.business} />} title={c.business} sub={agentName(db, c.agentId) + " · " + c.city} onClick={() => goNav("payments")}
                right={<span style={{ fontSize: 12.5, fontWeight: T.font.wBold, fontVariantNumeric: "tabular-nums" }}>{Z.INR(v)}</span>} />
            ))}
          </S.Card>
        </S.Reveal>
      ) : (
        <S.Reveal delay={70}>
          <S.Card>
            <S.SectionTitle right={<S.Badge tone="mute">{R_LABEL[role] || "Restricted"}</S.Badge>}>Outstanding to collect</S.SectionTitle>
            <div style={{ fontSize: T.type.kpi.s + 4, fontWeight: T.type.kpi.w, color: T.color.primary, fontVariantNumeric: "tabular-nums" }}>{Z.INR(out)}</div>
            <div style={{ fontSize: 11.5, color: T.color.textSoft, marginBottom: 10 }}>Receivable across {debtors.length} parties</div>
            {debtors.slice(0, 5).map(({ c, v }) => (
              <S.ListRow key={c.id} iconEl={<S.Ava name={c.business} />} title={c.business} sub={c.city}
                right={<span style={{ fontSize: 12.5, fontWeight: T.font.wBold, fontVariantNumeric: "tabular-nums" }}>{Z.INR(v)}</span>} />
            ))}
          </S.Card>
        </S.Reveal>
      )}
      <S.Reveal delay={140} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: T.space.gap }}>
        <S.Card>
          <S.SectionTitle>Top products</S.SectionTitle>
          {Z.STATS.topProducts.map((tp, i) => {
            const p = db.products.find((x) => x.id === tp.id);
            return <S.ListRow key={tp.id} icon="Package" title={p.name} sub={p.shortNo} onClick={() => goNav("products")} right={<S.Badge tone={i === 0 ? "brand" : "mute"}>{tp.units}</S.Badge>} />;
          })}
        </S.Card>
        <S.Card>
          <S.SectionTitle>Top customers</S.SectionTitle>
          {Z.STATS.topCustomers.map((cid) => {
            const c = db.customers.find((x) => x.id === cid);
            return <S.ListRow key={cid} iconEl={<S.Ava name={c.business} />} title={c.business} sub={c.city} onClick={() => goNav("customers")} right={seesSales ? <S.Spark data={Z.STATS.customerTrend(cid)} /> : <S.Icon name="ChevronRight" size={15} color={T.color.textFaint} />} />;
          })}
        </S.Card>
        {seesAgents && (
          <S.Card>
            <S.SectionTitle>Top agents</S.SectionTitle>
            {Z.STATS.topAgents.map((aid) => {
              const a = db.agents.find((x) => x.id === aid);
              const st = Z.STATS.agentStats[aid];
              return <S.ListRow key={aid} iconEl={<S.Ava name={a.name} />} title={a.name} sub={a.territory} onClick={() => goNav("agents")} right={<span style={{ fontSize: 12.5, fontWeight: T.font.wBold }}>{INRc(st.sales)}</span>} />;
            })}
          </S.Card>
        )}
      </S.Reveal>
    </div>
  );
}

/* ================= PRODUCTS ================= */
function emptyProduct() {
  return { id: "", name: "", shortNo: "", cat: "CAT1", sortNo: "", tallyCat: "", tallyItem: "", wth: 2.0, units: "Meters", price: 100, gst: 5, batchOn: false, batch: "", benchmark: 800, stock: "in", active: true, variants: { colors: [], sizes: [], gsm: [] }, desc: "" };
}
function AdmProducts() {
  const { T, db, act, role } = S.useApp();
  const { toast, confirm } = S.useOv();
  const canEdit = (Z.ROLES[role] || Z.ROLES.admin).can.manageMasters;
  const [q, setQ] = useState(""); const [cat, setCat] = useState(""); const [stock, setStock] = useState(""); const [actF, setActF] = useState("");
  const [edit, setEdit] = useState(null);
  const stockChip = { in: ["In stock", "ok"], low: ["Low stock", "warn"], out: ["Out of stock", "err"] };
  const rows = db.products.filter((p) =>
    (!q || (p.name + p.shortNo).toLowerCase().includes(q.toLowerCase())) && (!cat || p.cat === cat) &&
    (!stock || p.stock === stock) && (!actF || (actF === "active" ? p.active : !p.active))
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
      <div style={{ display: "flex", gap: 9, flexWrap: "wrap", alignItems: "center" }}>
        <S.SearchBar value={q} onChange={setQ} placeholder="Search name or short no." style={{ width: 250 }} />
        <S.Select value={cat} onChange={setCat} placeholder="All categories" options={db.categories.map((c) => ({ value: c.id, label: c.name }))} style={{ width: 180 }} />
        <S.Select value={stock} onChange={setStock} placeholder="Any stock status" options={[{ value: "in", label: "In stock" }, { value: "low", label: "Low stock" }, { value: "out", label: "Out of stock" }]} style={{ width: 178 }} />
        <S.Select value={actF} onChange={setActF} placeholder="Active & inactive" options={[{ value: "active", label: "Active only" }, { value: "inactive", label: "Inactive only" }]} style={{ width: 178 }} />
        <div style={{ flex: 1 }} />
        {canEdit ? <S.Btn icon="Plus" onClick={() => setEdit(emptyProduct())}>Add product</S.Btn> : <S.Badge tone="mute"><S.Icon name="Lock" size={11} style={{ marginRight: 4, verticalAlign: -1 }} />View only</S.Badge>}
      </div>
      <S.Tbl minW={860}
        cols={[{ h: "Product" }, { h: "Category" }, { h: "Wth" }, { h: "Units" }, { h: "Price", right: true }, { h: "GST", right: true }, { h: "Benchmark", right: true }, { h: "Stock (admin only)" }, { h: "Active" }, { h: "" }]}
        empty={<S.EmptyState icon="Package" title="No products match" body="Try clearing the search or filters." action={<S.Btn variant="outline" size="sm" onClick={() => { setQ(""); setCat(""); setStock(""); setActF(""); }}>Clear filters</S.Btn>} />}
        rows={rows.map((p) => ({
          key: p.id,
          cells: [
            <div>
              <div style={{ fontWeight: T.font.wSemi }}>{p.name}</div>
              <div style={{ fontSize: 10.5, color: T.color.textSoft }}>{p.shortNo}{p.batch ? " · Batch " + p.batch : ""}</div>
            </div>,
            db.categories.find((c) => c.id === p.cat).name,
            p.wth,
            p.units,
            <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: T.font.wSemi }}>{Z.INR(p.price)}/{p.units === "Kgs" ? "kg" : "m"}</span>,
            p.gst + "%",
            <span style={{ fontVariantNumeric: "tabular-nums" }}>{p.benchmark}</span>,
            <S.Badge tone={stockChip[p.stock][1]}>{stockChip[p.stock][0]}</S.Badge>,
            <S.Toggle on={p.active} disabled={!canEdit} onChange={() => { act.toggleProduct(p.id); toast(p.active ? "Product deactivated" : "Product activated"); }} />,
            canEdit ? <span style={{ display: "flex", gap: 2, justifyContent: "flex-end" }}>
              <S.IconBtn name="Pencil" title="Edit product" onClick={() => setEdit(JSON.parse(JSON.stringify(p)))} />
              <S.IconBtn name="Trash2" tone="danger" title="Delete product" onClick={() => confirm({
                title: "Delete product?", danger: true, confirmLabel: "Delete product",
                body: `${p.name} (${p.shortNo}) will be removed from the catalog. Existing orders keep their line items.`,
                onYes: () => { act.deleteProduct(p.id); toast("Product deleted"); },
              })} />
            </span> : null,
          ],
        }))} />
      {edit && canEdit && <ProductModal p={edit} onClose={() => setEdit(null)} onSave={(p) => { act.saveProduct(p); setEdit(null); toast(p.id ? "Product updated" : "Product created"); }} />}
    </div>
  );
}
function ProductModal({ p, onClose, onSave }) {
  const { T, db } = S.useApp();
  const vp = S.useVp();
  const [f, setF] = useState(p);
  const [err, setErr] = useState({});
  const set = (k, v) => setF({ ...f, [k]: v });
  const tallyCats = db.tally.categories || [];
  const tallyItems = db.tally.stockItems || [];
  const save = () => {
    const e = {};
    if (!f.name.trim()) e.name = "Product name is required";
    if (!f.shortNo.trim()) e.shortNo = "Short number is required";
    if (!f.tallyItem) e.tallyItem = "Pick the Tally stock item this product is";
    if (!(f.price > 0)) e.price = "Enter a price above ₹0";
    if (f.batchOn && !String(f.batch).trim()) e.batch = "Enter a batch or switch Batch off";
    setErr(e);
    if (Object.keys(e).length === 0) onSave({ ...f, batch: f.batchOn ? String(f.batch).trim() : "" });
  };
  return (
    <S.Modal title={f.id ? "Edit product" : "Add product"} icon="Package" w={640} onClose={onClose}
      footer={<React.Fragment><S.Btn variant="ghost" onClick={onClose}>Cancel</S.Btn><S.Btn icon="Check" onClick={save}>{f.id ? "Save changes" : "Create product"}</S.Btn></React.Fragment>}>
      <div style={{ display: "grid", gridTemplateColumns: S.gridCols(vp, "1fr 1fr", "1fr 1fr"), gap: 13 }}>
        <S.Field label="Product name" required error={err.name} style={{ gridColumn: "1 / -1" }}><S.Input value={f.name} onChange={(v) => set("name", v)} error={err.name} /></S.Field>
        <S.Field label="Tally item" required error={err.tallyItem} hint="The stock item in Tally this product is. Orders are sent to Tally under this name" style={{ gridColumn: "1 / -1" }}>
          <S.Select value={f.tallyItem} onChange={(v) => set("tallyItem", v)} placeholder="Select Tally stock item" error={err.tallyItem} options={tallyItems.map((c) => ({ value: c, label: c }))} />
        </S.Field>
        <S.Field label="Short number (ST)" required error={err.shortNo} hint="Used inside the app only — not sent to Tally"><S.Input value={f.shortNo} onChange={(v) => set("shortNo", v)} error={err.shortNo} /></S.Field>
        <S.Field label="Sort no." hint="Sent to Tally with the stock item"><S.Input value={f.sortNo} onChange={(v) => set("sortNo", v)} /></S.Field>
        <S.Field label="Under"><S.Select value={f.cat} onChange={(v) => set("cat", v)} options={db.categories.map((c) => ({ value: c.id, label: c.name }))} /></S.Field>
        <S.Field label="Category" hint={tallyCats.length ? "Fetched from Tally — fills the stock item's Category" : "No categories yet — run Tally sync to fetch them"}>
          <S.Select value={f.tallyCat} onChange={(v) => set("tallyCat", v)} placeholder="Select category" options={tallyCats.map((c) => ({ value: c, label: c }))} />
        </S.Field>
        <S.Field label="Wth (width)"><S.Input type="number" value={f.wth} onChange={(v) => set("wth", Number(v))} /></S.Field>
        <S.Field label="Units"><S.Select value={f.units} onChange={(v) => set("units", v)} options={Z.UNIT_OPTIONS} /></S.Field>
        <S.Field label={"Price (₹ per " + (f.units === "Kgs" ? "kg" : "metre") + ")"} required error={err.price}><S.Input type="number" value={f.price} onChange={(v) => set("price", Number(v))} error={err.price} /></S.Field>
        <S.Field label="GST %"><S.Select value={String(f.gst)} onChange={(v) => set("gst", Number(v))} options={["5", "12", "18"]} /></S.Field>
        <S.Field label="Batch" error={err.batch}>
          <div style={{ display: "flex", alignItems: "center", gap: 9, minHeight: T.space.controlH }}>
            <S.Toggle on={f.batchOn} onChange={(v) => set("batchOn", v)} />
            <span style={{ fontSize: 12.5, color: T.color.textMid, minWidth: 24 }}>{f.batchOn ? "Yes" : "No"}</span>
            {f.batchOn && <S.Input value={f.batch} onChange={(v) => set("batch", v)} error={err.batch} placeholder="Batch" style={{ flex: 1 }} />}
          </div>
        </S.Field>
        <S.Field label="Stock benchmark" hint="Below this level the status flips to Low stock"><S.Input type="number" value={f.benchmark} onChange={(v) => set("benchmark", Number(v))} /></S.Field>
        <S.Field label="Stock status" hint="Visible to admin only — hidden from agents & customers"><S.Select value={f.stock} onChange={(v) => set("stock", v)} options={[{ value: "in", label: "In stock" }, { value: "low", label: "Low stock" }, { value: "out", label: "Out of stock" }]} /></S.Field>
        <S.Field label="Active">
          <div style={{ display: "flex", alignItems: "center", gap: 9, height: T.space.controlH }}>
            <S.Toggle on={f.active} onChange={(v) => set("active", v)} />
            <span style={{ fontSize: 12.5, color: T.color.textMid }}>{f.active ? "Visible to agents & customers" : "Hidden from catalog"}</span>
          </div>
        </S.Field>
        <S.Field label="Description" style={{ gridColumn: "1 / -1" }}><S.TextArea value={f.desc} onChange={(v) => set("desc", v)} rows={2} /></S.Field>
        <S.Field label="Product image" style={{ gridColumn: "1 / -1" }}>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <S.ProdImg product={f} h={72} style={{ width: 110 }} />
            <S.Btn variant="outline" size="sm" icon="Upload" onClick={() => { }}>Upload image</S.Btn>
          </div>
        </S.Field>
      </div>
    </S.Modal>
  );
}

/* ================= CATEGORIES ================= */
function AdmCategories() {
  const { T, db, act, role } = S.useApp();
  const { toast, confirm } = S.useOv();
  const canEdit = (Z.ROLES[role] || Z.ROLES.admin).can.manageMasters;
  const [edit, setEdit] = useState(null);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        {canEdit ? <S.Btn icon="Plus" onClick={() => setEdit({ id: "", name: "", desc: "" })}>Add category</S.Btn> : <S.Badge tone="mute"><S.Icon name="Lock" size={11} style={{ marginRight: 4, verticalAlign: -1 }} />View only</S.Badge>}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: T.space.gap }}>
        {db.categories.map((c) => {
          const count = db.products.filter((p) => p.cat === c.id).length;
          return (
            <S.Card key={c.id} hoverable>
              <div style={{ display: "flex", gap: 11, alignItems: "flex-start" }}>
                <div style={{ width: 38, height: 38, borderRadius: T.key === "modern" ? 13 : 9, background: T.color.kpiIconBg, color: T.color.kpiIconFg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <S.Icon name="Tags" size={17} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: T.font.wBold }}>{c.name}</div>
                  <div style={{ fontSize: 11.5, color: T.color.textSoft, marginTop: 2, lineHeight: 1.45 }}>{c.desc}</div>
                  <S.Badge tone="mute" style={{ marginTop: 8 }}>{count} product{count === 1 ? "" : "s"}</S.Badge>
                </div>
                {canEdit && (
                  <span style={{ display: "flex" }}>
                    <S.IconBtn name="Pencil" title="Edit category" onClick={() => setEdit({ ...c })} />
                    <S.IconBtn name="Trash2" tone="danger" title="Delete category" onClick={() => {
                      if (count > 0) { toast("Move its " + count + " products to another category first", "err"); return; }
                      confirm({ title: "Delete category?", danger: true, confirmLabel: "Delete category", body: `"${c.name}" will be removed.`, onYes: () => { act.deleteCategory(c.id); toast("Category deleted"); } });
                    }} />
                  </span>
                )}
              </div>
            </S.Card>
          );
        })}
      </div>
      {edit && canEdit && <CategoryModal c={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}
function CategoryModal({ c, onClose }) {
  const { T, db, act } = S.useApp();
  const { toast } = S.useOv();
  const [f, setF] = useState(c);
  const [err, setErr] = useState("");
  const inCat = db.products.filter((p) => p.cat === f.id);
  return (
    <S.Modal title={f.id ? "Edit category" : "Add category"} icon="Tags" w={520} onClose={onClose}
      footer={<React.Fragment><S.Btn variant="ghost" onClick={onClose}>Cancel</S.Btn>
        <S.Btn icon="Check" onClick={() => {
          if (!f.name.trim()) { setErr("Category name is required"); return; }
          act.saveCategory(f); toast(f.id ? "Category updated" : "Category created"); onClose();
        }}>{f.id ? "Save changes" : "Create category"}</S.Btn></React.Fragment>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
        <S.Field label="Name" required error={err}><S.Input value={f.name} onChange={(v) => setF({ ...f, name: v })} error={err} /></S.Field>
        <S.Field label="Description"><S.TextArea value={f.desc} onChange={(v) => setF({ ...f, desc: v })} rows={2} /></S.Field>
        {f.id && (
          <S.Field label={`Mapped products (${inCat.length})`} hint="Tick a product to keep it here; untick to move it to Uncategorised via the product form.">
            <div style={{ display: "flex", flexDirection: "column", gap: 2, maxHeight: 200, overflowY: "auto", border: `1px solid ${T.color.border}`, borderRadius: T.radius.input, padding: 10 }}>
              {db.products.map((p) => (
                <div key={p.id} style={{ padding: "4px 0" }}>
                  <S.Checkbox on={p.cat === f.id} label={`${p.name} (${p.shortNo})`} onChange={(on) => { act.assignProductCat(p.id, on ? f.id : db.categories.find((x) => x.id !== f.id).id); toast(on ? p.name + " mapped to " + f.name : p.name + " moved out"); }} />
                </div>
              ))}
            </div>
          </S.Field>
        )}
      </div>
    </S.Modal>
  );
}

/* ================= AGENTS ================= */
function AdmAgents() {
  const { T, db, act } = S.useApp();
  const { toast, confirm } = S.useOv();
  const [sel, setSel] = useState(null);
  const [edit, setEdit] = useState(null);
  const [creds, setCreds] = useState(null);
  const [q, setQ] = useState("");
  const [agIds, setAgIds] = useState([]); const [terr, setTerr] = useState(""); const [stat, setStat] = useState("");
  const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const territories = db.agents.map((x) => x.territory).filter((v, i, arr) => arr.indexOf(v) === i);
  const rows = db.agents.filter((x) =>
    (!q || (x.name + x.mobile + x.loginId + x.territory + (x.agency || "")).toLowerCase().includes(q.toLowerCase())) &&
    (!agIds.length || agIds.indexOf(x.id) !== -1) &&
    (!terr || x.territory === terr) &&
    (!stat || x.status === stat) &&
    (!from || String(x.joined).slice(0, 10) >= from) && (!to || String(x.joined).slice(0, 10) <= to)
  );
  const activeFilters = (q ? 1 : 0) + (agIds.length ? 1 : 0) + (terr ? 1 : 0) + (stat ? 1 : 0) + (from || to ? 1 : 0);
  const resetAgents = () => { setQ(""); setAgIds([]); setTerr(""); setStat(""); setFrom(""); setTo(""); };
  if (sel) return <AgentDetail id={sel} onBack={() => setSel(null)} />;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
      <S.FilterBar active={activeFilters} onReset={resetAgents}>
        <S.SearchBar value={q} onChange={setQ} placeholder="Search agent or agency" style={{ width: 228 }} />
        <S.MultiSelect value={agIds} onChange={setAgIds} placeholder="All agents" label="Agent" style={{ width: 160 }}
          options={db.agents.map((x) => ({ value: x.id, label: x.name }))} />
        <S.Select value={terr} onChange={setTerr} placeholder="All territories" options={territories} style={{ width: 172 }} />
        <S.Select value={stat} onChange={setStat} placeholder="Any status" style={{ width: 152 }}
          options={[{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]} />
        <S.DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} compact />
        <div style={{ flex: 1 }} />
        <S.Btn icon="Plus" onClick={() => setEdit({ id: "", name: "", agency: "", gstPan: "", mobile: "", territory: "", address: "" })}>Add agent</S.Btn>
      </S.FilterBar>
      <S.Tbl minW={900}
        cols={[{ h: "Agent" }, { h: "Territory" }, { h: "Mobile" }, { h: "GST / PAN" }, { h: "Customers", right: true }, { h: "MTD sales", right: true }, { h: "YTD sales", right: true }, { h: "Status" }, { h: "" }]}
        empty={<S.EmptyState icon="UserCog" title="No agents match" body={activeFilters ? "Try a different search, territory or date range." : "Add your first agent to get started."}
          action={activeFilters ? <S.Btn variant="outline" size="sm" onClick={resetAgents}>Clear filters</S.Btn> : undefined} />}
        rows={rows.map((a) => {
          const custCount = db.customers.filter((c) => c.agentId === a.id).length;
          const st = Z.STATS.agentStats[a.id] || { mtd: 0, sales: 0 };
          return {
            key: a.id, onClick: () => setSel(a.id),
            cells: [
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <S.Ava name={a.name} />
                <div>
                  <div style={{ fontWeight: T.font.wSemi }}>{a.name}</div>
                  <div style={{ fontSize: 10.5, color: T.color.textSoft }}>{a.agency || "—"} · {a.loginId}</div>
                </div>
              </div>,
              a.territory, a.mobile, <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 11.5 }}>{a.gstPan || "—"}</span>, custCount,
              <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: T.font.wSemi }}>{INRc(st.mtd)}</span>,
              <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: T.font.wBold }}>{INRc(st.sales)}</span>,
              <S.Badge tone={a.status === "active" ? "ok" : "mute"}>{a.status === "active" ? "Active" : "Inactive"}</S.Badge>,
              <span style={{ display: "flex", gap: 2, justifyContent: "flex-end" }} onClick={(e) => e.stopPropagation()}>
                <S.IconBtn name="Pencil" title="Edit agent" onClick={() => setEdit({ ...a })} />
                <S.IconBtn name="KeyRound" title="Reset password" onClick={() => confirm({
                  title: "Reset agent password?", confirmLabel: "Reset password",
                  body: `${a.name} will need the new temporary password to sign in.`,
                  onYes: () => setCreds({ title: "Password reset", loginId: a.loginId, pass: genPass("Agt") }),
                })} />
                <S.IconBtn name={a.status === "active" ? "Ban" : "CheckCircle2"} tone={a.status === "active" ? "danger" : undefined} title={a.status === "active" ? "Deactivate" : "Activate"} onClick={() => confirm({
                  title: a.status === "active" ? "Deactivate agent?" : "Activate agent?", danger: a.status === "active",
                  confirmLabel: a.status === "active" ? "Deactivate" : "Activate",
                  body: a.status === "active" ? `${a.name} will lose access to the agent app. Their customers stay assigned.` : `${a.name} will regain access to the agent app.`,
                  onYes: () => { act.toggleAgent(a.id); toast(a.status === "active" ? "Agent deactivated" : "Agent activated"); },
                })} />
              </span>,
            ],
          };
        })} />
      {edit && (
        <AgentModal a={edit} onClose={() => setEdit(null)} onSave={(f) => {
          const isNew = !f.id;
          const res = act.saveAgent(f);
          setEdit(null); toast(isNew ? "Agent created" : "Agent updated");
          if (isNew) setCreds({ title: "Agent login credentials", loginId: res.loginId, pass: genPass("Agt") });
        }} />
      )}
      {creds && <CredsModal {...creds} onClose={() => setCreds(null)} />}
    </div>
  );
}
function AgentModal({ a, onClose, onSave }) {
  const [f, setF] = useState(a);
  const [err, setErr] = useState({});
  return (
    <S.Modal title={f.id ? "Edit agent" : "Add agent"} icon="UserCog" w={440} onClose={onClose}
      footer={<React.Fragment><S.Btn variant="ghost" onClick={onClose}>Cancel</S.Btn>
        <S.Btn icon="Check" onClick={() => {
          const e = {};
          if (!f.name.trim()) e.name = "Name is required";
          if (!(f.agency || "").trim()) e.agency = "Agency name is required";
          if (!(f.gstPan || "").trim()) e.gstPan = "GST no. or PAN is required";
          if (!f.mobile.trim()) e.mobile = "Mobile is required";
          if (!f.territory.trim()) e.territory = "Territory is required";
          if (!(f.address || "").trim()) e.address = "Address is required";
          setErr(e); if (!Object.keys(e).length) onSave(f);
        }}>{f.id ? "Save changes" : "Create & generate login"}</S.Btn></React.Fragment>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
        <S.Field label="Full name" required error={err.name}><S.Input value={f.name} onChange={(v) => setF({ ...f, name: v })} error={err.name} /></S.Field>
        <S.Field label="Agency name" required error={err.agency}><S.Input value={f.agency || ""} onChange={(v) => setF({ ...f, agency: v })} placeholder="e.g. Ramesh Textile Agency" error={err.agency} /></S.Field>
        <S.Field label="GST no. / PAN" required error={err.gstPan}><S.Input value={f.gstPan || ""} onChange={(v) => setF({ ...f, gstPan: v })} placeholder="33AAGCR4471F1Z9" error={err.gstPan} /></S.Field>
        <S.Field label="Mobile" required error={err.mobile}><S.Input value={f.mobile} onChange={(v) => setF({ ...f, mobile: v })} placeholder="+91" error={err.mobile} /></S.Field>
        <S.Field label="Territory" required error={err.territory}><S.Input value={f.territory} onChange={(v) => setF({ ...f, territory: v })} placeholder="e.g. Erode" error={err.territory} /></S.Field>
        <S.Field label="Address" required error={err.address}><S.TextArea value={f.address || ""} onChange={(v) => setF({ ...f, address: v })} rows={2} error={err.address} /></S.Field>
      </div>
    </S.Modal>
  );
}
function CredsModal({ title, loginId, pass, onClose }) {
  const { T } = S.useApp();
  const { toast } = S.useOv();
  const row = (label, val) => (
    <div style={{ display: "flex", alignItems: "center", gap: 9, background: T.color.bgSubtle, border: `1px solid ${T.color.border}`, borderRadius: T.radius.input, padding: "9px 12px" }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 10.5, color: T.color.textSoft }}>{label}</div>
        <div style={{ fontSize: 14, fontWeight: T.font.wBold, fontFamily: "ui-monospace, monospace" }}>{val}</div>
      </div>
      <S.Btn size="sm" variant="outline" icon="Copy" onClick={() => S.copyText(val, toast, label + " copied")}>Copy</S.Btn>
    </div>
  );
  return (
    <S.Modal title={title} icon="KeyRound" w={420} onClose={onClose}
      footer={<S.Btn onClick={onClose}>Done</S.Btn>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {row("Login ID", loginId)}
        {row("Temporary password", pass)}
        <div style={{ fontSize: 11.5, color: T.color.textSoft, lineHeight: 1.5 }}>Share these over a secure channel. The user is asked to change the password on first sign-in.</div>
      </div>
    </S.Modal>
  );
}
function AgentDetail({ id, onBack }) {
  const { T, db } = S.useApp();
  const vp = S.useVp();
  const a = db.agents.find((x) => x.id === id);
  const st = Z.STATS.agentStats[id];
  const custs = db.customers.filter((c) => c.agentId === id);
  const orders = db.orders.filter((o) => o.agentId === id);
  const outOrders = orders.filter((o) => ["Approved", "Packed", "Proforma Invoice", "Payment Confirmed", "Invoice Generated"].includes(o.status));
  const outOrderValue = outOrders.reduce((s2, o) => s2 + orderValue(db, o), 0);
  const outPay = custs.reduce((s2, c) => s2 + outstandingOf(db, c.id), 0);
  const openInv = custs.reduce((s2, c) => s2 + db.invoices.filter((i) => isTallyInv(i) && i.customerId === c.id && i.total > i.paid).length, 0);
  const trend = Z.STATS.agentTrend(id).map((v, i) => ({ m: Z.STATS.months6[i], v }));
  const rec = Z.agentReceived(db, id);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
      <div>
        <S.Btn variant="ghost" size="sm" icon="ArrowLeft" onClick={onBack}>All agents</S.Btn>
      </div>
      <S.Card>
        <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
          <S.Ava name={a.name} size={52} />
          <div style={{ flex: 1, minWidth: 180 }}>
            <div style={{ fontSize: T.type.h2.s, fontWeight: T.type.h2.w }}>{a.name}</div>
            <div style={{ fontSize: 12, color: T.color.textSoft, marginTop: 2 }}>{a.agency || a.name} · {a.loginId} · {a.territory} · {a.mobile}</div>
            <div style={{ fontSize: 11.5, color: T.color.textSoft, marginTop: 2 }}>GST/PAN {a.gstPan || "—"} · {a.address || "—"}</div>
          </div>
          <S.Badge tone={a.status === "active" ? "ok" : "mute"}>{a.status === "active" ? "Active" : "Inactive"}</S.Badge>
        </div>
      </S.Card>
      <div style={{ display: "grid", gridTemplateColumns: vp.isPhone ? "1fr 1fr" : "repeat(auto-fit, minmax(170px, 1fr))", gap: T.space.gap }}>
        <S.KPI icon="TrendingUp" label="YTD sales" value={INRc(st.sales)} tint={0} />
        <S.KPI icon="ClipboardList" label="Orders" value={st.orders} tint={1} />
        <S.KPI icon="Users" label="Customers" value={custs.length} tint={2} />
        <S.KPI icon="IndianRupee" label="MTD sales" value={INRc(st.mtd)} tint={3} />
        <S.KPI icon="Truck" label="Outstanding orders" value={outOrders.length} sub={INRc(outOrderValue) + " in the pipeline"} tint={5} />
        <S.KPI icon="Wallet" label="Outstanding payments" value={Z.INR(outPay)} sub={openInv + " open invoice" + (openInv === 1 ? "" : "s")} tint={0} />
        {/* Sep 12: agent received value — commission on money actually collected */}
        <S.KPI icon="HandCoins" label="Received value" value={Z.INR(rec.received)} sub={"of " + INRc(rec.billed) + " billed · " + INRc(rec.pending) + " to collect"} tint={4} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: S.gridCols(vp, "minmax(0,1.6fr) minmax(0,1fr)"), gap: T.space.gap }}>
        <S.Card>
          <S.SectionTitle>Order value trend (6 months)</S.SectionTitle>
          <S.TrendLine data={trend} h={210} area />
        </S.Card>
        <S.Card>
          <S.SectionTitle>Customers ({custs.length})</S.SectionTitle>
          <div style={{ maxHeight: 230, overflowY: "auto" }}>
            {custs.map((c) => (
              <S.ListRow key={c.id} iconEl={<S.Ava name={c.business} />} title={c.business} sub={c.city}
                right={<span style={{ fontSize: 11.5, color: T.color.textSoft }}>{db.orders.filter((o) => o.customerId === c.id).length} orders</span>} />
            ))}
          </div>
        </S.Card>
      </div>
      <S.Card>
        <S.SectionTitle right={<S.Badge tone="mute">{rec.parties} part{rec.parties === 1 ? "y" : "ies"}</S.Badge>}>Received value working</S.SectionTitle>
        <div style={{ fontSize: 11.5, color: T.color.textSoft, marginBottom: 10, lineHeight: 1.5 }}>{Z.AGENT_COMMISSION_FORMULA}</div>
        <S.KV k="Billed to this agent's parties" v={Z.INR(rec.billed)} />
        <S.KV k="Received — payments collected" v={Z.INR(rec.received)} />
        <S.KV k="Pending collection" v={Z.INR(rec.pending)} />
      </S.Card>
    </div>
  );
}

/* ================= CUSTOMERS ================= */
function AdmCustomers() {
  const { T, db, act, role } = S.useApp();
  const vp = S.useVp();
  const { toast, confirm } = S.useOv();
  const canEdit = (Z.ROLES[role] || Z.ROLES.admin).can.manageMasters;
  const [q, setQ] = useState("");
  const [agIds, setAgIds] = useState([]); const [stat, setStat] = useState(""); const [cat, setCat] = useState(""); const [custId, setCustId] = useState("");
  const [sel, setSel] = useState(null);
  const [edit, setEdit] = useState(null);
  const [create, setCreate] = useState(null);
  const [transfer, setTransfer] = useState(null);
  const [creds, setCreds] = useState(null);
  const [openOrder, setOpenOrder] = useState(null);
  const rows = db.customers.filter((c) =>
    (!q || (c.business + c.contact + c.city + c.gstNo).toLowerCase().includes(q.toLowerCase())) &&
    (!cat || (c.agentId ? "agent" : "direct") === cat) &&
    (!agIds.length || agIds.indexOf(c.agentId) !== -1) &&
    (!custId || c.id === custId) &&
    (!stat || c.status === stat)
  );
  const activeFilters = (q ? 1 : 0) + (cat ? 1 : 0) + (agIds.length ? 1 : 0) + (custId ? 1 : 0) + (stat ? 1 : 0);
  const resetCust = () => { setQ(""); setCat(""); setAgIds([]); setCustId(""); setStat(""); };
  const selC = sel && db.customers.find((c) => c.id === sel);
  if (openOrder) return <OrderDetail id={openOrder} onBack={() => setOpenOrder(null)} />;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
      <S.FilterBar active={activeFilters} onReset={resetCust}>
        <S.SearchBar value={q} onChange={setQ} placeholder="Search business or GST no." style={{ width: 242 }} />
        <S.Select value={cat} onChange={setCat} placeholder="All categories" style={{ width: 180 }}
          options={[{ value: "direct", label: "Direct parties" }, { value: "agent", label: "Agent customers" }]} />
        <S.MultiSelect value={agIds} onChange={setAgIds} placeholder="All agents" label="Agent" style={{ width: 168 }}
          options={db.agents.map((x) => ({ value: x.id, label: x.name }))} />
        <S.Select value={custId} onChange={setCustId} placeholder="All customers" style={{ width: 180 }}
          options={db.customers.map((c) => ({ value: c.id, label: c.business }))} />
        <S.Select value={stat} onChange={setStat} placeholder="Any status" style={{ width: 152 }}
          options={[{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]} />
        <div style={{ flex: 1 }} />
        <S.Btn variant="outline" icon="Download" onClick={() => toast("Customer list exported as CSV (demo)")}>Export list</S.Btn>
        {canEdit && <S.Btn icon="UserPlus" onClick={() => setCreate({ business: "", contact: "", mobile: "", email: "", gstNo: "", address: "", agentId: "" })}>Add customer</S.Btn>}
      </S.FilterBar>
      <S.Tbl minW={900}
        cols={[{ h: "Customer" }, { h: "Contact" }, { h: "GST no." }, { h: "Category" }, { h: "Agent" }, { h: "Outstanding", right: true }, { h: "Payment" }, { h: "Status" }, { h: "" }]}
        empty={<S.EmptyState icon="Users" title="No customers match" body="Try a different search or clear the filters." action={<S.Btn variant="outline" size="sm" onClick={resetCust}>Clear filters</S.Btn>} />}
        rows={rows.map((c) => ({
          key: c.id, onClick: () => setSel(c.id),
          cells: [
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <S.Ava name={c.business} />
              <div><div style={{ fontWeight: T.font.wSemi }}>{c.business}</div><div style={{ fontSize: 10.5, color: T.color.textSoft }}>{c.city} · {c.loginId}</div></div>
            </div>,
            <div><div>{c.contact}</div><div style={{ fontSize: 10.5, color: T.color.textSoft }}>{c.mobile}</div></div>,
            <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 11.5 }}>{c.gstNo || "—"}</span>,
            <S.Badge tone={c.agentId ? "mute" : "info"}>{c.agentId ? "Agent" : "Direct"}</S.Badge>,
            c.agentId ? agentName(db, c.agentId) : <span style={{ color: T.color.textFaint }}>—</span>,
            <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: T.font.wSemi, color: outstandingOf(db, c.id) > 0 ? T.color.primary : T.color.textSoft }}>{Z.INR(outstandingOf(db, c.id))}</span>,
            Z.isLatePayer(db, c.id) ? <S.Badge tone="err">Late payer</S.Badge> : <S.Badge tone="ok">On time</S.Badge>,
            <S.Badge tone={c.status === "active" ? "ok" : "mute"}>{c.status === "active" ? "Active" : "Inactive"}</S.Badge>,
            <S.Icon name="ChevronRight" size={15} color={T.color.textFaint} />,
          ],
        }))} />
      {selC && (
        <CustomerDrawer c={selC} onClose={() => setSel(null)} canEdit={canEdit} onOpenOrder={(oid) => { setSel(null); setOpenOrder(oid); }}
          onEdit={() => setEdit({ ...selC })}
          onTransfer={() => setTransfer(selC)}
          onToggle={() => confirm({
            title: selC.status === "active" ? "Deactivate customer?" : "Activate customer?", danger: selC.status === "active",
            confirmLabel: selC.status === "active" ? "Deactivate" : "Activate",
            body: selC.status === "active" ? `${selC.business} will no longer be able to sign in or place orders.` : `${selC.business} will regain ordering access.`,
            onYes: () => { act.toggleCustomer(selC.id); toast(selC.status === "active" ? "Customer deactivated" : "Customer activated"); },
          })}
          onReset={() => confirm({
            title: "Reset customer credentials?", confirmLabel: "Reset password",
            body: `${selC.business} will need the new temporary password to sign in.`,
            onYes: () => setCreds({ title: "Credentials reset", loginId: selC.loginId, pass: genPass("Cust") }),
          })} />
      )}
      {edit && (
        <S.Modal title="Edit customer" icon="Users" w={560} onClose={() => setEdit(null)}
          footer={<React.Fragment><S.Btn variant="ghost" onClick={() => setEdit(null)}>Cancel</S.Btn>
            <S.Btn icon="Check" onClick={() => { act.saveCustomer(edit); setEdit(null); toast("Customer updated"); }}>Save changes</S.Btn></React.Fragment>}>
          <div style={{ display: "grid", gridTemplateColumns: S.gridCols(vp, "1fr 1fr", "1fr 1fr"), gap: 13 }}>
            <S.Field label="Business name" style={{ gridColumn: "1 / -1" }}><S.Input value={edit.business} onChange={(v) => setEdit({ ...edit, business: v })} /></S.Field>
            <S.Field label="Contact person"><S.Input value={edit.contact} onChange={(v) => setEdit({ ...edit, contact: v })} /></S.Field>
            <S.Field label="Mobile"><S.Input value={edit.mobile} onChange={(v) => setEdit({ ...edit, mobile: v })} /></S.Field>
            <S.Field label="Email"><S.Input value={edit.email} onChange={(v) => setEdit({ ...edit, email: v })} /></S.Field>
            <S.Field label="GST no."><S.Input value={edit.gstNo} onChange={(v) => setEdit({ ...edit, gstNo: v })} /></S.Field>
            <S.Field label="Address" style={{ gridColumn: "1 / -1" }}><S.TextArea value={edit.address} onChange={(v) => setEdit({ ...edit, address: v })} rows={2} /></S.Field>
          </div>
        </S.Modal>
      )}
      {transfer && (
        <TransferModal c={transfer} onClose={() => setTransfer(null)} onDone={(agId) => {
          confirm({
            title: "Transfer customer?", danger: true, confirmLabel: "Transfer",
            body: `${transfer.business} will move from ${agentName(db, transfer.agentId)} to ${agentName(db, agId)}. Their orders and outstanding move with them.`,
            onYes: () => { act.transferCustomer(transfer.id, agId); setTransfer(null); toast("Customer transferred to " + agentName(db, agId)); },
          });
        }} />
      )}
      {create && (
        <S.Modal title="Add customer" icon="UserPlus" w={600} onClose={() => setCreate(null)}
          footer={<React.Fragment><S.Btn variant="ghost" onClick={() => setCreate(null)}>Cancel</S.Btn>
            <S.Btn icon="KeyRound" disabled={!create.business.trim() || !create.contact.trim() || !create.mobile.trim() || !create.address.trim()}
              onClick={() => {
                const res = act.createCustomer(create);
                setCreate(null);
                toast("Customer created");
                setCreds({ title: "Customer login credentials", loginId: res.loginId, pass: genPass("Cust") });
              }}>Create & generate login</S.Btn></React.Fragment>}>
          <div style={{ display: "grid", gridTemplateColumns: S.gridCols(vp, "1fr 1fr", "1fr 1fr"), gap: 13 }}>
            <div style={{ gridColumn: "1 / -1", fontSize: 11.5, color: T.color.textMid, background: T.color.bgSubtle, border: `1px solid ${T.color.border}`, borderRadius: T.radius.input, padding: "9px 12px", display: "flex", gap: 8, lineHeight: 1.5 }}>
              <S.Icon name="ShieldCheck" size={14} color={T.color.info} style={{ marginTop: 1 }} />Only admin can issue logins. Agents request onboarding through the office.
            </div>
            <S.Field label="Business / firm name" required style={{ gridColumn: "1 / -1" }}><S.Input value={create.business} onChange={(v) => setCreate({ ...create, business: v })} placeholder="e.g. Sri Lakshmi Textiles" /></S.Field>
            <S.Field label="Contact person" required><S.Input value={create.contact} onChange={(v) => setCreate({ ...create, contact: v })} /></S.Field>
            <S.Field label="Mobile" required><S.Input value={create.mobile} onChange={(v) => setCreate({ ...create, mobile: v })} placeholder="+91" /></S.Field>
            <S.Field label="GST no."><S.Input value={create.gstNo} onChange={(v) => setCreate({ ...create, gstNo: v })} placeholder="33XXXXXXXXXXXZX" /></S.Field>
            <S.Field label="Email"><S.Input value={create.email} onChange={(v) => setCreate({ ...create, email: v })} /></S.Field>
            <S.Field label="Address" required style={{ gridColumn: "1 / -1" }}><S.TextArea value={create.address} onChange={(v) => setCreate({ ...create, address: v })} rows={2} /></S.Field>
            <S.Field label="Party type" style={{ gridColumn: "1 / -1" }} hint={create.agentId ? "Orders and outstanding roll up to this agent" : "Direct party — billed by Centuary with no agent"}>
              <S.Select value={create.agentId} onChange={(v) => setCreate({ ...create, agentId: v })} placeholder="Direct party (no agent)"
                options={db.agents.filter((x) => x.status === "active").map((x) => ({ value: x.id, label: "Agent — " + x.name + " (" + x.territory + ")" }))} />
            </S.Field>
          </div>
        </S.Modal>
      )}
      {creds && <CredsModal {...creds} onClose={() => setCreds(null)} />}
    </div>
  );
}
function TransferModal({ c, onClose, onDone }) {
  const { db } = S.useApp();
  const [agId, setAgId] = useState("");
  return (
    <S.Modal title="Transfer to another agent" icon="ArrowLeftRight" w={420} onClose={onClose}
      footer={<React.Fragment><S.Btn variant="ghost" onClick={onClose}>Cancel</S.Btn>
        <S.Btn disabled={!agId} icon="ArrowLeftRight" onClick={() => onDone(agId)}>Transfer customer</S.Btn></React.Fragment>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
        <S.KV k="Customer" v={c.business} />
        <S.KV k="Current agent" v={agentName(db, c.agentId)} />
        <S.Field label="New agent" required>
          <S.Select value={agId} onChange={setAgId} placeholder="Choose agent" options={db.agents.filter((a) => a.id !== c.agentId && a.status === "active").map((a) => ({ value: a.id, label: `${a.name} — ${a.territory}` }))} />
        </S.Field>
      </div>
    </S.Modal>
  );
}
function CustomerDrawer({ c, onClose, onEdit, onTransfer, onToggle, onReset, canEdit, onOpenOrder }) {
  const { T, db } = S.useApp();
  const vp = S.useVp();
  const orders = db.orders.filter((o) => o.customerId === c.id).sort((a, b) => b.placedAt.localeCompare(a.placedAt));
  const invs = db.invoices.filter((i) => isTallyInv(i) && i.customerId === c.id);
  const out = outstandingOf(db, c.id);
  const trend = Z.STATS.customerTrend(c.id).map((v, i) => ({ m: Z.STATS.months6[i], v }));
  return (
    <S.Drawer title={c.business} sub={`${c.loginId} · ${c.agentId ? "Agent: " + agentName(db, c.agentId) : "Direct party"}`} w={540} onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {canEdit ? (
            <React.Fragment>
              <S.Btn size="sm" variant="outline" icon="Pencil" onClick={onEdit}>Edit</S.Btn>
              <S.Btn size="sm" variant="outline" icon="KeyRound" onClick={onReset}>Reset credentials</S.Btn>
              <S.Btn size="sm" variant="outline" icon="ArrowLeftRight" onClick={onTransfer}>Transfer agent</S.Btn>
              <S.Btn size="sm" variant={c.status === "active" ? "dangerGhost" : "secondary"} icon={c.status === "active" ? "Ban" : "CheckCircle2"} onClick={onToggle}>
                {c.status === "active" ? "Deactivate" : "Activate"}
              </S.Btn>
            </React.Fragment>
          ) : <S.Badge tone="mute"><S.Icon name="Lock" size={11} style={{ marginRight: 4, verticalAlign: -1 }} />View only for your role</S.Badge>}
        </div>
        <div>
          <S.SectionTitle>Profile</S.SectionTitle>
          <S.KV k="Contact" v={c.contact} />
          <S.KV k="Mobile" v={c.mobile} />
          <S.KV k="Email" v={c.email} />
          <S.KV k="GST no." v={c.gstNo} />
          <S.KV k="Address" v={c.address} />
          <S.KV k="Status" v={<S.Badge tone={c.status === "active" ? "ok" : "mute"}>{c.status === "active" ? "Active" : "Inactive"}</S.Badge>} />
        </div>
        <div>
          <S.SectionTitle>Analytics</S.SectionTitle>
          <div style={{ display: "grid", gridTemplateColumns: S.gridCols(vp, "1fr 1fr", "1fr 1fr"), gap: 10, marginBottom: 10 }}>
            <S.KPI icon="ClipboardList" label="Orders" value={orders.length} tint={1} />
            <S.KPI icon="IndianRupee" label="Outstanding" value={Z.INR(out)} tint={0} />
            <S.KPI icon="CalendarClock" label="Avg. payment days" value={Z.avgPaymentDays(db, c.id) == null ? "—" : Z.avgPaymentDays(db, c.id)} sub={"Credit period " + db.settings.reminderDays + " days"} tint={3} />
            <S.KPI icon={Z.isLatePayer(db, c.id) ? "AlertTriangle" : "ShieldCheck"} label="Payment behaviour" value={Z.isLatePayer(db, c.id) ? "Late payer" : "On time"} sub={Z.latePaymentCount(db, c.id) + " late invoice(s)"} tint={Z.isLatePayer(db, c.id) ? 0 : 2} />
          </div>
          <S.Card pad={0} style={{ marginBottom: 10 }}>
            <div style={{ padding: "12px 14px 2px", fontSize: 12, fontWeight: T.font.wBold, color: T.color.textMid }}>Top 10 products purchased (by metre)</div>
            {Z.topProductsFor(db, c.id, 10).length === 0
              ? <div style={{ padding: "10px 14px 14px", fontSize: 12, color: T.color.textSoft }}>No purchases yet.</div>
              : Z.topProductsFor(db, c.id, 10).map((p, i) => (
                <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 14px", borderTop: `1px solid ${T.color.border}` }}>
                  <span style={{ width: 18, fontSize: 11.5, fontWeight: T.font.wBold, color: T.color.textFaint }}>{i + 1}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
                    <div style={{ fontSize: 10, color: T.color.textSoft }}>{p.shortNo}</div>
                  </div>
                  <b style={{ fontSize: 12, fontVariantNumeric: "tabular-nums" }}>{p.metres.toLocaleString("en-IN")} m</b>
                </div>
              ))}
          </S.Card>
          <S.Card pad={12}><div style={{ fontSize: 11.5, color: T.color.textSoft, marginBottom: 4 }}>Purchases — last 6 months</div><S.TrendLine data={trend} h={130} /></S.Card>
        </div>
        <div>
          <S.SectionTitle>Order history</S.SectionTitle>
          {orders.length === 0 ? <S.EmptyState icon="ShoppingCart" title="No orders yet" /> :
            orders.map((o) => (
              <S.ListRow key={o.id} icon={o.orderNo ? "ClipboardList" : "FileClock"} title={Z.orderRef(o)} sub={Z.fmtDate(o.placedAt) + " · " + o.items.length + " item" + (o.items.length > 1 ? "s" : "")}
                onClick={() => onOpenOrder && onOpenOrder(o.id)}
                right={<div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3 }}>
                  <span style={{ fontSize: 12.5, fontWeight: T.font.wBold, fontVariantNumeric: "tabular-nums" }}>{Z.INR(orderValue(db, o))}</span>
                  <S.Chip state={o.status} size="sm" />
                </div>} />
            ))}
        </div>
        <div>
          <S.SectionTitle>Invoices & outstanding</S.SectionTitle>
          {invs.length === 0 ? <S.EmptyState icon="Receipt" title="No invoices yet" /> :
            invs.map((inv) => (
              <S.ListRow key={inv.id} icon="Receipt" title={inv.id} sub={Z.fmtDate(inv.date) + " · Paid " + Z.INR(inv.paid)}
                right={<div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3 }}>
                  <span style={{ fontSize: 12.5, fontWeight: T.font.wBold, fontVariantNumeric: "tabular-nums" }}>{Z.INR(inv.total)}</span>
                  <S.Chip state={inv.payStatus} kind="pay" size="sm" />
                </div>} />
            ))}
        </div>
      </div>
    </S.Drawer>
  );
}

/* ================= ORDERS ================= */
/* ================= ORDER REQUESTS =================
   Sep 12: a dedicated menu again, so the request phase is isolated from the approved order book.
   A request keeps its ORD number from submission — the separate "Requested" state is gone — but it
   only moves into Orders once an admin approves it. */
function AdmRequests() {
  const { T, db, role } = S.useApp();
  const R = Z.ROLES[role] || Z.ROLES.admin;
  const vp = S.useVp();
  const [q, setQ] = useState("");
  const [agIds, setAgIds] = useState([]);
  const [sel, setSel] = useState(null);
  if (sel) return <OrderDetail id={sel} onBack={() => setSel(null)} />;
  // Sep 23: Order requests shows Pending Approval only — every other status lives in Orders
  const open = db.orders.filter((o) => o.status === "Pending Approval");
  const match = (o) => (!agIds.length || agIds.indexOf(o.agentId) !== -1) &&
    (!q || (Z.requestNo(o) + " " + custName(db, o.customerId)).toLowerCase().includes(q.toLowerCase()));
  const rows = open.filter(match).sort((a, b) => b.placedAt.localeCompare(a.placedAt));
  const activeFilters = (q ? 1 : 0) + (agIds.length ? 1 : 0);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
      <div style={{ display: "grid", gridTemplateColumns: vp.isPhone ? "1fr" : "repeat(auto-fit, minmax(190px, 1fr))", gap: T.space.gap }}>
        <S.KPI icon="Inbox" label="Awaiting approval" value={open.length} sub="Requests to decide" tint={3} />
        <S.KPI icon="IndianRupee" label="Request value" value={INRc(open.reduce((s2, o) => s2 + orderValue(db, o), 0))} sub="If all approved" tint={0} />
      </div>
      <S.FilterBar active={activeFilters} onReset={() => { setQ(""); setAgIds([]); }}>
        <S.SearchBar value={q} onChange={setQ} placeholder="Search request or party" style={{ width: 235 }} />
        <S.MultiSelect value={agIds} onChange={setAgIds} placeholder="All agents" label="Agent" style={{ width: 168 }}
          options={db.agents.map((x) => ({ value: x.id, label: x.name }))} />
      </S.FilterBar>
      <S.Tbl minW={980}
        cols={[{ h: "Request no." }, { h: "Raised" }, { h: "Party" }, { h: "Agent" }, { h: "Placed by" }, { h: "Items", right: true }, { h: "Value", right: true }, { h: "Status" }, { h: "" }]}
        empty={<S.EmptyState icon="Inbox" title="No open requests" body={activeFilters ? "No requests match these filters." : "Requests from parties, agents and salespersons land here for approval."} />}
        rows={rows.map((o) => ({
          key: o.id, onClick: () => setSel(o.id),
          cells: [
            <span style={{ fontWeight: T.font.wBold }}>{Z.requestNo(o)}</span>,
            Z.fmtDate(o.placedAt),
            custName(db, o.customerId),
            o.agentId ? agentName(db, o.agentId) : <S.Badge tone="info">Direct</S.Badge>,
            <span style={{ fontSize: 11.5, color: T.color.textMid }}>{o.placedBy || "Customer"}</span>,
            o.items.length,
            <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: T.font.wSemi }}>{Z.INR(orderValue(db, o))}</span>,
            <S.Chip state={o.status} />,
            <S.Icon name="ChevronRight" size={15} color={T.color.textFaint} />,
          ],
        }))} />
      {!R.can.approve && (
        <div style={{ fontSize: 11.5, color: T.color.textSoft, display: "flex", gap: 6, alignItems: "center" }}>
          <S.Icon name="Lock" size={13} />The {R.label} role can raise and track requests, but only an admin approves them.
        </div>
      )}
    </div>
  );
}

/* ================= ORDERS ================= */
function AdmOrders() {
  const { T, db, role } = S.useApp();
  const R = Z.ROLES[role] || Z.ROLES.admin;
  const [place, setPlace] = useState(false);
  const [q, setQ] = useState("");
  const [stat, setStat] = useState(""); const [agIds, setAgIds] = useState([]); const [custId, setCustId] = useState("");
  const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const [sel, setSel] = useState(null);
  if (sel) return <OrderDetail id={sel} onBack={() => setSel(null)} />;
  // Everything past the request stage — Pending Approval lives only in Order requests
  const rows = db.orders
    .filter((o) => o.status !== "Pending Approval")
    .filter((o) => (!stat || o.status === stat) &&
      (!agIds.length || agIds.indexOf(o.agentId) !== -1) && (!custId || o.customerId === custId) &&
      (!from || o.placedAt.slice(0, 10) >= from) && (!to || o.placedAt.slice(0, 10) <= to) &&
      (!q || (o.orderNo + " " + custName(db, o.customerId)).toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => b.placedAt.localeCompare(a.placedAt));
  const states = [].concat(Z.ORDER_FLOW, ["Proforma Invoice", "Payment Confirmed"], Z.ORDER_BRANCHES).filter((v, i, arr) => arr.indexOf(v) === i && v !== "Pending Approval");
  const activeFilters = (q ? 1 : 0) + (stat ? 1 : 0) + (agIds.length ? 1 : 0) + (custId ? 1 : 0) + (from || to ? 1 : 0);
  const resetOrders = () => { setQ(""); setStat(""); setAgIds([]); setCustId(""); setFrom(""); setTo(""); };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
      {/* Sep 12: salespersons (and admins) raise orders on behalf of a party, optionally via an agent */}
      {R.can.placeOrder && (
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <S.Btn icon="Plus" onClick={() => setPlace(true)}>Place order for a party</S.Btn>
        </div>
      )}
      {place && <PlaceOrderModal onClose={() => setPlace(false)} />}
      <S.FilterBar active={activeFilters} onReset={resetOrders}>
        <S.SearchBar value={q} onChange={setQ} placeholder="Search order or request" style={{ width: 230 }} />
        <S.MultiSelect value={agIds} onChange={setAgIds} placeholder="All agents" label="Agent" style={{ width: 168 }}
          options={db.agents.map((x) => ({ value: x.id, label: x.name }))} />
        <S.Select value={custId} onChange={setCustId} placeholder="All parties" style={{ width: 178 }}
          options={db.customers.map((c) => ({ value: c.id, label: c.business }))} />
        <S.Select value={stat} onChange={setStat} placeholder="All statuses" style={{ width: 182 }} options={states} />
        <S.DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} compact />
      </S.FilterBar>
      <S.Tbl minW={1060}
        cols={[{ h: "Order no." }, { h: "Date" }, { h: "Party" }, { h: "Agent" }, { h: "Type" }, { h: "Items", right: true }, { h: "Value", right: true }, { h: "Packed", right: true }, { h: "Status" }, { h: "" }]}
        empty={<S.EmptyState icon="ClipboardList" title="No orders match" body="Try another status, agent, party or date range." action={<S.Btn variant="outline" size="sm" onClick={resetOrders}>Clear filters</S.Btn>} />}
        rows={rows.map((o) => ({
          key: o.id, onClick: () => setSel(o.id),
          cells: [
            <div>
              <div style={{ fontWeight: T.font.wBold }}>{o.orderNo}</div>
              {(o.tags || []).length > 0 && <div style={{ display: "flex", gap: 4, marginTop: 3 }}>{o.tags.map((tg) => <TagBadge key={tg} tag={tg} size="sm" />)}</div>}
            </div>,
            Z.fmtDate(o.placedAt),
            custName(db, o.customerId),
            o.agentId ? agentName(db, o.agentId) : <S.Badge tone="info">Direct</S.Badge>,
            <span style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
              <S.Badge tone={o.payMode === "Proforma" ? "ok" : "mute"}>{o.payMode}</S.Badge>
              {o.delivery && o.delivery.mode === "Scheduled Delivery" && <S.Badge tone="info">Scheduled</S.Badge>}
            </span>,
            o.items.length,
            <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: T.font.wSemi }}>{Z.INR(orderValue(db, o))}</span>,
            <span style={{ fontVariantNumeric: "tabular-nums", color: T.color.textMid }}>{Z.orderPacked(db, o.id).metres || "—"}</span>,
            <span style={{ display: "flex", gap: 5, alignItems: "center" }}><S.Chip state={o.status} />{o.partial && <S.Badge tone="warn">Partial</S.Badge>}</span>,
            <S.Icon name="ChevronRight" size={15} color={T.color.textFaint} />,
          ],
        }))} />
    </div>
  );
}
/* Salesperson / admin order entry (Sep 12) — choose the party, optionally the agent, then the
   qualities with cut × cut piece. Submits as a normal Pending Approval order for admin sign-off. */
function PlaceOrderModal({ onClose }) {
  const { T, db, act, role } = S.useApp();
  const vp = S.useVp();
  const { toast } = S.useOv();
  const R = Z.ROLES[role] || Z.ROLES.admin;
  const custs = db.customers.filter((c) => c.status === "active");
  const prods = db.products.filter((p) => p.active);
  const [salesperson, setSalesperson] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [agentId, setAgentId] = useState("");
  const [lines, setLines] = useState([]);
  const [draft, setDraft] = useState({ p: "", cut: "4", cutPiece: "" });
  const [payMode, setPayMode] = useState("Normal");
  const [deliveryMode, setDeliveryMode] = useState("Ready Delivery");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [transport, setTransport] = useState("");
  const [remarks, setRemarks] = useState("");
  const [deliveryPlace, setDeliveryPlace] = useState("");
  const dp = draft.p ? prods.find((p) => p.id === draft.p) : null;
  const draftQty = Z.metresFor(draft.cut, draft.cutPiece);
  const pickCustomer = (v) => {
    setCustomerId(v);
    const c = db.customers.find((x) => x.id === v);
    setAgentId((c && c.agentId) || "");
  };
  const addLine = () => {
    if (!dp || !draftQty) return;
    setLines(lines.concat([{
      p: dp.id, v: {},
      qty: draftQty, price: dp.price, tan: Number(draft.cut), cutPiece: Number(draft.cutPiece),
    }]));
    setDraft({ p: "", cut: "4", cutPiece: "" });
  };
  const t = Z.calcTotals(db, lines.map((l) => ({ ...l, lineStatus: "approved" })));
  const scheduled = deliveryMode === "Scheduled Delivery";
  const blocked = !salesperson || !customerId || !lines.length || (scheduled && !deliveryDate);
  return (
    <S.Modal title="Place order for a party" icon="ClipboardList" w={660} onClose={onClose}
      footer={<React.Fragment>
        <S.Btn variant="ghost" onClick={onClose}>Cancel</S.Btn>
        <div style={{ flex: 1 }} />
        <S.Btn icon="Send" disabled={blocked} onClick={() => {
          const id = act.placeOrderFor({
            customerId, agentId: agentId || null, items: lines,
            meta: {
              placedBy: salesperson + " (" + R.label + ")", payMode, remarks, transport, deliveryPlace,
              delivery: { mode: deliveryMode, date: deliveryDate },
            },
          });
          onClose(); toast(id + " raised — awaiting admin approval", "ok");
        }}>Submit for approval</S.Btn>
      </React.Fragment>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
        {/* Sep 16: salesperson first, then the party, then an optional agent — office logins are shared,
            so the order records the person who actually raised it. */}
        <div style={{ display: "grid", gridTemplateColumns: S.gridCols(vp, "1fr 1fr"), gap: 11 }}>
          <S.Field label="Salesperson" required hint="Who is raising this order">
            <S.Select value={salesperson} onChange={setSalesperson} placeholder="Choose salesperson" options={Z.SALESPERSONS} />
          </S.Field>
          <S.Field label="Party" required hint={salesperson ? "Whose order this is" : "Choose the salesperson first"}>
            <S.Select value={customerId} onChange={pickCustomer} placeholder="Choose party" disabled={!salesperson}
              options={custs.map((c) => ({ value: c.id, label: c.business + " · " + c.city }))} />
          </S.Field>
          <S.Field label="Agent" hint="Optional — leave blank for a direct party">
            <S.Select value={agentId} onChange={setAgentId} placeholder="Direct — no agent" disabled={!customerId}
              options={db.agents.filter((a) => a.status === "active").map((a) => ({ value: a.id, label: a.name + " · " + a.territory }))} />
          </S.Field>
        </div>
        <div style={{ borderTop: `1px solid ${T.color.border}`, paddingTop: 12 }}>
          <div style={{ fontSize: 10.5, fontWeight: T.font.wBold, color: T.color.textFaint, letterSpacing: "0.06em", marginBottom: 8 }}>QUALITIES</div>
          <div style={{ display: "grid", gridTemplateColumns: S.gridCols(vp, "minmax(0,2fr) 74px 88px"), gap: 9, alignItems: "flex-end" }}>
            <S.Field label="Fabric" hint="Type to search">
              <S.SearchSelect value={draft.p} onChange={(v) => setDraft({ ...draft, p: v })} placeholder="Type to search fabric"
                options={prods.map((p) => ({ value: p.id, label: p.name, sub: p.shortNo }))} />
            </S.Field>
            <S.Field label="Cut"><S.Input type="number" value={draft.cut} onChange={(v) => setDraft({ ...draft, cut: v })} /></S.Field>
            <S.Field label="Cut piece (m)"><S.Input type="number" value={draft.cutPiece} onChange={(v) => setDraft({ ...draft, cutPiece: v })} /></S.Field>
          </div>
          <div style={{
            marginTop: 9, background: T.color.primarySoft, border: `1px dashed ${T.color.primarySoftBorder}`, borderRadius: T.radius.input,
            padding: "9px 12px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap",
          }}>
            <span style={{ fontSize: 11.5, color: T.color.textMid }}>
              {Number(draft.cutPiece) > 0
                ? <React.Fragment>Mill instruction — cut every piece to <b>{Number(draft.cutPiece)} m</b>. Example <span style={{ fontFamily: "ui-monospace, monospace" }}>{draft.cut || 0} × {draft.cutPiece} = {draftQty} m</span></React.Fragment>
                : "No cut entered — enter a cut piece to compute the metres."}
            </span>
            <S.Btn size="sm" variant="outline" icon="Plus" disabled={!dp || !draftQty} onClick={addLine}>Add quality</S.Btn>
          </div>
          <div style={{ marginTop: 10 }}>
            {lines.length === 0 ? (
              <div style={{ fontSize: 11.5, color: T.color.textFaint }}>No qualities added yet.</div>
            ) : lines.map((l, i) => {
              const p = db.products.find((x) => x.id === l.p);
              return (
                <S.ListRow key={i} icon="Package" title={p.name + (Z.variantText(l, false) ? " · " + Z.variantText(l, false) : "")}
                  sub={l.tan + " cut × " + l.cutPiece + " m = " + l.qty + " m · " + Z.INR(l.price) + "/m"}
                  right={<span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <span style={{ fontSize: 12.5, fontWeight: T.font.wBold, fontVariantNumeric: "tabular-nums" }}>{Z.INR(l.qty * l.price)}</span>
                    <S.IconBtn name="Trash2" tone="danger" title="Remove" onClick={() => setLines(lines.filter((x, j) => j !== i))} />
                  </span>} />
              );
            })}
          </div>
        </div>
        <div style={{ borderTop: `1px solid ${T.color.border}`, paddingTop: 12, display: "grid", gridTemplateColumns: S.gridCols(vp, "1fr 1fr"), gap: 11 }}>
          <S.Field label="Payment mode">
            <S.Seg tabs={[{ key: "Normal", label: "Normal" }, { key: "Proforma", label: "Proforma (advance)" }]} val={payMode} onChange={setPayMode} />
          </S.Field>
          <S.Field label="Delivery">
            <S.Seg tabs={[{ key: "Ready Delivery", label: "Ready" }, { key: "Scheduled Delivery", label: "Scheduled" }]} val={deliveryMode} onChange={setDeliveryMode} />
          </S.Field>
          {scheduled && (
            <S.Field label="Dispatch date" required>
              <S.Input type="date" value={deliveryDate} onChange={setDeliveryDate} />
            </S.Field>
          )}
          <S.Field label="Transport"><S.Input value={transport} onChange={setTransport} placeholder="e.g. KPN Travels, Erode" /></S.Field>
          <S.Field label="Delivery place" hint="Leave blank to use the party's address"><S.Input value={deliveryPlace} onChange={setDeliveryPlace} placeholder="e.g. Godown, 12 Mill Road, Salem" /></S.Field>
        </div>
        <S.Field label="Remarks for the mill"><S.TextArea value={remarks} onChange={setRemarks} rows={2} placeholder="e.g. Visited party in Nagpur — dispatch with the Salem lot" /></S.Field>
        {lines.length > 0 && <S.TotalsBlock t={t} />}
      </div>
    </S.Modal>
  );
}
/* Oct 11: what Tally holds for this order. Nothing is sent before approval; after it the order is a Sales Order
   whose Order No. is the app's order number, with the transporter and delivery place filled in its party details. */
function TallyOrderCard({ o }) {
  const { T } = S.useApp();
  const tl = o.tally;
  const waiting = o.status === "Pending Approval";
  const never = ["Rejected", "Cancelled", "On Hold"].includes(o.status);
  return (
    <S.Card>
      <S.SectionTitle right={tl && tl.state === "blocked" ? <S.Badge tone="err">Held back</S.Badge> : tl ? <S.Badge tone="ok">In Tally</S.Badge> : <S.Badge tone="mute">Not sent</S.Badge>}>Tally sales order</S.SectionTitle>
      {tl && tl.state === "blocked" ? (
        <div style={{ fontSize: 12, color: T.color.error, lineHeight: 1.5 }}>{tl.reason}. It is sent automatically once the product is linked.</div>
      ) : !tl ? (
        <div style={{ fontSize: 12, color: T.color.textSoft, lineHeight: 1.5 }}>
          {waiting ? "Goes to Tally as a Sales Order once Admin approves it. Nothing is sent before approval."
            : never ? "This order was not approved, so it was never sent to Tally." : "Not sent to Tally yet."}
        </div>
      ) : (
        <div>
          <S.KV k="Voucher" v="Sales Order" />
          <S.KV k="Voucher no. (Tally)" v={tl.voucherNo} />
          <S.KV k="Order No. (Tally)" v={tl.orderNo} />
          <S.KV k="Transporter name" v={tl.transporterName || "—"} />
          <S.KV k="Delivery place" v={tl.deliveryPlace || "—"} />
          <S.KV k="Line / Agent name" v={tl.lineAgentName || "—"} />
          <S.KV k="Sent" v={Z.fmtDT(tl.sentAt)} />
          <div style={{ paddingTop: 8 }}>
            <div style={{ fontSize: 12, color: T.color.textSoft, marginBottom: 3 }}>Narration</div>
            <div style={{ fontSize: 12, lineHeight: 1.5, color: T.color.text, overflowWrap: "anywhere" }}>{tl.narration || "—"}</div>
          </div>
        </div>
      )}
    </S.Card>
  );
}
function OrderDetail({ id, onBack }) {
  const { T, db, act, role } = S.useApp();
  const vp = S.useVp();
  const { toast, confirm } = S.useOv();
  const [modal, setModal] = useState(null); // 'reject' | 'hold' | 'partial' | 'proforma' | 'lr'
  const [slip, setSlip] = useState(null);
  const [invOpen, setInvOpen] = useState(null);
  const [lineEdit, setLineEdit] = useState(null);
  const o = db.orders.find((x) => x.id === id);
  if (!o) return null;
  const c = db.customers.find((x) => x.id === o.customerId);
  const a = db.agents.find((x) => x.id === o.agentId);
  const t = Z.calcTotals(db, o.items);
  // Sep 16: one invoice copy per packing slip — an order can carry several
  const invs = db.invoices.filter((i) => i.orderId === o.id);
  // Sep 22: the numbered GST invoice arrives from Tally; office copies are documents only
  const tallyInv = invs.find((i) => (i.source || "tally") === "tally") || null;
  const R = Z.ROLES[role] || Z.ROLES.admin;
  const proforma = o.payMode === "Proforma";
  // Sep 22: tags are pinned once the order is approved — office and packing roles, internal only
  const canTag = (R.can.approve || R.can.dispatch) && !["Pending Approval", "On Hold", "Rejected", "Cancelled"].includes(o.status);
  const slips = Z.orderSlips(db, o.id);
  const compSlips = slips.filter((s2) => s2.status === "Completed");
  const invForSlip = (sid) => invs.find((i) => i.slipId === sid);
  const newSlip = () => setSlip(Z.emptySlip(o, act.newSlipSerial(), db));
  const canAddSlip = R.can.dispatch && ["Approved", "Packed", "Proforma Invoice", "Payment Confirmed", "Invoice Generated"].includes(o.status);
  /* Sep 16: invoice copies and proformas belong to a packing slip, so these buttons follow the
     SLIPS rather than the order stage — a slip completed late still gets its own documents. */
  const invoiceSlipBtns = (onlyPending) => compSlips.map((s2) => {
    const iv = invForSlip(s2.id);
    if (iv) return onlyPending ? null : <S.Btn key={s2.id} variant="outline" icon="ReceiptIndianRupee" onClick={() => setInvOpen(iv.id)}>Invoice copy for {s2.id}</S.Btn>;
    return <S.Btn key={s2.id} icon="ReceiptIndianRupee" onClick={() => { act.generateInvoice(o.id, s2.id); toast("Invoice copy generated for " + s2.id + " — office use only"); }}>Generate invoice copy for {s2.id}</S.Btn>;
  }).filter(Boolean);
  const proformaSlipBtns = () => compSlips.map((s2) => (
    <S.Btn key={"pf" + s2.id} icon="FileText" variant={o.proformaSlipId === s2.id ? "outline" : undefined}
      onClick={() => { act.raiseProforma(o.id, s2.id); toast("Proforma invoice raised for " + s2.id); }}>
      {o.proformaSlipId === s2.id ? "Re-raise proforma for " : "Raise proforma for "}{s2.id}
    </S.Btn>
  ));
  const addSlipBtn = canAddSlip ? <S.Btn variant="secondary" icon="Plus" onClick={newSlip}>{slips.length ? "Add another packing slip" : "Fill packing slip"}</S.Btn> : null;
  const noSlipNote = (
    <span style={{ fontSize: 11.5, color: T.color.textSoft, display: "flex", gap: 6, alignItems: "center" }}>
      <S.Icon name="Info" size={13} />No completed packing slip yet — documents are raised against a completed slip.
    </span>
  );
  /* Sep 22: the GST invoice is generated in Tally; the sync pulls it and sets Invoice Generated */
  const tallyNote = (
    <span style={{ fontSize: 11.5, color: T.color.textSoft, display: "inline-flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><S.Icon name="RefreshCcwDot" size={13} />The GST invoice is raised in Tally — the next sync pulls it and moves this order to Invoice Generated.</span>
      {R.nav.includes("tally") && (
        <S.Btn size="sm" variant="outline" icon="RefreshCcwDot" onClick={() => {
          const pulls = act.tallySyncInvoices();
          toast(pulls.length ? pulls.length + " invoice(s) pulled from Tally" : "Nothing new in Tally yet", pulls.length ? "ok" : "info");
        }}>Sync with Tally now</S.Btn>
      )}
    </span>
  );
  const packed = Z.orderPacked(db, o.id);
  const ordered = o.items.reduce((s2, it) => s2 + (it.lineStatus === "rejected" ? 0 : it.qty), 0);
  const [cutEdit, setCutEdit] = useState(o.cutLength ? String(o.cutLength) : "");
  const noRights = (what) => <span style={{ fontSize: 12, color: T.color.textSoft, display: "flex", gap: 6, alignItems: "center" }}><S.Icon name="Lock" size={13} />The {R.label} role cannot {what} orders.</span>;
  const approvalSet = (
    <React.Fragment>
      <S.Btn icon="CheckCircle2" onClick={() => confirm({ title: "Approve order?", confirmLabel: "Approve order", body: `All ${o.items.length} line items of ${o.orderNo} will be approved and released for packing.`, onYes: () => { act.approveOrder(o.id); toast("Order approved — ready for packing"); } })}>Approve order</S.Btn>
      <S.Btn variant="secondary" icon="ListChecks" onClick={() => setModal("partial")}>Partial approval</S.Btn>
      <S.Btn variant="outline" icon="PauseCircle" onClick={() => setModal("hold")}>Put on hold</S.Btn>
      <S.Btn variant="destructive" icon="XCircle" onClick={() => setModal("reject")}>Reject order</S.Btn>
    </React.Fragment>
  );
  const actionBtns = () => {
    switch (o.status) {
      case "Pending Approval": return R.can.approve ? approvalSet : noRights("approve");
      case "Approved":
        // The packing slip is filled in on the mill's own bill paper, opened straight from here
        if (!R.can.dispatch) return noRights("progress");
        return (
          <React.Fragment>
            <S.Btn icon="PackageOpen" onClick={newSlip}>Fill packing slip</S.Btn>
            {slips.map((s2) => (
              <S.Btn key={s2.id} variant="outline" icon="FileText" onClick={() => setSlip(JSON.parse(JSON.stringify(s2)))}>Open {s2.id}</S.Btn>
            ))}
          </React.Fragment>
        );
      case "Packed":
        /* Sep 16: proforma and invoice copies are raised PER packing slip — several slips,
           several documents, each priced from its own slip. */
        if (proforma) return R.can.verifyPayment
          ? (
            <React.Fragment>
              {proformaSlipBtns()}
              {!compSlips.length && noSlipNote}
              {addSlipBtn}
            </React.Fragment>
          )
          : noRights("invoice");
        return (R.can.dispatch || R.can.verifyPayment)
          ? (
            <React.Fragment>
              {invoiceSlipBtns()}
              {!compSlips.length && noSlipNote}
              {compSlips.length > 0 && tallyNote}
              {addSlipBtn}
            </React.Fragment>
          )
          : noRights("invoice");
      case "Proforma Invoice": return R.can.verifyPayment
        ? (
          <React.Fragment>
            <S.Btn icon="BadgeCheck" onClick={() => setModal("proforma")}>Record payment receipt</S.Btn>
            {proformaSlipBtns()}
            {addSlipBtn}
          </React.Fragment>
        )
        : noRights("confirm payment on");
      case "Payment Confirmed": return (R.can.dispatch || R.can.verifyPayment)
        ? (
          <React.Fragment>
            {invoiceSlipBtns()}
            {!compSlips.length && noSlipNote}
            {compSlips.length > 0 && tallyNote}
            {addSlipBtn}
          </React.Fragment>
        )
        : noRights("invoice");
      case "Invoice Generated":
        // Dispatch is driven by the accountant entering the LR number in Tally
        return R.can.dispatch
          ? (
            <React.Fragment>
              <S.Btn icon="Truck" onClick={() => setModal("lr")}>Enter LR number (Tally)</S.Btn>
              {/* a slip completed after the first copy still gets its own invoice copy */}
              {invoiceSlipBtns(true)}
              {addSlipBtn}
            </React.Fragment>
          )
          : noRights("dispatch");
      case "Dispatched": return R.can.verifyPayment
        ? (
          <React.Fragment>
            <S.Btn icon="Archive" onClick={() => confirm({ title: "Close order?", confirmLabel: "Close order", body: "Close after the invoice is settled. The order becomes read-only.", onYes: () => { act.advanceOrder(o.id, "Closed", ""); toast("Order closed"); } })}>Close order</S.Btn>
            {invoiceSlipBtns(true)}
          </React.Fragment>
        )
        : noRights("close");
      case "On Hold":
        if (!R.can.approve) return noRights("approve");
        return (
          <React.Fragment>
            <S.Btn icon="Play" onClick={() => { act.advanceOrder(o.id, "Pending Approval", "Resumed from hold"); toast("Order resumed for approval"); }}>Resume approval</S.Btn>
            <S.Btn variant="destructive" icon="XCircle" onClick={() => setModal("reject")}>Reject order</S.Btn>
          </React.Fragment>
        );
      default: return <span style={{ fontSize: 12, color: T.color.textSoft }}>No further actions — order is {o.status.toLowerCase()}.</span>;
    }
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <S.Btn variant="ghost" size="sm" icon="ArrowLeft" onClick={onBack}>All orders</S.Btn>
        <div style={{ fontSize: T.type.h2.s, fontWeight: T.type.h2.w }}>{Z.orderRef(o)}</div>
        {o.lr && <S.Badge tone="info">LR {o.lr}</S.Badge>}
        <S.Chip state={o.status} />
        {o.partial && <S.Badge tone="warn">Partially approved</S.Badge>}
        <S.Badge tone={proforma ? "ok" : "mute"}>{proforma ? "Proforma payment" : "Normal payment"}</S.Badge>
        {o.placedBy && o.placedBy !== "Customer" && <S.Badge tone="info">Placed by {o.placedBy}</S.Badge>}
        {(o.tags || []).map((tg) => <TagBadge key={tg} tag={tg} />)}
        {canTag && <S.Btn size="sm" variant="ghost" icon="Tag" onClick={() => setModal("tag")}>{(o.tags || []).length ? "Edit tags" : "Add tag"}</S.Btn>}
        <div style={{ flex: 1 }} />
        {tallyInv
          ? <S.Badge tone="info">Tally invoice {tallyInv.id}</S.Badge>
          : invs.length > 0 && <S.Badge tone="mute">Invoice copy raised</S.Badge>}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: S.gridCols(vp, "minmax(0,1.65fr) minmax(0,1fr)"), gap: T.space.gap, alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
          <S.Card pad={0}>
            <div style={{ padding: `${T.space.cardPad}px ${T.space.cardPad}px 6px` }}><S.SectionTitle>Line items</S.SectionTitle></div>
            {o.items.map((it, i) => {
              const p = db.products.find((x) => x.id === it.p);
              const rejected = it.lineStatus === "rejected";
              return (
                <div key={i} style={{ padding: `10px ${T.space.cardPad}px`, borderTop: `1px solid ${T.color.border}`, opacity: rejected ? 0.75 : 1 }}>
                  <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: T.font.wSemi, textDecoration: rejected ? "line-through" : "none" }}>{p.name}</div>
                      <div style={{ fontSize: 11, color: T.color.textSoft, marginTop: 2 }}>{[Z.variantText(it), p.shortNo, it.tan ? it.tan + " tan × " + it.cutPiece + " m" : it.cutLen ? "Cut " + it.cutLen + " m" : ""].filter(Boolean).join(" · ")}</div>
                      {rejected && <div style={{ fontSize: 11.5, color: T.color.error, background: T.color.errorBg, borderRadius: 7, padding: "4px 9px", marginTop: 5, display: "inline-flex", gap: 5, alignItems: "center" }}><S.Icon name="XCircle" size={12} />{it.rejectReason}</div>}
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div style={{ fontSize: 12, color: T.color.textMid, fontVariantNumeric: "tabular-nums" }}>{it.qty} m × {Z.INR(it.price)}</div>
                      <div style={{ fontSize: 13.5, fontWeight: T.font.wBold, fontVariantNumeric: "tabular-nums", textDecoration: rejected ? "line-through" : "none" }}>{Z.INR(it.qty * it.price)}</div>
                    </div>
                  </div>
                </div>
              );
            })}
            <div style={{ padding: T.space.cardPad, borderTop: `1px solid ${T.color.border}`, background: T.color.bgSubtle }}>
              <S.TotalsBlock hideTax t={proforma && o.proforma ? Z.withProforma(t, o.proforma.pct) : t} />
            </div>
          </S.Card>
          <S.Card>
            <S.SectionTitle>Actions</S.SectionTitle>
            <div style={{ display: "flex", gap: 9, flexWrap: "wrap", alignItems: "center" }}>{actionBtns()}</div>
            {/* Documents & edits — MoM asks for edit and print options on orders, packing slips and invoices */}
            <div style={{ marginTop: 12, paddingTop: 11, borderTop: `1px solid ${T.color.border}` }}>
              <div style={{ fontSize: 10.5, fontWeight: T.font.wBold, color: T.color.textFaint, letterSpacing: "0.06em", marginBottom: 8 }}>DOCUMENTS & EDITS</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <S.Btn size="sm" variant="outline" icon="Printer" onClick={() => printOrder(db, o, t)}>Print order</S.Btn>
                {/* Sep 16: proforma print/download removed from the approval screen — the proforma
                    belongs to its packing slip and is printed from there. */}
                {R.can.approve && !["Closed", "Cancelled", "Rejected"].includes(o.status) && (
                  <S.Btn size="sm" variant="outline" icon="Pencil" onClick={() => setLineEdit(o.items.map((it) => ({ qty: it.qty, price: it.price })))}>Edit order lines</S.Btn>
                )}
                {slips.map((s2) => (
                  <S.Btn key={s2.id} size="sm" variant="outline" icon="PackageOpen" onClick={() => setSlip(JSON.parse(JSON.stringify(s2)))}>
                    {s2.status === "Completed" ? "Edit / print " + s2.id : "Open " + s2.id}
                  </S.Btn>
                ))}
                {canAddSlip && (
                  <S.Btn size="sm" variant="secondary" icon="Plus" onClick={newSlip}>Add packing slip</S.Btn>
                )}
                {/* Sep 16: the proforma belongs to its packing slip — printed and downloaded per slip,
                    never from the approval stage. */}
                {compSlips.map((s2) => (
                  <React.Fragment key={"pf" + s2.id}>
                    <S.Btn size="sm" variant="outline" icon="FileText" onClick={() => printProforma(db, o, t, s2)}>Print proforma · {s2.id}</S.Btn>
                    <S.Btn size="sm" variant="ghost" icon="Download" onClick={() => { printProforma(db, o, t, s2); toast("Proforma for " + s2.id + " ready to save as PDF"); }}>Download proforma · {s2.id}</S.Btn>
                  </React.Fragment>
                ))}
                {invs.map((iv) => {
                  const tally = (iv.source || "tally") === "tally";
                  const tail = iv.slipId ? " · " + iv.slipId : "";
                  return (
                    <React.Fragment key={iv.id}>
                      <S.Btn size="sm" variant="outline" icon="ReceiptIndianRupee" onClick={() => setInvOpen(iv.id)}>{tally ? "Tally invoice " + iv.id : "Review / edit copy" + tail}</S.Btn>
                      <S.Btn size="sm" variant="outline" icon="Printer" onClick={() => printInvoice(db, iv)}>{tally ? "Print " + iv.id : "Print copy" + tail}</S.Btn>
                    </React.Fragment>
                  );
                })}
                {!invs.length && <span style={{ fontSize: 11.5, color: T.color.textFaint }}>Invoice documents appear once a copy is raised against a packing slip.</span>}
              </div>
            </div>
            {o.status === "Rejected" && <div style={{ marginTop: 10, fontSize: 12.5, color: T.color.error, background: T.color.errorBg, borderRadius: T.radius.input, padding: "8px 12px", lineHeight: 1.5 }}><b>Rejection reason:</b> {o.rejectReason}</div>}
            {o.status === "On Hold" && <div style={{ marginTop: 10, fontSize: 12.5, color: Z.SEM.orange, background: Z.SEM.orangeBg, borderRadius: T.radius.input, padding: "8px 12px", lineHeight: 1.5 }}><b>On hold:</b> {o.holdReason}</div>}
          </S.Card>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
          <S.Card>
            <S.SectionTitle>Customer & agent</S.SectionTitle>
            <S.ListRow iconEl={<S.Ava name={c.business} />} title={c.business} sub={c.contact + " · " + c.mobile} />
            <S.ListRow iconEl={<S.Ava name={a.name} />} title={a.name} sub={"Agent · " + a.territory} style={{ borderBottom: "none" }} />
            <S.KV k="GST no." v={c.gstNo} />
            <S.KV k="Ship to" v={c.address} style={{ borderBottom: "none" }} />
          </S.Card>
          {(o.remarks || o.expectedDelivery || o.transport || o.delivery) && (
            <S.Card>
              <S.SectionTitle>Fulfilment details</S.SectionTitle>
              {o.delivery && <S.KV k="Delivery type" v={<span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                <S.Icon name={o.delivery.mode === "Scheduled Delivery" ? "CalendarClock" : "Zap"} size={13} color={T.color.primary} />{o.delivery.mode}
              </span>} />}
              {o.delivery && o.delivery.date && <S.KV k="Scheduled dispatch" v={Z.fmtDate(o.delivery.date)} />}
              {o.expectedDelivery && <S.KV k="Expected delivery" v={Z.fmtDate(o.expectedDelivery)} />}
              {o.transport && <S.KV k="Transport" v={o.transport} />}
              {o.deliveryPlace && <S.KV k="Delivery place" v={o.deliveryPlace} />}
              {o.remarks && <S.KV k="Customer remarks" v={o.remarks} style={{ borderBottom: "none" }} />}
            </S.Card>
          )}
          <TallyOrderCard o={o} />
          <S.Card>
            <S.SectionTitle right={o.cutLength ? <S.Badge tone="mute">Cut {o.cutLength} m</S.Badge> : undefined}>Packing slips</S.SectionTitle>
            {slips.length === 0
              ? <div style={{ fontSize: 12, color: T.color.textSoft, lineHeight: 1.5 }}>
                  No slip raised yet. Packed metres routinely differ from ordered metres — the invoice follows the slip.
                  {canAddSlip && <div style={{ marginTop: 9 }}><S.Btn size="sm" variant="outline" icon="PackageOpen" onClick={newSlip}>Fill packing slip</S.Btn></div>}
                </div>
              : slips.map((s2) => {
                const st = Z.slipTotals(s2);
                return <S.ListRow key={s2.id} icon="PackageOpen" title={s2.id + " · " + s2.packingType} sub={Z.fmtDate(s2.date) + " · " + st.pieces + " pcs"}
                  onClick={() => setSlip(JSON.parse(JSON.stringify(s2)))}
                  right={<div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3 }}>
                    <b style={{ fontSize: 12.5, fontVariantNumeric: "tabular-nums" }}>{st.metres} m</b>
                    <S.Badge tone={s2.status === "Completed" ? "ok" : "warn"}>{s2.status}</S.Badge>
                  </div>} />;
              })}
            {slips.length > 0 && canAddSlip && (
              <div style={{ marginTop: 9 }}>
                <S.Btn size="sm" variant="outline" icon="Plus" onClick={newSlip}>Add another packing slip</S.Btn>
              </div>
            )}
            {packed.metres > 0 && (
              <div style={{ marginTop: 9, paddingTop: 9, borderTop: `1px dashed ${T.color.border}`, display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                <span style={{ color: T.color.textMid }}>Ordered {ordered} m · Packed</span>
                <b style={{ color: packed.metres < ordered ? T.color.pending : T.color.success }}>{packed.metres} m</b>
              </div>
            )}
          </S.Card>
          <S.Card>
            <S.SectionTitle>Order timeline</S.SectionTitle>
            <S.Timeline order={o} />
          </S.Card>
        </div>
      </div>
      {modal === "reject" && <ReasonModal title="Reject order" icon="XCircle" label="Reason shared with the customer" cta="Reject order" danger
        onClose={() => setModal(null)} onDone={(r) => { act.rejectOrder(o.id, r); setModal(null); toast("Order rejected"); }} />}
      {modal === "hold" && <ReasonModal title="Put order on hold" icon="PauseCircle" label="Hold reason (visible to customer & agent)" cta="Put on hold"
        onClose={() => setModal(null)} onDone={(r) => { act.holdOrder(o.id, r); setModal(null); toast("Order put on hold"); }} />}
      {modal === "partial" && <PartialModal o={o} onClose={() => setModal(null)} />}
      {modal === "tag" && <TagModal o={o} onClose={() => setModal(null)} />}
      {modal === "proforma" && <ProformaVerifyModal o={o} onClose={() => setModal(null)} />}
      {slip && <PackingSlipEditor slip={slip} onClose={() => setSlip(null)} />}
      {invOpen && <InvoiceDrawer inv={db.invoices.find((i) => i.id === invOpen)} onClose={() => setInvOpen(null)} />}
      {lineEdit && (
        <S.Modal title={"Edit " + o.orderNo} icon="Pencil" w={560} onClose={() => setLineEdit(null)}
          footer={<React.Fragment><S.Btn variant="ghost" onClick={() => setLineEdit(null)}>Cancel</S.Btn>
            <S.Btn icon="Check" onClick={() => {
              act.editOrderLines(o.id, lineEdit.map((l) => ({ qty: Number(l.qty) || 0, price: Number(l.price) || 0 })), Number(cutEdit) || o.cutLength);
              setLineEdit(null); toast("Order updated");
            }}>Save changes</S.Btn></React.Fragment>}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ fontSize: 11.5, color: T.color.textMid, lineHeight: 1.5 }}>Quantities and rates can be corrected while the order is live. If an invoice already exists it is restated from the packing slip automatically.</div>
            {o.items.map((it, i) => {
              const p = db.products.find((x) => x.id === it.p);
              return (
                <div key={i} style={{ border: `1px solid ${T.color.border}`, borderRadius: T.radius.input, padding: 11 }}>
                  <div style={{ fontSize: 12.5, fontWeight: T.font.wSemi, marginBottom: 8 }}>{p.name} {Z.variantText(it, false) && <span style={{ fontWeight: 400, color: T.color.textSoft }}>· {Z.variantText(it, false)}</span>}</div>
                  <div style={{ display: "grid", gridTemplateColumns: S.gridCols(vp, "1fr 1fr 1fr", "1fr 1fr"), gap: 10 }}>
                    <S.Field label={"Quantity (" + (p.units === "Kgs" ? "kg" : "m") + ")"}>
                      <S.Input type="number" value={lineEdit[i].qty} onChange={(v) => setLineEdit(lineEdit.map((l, j) => (j === i ? { ...l, qty: v } : l)))} />
                    </S.Field>
                    <S.Field label="Rate (₹)">
                      <S.Input type="number" value={lineEdit[i].price} onChange={(v) => setLineEdit(lineEdit.map((l, j) => (j === i ? { ...l, price: v } : l)))} />
                    </S.Field>
                    <S.Field label="Line value"><div style={{ height: T.space.controlH, display: "flex", alignItems: "center", fontWeight: T.font.wBold, fontVariantNumeric: "tabular-nums" }}>{Z.INR((Number(lineEdit[i].qty) || 0) * (Number(lineEdit[i].price) || 0))}</div></S.Field>
                  </div>
                </div>
              );
            })}
            <S.Field label="Cut length (m)" hint="Optional — blank means no cut instruction"><S.Input type="number" value={cutEdit} onChange={setCutEdit} placeholder={"e.g. " + Z.DEFAULT_CUT_LENGTH} /></S.Field>
          </div>
        </S.Modal>
      )}
      {modal === "lr" && (
        <ReasonModal title="Enter LR number from Tally" icon="Truck" label="LR / docket number" cta="Mark dispatched"
          onClose={() => setModal(null)} onDone={(lr) => { act.setLR(o.id, lr); setModal(null); toast("LR " + lr + " recorded — order dispatched"); }} />
      )}
    </div>
  );
}
/* ---------- order tags (Sep 22): internal labels for the office, never shown to the party or agent ---------- */
function TagBadge({ tag, size }) {
  const { T } = S.useApp();
  const hot = /urgent|hold/i.test(tag);
  const sm = size === "sm";
  // the brand badge pair is unreadable on dark surfaces — non-urgent tags use the icon-tile pair (light pink / dark red)
  const calm = { background: T.color.kpiIconBg, color: T.color.kpiIconFg };
  return (
    <S.Badge tone={hot ? "err" : "brand"} style={{ display: "inline-flex", alignItems: "center", gap: 4, ...(hot ? {} : calm), ...(sm ? { fontSize: 9.5, padding: "1px 7px" } : {}) }}>
      <S.Icon name="Tag" size={sm ? 9 : 10} sw={2.6} />{tag}
    </S.Badge>
  );
}
function TagModal({ o, onClose }) {
  const { T, act } = S.useApp();
  const { toast } = S.useOv();
  const [tags, setTags] = useState((o.tags || []).slice());
  const [custom, setCustom] = useState("");
  const presets = Z.ORDER_TAGS.concat(tags.filter((t) => Z.ORDER_TAGS.indexOf(t) === -1));
  const toggle = (t) => setTags(tags.indexOf(t) !== -1 ? tags.filter((x) => x !== t) : tags.concat(t));
  const add = () => { const v = custom.trim(); if (!v) return; if (tags.indexOf(v) === -1) setTags(tags.concat(v)); setCustom(""); };
  return (
    <S.Modal title={"Tag " + o.orderNo} icon="Tag" w={440} onClose={onClose}
      footer={<React.Fragment><S.Btn variant="ghost" onClick={onClose}>Cancel</S.Btn>
        <S.Btn icon="Check" onClick={() => { act.setOrderTags(o.id, tags); toast(tags.length ? "Tags saved — " + tags.join(", ") : "Tags cleared"); onClose(); }}>Save tags</S.Btn></React.Fragment>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
        <div style={{ fontSize: 11.5, color: T.color.textMid, lineHeight: 1.5, display: "flex", gap: 7 }}>
          <S.Icon name="Lock" size={13} style={{ marginTop: 1, flexShrink: 0 }} />Internal only — tags help the office manage the order and are never shown to the party or agent.
        </div>
        <S.Field label="Tags">
          <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
            {presets.map((t) => {
              const on = tags.indexOf(t) !== -1;
              return (
                <button key={t} type="button" onClick={() => toggle(t)} style={{
                  border: `1.5px solid ${on ? T.color.primary : T.color.border}`, background: on ? T.color.primarySoft : T.color.bgSurface,
                  color: on ? T.color.primary : T.color.textMid, borderRadius: 999, padding: "6px 12px", fontSize: 12,
                  fontWeight: on ? T.font.wBold : T.font.wMed, cursor: "pointer", fontFamily: T.font.family, display: "inline-flex", gap: 6, alignItems: "center",
                }}>{on && <S.Icon name="Check" size={12} sw={3} />}{t}</button>
              );
            })}
          </div>
        </S.Field>
        <S.Field label="Add your own" hint="Press Add or Enter">
          <div style={{ display: "flex", gap: 8 }}>
            <div style={{ flex: 1 }} onKeyDown={(e) => { if (e.key === "Enter") add(); }}><S.Input value={custom} onChange={setCustom} placeholder="e.g. Export lot" /></div>
            <S.Btn variant="outline" icon="Plus" onClick={add}>Add</S.Btn>
          </div>
        </S.Field>
      </div>
    </S.Modal>
  );
}
function ProformaVerifyModal({ o, onClose }) {
  const { db, act } = S.useApp();
  const { toast } = S.useOv();
  const t0 = Z.calcTotals(db, o.items);
  const t = o.proforma ? Z.withProforma(t0, o.proforma.pct) : t0;
  const [f, setF] = useState({ method: "Bank Transfer", ref: "", amount: t.total, notes: "" });
  const [err, setErr] = useState({});
  return (
    <S.Modal title="Confirm proforma advance" icon="BadgeCheck" w={440} onClose={onClose}
      footer={<React.Fragment><S.Btn variant="ghost" onClick={onClose}>Cancel</S.Btn>
        <S.Btn icon="Check" onClick={() => {
          const e = {};
          if (!f.ref.trim()) e.ref = "Reference number is required";
          if (!(f.amount > 0)) e.amount = "Enter an amount above ₹0";
          setErr(e); if (Object.keys(e).length) return;
          act.confirmProformaPayment(o.id, f); toast("Advance payment confirmed — order moves to packing"); onClose();
        }}>Confirm payment</S.Btn></React.Fragment>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
        <S.KV k="Order" v={o.id} />
        <S.KV k="Advance expected" v={<b>{Z.INR(t.total)}</b>} />
        {o.proforma && <S.KV k="Proforma offer" v={o.proforma.label} />}
        <S.Field label="Payment method"><S.Select value={f.method} onChange={(v) => setF({ ...f, method: v })} options={Z.PAY_METHODS} /></S.Field>
        <S.Field label="Reference no." required error={err.ref}><S.Input value={f.ref} onChange={(v) => setF({ ...f, ref: v })} placeholder="UTR / UPI ref" error={err.ref} /></S.Field>
        <S.Field label="Amount received (₹)" required error={err.amount}><S.Input type="number" value={f.amount} onChange={(v) => setF({ ...f, amount: Number(v) })} error={err.amount} /></S.Field>
        <S.Field label="Notes"><S.Input value={f.notes} onChange={(v) => setF({ ...f, notes: v })} placeholder="Optional" /></S.Field>
      </div>
    </S.Modal>
  );
}
function ReasonModal({ title, icon, label, cta, danger, onClose, onDone }) {
  const [r, setR] = useState("");
  const [err, setErr] = useState("");
  return (
    <S.Modal title={title} icon={icon} w={440} onClose={onClose}
      footer={<React.Fragment><S.Btn variant="ghost" onClick={onClose}>Cancel</S.Btn>
        <S.Btn variant={danger ? "destructive" : "primary"} onClick={() => { if (!r.trim()) { setErr("A reason is required"); return; } onDone(r.trim()); }}>{cta}</S.Btn></React.Fragment>}>
      <S.Field label={label} required error={err}><S.TextArea value={r} onChange={(v) => { setR(v); setErr(""); }} rows={3} error={err} placeholder="e.g. Requested shade unavailable until next dye lot" /></S.Field>
    </S.Modal>
  );
}
function PartialModal({ o, onClose }) {
  const { T, db, act } = S.useApp();
  const { toast } = S.useOv();
  const [lines, setLines] = useState(o.items.map(() => ({ ok: true, reason: "" })));
  const invalid = lines.some((l) => !l.ok && !l.reason.trim());
  const allRejected = lines.every((l) => !l.ok);
  return (
    <S.Modal title="Partial approval" icon="ListChecks" w={580} onClose={onClose}
      footer={<React.Fragment><S.Btn variant="ghost" onClick={onClose}>Cancel</S.Btn>
        <S.Btn disabled={invalid} icon="Check" onClick={() => {
          act.partialApprove(o.id, lines);
          toast(allRejected ? "All lines rejected — order rejected" : "Partially fulfilled — ready items released");
          onClose();
        }}>{allRejected ? "Reject entire order" : "Confirm decisions"}</S.Btn></React.Fragment>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ fontSize: 12, color: T.color.textSoft }}>Approve or reject each line. Rejected lines need a reason the customer will see.</div>
        {o.items.map((it, i) => {
          const p = db.products.find((x) => x.id === it.p);
          const l = lines[i];
          return (
            <div key={i} style={{ border: `1px solid ${T.color.border}`, borderRadius: T.radius.input + 2, padding: 12 }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 160 }}>
                  <div style={{ fontSize: 13, fontWeight: T.font.wSemi }}>{p.name}</div>
                  <div style={{ fontSize: 11, color: T.color.textSoft }}>{[Z.variantText(it, false), it.qty + " m", Z.INR(it.qty * it.price)].filter(Boolean).join(" · ")}</div>
                </div>
                <S.Seg tabs={[{ key: "ok", label: "Approve" }, { key: "no", label: "Reject" }]} val={l.ok ? "ok" : "no"}
                  onChange={(k) => setLines(lines.map((x, j) => (j === i ? { ...x, ok: k === "ok" } : x)))} />
              </div>
              {!l.ok && (
                <div style={{ marginTop: 9 }}>
                  <S.Input value={l.reason} placeholder="Rejection reason (required)" error={!l.reason.trim()}
                    onChange={(v) => setLines(lines.map((x, j) => (j === i ? { ...x, reason: v } : x)))} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </S.Modal>
  );
}

/* ---------- printable documents: exact replicas of the mill's own pads ----------
   Layouts, cell order and wording come straight from the printed books (order form, copy
   invoice, packing slip). Blank rows are kept so a printout matches the pad line for line. */
const PAD_BLANK_ROWS = 16;
function padRow(cells, widths, cls) {
  let h = '<div class="grid" style="grid-template-columns:' + widths + '">';
  cells.forEach(function (c, i) {
    const last = i === cells.length - 1;
    h += '<div class="' + (cls || "td") + (last ? '" style="border-right:none' : '" style="') + (c && c.style ? ";" + c.style : "") + '">'
      + (c && c.v != null ? c.v : (typeof c === "string" ? c : "&nbsp;")) + "</div>";
  });
  return h + "</div>";
}
function printOrder(db, o, t) {
  const c = db.customers.find((x) => x.id === o.customerId);
  const ag = o.agentId ? db.agents.find((x) => x.id === o.agentId) : null;
  const W = "34px 1fr 58px 46px 46px 30px 112px";
  const live = o.items.filter((it) => it.lineStatus !== "rejected");
  let rows = live.map(function (it, i) {
    const p = db.products.find((x) => x.id === it.p);
    return padRow([
      { v: i + 1, style: "text-align:center" },
      { v: (p ? p.name : it.p) + (Z.variantText(it, false) ? " &middot; " + Z.variantText(it, false).replaceAll(" · ", " &middot; ") : "") + (it.tan ? " (" + it.tan + " cut \u00d7 " + it.cutPiece + " m)" : it.cutLen ? " (cut " + it.cutLen + " m)" : "") },
      { v: it.qty, style: "text-align:right" },
      { v: it.tan || "", style: "text-align:center" },
      { v: Math.trunc(it.price), style: "text-align:right" },
      { v: paise(it.price), style: "text-align:right" },
      { v: o.remarks && i === 0 ? o.remarks : "" },
    ], W);
  }).join("");
  for (let i = live.length; i < PAD_BLANK_ROWS; i++) rows += padRow(["", "", "", "", "", "", ""], W);
  S.printPad("Order " + o.orderNo,
    '<div class="pad">'
    + S.padHeadHtml("ORDER FORM", { jurisdiction: true, underlineTab: true })
    + '<div class="row">'
    + '<div class="cell" style="padding:0">'
    + S.padDots("Buyer's Name :", c.contact, { underline: true })
    + S.padDots("M.D.Name :", c.contact, { underline: true })
    + S.padDots("M.D. Mobile No :", c.mobile, { underline: true })
    + S.padDots("M/s.", c.business, { underline: true })
    + S.padDots("Address", c.address, { underline: true })
    + S.padDots("", c.city)
    + S.padDots("GST No.", c.gstNo || "", { underline: true })
    + "</div>"
    + '<div class="cell last" style="padding:0">'
    + S.padDots("Agent Name :", ag ? ag.name : "Direct party", { underline: true })
    + S.padDots("M/s.", ag ? ag.agency || ag.name : "")
    + S.padDots("", ag ? ag.territory : "")
    + S.padDots("", ag ? ag.mobile : "")
    + S.padDots("", ag ? ag.gstPan : "")
    + S.padDots("", "")
    + S.padDots("", "")
    + "</div></div>"
    + '<div class="row" style="align-items:flex-end">'
    + S.padDots("Indent No.", o.orderNo, { flex: 1 })
    + S.padDots("Transport", o.transport || "", { flex: 1.2 })
    + S.padDots("Date", Z.fmtDate(o.placedAt), { flex: 0.9 })
    + "</div>"
    + padRow([
      { v: "Sl.<br>No." }, { v: "DESCRIPTION" }, { v: "Mtrs." }, { v: "Bale" },
      { v: "Ex Mill Rate<br>Rs." }, { v: "<br>P." }, { v: "REMARKS" },
    ], W, "th")
    + rows
    + '<div class="row nb" style="padding:6px 7px 4px">'
    + '<div style="flex:1;font-size:9.5px;font-weight:700">Buyer\'s Signature</div>'
    + '<div style="flex:1;text-align:right;font-size:9.5px;font-weight:700">For ' + Z.SELLER.name + ",</div>"
    + "</div></div>");
}
const partsOf = (r) => (r.parts && r.parts.length ? r.parts : [{ lNo: r.lNo, metres: r.metres, pieces: r.pieces }]);
function printInvoice(db, inv) {
  // identical figures to the on-screen paper — one derivation, two renderers
  const fig = Z.invoiceFigures(db, inv);
  const o = fig.order;
  const c = db.customers.find((x) => x.id === inv.customerId);
  const tally = (inv.source || "tally") === "tally";
  const W = "28px 44px 54px 54px 1fr 50px 40px 58px 42px 26px 62px 26px";
  // Sep 24: L. No. / Metres / Pieces list one line per sort no., divided by a rule; Total Metres sums them
  const lines = (r, k, al) => '<div style="margin:-3px -4px">' + partsOf(r).map((p, j) =>
    '<div style="padding:3px 4px;text-align:' + al + (j ? ';border-top:1px solid #000' : '') + '">' + p[k] + '</div>').join("") + '</div>';
  let rows = fig.rows.map(function (r, i) {
    return padRow([
      { v: i + 1, style: "text-align:center" }, { v: lines(r, "lNo", "center") },
      { v: lines(r, "metres", "right") }, { v: r.orderNo },
      { v: r.desc }, { v: r.bale, style: "text-align:center" }, { v: lines(r, "pieces", "center") },
      { v: r.metres, style: "text-align:right;font-weight:700" },
      { v: Math.trunc(r.rate), style: "text-align:right" }, { v: paise(r.rate), style: "text-align:right" },
      { v: Math.trunc(r.amount).toLocaleString("en-IN"), style: "text-align:right" }, { v: paise(r.amount), style: "text-align:right" },
    ], W);
  }).join("");
  for (let i = fig.rows.length; i < PAD_BLANK_ROWS; i++) rows += padRow(["", "", "", "", "", "", "", "", "", "", "", ""], W);
  // The pad carries a single money line — GRAND TOTAL, inside the table's own columns
  const totalRow = padRow([
    { v: "" }, { v: "" }, { v: "" }, { v: "" }, { v: "" }, { v: "" }, { v: "" }, { v: "" },
    { v: "GRAND TOTAL", style: "text-align:right;font-weight:800;font-size:8.6px;overflow:visible" }, { v: "" },
    { v: Math.trunc(fig.total).toLocaleString("en-IN"), style: "text-align:right;font-weight:800" },
    { v: paise(fig.total), style: "text-align:right;font-weight:800" },
  ], W);
  const narr = Z.tallyNarration(o, fig); // Oct 11: same narration Tally carries
  S.printPad((o ? "Invoice copy " + o.orderNo : "Invoice copy"),
    '<div class="pad" style="background:#FBF3C4">'
    + S.padHeadHtml(tally ? "INVOICE" : "COPY INVOICE", { oneLineAddr: true, emailLine: true })
    + '<div class="row" style="align-items:flex-end">'
    // Sep 12: no number of the app's own — blank unless the record itself came from Tally
    + S.padDots("INVOICE No.", tally ? inv.id : "", { flex: 1.6 })
    + S.padDots("DATE", Z.fmtDate(inv.date), { flex: 1.6 })
    + '<div class="cell last" style="flex:0 0 96px;border-left:1px solid #000;border-right:none"><span class="lbl">No.</span><div class="val">'
    + (tally ? String(inv.id).replaceAll(/\D/g, "") : "") + '</div></div>'
    + "</div>"
    + '<div class="row">'
    + '<div class="cell" style="padding:0">' + S.padDots("Drawee M/s", c.business) + S.padDots("", c.address) + "</div>"
    + '<div class="cell last" style="padding:0">' + S.padDots("Transport :", (o && o.transport) || "") + S.padDots("Booked to :", c.city) + "</div>"
    + "</div>"
    + '<div class="grid" style="grid-template-columns:' + W + '">'
    + '<div class="th" style="grid-row:span 2">S.<br>No.</div><div class="th" style="grid-row:span 2">L. No.</div>'
    + '<div class="th" style="grid-row:span 2">Metres</div>'
    + '<div class="th" style="grid-row:span 2">Order<br>No.</div><div class="th" style="grid-row:span 2">Description of Goods</div>'
    + '<div class="th" style="grid-row:span 2">Bale No.</div><div class="th" style="grid-row:span 2">Pieces</div>'
    + '<div class="th" style="grid-row:span 2">Total<br>Metres</div>'
    + '<div class="th" style="grid-column:span 2">Rate per Mtr.</div>'
    + '<div class="th" style="grid-column:span 2;border-right:none">Amount</div>'
    + '<div class="th">Rs.</div><div class="th">Ps.</div><div class="th">Rs.</div><div class="th" style="border-right:none">Ps.</div>'
    + "</div>"
    + rows + totalRow
    + (narr.text ? '<div class="row" style="padding:5px 7px;font-size:9px"><b>Narration :&nbsp;</b>' + narr.text.replaceAll("&", "&amp;").replaceAll("<", "&lt;") + "</div>" : "")
    + '<div class="row nb" style="padding:5px 7px 2px"><div style="flex:1;text-align:right;font-size:9.5px;font-weight:700">For ' + Z.SELLER.name + ',</div></div>'
    + '<div class="row nb" style="padding:0 7px 5px"><div style="flex:1;text-align:center;font-size:9.5px">Authorised Signature</div></div>'
    + "</div>");
}
/* Proforma invoice (Sep 12) — its own downloadable, printable document, raised against an
   order awaiting advance payment. Drawn on the same pad as the copy invoice, so the office
   handles one familiar form; it carries the order no., bale nos. and dates, never a GST number. */
function printProforma(db, o, t, slip) {
  const c = db.customers.find((x) => x.id === o.customerId);
  const ag = o.agentId ? db.agents.find((x) => x.id === o.agentId) : null;
  /* Sep 16: a proforma belongs to ONE packing slip — its lines, bale no. and advance come from
     that slip. Without a slip it falls back to the ordered lines. */
  const bales = slip ? String(slip.serialNo || "") : Z.orderSlips(db, o.id).map((s2) => s2.serialNo).filter(Boolean).join(", ");
  const W = "28px 44px 54px 1fr 50px 44px 60px 42px 26px 62px 26px";
  const live = o.items.filter((it) => it.lineStatus !== "rejected");
  let pfRows;
  if (slip) {
    pfRows = (slip.qualities || []).map(function (qq) {
      const groups = Z.sortTotals(qq);
      if (!groups.length) return null;
      const metres = Math.round(groups.reduce((x, g) => x + g.metres, 0) * 100) / 100;
      const pcs = groups.reduce((x, g) => x + g.pieces, 0);
      const line = Z.lineForQuality(db, o, qq);
      const p = line ? db.products.find((x) => x.id === line.p) : null;
      const rate = Number(qq.rate) > 0 ? Number(qq.rate) : (line ? line.price : 0);
      return { lNo: Z.sortNosOf(qq).join(", ") || (p ? p.shortNo : ""), desc: qq.quality || (p ? p.name : ""), pieces: pcs, metres, rate, p: line ? line.p : "" };
    }).filter(Boolean);
  } else {
    pfRows = live.map(function (it) {
      const p = db.products.find((x) => x.id === it.p);
      return { lNo: p ? p.shortNo : "", desc: (p ? p.name : it.p) + (Z.variantText(it, false) ? " &middot; " + Z.variantText(it, false).replaceAll(" · ", " &middot; ") : ""), pieces: it.tan || "", metres: it.qty, rate: it.price, p: it.p };
    });
  }
  // money for the printed paper: slip-derived lines re-price through the same totals engine
  const pfT = slip
    ? (function () {
      const base = Z.calcTotals(db, pfRows.map((r) => ({ p: r.p, qty: r.metres, price: r.rate, lineStatus: "approved" })));
      return o.proforma ? Z.withProforma(base, o.proforma.pct) : base;
    })()
    : t;
  let rows = pfRows.map(function (r, i) {
    return padRow([
      { v: i + 1, style: "text-align:center" },
      { v: r.lNo, style: "text-align:center" },
      { v: o.orderNo },
      { v: r.desc },
      { v: bales || "", style: "text-align:center" },
      { v: r.pieces || "", style: "text-align:center" },
      { v: r.metres, style: "text-align:right" },
      { v: Math.trunc(r.rate), style: "text-align:right" }, { v: paise(r.rate), style: "text-align:right" },
      { v: Math.trunc(r.metres * r.rate).toLocaleString("en-IN"), style: "text-align:right" },
      { v: paise(r.metres * r.rate), style: "text-align:right" },
    ], W);
  }).join("");
  for (let i = pfRows.length; i < PAD_BLANK_ROWS; i++) rows += padRow(["", "", "", "", "", "", "", "", "", "", ""], W);
  const totalRow = padRow([
    { v: "" }, { v: "" }, { v: "" }, { v: "" }, { v: "" }, { v: "" }, { v: "" },
    { v: "ADVANCE PAYABLE", style: "text-align:right;font-weight:800;font-size:8.2px;overflow:visible" }, { v: "" },
    { v: Math.trunc(pfT.total).toLocaleString("en-IN"), style: "text-align:right;font-weight:800" },
    { v: paise(pfT.total), style: "text-align:right;font-weight:800" },
  ], W);
  S.printPad("Proforma " + o.orderNo + (slip ? " · " + slip.id : ""),
    '<div class="pad">'
    + S.padHeadHtml("PROFORMA INVOICE", { oneLineAddr: true, emailLine: true })
    + '<div class="row" style="align-items:flex-end">'
    + S.padDots("ORDER No.", o.orderNo, { flex: 1.6 })
    + S.padDots("DATE", Z.fmtDate(o.placedAt), { flex: 1.6 })
    + '<div class="cell last" style="flex:0 0 96px;border-left:1px solid #000;border-right:none"><span class="lbl">' + (slip ? "Packing Slip" : "Bale No.") + '</span><div class="val">' + (slip ? slip.id : (bales || "")) + '</div></div>'
    + "</div>"
    + '<div class="row">'
    + '<div class="cell" style="padding:0">' + S.padDots("Drawee M/s", c.business) + S.padDots("GST No.", c.gstNo || "") + "</div>"
    + '<div class="cell last" style="padding:0">' + S.padDots("Agent :", ag ? ag.name : "Direct party") + S.padDots("Transport :", o.transport || "") + "</div>"
    + "</div>"
    + '<div class="row"><div class="cell last" style="padding:2px 5px;font-size:9.5px">' + (o.cutLength ? 'Cut : <b>' + o.cutLength + ' m per piece</b> &nbsp;&middot;&nbsp; ' : '') + 'Delivery : <b>' + ((o.delivery && o.delivery.mode) || "Ready Delivery") + (o.delivery && o.delivery.date ? " (" + Z.fmtDate(o.delivery.date) + ")" : "") + '</b></div></div>'
    + '<div class="grid" style="grid-template-columns:' + W + '">'
    + '<div class="th" style="grid-row:span 2">S.<br>No.</div><div class="th" style="grid-row:span 2">L. No.</div>'
    + '<div class="th" style="grid-row:span 2">Order<br>No.</div><div class="th" style="grid-row:span 2">Description of Goods</div>'
    + '<div class="th" style="grid-row:span 2">Bale No.</div><div class="th" style="grid-row:span 2">Pieces</div>'
    + '<div class="th" style="grid-row:span 2">Metres</div>'
    + '<div class="th" style="grid-column:span 2">Rate per Mtr.</div>'
    + '<div class="th" style="grid-column:span 2;border-right:none">Amount</div>'
    + '<div class="th">Rs.</div><div class="th">Ps.</div><div class="th">Rs.</div><div class="th" style="border-right:none">Ps.</div>'
    + "</div>"
    + rows + totalRow
    + '<div class="row"><div class="cell last" style="padding:3px 5px;font-size:8.6px">Raised for advance payment only. This is not a tax invoice — the GST invoice is issued separately from Tally on dispatch.</div></div>'
    + '<div class="row nb" style="padding:6px 7px 4px;font-size:9.5px;font-weight:700">'
    + '<div style="flex:1">Buyer\'s Signature</div><div style="flex:1;text-align:right">For ' + Z.SELLER.name + ',</div>'
    + "</div></div>");
}
/* ================= PACKING SLIPS =================
   Mirrors the mill's printed slip: header details, up to four qualities, and piece rows whose
   totals (pieces + metres) are always computed, never typed. Actual metres routinely differ from
   the ordered figure, so the slip — not the order — is what the invoice is built from. */
function AdmPacking() {
  const { T, db, act, role } = S.useApp();
  const vp = S.useVp();
  const { toast, confirm } = S.useOv();
  const R = Z.ROLES[role] || Z.ROLES.admin;
  const [q, setQ] = useState(""); const [stat, setStat] = useState(""); const [custId, setCustId] = useState("");
  const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const [edit, setEdit] = useState(null);
  const packable = db.orders.filter((o) => ["Approved", "Packed", "Invoice Generated"].includes(o.status));
  const rows = db.packingSlips.filter((s2) => {
    const o = db.orders.find((x) => x.id === s2.orderId);
    const cid = o ? o.customerId : "";
    return (!q || (s2.id + " " + s2.serialNo + " " + (s2.orderNo || "") + " " + (o ? custName(db, cid) : "")).toLowerCase().includes(q.toLowerCase())) &&
      (!stat || s2.status === stat) && (!custId || cid === custId) &&
      (!from || s2.date >= from) && (!to || s2.date <= to);
  });
  const activeFilters = (q ? 1 : 0) + (stat ? 1 : 0) + (custId ? 1 : 0) + (from || to ? 1 : 0);
  const reset = () => { setQ(""); setStat(""); setCustId(""); setFrom(""); setTo(""); };
  const draftCount = db.packingSlips.filter((s2) => s2.status === "Draft").length;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
      <div style={{ display: "grid", gridTemplateColumns: vp.isPhone ? "1fr" : "repeat(auto-fit, minmax(190px, 1fr))", gap: T.space.gap }}>
        <S.KPI icon="PackageOpen" label="Awaiting packing" value={db.orders.filter((o) => o.status === "Approved").length} sub="Approved orders" tint={1} />
        <S.KPI icon="FileText" label="Draft slips" value={draftCount} sub="Not yet completed" tint={3} />
        <S.KPI icon="Ruler" label="Metres packed" value={db.packingSlips.reduce((s2, x) => s2 + Z.slipTotals(x).metres, 0).toLocaleString("en-IN")} sub="Across all slips" tint={2} />
      </div>
      <S.FilterBar active={activeFilters} onReset={reset}>
        <S.SearchBar value={q} onChange={setQ} placeholder="Search slip, serial or order" style={{ width: 215 }} />
        <S.Select value={custId} onChange={setCustId} placeholder="All parties" style={{ width: 178 }}
          options={db.customers.map((c) => ({ value: c.id, label: c.business }))} />
        <S.Select value={stat} onChange={setStat} placeholder="Any status" style={{ width: 160 }} options={["Draft", "Completed"]} />
        <S.DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} compact />
        <div style={{ flex: 1 }} />
        {R.can.dispatch && (
          <S.Select value="" placeholder="+ New slip for order…" style={{ width: 220 }}
            options={packable.map((o) => ({ value: o.id, label: o.orderNo + " · " + custName(db, o.customerId) }))}
            onChange={(oid) => { if (!oid) return; const o = db.orders.find((x) => x.id === oid); setEdit(Z.emptySlip(o, act.newSlipSerial(), db)); }} />
        )}
      </S.FilterBar>
      <S.Tbl minW={1020}
        cols={[{ h: "Slip no." }, { h: "Serial" }, { h: "Date" }, { h: "Order" }, { h: "Party" }, { h: "Packing" }, { h: "Qualities", right: true }, { h: "Pieces", right: true }, { h: "Total metres", right: true }, { h: "Status" }, { h: "" }]}
        empty={<S.EmptyState icon="PackageOpen" title="No packing slips" body={activeFilters ? "No slips match these filters." : "Raise a slip against an approved order to start packing."}
          action={activeFilters ? <S.Btn size="sm" variant="outline" onClick={reset}>Clear filters</S.Btn> : undefined} />}
        rows={rows.map((s2) => {
          const t = Z.slipTotals(s2);
          const o = db.orders.find((x) => x.id === s2.orderId);
          return {
            key: s2.id, onClick: () => setEdit(JSON.parse(JSON.stringify(s2))),
            cells: [
              <span style={{ fontWeight: T.font.wBold }}>{s2.id}</span>,
              <span style={{ fontFamily: "ui-monospace, monospace" }}>{s2.serialNo}</span>,
              Z.fmtDate(s2.date),
              s2.orderNo || "—",
              o ? custName(db, o.customerId) : "—",
              <S.Badge tone="mute">{s2.packingType}</S.Badge>,
              s2.qualities.length,
              <span style={{ fontVariantNumeric: "tabular-nums" }}>{t.pieces}</span>,
              <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: T.font.wSemi }}>{t.metres} m</span>,
              <S.Badge tone={s2.status === "Completed" ? "ok" : "warn"}>{s2.status}</S.Badge>,
              <S.Icon name="ChevronRight" size={15} color={T.color.textFaint} />,
            ],
          };
        })} />
      {edit && <PackingSlipEditor slip={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

/* ---------- the slip rendered as the mill's own white bill paper ----------
   Deliberately NOT themed: this is a document, so it stays white with black rules in both
   themes and in dark mode, exactly like the printed pad. Typed cells are inputs; the
   grey-tinted cells (T. Pieces / Total Length / Sq. Mtr / Tot. Mtrs) are computed. */
const PAPER = {
  ink: "#111112", rule: "#2A2A2C", soft: "#6B6B70", calc: "#F1EFEC", paper: "#FFFFFF",
  font: '"Arial Narrow", Arial, Helvetica, sans-serif',
};
function Cell({ label, children, span = 1, calc, style }) {
  return (
    <div style={{
      gridColumn: "span " + span, borderRight: "1px solid " + PAPER.rule, borderBottom: "1px solid " + PAPER.rule,
      background: calc ? PAPER.calc : "transparent", padding: "3px 5px 4px", minWidth: 0, ...style,
    }}>
      <div style={{ fontSize: 8.5, color: PAPER.soft, textTransform: "none", lineHeight: 1.25, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{label}</div>
      <div style={{ minHeight: 19, display: "flex", alignItems: "center" }}>{children}</div>
    </div>
  );
}
function PaperInput({ value, onChange, type = "text", align, bold, placeholder }) {
  return (
    <input type={type} value={value == null ? "" : value} placeholder={placeholder}
      onChange={(e) => onChange && onChange(e.target.value)}
      style={{
        width: "100%", border: "none", outline: "none", background: "transparent", color: PAPER.ink,
        fontFamily: PAPER.font, fontSize: 12, fontWeight: bold ? 700 : 500, textAlign: align || "left",
        padding: 0, minWidth: 0, alignSelf: "stretch", height: "100%",
      }} />
  );
}
/* Same bare-paper look as PaperInput, but the value is chosen from a fixed list */
function PaperSelect({ value, onChange, options }) {
  return (
    <select value={value || ""} onChange={(e) => onChange && onChange(e.target.value)}
      style={{
        width: "100%", border: "none", outline: "none", background: "transparent", color: PAPER.ink,
        fontFamily: PAPER.font, fontSize: 12, fontWeight: 500, padding: 0, minWidth: 0,
        alignSelf: "stretch", height: "100%", appearance: "none", cursor: "pointer",
      }}>
      <option value="">—</option>
      {options.map((op) => <option key={op} value={op}>{op}</option>)}
    </select>
  );
}
function CalcVal({ children }) {
  return <span style={{ fontFamily: PAPER.font, fontSize: 12.5, fontWeight: 800, color: PAPER.ink }}>{children}</span>;
}

/* Small bare-paper input that adds a sort number on Enter or blur (Sep 22) */
function SortAdd({ onAdd, disabled }) {
  const [v, setV] = useState("");
  const commit = () => { if (v.trim()) onAdd(v); setV(""); };
  return (
    <input value={v} placeholder="+ sort" disabled={disabled} onChange={(e) => setV(e.target.value)} onBlur={commit}
      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } }}
      style={{
        width: 44, border: "1px dashed " + PAPER.soft, outline: "none", background: "transparent", color: PAPER.ink,
        fontFamily: PAPER.font, fontSize: 10.5, fontWeight: 700, padding: "1px 4px", minWidth: 0, borderRadius: 2,
      }} />
  );
}

function PackingSlipEditor({ slip, onClose }) {
  const { T, db, act } = S.useApp();
  const vp = S.useVp();
  const { toast, confirm } = S.useOv();
  const PER = Z.PAGE_QUALITIES, MAXQ = Z.MAX_QUALITIES;
  /* Sep 22: a quality carries several sort numbers and each piece names its sort — { s, m }.
     Older slips stored one sortNo and bare metres; they are normalised once, on open. Filled
     qualities lead, blank ones trail, so the filled cells read first. */
  const normQ = (qq) => ({
    ...qq, sortNos: Z.sortNosOf(qq),
    pieces: (qq.pieces || []).map((pc) => (pc != null && typeof pc === "object"
      ? { s: pc.s == null ? "" : String(pc.s), m: pc.m === "" || pc.m == null ? "" : Number(pc.m) }
      : (pc === "" || pc == null ? { s: "", m: "" } : { s: "", m: Number(pc) }))),
  });
  const [f, setF] = useState(() => {
    const blank = (qq) => !String(qq.quality || "").trim() && !qq.sortNos.length && !qq.pieces.some((pc) => Z.pieceM(pc) > 0);
    const qs = (slip.qualities || []).map(normQ);
    const ordered = qs.filter((qq) => !blank(qq)).concat(qs.filter(blank));
    return { ...slip, contractNo: slip.contractNo || slip.orderNo || "", qualities: ordered.length ? ordered : qs };
  });
  const [page, setPage] = useState(0);
  const set = (k, v) => setF({ ...f, [k]: v });
  const o = db.orders.find((x) => x.id === f.orderId);
  const t = Z.slipTotals(f);
  const exists = db.packingSlips.some((s2) => s2.id === f.id);
  const done = f.status === "Completed";
  const pageCount = Math.max(1, Math.ceil(f.qualities.length / PER));
  const setQual = (i, patch) => setF({ ...f, qualities: f.qualities.map((qq, j) => (j === i ? { ...qq, ...patch } : qq)) });
  const setPiece = (qi, pi, patch) => {
    const qq = f.qualities[qi];
    const arr = qq.pieces.slice();
    while (arr.length <= pi) arr.push({ s: "", m: "" });
    const cur = { ...arr[pi], ...patch };
    // a piece takes the quality's first sort number by itself; the dropdown changes it
    if (!cur.s && qq.sortNos.length && cur.m !== "") cur.s = qq.sortNos[0];
    arr[pi] = cur;
    setQual(qi, { pieces: arr });
  };
  const addSort = (qi, v) => {
    const s = String(v || "").trim(); const qq = f.qualities[qi];
    if (!s || qq.sortNos.indexOf(s) !== -1) return;
    setQual(qi, { sortNos: qq.sortNos.concat(s) });
  };
  const removeSort = (qi, s) => {
    const qq = f.qualities[qi];
    setQual(qi, { sortNos: qq.sortNos.filter((x) => x !== s), pieces: qq.pieces.map((pc) => (pc.s === s ? { ...pc, s: "" } : pc)) });
  };
  const qTotal = (qq) => Math.round(qq.pieces.reduce((s2, pc) => s2 + Z.pieceM(pc), 0) * 100) / 100;
  /* Quality + rate come from the order, not from retyping. The quality names its shade. */
  const orderQualities = (o ? o.items.filter((it) => it.lineStatus !== "rejected") : []).map((it) => {
    const p = db.products.find((x) => x.id === it.p);
    return { quality: (p ? p.name : it.p) + (it.v && it.v.color ? " · " + it.v.color : ""), rate: it.price };
  });
  const pickQuality = (name) => {
    const hit = orderQualities.find((x) => x.quality.toLowerCase() === String(name).trim().toLowerCase());
    return hit ? { quality: hit.quality, rate: hit.rate } : { quality: name };
  };
  const nextQuality = () => {
    const used = f.qualities.map((qq) => qq.quality);
    const hit = orderQualities.find((x) => used.indexOf(x.quality) === -1);
    return hit ? { sortNos: [], quality: hit.quality, rate: hit.rate, pieces: [] } : Z.emptyQuality();
  };
  const addQuality = () => {
    if (f.qualities.length >= MAXQ) return;
    const next = f.qualities.concat([nextQuality()]);
    setF({ ...f, qualities: next });
    setPage(Math.floor((next.length - 1) / PER));
  };
  const removeQuality = (qi) => {
    const next = f.qualities.filter((_, j) => j !== qi);
    setF({ ...f, qualities: next });
    setPage(Math.min(page, Math.max(0, Math.ceil(next.length / PER) - 1)));
  };
  const lineCuts = o ? o.items.filter((it) => it.lineStatus !== "rejected").map((it) => it.cutLen || it.cutPiece).filter(Boolean) : [];
  /* Printed exactly as the mill's pad, one pad per page of four qualities — the same serial number
     on every page. Sort numbers are internal and never printed: the Sort No. line stays blank and
     each piece slot shows metres only. */
  const printSlip = () => {
    const pages = [];
    for (let p0 = 0; p0 < pageCount; p0++) pages.push(f.qualities.slice(p0 * PER, p0 * PER + PER));
    const qCol = (qq, last) => {
      const pieces = qq ? qq.pieces : [];
      let slots = "";
      for (let r = 0; r < 10; r++) {
        const a1 = pieces[r] ? Z.pieceM(pieces[r]) : 0, b1 = pieces[r + 10] ? Z.pieceM(pieces[r + 10]) : 0;
        slots += '<div class="grid" style="grid-template-columns:17px 1fr 17px 1fr">'
          + '<div class="td" style="text-align:center;font-size:8.4px;color:#333">' + (r + 1) + '</div>'
          + '<div class="td" style="text-align:right">' + (a1 > 0 ? a1 : "&nbsp;") + '</div>'
          + '<div class="td" style="text-align:center;font-size:8.4px;color:#333">' + (r + 11) + '</div>'
          + '<div class="td" style="border-right:none;text-align:right">' + (b1 > 0 ? b1 : "&nbsp;") + '</div>'
          + '</div>';
      }
      return '<div style="min-width:0;' + (last ? "" : "border-right:1px solid #000") + '">'
        + '<div class="dotline" style="border-bottom:1px solid #000;padding:1px 4px"><span class="lbl">Sort No.</span><span style="flex:1">&nbsp;</span></div>'
        + '<div class="dotline" style="border-bottom:1px solid #000;padding:1px 4px"><span class="lbl">Quality</span><span style="flex:1;font-size:10.5px;font-weight:700;text-align:right;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">' + (qq ? qq.quality || "" : "") + '</span></div>'
        + '<div class="dotline" style="border-bottom:1px solid #000;padding:1px 4px"><span class="lbl">Tot. Mtrs.</span><span style="flex:1;font-size:10.5px;font-weight:800;text-align:right">' + (qq && qTotal(qq) ? qTotal(qq) : "") + '</span></div>'
        + slots + '</div>';
    };
    const cell = (label, value, last) =>
      '<div class="cell' + (last ? " last" : "") + '"><div class="lbl">' + label + '</div><div class="val">' + (value == null || value === "" ? "&nbsp;" : value) + '</div></div>';
    const padHtml = (cols, pi) => {
      const list = cols.slice(); while (list.length < PER) list.push(null);
      const lastPage = pi === pages.length - 1;
      return '<div class="pad" style="' + (lastPage ? "" : "break-after:page;page-break-after:always;margin-bottom:6mm") + '">'
        + S.padHeadHtml("PACKING SLIP", { gst: true })
        + (pages.length > 1 ? '<div class="row"><div class="cell last" style="padding:2px 6px;font-size:9px;font-weight:700;text-align:right">Serial No. ' + f.serialNo + ' &nbsp;&middot;&nbsp; Page ' + (pi + 1) + ' of ' + pages.length + '</div></div>' : "")
        + '<div class="row">'
        + cell("Date", f.date) + cell("Serial No.", f.serialNo) + cell("Shift", f.shift)
        + cell("Category", f.category) + cell("Type of Bale", f.baleType) + cell("Type of Packing", f.packingType)
        + cell("F &amp; R Group", f.frGroup, true) + '</div>'
        + '<div class="row">'
        + cell("Collector No.", f.collectorNo) + cell("Excise No.", f.exciseNo) + cell("T. Pieces", t.pieces)
        + cell("Total Length in Mtr.", t.metres) + cell("Sq. Mtr.", t.sqMtr) + cell("Nett Wt. in Kg.", f.nettWt)
        + cell("Gross Wt. in Kg.", f.grossWt, true) + '</div>'
        + '<div class="row">'
        + cell("Contract No.", f.contractNo) + cell("Sampel Length<br>in Metres", f.sampleLength)
        + cell("Flags", f.flags) + cell("Fents / Rags", f.fentsRags)
        + '<div class="cell last" style="flex:2"><div class="lbl ctr">Description</div><div class="val ctr">' + (f.description || "&nbsp;") + '</div></div>'
        + '</div>'
        + '<div class="grid" style="grid-template-columns:repeat(' + PER + ',1fr);border-bottom:1px solid #000">'
        + list.map((qq, i) => qCol(qq, i === PER - 1)).join("") + '</div>'
        + '<div class="row"><div class="cell last" style="padding:3px 5px;font-size:9.5px;font-weight:700">Total : <span style="font-weight:800">' + (t.metres || "") + '</span>' + (pages.length > 1 ? ' <span style="font-weight:400;font-size:8.5px">(all ' + pages.length + ' pages)</span>' : "") + '</div></div>'
        + '<div class="row nb" style="padding:5px 7px 2px"><div style="flex:1;text-align:right;font-size:9.5px;font-weight:700">For ' + Z.SELLER.name + ',</div></div>'
        + '<div class="row nb" style="padding:10px 7px 5px;font-size:9.5px">'
        + '<div style="flex:1">Prepared by</div><div style="flex:1;text-align:center">Verified by</div><div style="flex:1;text-align:right">Authorised Signature</div>'
        + '</div></div>';
    };
    S.printPad("Packing slip " + f.id, pages.map(padHtml).join(""));
  };
  const SEL = Z.SELLER;
  const rowH = vp.isTouch ? 38 : 22;
  const pageTab = (on, label, onClick, key) => (
    <button key={key} type="button" onClick={onClick} style={{
      border: "1px solid " + (on ? PAPER.ink : PAPER.soft), background: on ? PAPER.ink : "transparent", color: on ? "#fff" : PAPER.ink,
      fontFamily: PAPER.font, fontSize: 10.5, fontWeight: 700, padding: "2px 9px", cursor: "pointer", borderRadius: 2, minHeight: vp.isTouch ? 32 : 0,
    }}>{label}</button>
  );
  return (
    <S.Modal title={(exists ? "Packing slip " : "New packing slip ") + f.id} icon="PackageOpen" w={1080} onClose={onClose}
      footer={
        <React.Fragment>
          <S.Btn variant="ghost" onClick={onClose}>Close</S.Btn>
          <div style={{ flex: 1 }} />
          {exists && <S.Btn variant="outline" icon="Printer" onClick={printSlip}>Print slip{pageCount > 1 ? " (" + pageCount + " pages)" : ""}</S.Btn>}
          {/* Sep 16: the proforma invoice for THIS slip — raised from the slip's own metres and rates */}
          {exists && o && <S.Btn variant="outline" icon="FileText" onClick={() => printProforma(db, o, Z.calcTotals(db, o.items), f)}>Print proforma</S.Btn>}
          {exists && o && <S.Btn variant="ghost" icon="Download" onClick={() => { printProforma(db, o, Z.calcTotals(db, o.items), f); toast("Proforma ready to save as PDF"); }}>Download proforma</S.Btn>}
          {exists && !done && (
            <S.Btn variant="dangerGhost" icon="Trash2" onClick={() => confirm({
              title: "Delete packing slip?", danger: true, confirmLabel: "Delete slip",
              body: f.id + " will be removed. The order stays as it is.",
              onYes: () => { act.deletePackingSlip(f.id); toast("Packing slip deleted"); onClose(); },
            })}>Delete</S.Btn>
          )}
          <S.Btn variant="secondary" icon="Save" onClick={() => { act.savePackingSlip(f); toast("Packing slip saved"); }}>Save draft</S.Btn>
          {!done && (
            <S.Btn icon="CheckCircle2" disabled={t.pieces === 0} onClick={() => {
              act.savePackingSlip({ ...f, status: "Completed" });
              act.completePackingSlip(f.id);
              toast("Packing completed — " + t.pieces + " pieces, " + t.metres + " m");
              onClose();
            }}>Complete packing</S.Btn>
          )}
        </React.Fragment>
      }>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {o && (
          <div style={{ background: T.color.bgSubtle, border: "1px solid " + T.color.border, borderRadius: T.radius.input, padding: "9px 12px", display: "flex", gap: 16, flexWrap: "wrap", fontSize: 12, color: T.color.textMid }}>
            <span><b style={{ color: T.color.text }}>Order</b> {o.orderNo}</span>
            <span><b style={{ color: T.color.text }}>Party</b> {custName(db, o.customerId)}</span>
            <span><b style={{ color: T.color.text }}>Ordered</b> {o.items.reduce((s2, it) => s2 + (it.lineStatus === "rejected" ? 0 : it.qty), 0)} m</span>
            <span><b style={{ color: T.color.text }}>Cut length</b> {o.cutLength ? o.cutLength + " m" : lineCuts.length ? "as per line items" : "not specified"}</span>
            <span style={{ display: "inline-flex", gap: 5, alignItems: "center" }}><S.Icon name="Info" size={12} />Grey cells calculate themselves · sort numbers are internal and never printed</span>
          </div>
        )}
        {/* ---------- the bill paper ---------- */}
        <div style={{
          background: PAPER.paper, color: PAPER.ink, fontFamily: PAPER.font,
          border: "1px solid " + PAPER.rule, boxShadow: "0 2px 14px rgba(0,0,0,0.18)", overflowX: "auto",
        }}>
          <div style={{ minWidth: 960, borderBottom: "1px solid " + PAPER.rule, padding: "9px 12px 10px", position: "relative" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <div style={{ width: 44, height: 44, borderRadius: 6, overflow: "hidden", flexShrink: 0 }}>
                {window.CENTUARY_LOGO && <img src={window.CENTUARY_LOGO} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.12)" }} />}
              </div>
              <div style={{ textAlign: "center", flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "center", gap: 14, alignItems: "center", marginBottom: 2 }}>
                  <span style={{ background: PAPER.ink, color: "#fff", fontSize: 9.5, fontWeight: 800, letterSpacing: "0.06em", padding: "2px 9px" }}>PACKING SLIP</span>
                  <span style={{ fontSize: 10.5, fontWeight: 700 }}>GST NO : {SEL.gstin}</span>
                </div>
                <div style={{ fontSize: 17, fontWeight: 800, letterSpacing: "-0.01em", lineHeight: 1.15 }}>{SEL.name}</div>
                <div style={{ fontSize: 9.5, lineHeight: 1.4, marginTop: 1 }}>{SEL.office} , {SEL.addr}</div>
                <div style={{ fontSize: 9.5, lineHeight: 1.4 }}>Ph : {SEL.phone}, Off. Mob : {SEL.offMobile}</div>
              </div>
              <div style={{ width: 44, height: 44, borderRadius: 999, border: "1px solid " + PAPER.rule, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 8, fontWeight: 800, textAlign: "center", lineHeight: 1.1, flexShrink: 0 }}>G.K.<br />JAIN</div>
            </div>
          </div>
          <div style={{ minWidth: 960 }}>
            {/* row 1 */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", borderTop: "0" }}>
              <Cell label="Date"><PaperInput type="date" value={f.date} onChange={(v) => set("date", v)} /></Cell>
              <Cell label="Serial No."><PaperInput bold value={f.serialNo} onChange={(v) => set("serialNo", v)} /></Cell>
              <Cell label="Shift">
                <select value={f.shift} onChange={(e) => set("shift", e.target.value)}
                  style={{ width: "100%", border: "none", background: "transparent", fontFamily: PAPER.font, fontSize: 12, fontWeight: 500, color: PAPER.ink, outline: "none" }}>
                  {Z.SHIFTS.map((x) => <option key={x} value={x}>{x}</option>)}
                </select>
              </Cell>
              <Cell label="Category"><PaperInput value={f.category} onChange={(v) => set("category", v)} /></Cell>
              <Cell label="Type of Bale">
                <select value={f.baleType} onChange={(e) => set("baleType", e.target.value)}
                  style={{ width: "100%", border: "none", background: "transparent", fontFamily: PAPER.font, fontSize: 12, fontWeight: 500, color: PAPER.ink, outline: "none" }}>
                  {Z.BALE_TYPES.map((x) => <option key={x} value={x}>{x}</option>)}
                </select>
              </Cell>
              <Cell label="Type of Packing">
                <select value={f.packingType} onChange={(e) => set("packingType", e.target.value)}
                  style={{ width: "100%", border: "none", background: "transparent", fontFamily: PAPER.font, fontSize: 12, fontWeight: 500, color: PAPER.ink, outline: "none" }}>
                  {Z.PACKING_TYPES.map((x) => <option key={x} value={x}>{x}</option>)}
                </select>
              </Cell>
              <Cell label="F & R Group" style={{ borderRight: "none" }}><PaperInput value={f.frGroup} onChange={(v) => set("frGroup", v)} /></Cell>
            </div>
            {/* row 2 — three computed cells */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)" }}>
              <Cell label="Collector No."><PaperInput value={f.collectorNo} onChange={(v) => set("collectorNo", v)} /></Cell>
              <Cell label="Excise No."><PaperInput value={f.exciseNo || ""} onChange={(v) => set("exciseNo", v)} /></Cell>
              <Cell label="T. Pieces" calc><CalcVal>{t.pieces || ""}</CalcVal></Cell>
              <Cell label="Total Length in Mtr." calc><CalcVal>{t.metres || ""}</CalcVal></Cell>
              <Cell label="Sq. Mtr." calc><CalcVal>{t.sqMtr || ""}</CalcVal></Cell>
              <Cell label="Nett Wt. in Kg."><PaperInput type="number" value={f.nettWt} onChange={(v) => set("nettWt", v)} /></Cell>
              <Cell label="Gross Wt. in Kg." style={{ borderRight: "none" }}><PaperInput type="number" value={f.grossWt} onChange={(v) => set("grossWt", v)} /></Cell>
            </div>
            {/* row 3 */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr 3fr" }}>
              <Cell label="Contract No. (Order no.)" calc><CalcVal>{f.contractNo || (o ? o.orderNo : "—")}</CalcVal></Cell>
              <Cell label="Sampel Length in Metres"><PaperInput value={f.sampleLength} onChange={(v) => set("sampleLength", v)} /></Cell>
              <Cell label="Flags"><PaperInput value={f.flags} onChange={(v) => set("flags", v)} /></Cell>
              <Cell label="Fents / Rags"><PaperInput value={f.fentsRags} onChange={(v) => set("fentsRags", v)} /></Cell>
              <Cell label="Description" style={{ borderRight: "none" }}><PaperInput value={f.description} onChange={(v) => set("description", v)} /></Cell>
            </div>
            {/* Sep 22: pages of four qualities, up to 20 — the same serial number on every page */}
            <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 10px", borderBottom: "1px solid " + PAPER.rule, background: PAPER.calc, flexWrap: "wrap" }}>
              <span style={{ fontSize: 9.5, color: PAPER.soft, fontWeight: 700 }}>Serial No. {f.serialNo} · Page</span>
              {Array.from({ length: pageCount }).map((_, pi) => pageTab(page === pi, String(pi + 1), () => setPage(pi), pi))}
              {f.qualities.length < MAXQ && f.qualities.length >= pageCount * PER && pageTab(false, "+ Page " + (pageCount + 1), addQuality, "add")}
              <div style={{ flex: 1 }} />
              <span style={{ fontSize: 9.5, color: PAPER.soft }}>Qualities {page * PER + 1}–{Math.min(f.qualities.length, page * PER + PER)} of {f.qualities.length} · max {MAXQ}</span>
            </div>
            {/* four quality columns per page, exactly as on the pad */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(" + PER + ", 1fr)" }}>
              {Array.from({ length: PER }).map((_, k) => {
                const qi = page * PER + k;
                const qq = f.qualities[qi];
                const last = k === PER - 1;
                if (!qq) {
                  return (
                    <div key={qi} style={{ borderRight: last ? "none" : "1px solid " + PAPER.rule, borderBottom: "1px solid " + PAPER.rule, display: "flex", alignItems: "center", justifyContent: "center", padding: 14, minHeight: 120 }}>
                      {qi === f.qualities.length && qi < MAXQ && (
                        <button type="button" onClick={addQuality}
                          style={{ border: "1px dashed " + PAPER.soft, background: "transparent", color: PAPER.soft, fontFamily: PAPER.font, fontSize: 11, fontWeight: 700, padding: "7px 12px", cursor: "pointer" }}>
                          + Add quality {qi + 1}
                        </button>
                      )}
                    </div>
                  );
                }
                const breakdown = Z.sortTotals(qq);
                return (
                  <div key={qi} style={{ borderRight: last ? "none" : "1px solid " + PAPER.rule, minWidth: 0 }}>
                    {/* several sort numbers per quality — chips, plus a small box to add the next */}
                    <div style={{ display: "flex", alignItems: "center", gap: 4, borderBottom: "1px solid " + PAPER.rule, padding: "3px 5px", flexWrap: "wrap", minHeight: 27 }}>
                      <span style={{ fontSize: 8.5, color: PAPER.soft, width: 44, flexShrink: 0 }}>Sort No.</span>
                      {qq.sortNos.map((s) => (
                        <span key={s} style={{ display: "inline-flex", alignItems: "center", gap: 3, border: "1px solid " + PAPER.ink, padding: "0 3px 0 5px", fontSize: 10.5, fontWeight: 700, lineHeight: "16px", borderRadius: 2 }}>
                          {s}
                          <button type="button" title={"Remove sort " + s} onClick={() => removeSort(qi, s)} style={{ border: "none", background: "transparent", color: PAPER.soft, cursor: "pointer", padding: 0, display: "flex" }}><S.Icon name="X" size={10} /></button>
                        </span>
                      ))}
                      <SortAdd onAdd={(v) => addSort(qi, v)} />
                      <div style={{ flex: 1 }} />
                      {f.qualities.length > 1 && (
                        <button type="button" title="Remove quality" onClick={() => removeQuality(qi)}
                          style={{ border: "none", background: "transparent", color: PAPER.soft, cursor: "pointer", padding: 0, display: "flex" }}>
                          <S.Icon name="X" size={12} />
                        </button>
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", borderBottom: "1px solid " + PAPER.rule, padding: "3px 5px" }}>
                      <span style={{ fontSize: 8.5, color: PAPER.soft, width: 44, flexShrink: 0 }}>Quality</span>
                      <PaperInput value={qq.quality} placeholder="Product · shade" onChange={(v) => setQual(qi, pickQuality(v))} />
                    </div>
                    {/* Sep 12: rate auto-fills from the order line the quality belongs to — editable if the mill corrects it */}
                    <div style={{ display: "flex", alignItems: "center", borderBottom: "1px solid " + PAPER.rule, padding: "3px 5px", background: PAPER.calc }}>
                      <span style={{ fontSize: 8.5, color: PAPER.soft, width: 44, flexShrink: 0 }}>Rate /m</span>
                      <PaperInput bold type="number" align="right" value={qq.rate} placeholder="—" onChange={(v) => setQual(qi, { rate: v === "" ? "" : Number(v) })} />
                    </div>
                    <div style={{ display: "flex", alignItems: "center", borderBottom: "1px solid " + PAPER.rule, padding: "3px 5px", background: PAPER.calc, gap: 6 }}>
                      <span style={{ fontSize: 8.5, color: PAPER.soft, width: 44, flexShrink: 0 }}>Tot. Mtrs.</span>
                      <CalcVal>{qTotal(qq) || ""}</CalcVal>
                      {/* metres per sort number — what the copy invoice prints line by line */}
                      {breakdown.length > 1 && (
                        <span style={{ fontSize: 8.5, color: PAPER.soft, marginLeft: "auto", textAlign: "right", lineHeight: 1.25 }}>
                          {breakdown.map((g) => (g.sortNo || "—") + " · " + g.metres + " m").join(" | ")}
                        </span>
                      )}
                    </div>
                    {/* 20 piece slots in two numbered columns; each names its sort number */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>
                      {[0, 1].map((half) => (
                        <div key={half} style={{ borderRight: half === 0 ? "1px solid " + PAPER.rule : "none" }}>
                          {Array.from({ length: 10 }).map((_, r) => {
                            const pi = half * 10 + r;
                            const pc = qq.pieces[pi] || { s: "", m: "" };
                            return (
                              <div key={pi} style={{ display: "flex", alignItems: "center", borderBottom: "1px solid " + PAPER.rule, height: rowH }}>
                                <span style={{ fontSize: 9, color: PAPER.soft, width: 20, textAlign: "center", borderRight: "1px solid " + PAPER.rule, flexShrink: 0, alignSelf: "stretch", display: "flex", alignItems: "center", justifyContent: "center" }}>{pi + 1}</span>
                                <select value={pc.s} disabled={!qq.sortNos.length} title="Sort number" onChange={(e) => setPiece(qi, pi, { s: e.target.value })}
                                  style={{
                                    width: 46, flexShrink: 0, alignSelf: "stretch", border: "none", borderRight: "1px dotted " + PAPER.soft, outline: "none",
                                    background: pc.s ? PAPER.calc : "transparent", color: pc.s ? PAPER.ink : PAPER.soft, fontFamily: PAPER.font, fontSize: 10.5, fontWeight: 700,
                                    padding: "0 2px", appearance: "none", WebkitAppearance: "none", cursor: qq.sortNos.length ? "pointer" : "default", opacity: qq.sortNos.length ? 1 : 0.45, textAlign: "center",
                                  }}>
                                  <option value="">{qq.sortNos.length ? "sort" : "—"}</option>
                                  {qq.sortNos.map((s) => <option key={s} value={s}>{s}</option>)}
                                </select>
                                <div style={{ flex: 1, padding: "0 4px", minWidth: 0 }}>
                                  <PaperInput type="number" align="right" value={pc.m} onChange={(v) => setPiece(qi, pi, { m: v === "" ? "" : Number(v) })} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            {/* totals + signature strip */}
            <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "6px 10px", borderTop: "1px solid " + PAPER.rule, borderBottom: "1px solid " + PAPER.rule, background: PAPER.calc, flexWrap: "wrap" }}>
              <span style={{ fontSize: 10.5, fontWeight: 800 }}>Total :</span>
              <span style={{ fontSize: 10.5 }}>T. Pieces <CalcVal>{t.pieces}</CalcVal></span>
              <span style={{ fontSize: 10.5 }}>Total Length <CalcVal>{t.metres} m</CalcVal></span>
              <span style={{ fontSize: 10.5 }}>Sq. Mtr <CalcVal>{t.sqMtr}</CalcVal></span>
              <div style={{ flex: 1 }} />
              <span style={{ fontSize: 9.5, color: PAPER.soft }}>Qualities used {f.qualities.length} of {MAXQ} · {pageCount} page{pageCount === 1 ? "" : "s"}</span>
            </div>
            <div style={{ padding: "8px 12px 6px", textAlign: "right", fontSize: 10, fontWeight: 700 }}>For {SEL.name}</div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "16px 12px 10px", fontSize: 10, color: PAPER.soft }}>
              <span>Prepared by</span><span>Verified by</span><span>Authorised Signature</span>
            </div>
          </div>
        </div>
      </div>
    </S.Modal>
  );
}
/* ================= SAMPLE REQUESTS ================= */
function AdmSamples() {
  const { T, db, act } = S.useApp();
  const vp = S.useVp();
  const { toast, confirm } = S.useOv();
  const [q, setQ] = useState(""); const [stat, setStat] = useState(""); const [agId, setAgId] = useState("");
  // Sep 16: remarks are shown in the table and open in full on click
  const [note, setNote] = useState(null);
  const rows = db.samples.filter((s2) =>
    (!q || (s2.id + " " + (s2.forSelf ? "self " + agentName(db, s2.agentId) : custName(db, s2.customerId)) + " " +
      ((s2.productIds && s2.productIds.length ? s2.productIds : [s2.productId]).map((p) => prodName(db, p)).join(" "))).toLowerCase().includes(q.toLowerCase())) &&
    (!stat || s2.status === stat) && (!agId || s2.agentId === agId));
  const activeFilters = (q ? 1 : 0) + (stat ? 1 : 0) + (agId ? 1 : 0);
  const reset = () => { setQ(""); setStat(""); setAgId(""); };
  const advance = { "Requested": "Approved", "Approved": "Dispatched", "Dispatched": "Closed" };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
      <div style={{ display: "grid", gridTemplateColumns: vp.isPhone ? "1fr" : "repeat(auto-fit, minmax(190px, 1fr))", gap: T.space.gap }}>
        <S.KPI icon="FlaskConical" label="Open requests" value={db.samples.filter((s2) => s2.status === "Requested").length} sub="Awaiting approval" tint={3} />
        <S.KPI icon="Truck" label="Sent this quarter" value={db.samples.filter((s2) => s2.status === "Dispatched" || s2.status === "Closed").length} sub="Swatches dispatched" tint={1} />
        <S.KPI icon="Layers" label="Qualities requested" value={db.samples.reduce((s2, x) => s2 + ((x.productIds && x.productIds.length) || 1), 0)} sub="Across all requests" tint={2} />
      </div>
      <S.FilterBar active={activeFilters} onReset={reset}>
        <S.SearchBar value={q} onChange={setQ} placeholder="Search sample, party or fabric" style={{ width: 235 }} />
        <S.Select value={agId} onChange={setAgId} placeholder="All agents" style={{ width: 168 }} options={db.agents.map((x) => ({ value: x.id, label: x.name }))} />
        <S.Select value={stat} onChange={setStat} placeholder="Any status" style={{ width: 168 }} options={Z.SAMPLE_STATUS} />
      </S.FilterBar>
      <S.Tbl minW={1000}
        cols={[{ h: "Sample no." }, { h: "Raised" }, { h: "Requested for" }, { h: "Agent" }, { h: "Fabrics" }, { h: "Remarks" }, { h: "Status" }, { h: "" }]}
        empty={<S.EmptyState icon="FlaskConical" title="No sample requests" body={activeFilters ? "No samples match these filters." : "Requests raised by agents and customers land here."}
          action={activeFilters ? <S.Btn size="sm" variant="outline" onClick={reset}>Clear filters</S.Btn> : undefined} />}
        rows={rows.map((s2) => ({
          key: s2.id,
          cells: [
            <span style={{ fontWeight: T.font.wBold }}>{s2.id}</span>,
            <div><div>{Z.fmtDate(s2.at)}</div><div style={{ fontSize: 10.5, color: T.color.textSoft }}>{s2.raisedBy}</div></div>,
            s2.forSelf ? <S.Badge tone="brand">Self · {agentName(db, s2.agentId)}</S.Badge> : custName(db, s2.customerId),
            s2.agentId ? agentName(db, s2.agentId) : <S.Badge tone="info">Direct</S.Badge>,
            <span style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
              {((s2.productIds && s2.productIds.length ? s2.productIds : [s2.productId])).map((pid) => (
                <S.Badge key={pid} tone="mute">{prodName(db, pid)}</S.Badge>
              ))}
            </span>,
            s2.notes
              ? <button type="button" onClick={(e) => { e.stopPropagation(); setNote(s2); }}
                  style={{
                    border: "none", background: "transparent", padding: 0, textAlign: "left", cursor: "pointer",
                    font: "inherit", fontSize: 11.5, color: T.color.textMid, maxWidth: 190, display: "block",
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textDecoration: "underline", textDecorationStyle: "dotted",
                  }} title="View full remarks">{s2.notes}</button>
              : <span style={{ fontSize: 11.5, color: T.color.textFaint }}>—</span>,
            <S.SampleChip state={s2.status} />,
            <span style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
              {advance[s2.status] && (
                <S.Btn size="sm" variant="outline" onClick={() => { act.setSampleStatus(s2.id, advance[s2.status]); toast("Sample marked " + advance[s2.status].toLowerCase()); }}>
                  Mark {advance[s2.status].toLowerCase()}
                </S.Btn>
              )}
              {s2.status === "Requested" && (
                <S.Btn size="sm" variant="dangerGhost" onClick={() => confirm({
                  title: "Reject sample request?", danger: true, confirmLabel: "Reject",
                  body: s2.id + " for " + (s2.forSelf ? agentName(db, s2.agentId) : custName(db, s2.customerId)) + " will be rejected.",
                  onYes: () => { act.setSampleStatus(s2.id, "Rejected"); toast("Sample request rejected"); },
                })}>Reject</S.Btn>
              )}
            </span>,
          ],
        }))} />
      {note && (
        <S.Modal title={"Remarks · " + note.id} icon="MessageSquare" w={440} onClose={() => setNote(null)}
          footer={<S.Btn variant="ghost" onClick={() => setNote(null)}>Close</S.Btn>}>
          <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
            <S.KV k="Requested for" v={note.forSelf ? "Self · " + agentName(db, note.agentId) : custName(db, note.customerId)} />
            <S.KV k="Raised by" v={note.raisedBy + " · " + Z.fmtDate(note.at)} />
            <div style={{ fontSize: 12.5, color: T.color.text, lineHeight: 1.6, background: T.color.bgSubtle, border: "1px solid " + T.color.border, borderRadius: T.radius.input, padding: "10px 13px" }}>{note.notes}</div>
          </div>
        </S.Modal>
      )}
    </div>
  );
}
/* ================= PRICELIST REQUESTS (Sep 22) =================
   Raised beside sample requests by parties and agents; the office sends the rate card and closes. */
function printPricelist(db, categoryIds) {
  const cats = db.categories.filter((c) => !categoryIds || !categoryIds.length || categoryIds.indexOf(c.id) !== -1);
  let body = "";
  cats.forEach((c) => {
    const prods = db.products.filter((p) => p.active && p.cat === c.id);
    if (!prods.length) return;
    body += "<h2>" + c.name + "</h2><table><tr><th>Short no.</th><th>Quality</th><th>Width</th><th class='rt'>Rate</th><th class='rt'>GST</th></tr>"
      + prods.map((p) => "<tr><td>" + p.shortNo + "</td><td>" + p.name + "</td><td>" + p.wth + "</td><td class='rt'>" + Z.INR(p.price) + "/" + (p.units === "Kgs" ? "kg" : "m") + "</td><td class='rt'>" + p.gst + "%</td></tr>").join("")
      + "</table>";
  });
  S.printDoc("Pricelist", S.sellerHeadHtml("PRICE LIST") + '<div class="kv"><div><b>Effective</b> ' + Z.fmtDate(new Date().toISOString()) + "</div><div><b>Rates</b> ex-mill, GST extra</div></div>" + body
    + '<p style="font-size:10.5px;margin-top:14px">Volume slabs: ' + Z.DISCOUNT_SLABS.map((s2) => s2.pct + "% above " + Z.INR(s2.min)).join(" · ") + ". Rates subject to change without notice.</p>");
}
function AdmPricelists() {
  const { T, db, act } = S.useApp();
  const vp = S.useVp();
  const { toast, confirm } = S.useOv();
  const [q, setQ] = useState(""); const [stat, setStat] = useState(""); const [agId, setAgId] = useState("");
  const [note, setNote] = useState(null);
  const list = db.pricelists || [];
  const catNames = (ids) => (ids && ids.length ? ids.map((id) => { const c = db.categories.find((x) => x.id === id); return c ? c.name : id; }) : ["All categories"]);
  const rows = list.filter((s2) =>
    (!q || (s2.id + " " + (s2.forSelf ? "self " + agentName(db, s2.agentId) : custName(db, s2.customerId)) + " " + catNames(s2.categoryIds).join(" ")).toLowerCase().includes(q.toLowerCase())) &&
    (!stat || s2.status === stat) && (!agId || s2.agentId === agId));
  const activeFilters = (q ? 1 : 0) + (stat ? 1 : 0) + (agId ? 1 : 0);
  const reset = () => { setQ(""); setStat(""); setAgId(""); };
  const advance = { "Requested": "Sent", "Sent": "Closed" };
  const who = (s2) => (s2.forSelf ? agentName(db, s2.agentId) : custName(db, s2.customerId));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
      <div style={{ display: "grid", gridTemplateColumns: vp.isPhone ? "1fr" : "repeat(auto-fit, minmax(190px, 1fr))", gap: T.space.gap }}>
        <S.KPI icon="FileSpreadsheet" label="Open requests" value={list.filter((s2) => s2.status === "Requested").length} sub="Awaiting the rate card" tint={3} />
        <S.KPI icon="Send" label="Sent this quarter" value={list.filter((s2) => s2.status === "Sent" || s2.status === "Closed").length} sub="Pricelists shared" tint={1} />
        <S.KPI icon="Package" label="Qualities priced" value={db.products.filter((p) => p.active).length} sub="Active in the catalogue" tint={2} />
      </div>
      <S.FilterBar active={activeFilters} onReset={reset}>
        <S.SearchBar value={q} onChange={setQ} placeholder="Search request, party or category" style={{ width: 250 }} />
        <S.Select value={agId} onChange={setAgId} placeholder="All agents" style={{ width: 168 }} options={db.agents.map((x) => ({ value: x.id, label: x.name }))} />
        <S.Select value={stat} onChange={setStat} placeholder="Any status" style={{ width: 168 }} options={Z.PRICELIST_STATUS} />
        <div style={{ flex: 1 }} />
        <S.Btn variant="outline" icon="Printer" onClick={() => printPricelist(db)}>Print current pricelist</S.Btn>
      </S.FilterBar>
      <S.Tbl minW={980}
        cols={[{ h: "Request no." }, { h: "Raised" }, { h: "Requested for" }, { h: "Agent" }, { h: "Categories" }, { h: "Remarks" }, { h: "Status" }, { h: "" }]}
        empty={<S.EmptyState icon="FileSpreadsheet" title="No pricelist requests" body={activeFilters ? "No requests match these filters." : "Requests raised by parties and agents land here."}
          action={activeFilters ? <S.Btn size="sm" variant="outline" onClick={reset}>Clear filters</S.Btn> : undefined} />}
        rows={rows.map((s2) => ({
          key: s2.id,
          cells: [
            <span style={{ fontWeight: T.font.wBold }}>{s2.id}</span>,
            <div><div>{Z.fmtDate(s2.at)}</div><div style={{ fontSize: 10.5, color: T.color.textSoft }}>{s2.raisedBy}</div></div>,
            s2.forSelf ? <S.Badge tone="brand">Self · {agentName(db, s2.agentId)}</S.Badge> : custName(db, s2.customerId),
            s2.agentId ? agentName(db, s2.agentId) : <S.Badge tone="info">Direct</S.Badge>,
            <span style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>{catNames(s2.categoryIds).map((n) => <S.Badge key={n} tone="mute">{n}</S.Badge>)}</span>,
            s2.notes
              ? <button type="button" onClick={() => setNote(s2)} title="View full remarks" style={{
                  border: "none", background: "transparent", padding: 0, textAlign: "left", cursor: "pointer", font: "inherit", fontSize: 11.5, color: T.color.textMid,
                  maxWidth: 190, display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textDecoration: "underline", textDecorationStyle: "dotted",
                }}>{s2.notes}</button>
              : <span style={{ fontSize: 11.5, color: T.color.textFaint }}>—</span>,
            <S.SampleChip state={s2.status} kind="pricelist" />,
            <span style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
              {s2.status === "Requested" && (
                <S.Btn size="sm" variant="outline" icon="Printer" onClick={() => printPricelist(db, s2.categoryIds)}>Print for {who(s2).split(" ")[0]}</S.Btn>
              )}
              {advance[s2.status] && (
                <S.Btn size="sm" variant={s2.status === "Requested" ? "primary" : "outline"} icon={s2.status === "Requested" ? "Send" : undefined}
                  onClick={() => { act.setPricelistStatus(s2.id, advance[s2.status]); toast(s2.status === "Requested" ? "Pricelist marked sent to " + who(s2) : "Request closed"); }}>
                  {s2.status === "Requested" ? "Mark sent" : "Close"}
                </S.Btn>
              )}
              {s2.status === "Requested" && (
                <S.Btn size="sm" variant="dangerGhost" onClick={() => confirm({
                  title: "Reject pricelist request?", danger: true, confirmLabel: "Reject",
                  body: s2.id + " for " + who(s2) + " will be rejected.",
                  onYes: () => { act.setPricelistStatus(s2.id, "Rejected"); toast("Pricelist request rejected"); },
                })}>Reject</S.Btn>
              )}
            </span>,
          ],
        }))} />
      {note && (
        <S.Modal title={"Remarks · " + note.id} icon="MessageSquare" w={440} onClose={() => setNote(null)}
          footer={<S.Btn variant="ghost" onClick={() => setNote(null)}>Close</S.Btn>}>
          <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
            <S.KV k="Requested for" v={note.forSelf ? "Self · " + agentName(db, note.agentId) : custName(db, note.customerId)} />
            <S.KV k="Raised by" v={note.raisedBy + " · " + Z.fmtDate(note.at)} />
            <S.KV k="Categories" v={catNames(note.categoryIds).join(", ")} />
            <div style={{ fontSize: 12.5, color: T.color.text, lineHeight: 1.6, background: T.color.bgSubtle, border: "1px solid " + T.color.border, borderRadius: T.radius.input, padding: "10px 13px" }}>{note.notes}</div>
          </div>
        </S.Modal>
      )}
    </div>
  );
}
/* ================= INVOICES ================= */
function AdmInvoices() {
  const { T, db } = S.useApp();
  const [q, setQ] = useState("");
  const [custId, setCustId] = useState(""); const [agIds, setAgIds] = useState([]);
  const [pay, setPay] = useState(""); const [mode, setMode] = useState("");
  const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const [sel, setSel] = useState(null);
  const custAgent = (cid) => { const c = db.customers.find((x) => x.id === cid); return c ? c.agentId : null; };
  /* Sep 12: this book holds ONLY the numbered GST invoices fetched from Tally. An invoice
     generated in the app is an office copy for drafting — it stays on its order and never lists here. */
  const fromTally = (i) => (i.source || "tally") === "tally";
  const officeCopies = db.invoices.filter((i) => !fromTally(i)).length;
  const rows = db.invoices.filter(fromTally).filter((i) =>
    (!q || (i.id + i.orderId + custName(db, i.customerId)).toLowerCase().includes(q.toLowerCase())) &&
    (!custId || i.customerId === custId) &&
    (!agIds.length || agIds.indexOf(custAgent(i.customerId)) !== -1) &&
    (!pay || i.payStatus === pay) &&
    (!mode || (i.payMode || "Normal") === mode) &&
    (!from || i.date.slice(0, 10) >= from) && (!to || i.date.slice(0, 10) <= to)
  );
  const activeFilters = (q ? 1 : 0) + (custId ? 1 : 0) + (agIds.length ? 1 : 0) + (pay ? 1 : 0) + (mode ? 1 : 0) + (from || to ? 1 : 0);
  const resetInv = () => { setQ(""); setCustId(""); setAgIds([]); setPay(""); setMode(""); setFrom(""); setTo(""); };
  const selInv = sel && db.invoices.find((i) => i.id === sel);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
      <S.FilterBar active={activeFilters} onReset={resetInv}>
        <S.SearchBar value={q} onChange={setQ} placeholder="Search invoice or customer" style={{ width: 240 }} />
        <S.Select value={custId} onChange={setCustId} placeholder="All customers" style={{ width: 180 }}
          options={db.customers.map((c) => ({ value: c.id, label: c.business }))} />
        <S.MultiSelect value={agIds} onChange={setAgIds} placeholder="All agents" label="Agent" style={{ width: 168 }}
          options={db.agents.map((x) => ({ value: x.id, label: x.name }))} />
        <S.Select value={pay} onChange={setPay} placeholder="Any payment status" style={{ width: 196 }} options={Z.PAY_FLOW} />
        <S.Select value={mode} onChange={setMode} placeholder="All payment modes" style={{ width: 192 }} options={Z.PAY_MODES} />
        <S.DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} compact />
      </S.FilterBar>
      <div style={{ fontSize: 11.5, color: T.color.textSoft, display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
        <S.Icon name="RefreshCcwDot" size={13} />Final GST invoices are fetched from Tally — this book shows nothing the app generated itself.
        {officeCopies > 0 && <S.Badge tone="mute">{officeCopies} office cop{officeCopies === 1 ? "y" : "ies"} held on their orders</S.Badge>}
      </div>
      <S.Tbl minW={1000}
        cols={[{ h: "Invoice" }, { h: "Date" }, { h: "Customer" }, { h: "Order" }, { h: "Total", right: true }, { h: "Paid", right: true }, { h: "Payment status" }, { h: "Reminder" }, { h: "" }]}
        empty={<S.EmptyState icon="ReceiptIndianRupee" title="No invoices match" body={activeFilters ? "Try another customer, status or date range." : "Invoices appear here once they are raised in Tally and synced."}
          action={activeFilters ? <S.Btn variant="outline" size="sm" onClick={resetInv}>Clear filters</S.Btn> : undefined} />}
        rows={rows.map((i) => ({
          key: i.id, onClick: () => setSel(i.id),
          cells: [
            <span style={{ fontWeight: T.font.wBold }}>{i.id}</span>,
            Z.fmtDate(i.date),
            custName(db, i.customerId),
            i.orderId,
            <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: T.font.wSemi }}>{Z.INR(i.total)}</span>,
            <span style={{ fontVariantNumeric: "tabular-nums" }}>{Z.INR(i.paid)}</span>,
            <S.Chip state={i.payStatus} kind="pay" />,
            db.settings.remindersOn ? <S.ReminderPill rem={Z.reminderFor(db, i)} size="sm" /> : <span style={{ color: T.color.textFaint, fontSize: 11 }}>Off</span>,
            <S.Icon name="ChevronRight" size={15} color={T.color.textFaint} />,
          ],
        }))} />
      {selInv && <InvoiceDrawer inv={selInv} onClose={() => setSel(null)} />}
    </div>
  );
}
/* ---------- the invoice rendered as the mill's yellow copy-invoice pad ----------
   Same approach as the packing slip: a document, so it keeps its own paper colour in both
   themes. Line rows come from the completed packing slip (bale no., pieces, metres) and the
   catalogue rate; Amount and the Grand Total are computed. */
const YPAPER = { paper: "#FBF3C4", rule: "#2A2A2C", ink: "#141412", soft: "#5F5E56", calc: "#F3E79A" };
function YCell({ label, children, span = 1, calc, style, noRight }) {
  return (
    <div style={{
      gridColumn: "span " + span, borderRight: noRight ? "none" : "1px solid " + YPAPER.rule,
      borderBottom: "1px solid " + YPAPER.rule, background: calc ? YPAPER.calc : "transparent",
      padding: "3px 6px 4px", minWidth: 0, ...style,
    }}>
      <div style={{ fontSize: 8.5, color: YPAPER.soft, lineHeight: 1.25, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{label}</div>
      <div style={{ minHeight: 18, display: "flex", alignItems: "center" }}>{children}</div>
    </div>
  );
}
function YInput({ value, onChange, type = "text", align, bold, placeholder }) {
  return (
    <input type={type} value={value == null ? "" : value} placeholder={placeholder}
      onChange={(e) => onChange && onChange(e.target.value)}
      style={{
        width: "100%", border: "none", outline: "none", background: "transparent", color: YPAPER.ink,
        fontFamily: PAPER.font, fontSize: 12, fontWeight: bold ? 700 : 500, textAlign: align || "left", padding: 0, minWidth: 0, alignSelf: "stretch", height: "100%",
      }} />
  );
}
// Printed form carries paise in their own narrow column
function paise(v) { return String(Math.round((Number(v) - Math.trunc(Number(v))) * 100)).padStart(2, "0"); }
function YVal({ children, bold }) {
  return <span style={{ fontFamily: PAPER.font, fontSize: 12, fontWeight: bold ? 800 : 600, color: YPAPER.ink }}>{children}</span>;
}

function InvoiceDrawer({ inv, onClose }) {
  const { T, db, act } = S.useApp();
  const vp = S.useVp();
  const { toast } = S.useOv();
  const c = db.customers.find((x) => x.id === inv.customerId);
  // one derivation for the rows AND the money, so the paper can never contradict itself
  const fig = Z.invoiceFigures(db, inv);
  const rows = fig.rows, order = fig.order, fromPacking = fig.fromPacking;
  const [head, setHead] = useState({ transport: (order && order.transport) || "", bookedTo: c.city, lr: (order && order.lr) || "" });
  const [edit, setEdit] = useState(null);
  const goodsTotal = fig.goods || rows.reduce((s2, r) => s2 + r.amount, 0);
  const narration = Z.tallyNarration(order, fig); // Oct 11: fulfilment details + discounts, same text as Tally
  const SEL = Z.SELLER;
  return (
    <S.Drawer title={((inv.source || "tally") === "tally" ? "Invoice " + inv.id : "Invoice copy · " + inv.orderId)}
      sub={(inv.source || "tally") === "tally"
        ? "Order " + inv.orderId + " · " + Z.fmtDate(inv.date) + " · synced from Tally"
        : Z.fmtDate(inv.date) + " · office copy for drafting — the numbered GST invoice is issued from Tally"} w={880} onClose={onClose}
      footer={<React.Fragment>
        <S.Chip state={inv.payStatus} kind="pay" />
        <div style={{ flex: 1 }} />
        <S.Btn variant="ghost" icon="Pencil" onClick={() => setEdit({ cgst: inv.cgst, sgst: inv.sgst, total: inv.total, note: inv.note || "" })}>Edit</S.Btn>
        <S.Btn variant="outline" icon="Download" onClick={() => toast("Invoice PDF downloaded (demo)")}>Download</S.Btn>
        <S.Btn icon="Printer" onClick={() => printInvoice(db, inv)}>Print</S.Btn>
      </React.Fragment>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", fontSize: 11.5, color: T.color.textMid }}>
          <S.Badge tone={fromPacking ? "ok" : "warn"}>{fromPacking ? "Built from packing slip" : "Built from order lines"}</S.Badge>
          {inv.proformaPct > 0 && <S.Badge tone="info">Proforma {inv.proformaPct}%</S.Badge>}
          {inv.editedAt && <span style={{ display: "inline-flex", gap: 5, alignItems: "center", color: T.color.pending }}><S.Icon name="Pencil" size={12} />Edited {Z.fmtDT(inv.editedAt)}</span>}
        </div>
        {/* ---------- the yellow copy invoice ---------- */}
        <div style={{
          background: YPAPER.paper, color: YPAPER.ink, fontFamily: PAPER.font,
          border: "1px solid " + YPAPER.rule, boxShadow: "0 2px 14px rgba(0,0,0,0.18)", overflowX: "auto",
        }}>
          <div style={{ minWidth: 760 }}>
            <div style={{ borderBottom: "1px solid " + YPAPER.rule, padding: "9px 12px 10px", display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 42, height: 42, borderRadius: 6, overflow: "hidden", flexShrink: 0 }}>
                {window.CENTUARY_LOGO && <img src={window.CENTUARY_LOGO} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.12)" }} />}
              </div>
              <div style={{ textAlign: "center", flex: 1, minWidth: 0 }}>
                <div style={{ marginBottom: 2 }}>
                  <span style={{ background: YPAPER.ink, color: YPAPER.paper, fontSize: 9.5, fontWeight: 800, letterSpacing: "0.06em", padding: "2px 9px" }}>
                    {inv.proformaPct > 0 ? "PROFORMA INVOICE" : "COPY INVOICE"}
                  </span>
                </div>
                <div style={{ fontSize: 16.5, fontWeight: 800, lineHeight: 1.15 }}>{SEL.name}</div>
                <div style={{ fontSize: 9.5, lineHeight: 1.4, marginTop: 1 }}>{SEL.office} , {SEL.addr}</div>
                <div style={{ fontSize: 9.5, lineHeight: 1.4 }}>GST NO : {SEL.gstin} &nbsp; E-mail : {SEL.email}</div>
                <div style={{ fontSize: 9.5, lineHeight: 1.4 }}>Phone : {SEL.phone}, Mob : {SEL.mobile} , Off. Mob : {SEL.offMobile}</div>
              </div>
              <div style={{ width: 42, height: 42, borderRadius: 999, border: "1px solid " + YPAPER.rule, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 7.5, fontWeight: 800, textAlign: "center", lineHeight: 1.1, flexShrink: 0 }}>G.K.<br />JAIN</div>
            </div>
            {/* invoice head block */}
            <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr" }}>
              {/* Sep 12: the app never prints a number of its own — a Tally-synced invoice shows
                 the real one; an office copy leaves the box blank for Tally to fill. */}
              <YCell label="INVOICE No." calc>
                {(inv.source || "tally") === "tally" ? <YVal bold>{inv.id}</YVal> : (
                  <span style={{ display: "flex", alignItems: "baseline", gap: 6, minWidth: 0 }}>
                    <span style={{ flex: 1, minWidth: 34, borderBottom: "1px solid " + YPAPER.soft, height: 13 }} />
                    <span style={{ fontFamily: PAPER.font, fontSize: 9, color: YPAPER.soft, whiteSpace: "nowrap" }}>from Tally</span>
                  </span>
                )}
              </YCell>
              <YCell label="DATE" calc><YVal>{Z.fmtDate(inv.date)}</YVal></YCell>
              <YCell label="No." calc noRight>
                {(inv.source || "tally") === "tally"
                  ? <YVal bold>{String(inv.id).replaceAll(/\D/g, "")}</YVal>
                  : <span style={{ display: "block", borderBottom: "1px solid " + YPAPER.soft, height: 13, minWidth: 28 }} />}
              </YCell>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr" }}>
              <YCell label="Drawee M/s" calc><YVal bold>{c.business}</YVal></YCell>
              <YCell label="Transport"><YInput value={head.transport} onChange={(v) => setHead({ ...head, transport: v })} placeholder="Transporter" /></YCell>
              <YCell label="Booked to" noRight><YInput value={head.bookedTo} onChange={(v) => setHead({ ...head, bookedTo: v })} /></YCell>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr" }}>
              <YCell label="Address / GST No." calc><YVal>{c.address} · {c.gstNo || "—"}</YVal></YCell>
              <YCell label="LR No."><YInput value={head.lr} onChange={(v) => setHead({ ...head, lr: v })} placeholder="Entered in Tally" /></YCell>
              <YCell label="Agent" calc noRight><YVal>{c.agentId ? agentName(db, c.agentId) : "Direct party"}</YVal></YCell>
            </div>
            {/* goods table, columns exactly as printed */}
            <div style={{ display: "grid", gridTemplateColumns: "34px 54px 60px 74px 1fr 58px 46px 64px 54px 34px 66px 34px", borderTop: "1px solid " + YPAPER.rule }}>
              {[["S. No.", 1, 2], ["L. No.", 1, 2], ["Metres", 1, 2], ["Order No.", 1, 2], ["Description of Goods", 1, 2], ["Bale No.", 1, 2], ["Pieces", 1, 2], ["Total Metres", 1, 2], ["Rate per Mtr.", 2, 1], ["Amount", 2, 1]].map(([h, span, rowSpan], i) => (
                <div key={h} style={{
                  gridColumn: "span " + span, gridRow: rowSpan === 2 ? "span 2" : "auto",
                  borderRight: i === 9 ? "none" : "1px solid " + YPAPER.rule,
                  borderBottom: rowSpan === 2 ? "1px solid " + YPAPER.rule : "none",
                  padding: "5px 6px", fontSize: 8.5, fontWeight: 800, textAlign: i >= 8 ? "center" : "left", lineHeight: 1.2,
                  display: "flex", alignItems: rowSpan === 2 ? "center" : "flex-end", justifyContent: i >= 8 ? "center" : "flex-start",
                }}>{h}</div>
              ))}
              {/* Rs. | Ps. sub-heads under Rate per Mtr. and Amount */}
              {["Rs.", "Ps.", "Rs.", "Ps."].map((h, i) => (
                <div key={"sub" + i} style={{
                  borderRight: i === 3 ? "none" : "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule,
                  padding: "1px 6px 4px", fontSize: 8, fontWeight: 700, textAlign: "right", lineHeight: 1.2,
                }}>{h}</div>
              ))}
              {rows.length === 0 ? (
                <div style={{ gridColumn: "span 12", padding: "14px 8px", fontSize: 11, color: YPAPER.soft, textAlign: "center", borderBottom: "1px solid " + YPAPER.rule }}>
                  No packing lines yet — complete a packing slip and the invoice fills itself.
                </div>
              ) : rows.map((r, i) => (
                <React.Fragment key={i}>
                  <div style={{ borderRight: "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule, padding: "4px 6px", fontSize: 11 }}>{i + 1}</div>
                  <div style={{ borderRight: "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule, fontSize: 11 }}>{partsOf(r).map((p, j) => <div key={j} style={{ padding: "4px 6px", borderTop: j ? "1px solid " + YPAPER.rule : "none" }}>{p.lNo}</div>)}</div>
                  <div style={{ borderRight: "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule, fontSize: 11, fontWeight: 700 }}>{partsOf(r).map((p, j) => <div key={j} style={{ padding: "4px 6px", borderTop: j ? "1px solid " + YPAPER.rule : "none" }}>{p.metres}</div>)}</div>
                  <div style={{ borderRight: "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule, padding: "4px 6px", fontSize: 11 }}>{r.orderNo}</div>
                  <div style={{ borderRight: "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule, padding: "4px 6px", fontSize: 11, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{r.desc}</div>
                  <div style={{ borderRight: "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule, padding: "4px 6px", fontSize: 11 }}>{r.bale}</div>
                  <div style={{ borderRight: "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule, fontSize: 11 }}>{partsOf(r).map((p, j) => <div key={j} style={{ padding: "4px 6px", borderTop: j ? "1px solid " + YPAPER.rule : "none" }}>{p.pieces}</div>)}</div>
                  <div style={{ borderRight: "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule, padding: "4px 6px", fontSize: 11, fontWeight: 700, textAlign: "right" }}>{r.metres}</div>
                  <div style={{ borderRight: "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule, padding: "4px 6px", fontSize: 11, textAlign: "right" }}>{Math.trunc(r.rate)}</div>
                  <div style={{ borderRight: "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule, padding: "4px 6px", fontSize: 11, textAlign: "right", color: YPAPER.soft }}>{paise(r.rate)}</div>
                  <div style={{ borderRight: "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule, padding: "4px 6px", fontSize: 11, textAlign: "right", fontWeight: 700, background: YPAPER.calc }}>{Math.trunc(r.amount).toLocaleString("en-IN")}</div>
                  <div style={{ borderBottom: "1px solid " + YPAPER.rule, padding: "4px 6px", fontSize: 11, textAlign: "right", fontWeight: 700, background: YPAPER.calc, color: YPAPER.soft }}>{paise(r.amount)}</div>
                </React.Fragment>
              ))}
              {/* Totals continue inside the table's own columns, exactly like the printed pad:
                 the rules run the full width and the figure sits under Amount Rs. / Ps. */}
              {[].concat(
                [["Goods value", goodsTotal, ""]],
                fig.discount > 0 ? [["Volume discount (" + fig.discountPct + "%)", fig.discount, "−"]] : [],
                fig.proformaDiscount > 0 ? [["Proforma advance (" + fig.proformaPct + "%)", fig.proformaDiscount, "−"]] : [],
                [["Taxable value", fig.taxable, ""], ["CGST", fig.cgst, ""], ["SGST", fig.sgst, ""]]
              ).map((r) => (
                <React.Fragment key={r[0]}>
                  <div style={{ gridColumn: "span 10", borderRight: "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule, padding: "4px 8px", fontSize: 11, textAlign: "right" }}>{r[0]}</div>
                  <div style={{ borderRight: "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule, padding: "4px 6px", fontSize: 11, textAlign: "right", fontWeight: 700 }}>{r[2]}{Math.trunc(r[1]).toLocaleString("en-IN")}</div>
                  <div style={{ borderBottom: "1px solid " + YPAPER.rule, padding: "4px 6px", fontSize: 11, textAlign: "right", fontWeight: 700, color: YPAPER.soft }}>{paise(r[1])}</div>
                </React.Fragment>
              ))}
              <div style={{ gridColumn: "span 10", borderRight: "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule, padding: "6px 8px", fontSize: 11.5, fontWeight: 800, textAlign: "right", letterSpacing: "0.02em" }}>GRAND TOTAL</div>
              <div style={{ borderRight: "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule, padding: "6px 6px", fontSize: 13, fontWeight: 800, textAlign: "right", background: YPAPER.calc }}>{Math.trunc(fig.total).toLocaleString("en-IN")}</div>
              <div style={{ borderBottom: "1px solid " + YPAPER.rule, padding: "6px 6px", fontSize: 11, fontWeight: 800, textAlign: "right", background: YPAPER.calc, color: YPAPER.soft }}>{paise(fig.total)}</div>
              {[["Paid", inv.paid], ["Balance due", fig.total - inv.paid]].map((r) => (
                <React.Fragment key={r[0]}>
                  <div style={{ gridColumn: "span 10", borderRight: "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule, padding: "4px 8px", fontSize: 11, textAlign: "right" }}>{r[0]}</div>
                  <div style={{ borderRight: "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule, padding: "4px 6px", fontSize: 11, textAlign: "right", fontWeight: 700 }}>{Math.trunc(r[1]).toLocaleString("en-IN")}</div>
                  <div style={{ borderBottom: "1px solid " + YPAPER.rule, padding: "4px 6px", fontSize: 11, textAlign: "right", fontWeight: 700, color: YPAPER.soft }}>{paise(r[1])}</div>
                </React.Fragment>
              ))}
              {fromPacking && inv.subtotal !== fig.goods && (
                <React.Fragment>
                  <div style={{ gridColumn: "span 10", borderRight: "1px solid " + YPAPER.rule, borderBottom: "1px solid " + YPAPER.rule, padding: "3px 8px", fontSize: 10, color: YPAPER.soft, textAlign: "right" }}>As ordered (variance)</div>
                  <div style={{ gridColumn: "span 2", borderBottom: "1px solid " + YPAPER.rule, padding: "3px 6px", fontSize: 10, color: YPAPER.soft, textAlign: "right" }}>{Z.INR(inv.subtotal)}</div>
                </React.Fragment>
              )}
            </div>
            {narration.text && (
              <div style={{ padding: "8px 12px", borderTop: "1px solid " + YPAPER.rule, fontSize: 11, lineHeight: 1.5 }}>
                <b style={{ fontWeight: 800 }}>Narration : </b>{narration.text}
              </div>
            )}
            <div style={{ padding: "10px 12px 6px", textAlign: "right", fontSize: 10, fontWeight: 700 }}>For {SEL.name}</div>
            <div style={{ padding: "18px 12px 10px", textAlign: "right", fontSize: 10, color: YPAPER.soft }}>Authorised Signature</div>
          </div>
        </div>
        {inv.payments.length > 0 && (
          <div>
            <S.SectionTitle>Payments recorded</S.SectionTitle>
            {inv.payments.map((p, i) => (
              <S.ListRow key={i} icon="Landmark" title={p.method + " · " + Z.INR(p.amount)} sub={"Ref " + p.ref + " · " + Z.fmtDate(p.date) + (p.notes ? " · " + p.notes : "") + (p.tally ? " · Posted to Tally" : "")} />
            ))}
          </div>
        )}
        <div style={{ fontSize: 11, color: T.color.textSoft, display: "flex", gap: 6, lineHeight: 1.5 }}>
          <S.Icon name="Info" size={13} style={{ marginTop: 1 }} />Metres and pieces come from the packing slip, so the invoice matches what actually left the mill. Payments are settled outside the platform and verified under Payments.
        </div>
        {edit && (
          <S.Modal title={"Edit " + inv.id} icon="Pencil" w={420} onClose={() => setEdit(null)}
            footer={<React.Fragment><S.Btn variant="ghost" onClick={() => setEdit(null)}>Cancel</S.Btn>
              <S.Btn icon="Check" onClick={() => { act.saveInvoiceEdit(inv.id, { cgst: Number(edit.cgst), sgst: Number(edit.sgst), total: Number(edit.total), note: edit.note }); setEdit(null); toast("Invoice updated"); }}>Save changes</S.Btn></React.Fragment>}>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ fontSize: 11.5, color: T.color.textMid, lineHeight: 1.5 }}>Actual packed metres often differ from the order, so the invoice can be corrected before it goes to accounting.</div>
              <div style={{ display: "grid", gridTemplateColumns: S.gridCols(vp, "1fr 1fr", "1fr 1fr"), gap: 11 }}>
                <S.Field label="CGST (₹)"><S.Input type="number" value={edit.cgst} onChange={(v) => setEdit({ ...edit, cgst: v })} /></S.Field>
                <S.Field label="SGST (₹)"><S.Input type="number" value={edit.sgst} onChange={(v) => setEdit({ ...edit, sgst: v })} /></S.Field>
              </div>
              <S.Field label="Invoice total (₹)"><S.Input type="number" value={edit.total} onChange={(v) => setEdit({ ...edit, total: v })} /></S.Field>
              <S.Field label="Note"><S.Input value={edit.note} onChange={(v) => setEdit({ ...edit, note: v })} placeholder="Reason for the correction" /></S.Field>
            </div>
          </S.Modal>
        )}
      </div>
    </S.Drawer>
  );
}
/* ================= PAYMENTS ================= */
function AdmPayments() {
  const { T, db, act } = S.useApp();
  const vp = S.useVp();
  const { toast, confirm } = S.useOv();
  const [verify, setVerify] = useState(null);
  const [q, setQ] = useState("");
  const [invId, setInvId] = useState(""); const [custId, setCustId] = useState(""); const [agIds, setAgIds] = useState([]);
  const [pay, setPay] = useState(""); const [mode, setMode] = useState("");
  const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const custAgent = (cid) => { const c = db.customers.find((x) => x.id === cid); return c ? c.agentId : null; };
  const match = (i) =>
    (!q || (i.id + custName(db, i.customerId)).toLowerCase().includes(q.toLowerCase())) &&
    (!invId || i.id === invId) &&
    (!custId || i.customerId === custId) &&
    (!agIds.length || agIds.indexOf(custAgent(i.customerId)) !== -1) &&
    (!pay || i.payStatus === pay) &&
    (!mode || (i.payMode || "Normal") === mode) &&
    (!from || i.date.slice(0, 10) >= from) && (!to || i.date.slice(0, 10) <= to);
  // Collection runs against the numbered Tally invoices only — office copies are not receivables
  const tallyOnly = (i) => (i.source || "tally") === "tally";
  const queue = db.invoices.filter((i) => tallyOnly(i) && i.payStatus !== "Closed" && i.payStatus !== "Verified" && match(i));
  const verified = db.invoices.filter((i) => tallyOnly(i) && (i.payStatus === "Verified" || i.payStatus === "Closed") && match(i));
  const out = totalOutstanding(db);
  const activeFilters = (q ? 1 : 0) + (invId ? 1 : 0) + (custId ? 1 : 0) + (agIds.length ? 1 : 0) + (pay ? 1 : 0) + (mode ? 1 : 0) + (from || to ? 1 : 0);
  const resetPay = () => { setQ(""); setInvId(""); setCustId(""); setAgIds([]); setPay(""); setMode(""); setFrom(""); setTo(""); };
  // Every receipt recorded against a matching invoice — the Invoice column ties each payment to its bill
  const records = [];
  db.invoices.filter((i) => tallyOnly(i) && match(i)).forEach((i) => (i.payments || []).forEach((p, pi) => records.push({ key: i.id + "-" + pi, inv: i, p: p })));
  records.sort((x, y) => String(y.p.date).localeCompare(String(x.p.date)));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
      <div style={{ display: "grid", gridTemplateColumns: vp.isPhone ? "1fr" : "repeat(auto-fit, minmax(190px, 1fr))", gap: T.space.gap }}>
        <S.KPI icon="IndianRupee" label="Total outstanding" value={Z.INR(out)} sub="Recalculates as you verify" tint={0} />
        <S.KPI icon="Hourglass" label="Awaiting verification" value={queue.length} sub="Invoices in queue" tint={3} />
        <S.KPI icon="ShieldCheck" label="Verified / closed" value={verified.length} sub="This quarter" tint={2} />
      </div>
      <S.FilterBar active={activeFilters} onReset={resetPay}>
        <S.SearchBar value={q} onChange={setQ} placeholder="Search invoice or customer" style={{ width: 240 }} />
        <S.Select value={invId} onChange={setInvId} placeholder="All invoices" style={{ width: 178 }}
          options={db.invoices.map((i) => ({ value: i.id, label: i.id + " · " + custName(db, i.customerId) }))} />
        <S.Select value={custId} onChange={setCustId} placeholder="All customers" style={{ width: 180 }}
          options={db.customers.map((c) => ({ value: c.id, label: c.business }))} />
        <S.MultiSelect value={agIds} onChange={setAgIds} placeholder="All agents" label="Agent" style={{ width: 168 }}
          options={db.agents.map((x) => ({ value: x.id, label: x.name }))} />
        <S.Select value={pay} onChange={setPay} placeholder="Any payment status" style={{ width: 196 }} options={Z.PAY_FLOW} />
        <S.Select value={mode} onChange={setMode} placeholder="All payment modes" style={{ width: 192 }} options={Z.PAY_MODES} />
        <S.DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} compact />
      </S.FilterBar>
      <S.Card pad={0}>
        <div style={{ padding: `${T.space.cardPad}px ${T.space.cardPad}px 8px` }}>
          <S.SectionTitle>Pending verification queue</S.SectionTitle>
          <div style={{ fontSize: 11.5, color: T.color.textSoft, marginTop: -6 }}>Customers pay outside the platform — record and verify the receipt here. No payments are collected in-app.</div>
        </div>
        {queue.length === 0 ? <S.EmptyState icon="ShieldCheck" title="Queue is clear" body={activeFilters ? "No invoices match these filters." : "Every invoice is verified or closed."} action={activeFilters ? <S.Btn size="sm" variant="outline" onClick={resetPay}>Clear filters</S.Btn> : undefined} /> :
          queue.map((inv) => {
            const bal = inv.total - inv.paid;
            const rem = db.settings.remindersOn ? Z.reminderFor(db, inv) : null;
            return (
              <div key={inv.id} style={{ display: "flex", gap: 12, alignItems: "center", padding: `12px ${T.space.cardPad}px`, borderTop: `1px solid ${T.color.border}`, flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 190 }}>
                  <div style={{ fontSize: 13, fontWeight: T.font.wBold, display: "flex", gap: 7, alignItems: "center" }}>{inv.id} <span style={{ fontWeight: 400, color: T.color.textSoft }}>· {custName(db, inv.customerId)}</span>{inv.payMode === "Proforma" && <S.Badge tone="ok">Proforma</S.Badge>}</div>
                  <div style={{ fontSize: 11, color: T.color.textSoft, marginTop: 2 }}>Total {Z.INR(inv.total)} · Paid {Z.INR(inv.paid)} · Balance <b style={{ color: T.color.primary }}>{Z.INR(bal)}</b></div>
                </div>
                <S.Chip state={inv.payStatus} kind="pay" />
                {rem && <S.ReminderPill rem={rem} size="sm" />}
                {inv.payStatus === "Fully Paid" ? (
                  <S.Btn size="sm" icon="ShieldCheck" onClick={() => confirm({
                    title: "Mark payment verified?", confirmLabel: "Mark verified",
                    body: `Confirms ${Z.INR(inv.paid)} received against ${inv.id}. The customer sees the invoice as Verified.`,
                    onYes: () => { act.setPayStatus(inv.id, "Verified"); toast("Payment verified"); },
                  })}>Mark verified</S.Btn>
                ) : (
                  <S.Btn size="sm" icon="Landmark" onClick={() => setVerify(inv.id)}>Record payment</S.Btn>
                )}
              </div>
            );
          })}
      </S.Card>
      <S.Card pad={0}>
        <div style={{ padding: `${T.space.cardPad}px ${T.space.cardPad}px 8px` }}><S.SectionTitle>Verified & closed</S.SectionTitle></div>
        {verified.length === 0 ? <S.EmptyState icon="ShieldCheck" title="Nothing here yet" /> : verified.map((inv) => (
          <div key={inv.id} style={{ display: "flex", gap: 12, alignItems: "center", padding: `11px ${T.space.cardPad}px`, borderTop: `1px solid ${T.color.border}`, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 190 }}>
              <div style={{ fontSize: 13, fontWeight: T.font.wSemi, display: "flex", gap: 7, alignItems: "center" }}>{inv.id} <span style={{ fontWeight: 400, color: T.color.textSoft }}>· {custName(db, inv.customerId)}</span>{inv.payMode === "Proforma" && <S.Badge tone="ok">Proforma</S.Badge>}</div>
              <div style={{ fontSize: 11, color: T.color.textSoft }}>Settled {Z.INR(inv.paid)}</div>
            </div>
            <S.Chip state={inv.payStatus} kind="pay" />
            {inv.payStatus === "Verified" && (
              <S.Btn size="sm" variant="outline" icon="Archive" onClick={() => confirm({
                title: "Close invoice?", confirmLabel: "Close invoice",
                body: `${inv.id} will be marked Closed and archived.`,
                onYes: () => { act.setPayStatus(inv.id, "Closed"); toast("Invoice closed"); },
              })}>Close</S.Btn>
            )}
          </div>
        ))}
      </S.Card>
      <S.Card pad={0}>
        <div style={{ padding: `${T.space.cardPad}px ${T.space.cardPad}px 8px` }}>
          <S.SectionTitle>Payment records</S.SectionTitle>
          <div style={{ fontSize: 11.5, color: T.color.textSoft, marginTop: -6 }}>Each receipt recorded against its invoice, so a payment can always be traced back to the bill it settles.</div>
        </div>
        <S.Tbl minW={980}
          cols={[{ h: "Invoice" }, { h: "Customer" }, { h: "Agent" }, { h: "Method" }, { h: "Reference" }, { h: "Amount", right: true }, { h: "Received on" }, { h: "Invoice status" }]}
          empty={<S.EmptyState icon="Landmark" title="No payments recorded" body={activeFilters ? "No receipts match these filters." : "Recorded receipts appear here once a payment is entered."} action={activeFilters ? <S.Btn size="sm" variant="outline" onClick={resetPay}>Clear filters</S.Btn> : undefined} />}
          rows={records.map((r) => ({
            key: r.key,
            cells: [
              <span style={{ fontWeight: T.font.wBold }}>{r.inv.id}</span>,
              custName(db, r.inv.customerId),
              custAgent(r.inv.customerId) ? agentName(db, custAgent(r.inv.customerId)) : <S.Badge tone="info">Direct</S.Badge>,
              <S.Badge tone="mute">{r.p.method}</S.Badge>,
              <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 11.5 }}>{r.p.ref}</span>,
              <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: T.font.wSemi }}>{Z.INR(r.p.amount)}</span>,
              Z.fmtDate(r.p.date),
              <S.Chip state={r.inv.payStatus} kind="pay" />,
            ],
          }))} />
      </S.Card>
      {verify && <VerifyModal invId={verify} onClose={() => setVerify(null)} />}
    </div>
  );
}
function VerifyModal({ invId, onClose }) {
  const { T, db, act } = S.useApp();
  const { toast } = S.useOv();
  const inv = db.invoices.find((i) => i.id === invId);
  const bal = inv.total - inv.paid;
  const [f, setF] = useState({ method: "Bank Transfer", ref: "", amount: bal, notes: "" });
  const [err, setErr] = useState({});
  return (
    <S.Modal title={"Record payment — " + inv.id} icon="Landmark" w={460} onClose={onClose}
      footer={<React.Fragment><S.Btn variant="ghost" onClick={onClose}>Cancel</S.Btn>
        <S.Btn icon="Check" onClick={() => {
          const e = {};
          if (!f.ref.trim()) e.ref = "Reference number is required";
          if (!(f.amount > 0)) e.amount = "Enter an amount above ₹0";
          if (f.amount > bal) e.amount = "Amount exceeds balance of " + Z.INR(bal);
          setErr(e); if (Object.keys(e).length) return;
          const full = inv.paid + f.amount >= inv.total;
          act.recordPayment(inv.id, f);
          toast(full ? "Marked fully paid — outstanding updated" : "Marked partially paid — outstanding updated");
          onClose();
        }}>Save payment</S.Btn></React.Fragment>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><S.KV k="Invoice total" v={Z.INR(inv.total)} /></div>
          <div style={{ flex: 1 }}><S.KV k="Balance due" v={<b style={{ color: T.color.primary }}>{Z.INR(bal)}</b>} /></div>
        </div>
        <S.Field label="Payment method"><S.Select value={f.method} onChange={(v) => setF({ ...f, method: v })} options={Z.PAY_METHODS} /></S.Field>
        <S.Field label="Reference no." required error={err.ref}><S.Input value={f.ref} onChange={(v) => setF({ ...f, ref: v })} placeholder="UTR / cheque / UPI ref" error={err.ref} /></S.Field>
        <S.Field label="Amount received (₹)" required error={err.amount}><S.Input type="number" value={f.amount} onChange={(v) => setF({ ...f, amount: Number(v) })} error={err.amount} /></S.Field>
        <S.Field label="Notes"><S.Input value={f.notes} onChange={(v) => setF({ ...f, notes: v })} placeholder="Optional" /></S.Field>
      </div>
    </S.Modal>
  );
}

/* ================= NOTIFICATIONS ================= */
function AdmNotifications() {
  const { T, db, act } = S.useApp();
  const vp = S.useVp();
  const { toast } = S.useOv();
  const [f, setF] = useState({ audience: "All Customers", segment: "Overdue > 30 days", type: "New Product", title: "", body: "", agentIds: [], custIds: [] });
  const [err, setErr] = useState({});
  const [hq, setHq] = useState(""); const [hType, setHType] = useState(""); const [hAud, setHAud] = useState("");
  const typeIcon = { "New Product": "Package", "Offer": "BadgePercent", "Price Update": "IndianRupee", "Order Update": "ShoppingCart", "Invoice": "Receipt", "Outstanding Reminder": "AlertTriangle" };
  const hist = db.notifications.filter((n) =>
    (!hq || (n.title + n.body).toLowerCase().includes(hq.toLowerCase())) && (!hType || n.type === hType) &&
    (!hAud || (hAud === "Segment" ? n.audience.startsWith("Segment") : n.audience === hAud)));
  return (
    <div style={{ display: "grid", gridTemplateColumns: S.gridCols(vp, "minmax(0,1fr) minmax(0,1.3fr)"), gap: T.space.gap, alignItems: "start" }}>
      <S.Card>
        <S.SectionTitle>Compose notification</S.SectionTitle>
        <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
          <S.Field label="Audience">
            <S.Select value={f.audience} onChange={(v) => setF({ ...f, audience: v, agentIds: [], custIds: [] })}
              options={["All Customers", "All Agents", "All Direct Parties", "Selected agents", "Selected customers", "Specific segment"]} />
          </S.Field>
          {f.audience === "Selected agents" && (
            <S.Field label={"Agents (" + f.agentIds.length + " selected)"} hint="Pick one or more">
              <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 150, overflowY: "auto", border: `1px solid ${T.color.border}`, borderRadius: T.radius.input, padding: 10 }}>
                {db.agents.map((x) => (
                  <S.Checkbox key={x.id} on={f.agentIds.indexOf(x.id) !== -1} label={x.name + " — " + x.territory}
                    onChange={(on) => setF({ ...f, agentIds: on ? f.agentIds.concat(x.id) : f.agentIds.filter((i) => i !== x.id) })} />
                ))}
              </div>
            </S.Field>
          )}
          {f.audience === "Selected customers" && (
            <S.Field label={"Customers (" + f.custIds.length + " selected)"} hint="Pick one or more">
              <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 170, overflowY: "auto", border: `1px solid ${T.color.border}`, borderRadius: T.radius.input, padding: 10 }}>
                {db.customers.map((x) => (
                  <S.Checkbox key={x.id} on={f.custIds.indexOf(x.id) !== -1} label={x.business + (x.agentId ? " · " + agentName(db, x.agentId) : " · Direct")}
                    onChange={(on) => setF({ ...f, custIds: on ? f.custIds.concat(x.id) : f.custIds.filter((i) => i !== x.id) })} />
                ))}
              </div>
            </S.Field>
          )}
          {f.audience === "Specific segment" && (
            <S.Field label="Segment">
              <S.Select value={f.segment} onChange={(v) => setF({ ...f, segment: v })} options={["Overdue > 30 days", "Erode territory", "Tirupur territory", "Salem territory", "Coimbatore territory"]} />
            </S.Field>
          )}
          <S.Field label="Type"><S.Select value={f.type} onChange={(v) => setF({ ...f, type: v })} options={Object.keys(typeIcon)} /></S.Field>
          <S.Field label="Title" required error={err.title}><S.Input value={f.title} onChange={(v) => setF({ ...f, title: v })} error={err.title} placeholder="e.g. New shades in Rayon Slub" /></S.Field>
          <S.Field label="Message" required error={err.body}><S.TextArea value={f.body} onChange={(v) => setF({ ...f, body: v })} rows={3} error={err.body} /></S.Field>
          <S.Btn icon="Send" disabled={(f.audience === "Selected agents" && !f.agentIds.length) || (f.audience === "Selected customers" && !f.custIds.length)} onClick={() => {
            const e = {};
            if (!f.title.trim()) e.title = "Title is required";
            if (!f.body.trim()) e.body = "Message is required";
            setErr(e); if (Object.keys(e).length) return;
            let aud = f.audience;
            if (f.audience === "Specific segment") aud = "Segment: " + f.segment;
            else if (f.audience === "Selected agents") aud = f.agentIds.length + " agent(s)";
            else if (f.audience === "Selected customers") aud = f.custIds.length + " customer(s)";
            act.sendNotification({ type: f.type, audience: aud, title: f.title, body: f.body });
            setF({ ...f, title: "", body: "" });
            toast("Notification sent to " + aud.toLowerCase());
          }}>Send notification</S.Btn>
        </div>
      </S.Card>
      <S.Card pad={0}>
        <div style={{ padding: `${T.space.cardPad}px ${T.space.cardPad}px 6px` }}>
          <S.SectionTitle right={<S.Btn size="sm" variant="outline" icon="Download" onClick={() => toast("Notification history exported (demo)")}>Export</S.Btn>}>Sent history</S.SectionTitle>
          <div style={{ display: "flex", gap: 9, flexWrap: "wrap", marginTop: -4 }}>
            <S.SearchBar value={hq} onChange={setHq} placeholder="Search title or message" style={{ width: 220 }} />
            <S.Select value={hType} onChange={setHType} placeholder="All types" options={Object.keys(typeIcon)} style={{ width: 150 }} />
            <S.Select value={hAud} onChange={setHAud} placeholder="All audiences" options={["All Customers", "All Agents", "All Direct Parties", "Segment"]} style={{ width: 182 }} />
          </div>
        </div>
        {hist.length === 0 ? <S.EmptyState icon="BellRing" title="No notifications match" action={<S.Btn size="sm" variant="outline" onClick={() => { setHq(""); setHType(""); setHAud(""); }}>Clear filters</S.Btn>} /> : hist.map((n) => (
          <div key={n.id} style={{ display: "flex", gap: 11, padding: `12px ${T.space.cardPad}px`, borderTop: `1px solid ${T.color.border}` }}>
            <div style={{ width: 34, height: 34, borderRadius: T.key === "modern" ? 12 : 8, background: T.color.kpiIconBg, color: T.color.kpiIconFg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <S.Icon name={typeIcon[n.type] || "BellRing"} size={15} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ fontSize: 13, fontWeight: T.font.wBold }}>{n.title}</span>
                <S.Badge tone="mute">{n.type}</S.Badge>
                <S.Badge tone="info">{n.audience}</S.Badge>
              </div>
              <div style={{ fontSize: 12, color: T.color.textMid, marginTop: 3, lineHeight: 1.5 }}>{n.body}</div>
              <div style={{ fontSize: 10.5, color: T.color.textFaint, marginTop: 4 }}>{Z.fmtDT(n.at)}</div>
            </div>
          </div>
        ))}
      </S.Card>
    </div>
  );
}

/* ================= REPORTS ================= */
function AdmReports() {
  const { T, db } = S.useApp();
  const { toast } = S.useOv();
  const [tab, setTab] = useState("Sales");
  const [custSel, setCustSel] = useState("C1");
  const tabs = ["Sales", "Product", "Customer", "Agent", "Outstanding", "Revenue", "Order Status", "Customer Purchase"];
  const statusCounts = useMemo(() => {
    const m = {};
    db.orders.forEach((o) => (m[o.status] = (m[o.status] || 0) + 1));
    return Object.keys(m).map((k) => ({ m: k, v: m[k], c: Z.STATE_META[k].c }));
  }, [db.orders]);
  const prodRev = Z.STATS.topProducts.map((tp) => ({ m: prodName(db, tp.id), v: [820000, 690000, 505000, 410000][Z.STATS.topProducts.indexOf(tp)] }));
  const agentRev = db.agents.map((a) => ({ m: a.name.split(" ")[0], v: Z.STATS.agentStats[a.id].sales }));
  const body = () => {
    switch (tab) {
      case "Sales": return <S.TrendLine data={Z.STATS.revenueTrend} h={260} area />;
      case "Product": return <S.BarsC data={prodRev} h={260} horizontal />;
      case "Customer": return (
        <S.Tbl minW={560} cols={[{ h: "Customer" }, { h: "Agent" }, { h: "Orders", right: true }, { h: "Order value", right: true }]}
          rows={db.customers.map((c) => ({
            key: c.id,
            cells: [c.business, agentName(db, c.agentId), db.orders.filter((o) => o.customerId === c.id).length,
            <span style={{ fontVariantNumeric: "tabular-nums" }}>{Z.INR(db.orders.filter((o) => o.customerId === c.id).reduce((s, o) => s + orderValue(db, o), 0))}</span>],
          }))} empty={null} />
      );
      case "Agent": return <S.BarsC data={agentRev} h={260} />;
      case "Outstanding": return (
        <S.Tbl minW={520} cols={[{ h: "Customer" }, { h: "Agent" }, { h: "Invoices", right: true }, { h: "Outstanding", right: true }]}
          rows={db.customers.map((c) => ({ c, v: outstandingOf(db, c.id) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v).map(({ c, v }) => ({
            key: c.id,
            cells: [c.business, agentName(db, c.agentId), db.invoices.filter((i) => isTallyInv(i) && i.customerId === c.id && i.total > i.paid).length,
            <b style={{ fontVariantNumeric: "tabular-nums", color: T.color.primary }}>{Z.INR(v)}</b>],
          }))} empty={<S.EmptyState icon="CheckCircle2" title="Nothing outstanding" />} />
      );
      case "Revenue": return <S.BarsC data={Z.STATS.revenueTrend} h={260} />;
      case "Order Status": return <S.DonutC data={statusCounts} h={280} />;
      case "Customer Purchase": return (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ maxWidth: 280 }}>
            <S.Select value={custSel} onChange={setCustSel} options={db.customers.map((c) => ({ value: c.id, label: c.business }))} />
          </div>
          <S.TrendLine data={Z.STATS.customerTrend(custSel).map((v, i) => ({ m: Z.STATS.months6[i], v }))} h={230} area />
        </div>
      );
      default: return null;
    }
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
      <div style={{ display: "flex", gap: 9, alignItems: "center", flexWrap: "wrap" }}>
        <S.Seg tabs={tabs} val={tab} onChange={setTab} />
        <div style={{ flex: 1 }} />
        <S.Btn variant="outline" icon="Download" onClick={() => toast(tab + " report exported (demo)")}>Export</S.Btn>
      </div>
      <S.Card>
        <S.SectionTitle>{tab} report — FY 2026–27</S.SectionTitle>
        {body()}
      </S.Card>
    </div>
  );
}

/* ================= TALLY ================= */
function AdmTally() {
  const { T, db, act } = S.useApp();
  const vp = S.useVp();
  const { toast } = S.useOv();
  const [sync, setSync] = useState(null); // {pct, step}
  const timer = useRef(null);
  useEffect(() => () => clearInterval(timer.current), []);
  const startSync = () => {
    let pct = 0;
    const steps = ["Connecting to Tally server…", "Fetching ledgers and stock categories…", "Exchanging sales orders and receipts…", "Pulling GST invoices for packed orders…", "Pulling ledger balances…", "Updating stock items…"];
    setSync({ pct: 2, step: steps[0] });
    timer.current = setInterval(() => {
      pct += 9 + cryptoRand() * 9;
      if (pct >= 100) {
        clearInterval(timer.current);
        setSync(null);
        /* Sep 22: the sync is what raises Invoice Generated — every packed order with a completed slip
           gets its numbered GST invoice pulled in from Tally. */
        const pulled = act.tallySyncInvoices();
        act.addTallyLog({ type: "Full sync", records: 31 + pulled.length, status: "Success", dur: "26s" });
        toast(pulled.length
          ? "Tally sync completed — " + pulled.length + " invoice" + (pulled.length === 1 ? "" : "s") + " pulled, order" + (pulled.length === 1 ? "" : "s") + " moved to Invoice Generated"
          : "Tally sync completed — 31 records updated");
      } else {
        setSync({ pct, step: steps[Math.min(steps.length - 1, Math.floor(pct / (100 / steps.length)))] });
      }
    }, 320);
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
      <div style={{ display: "grid", gridTemplateColumns: S.gridCols(vp, "minmax(0,1fr) minmax(0,1.4fr)"), gap: T.space.gap, alignItems: "start" }}>
        <S.Card>
          <S.SectionTitle>Connection settings</S.SectionTitle>
          <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
            <S.Field label="Tally server URL"><S.Input value={db.tally.url} onChange={(v) => act.setTally({ url: v })} /></S.Field>
            <S.Field label="Sync user"><S.Input value={db.tally.user} onChange={(v) => act.setTally({ user: v })} /></S.Field>
            <S.Field label="API key"><S.Input type="password" value="tly_9f3k2m1x" onChange={() => { }} /></S.Field>
            <S.Field label="Seller ledger (sales ledger)" hint={"Fetched from Tally" + (db.tally.ledgersFetchedAt ? " · " + Z.fmtDT(db.tally.ledgersFetchedAt) : "") + " — sales orders post against this ledger"}>
              <div style={{ display: "flex", gap: 8 }}>
                <S.Select value={db.tally.salesLedger || ""} placeholder="Select ledger" onChange={(v) => { act.setTally({ salesLedger: v }); toast("Seller ledger set to " + v); }}
                  options={(db.tally.ledgers || []).map((l) => ({ value: l, label: l }))} />
                <S.Btn variant="outline" icon="RefreshCw" onClick={() => { Z.applyTallyCompany(db.tally.company); act.setTally({ ledgersFetchedAt: new Date().toISOString() }); toast("Ledgers and seller details fetched from Tally"); }}>Fetch</S.Btn>
              </div>
            </S.Field>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "9px 12px", background: T.color.bgSubtle, borderRadius: T.radius.input, border: `1px solid ${T.color.border}` }}>
              <div>
                <div style={{ fontSize: 12.5, fontWeight: T.font.wBold }}>Auto-sync every 30 minutes</div>
                <div style={{ fontSize: 11, color: T.color.textSoft }}>Invoices, payments and ledgers</div>
              </div>
              <S.Toggle on={db.tally.autoSync} onChange={() => { act.setTally({ autoSync: !db.tally.autoSync }); toast(db.tally.autoSync ? "Auto-sync paused" : "Auto-sync enabled"); }} />
            </div>
            {sync ? (
              <div>
                <div style={{ fontSize: 12, color: T.color.textMid, marginBottom: 6, display: "flex", gap: 7, alignItems: "center" }}>
                  <S.Icon name="RefreshCw" size={14} color={T.color.primary} style={{ animation: "czspin 1s linear infinite" }} />{sync.step}
                </div>
                <div style={{ height: 8, background: T.color.bgInset, borderRadius: 999, overflow: "hidden" }}>
                  <div style={{ width: sync.pct + "%", height: "100%", background: T.color.primary, borderRadius: 999, transition: "width 0.3s" }} />
                </div>
              </div>
            ) : (
              <S.Btn icon="RefreshCw" onClick={startSync}>Sync now</S.Btn>
            )}
            <div style={{ fontSize: 11, color: T.color.textSoft }}>Last synced {Z.fmtDT(db.tally.lastSync)}</div>
          </div>
        </S.Card>
        <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
          <S.Card>
            <S.SectionTitle right={<S.Badge tone="ok">Read from Tally</S.Badge>}>Seller details</S.SectionTitle>
            <S.KV k="Company" v={db.tally.company.name} />
            <S.KV k="Address" v={db.tally.company.addr} />
            <S.KV k="GSTIN" v={db.tally.company.gstin} />
            <S.KV k="Phone" v={db.tally.company.phone} />
            <S.KV k="Email" v={db.tally.company.email} style={{ borderBottom: "none" }} />
            <div style={{ fontSize: 11, color: T.color.textSoft, marginTop: 6 }}>Printed on every invoice and document. Change them in Tally, then press Fetch.</div>
          </S.Card>
          <S.Card pad={0}>
            <div style={{ padding: `${T.space.cardPad}px ${T.space.cardPad}px 6px` }}><S.SectionTitle>Data direction</S.SectionTitle></div>
            <div style={{ padding: `0 ${T.space.cardPad}px 8px`, fontSize: 11.5, color: T.color.textSoft, display: "flex", gap: 6 }}>
              <S.Icon name="Info" size={13} />Orders and payments sync both ways. Everything else moves one way. Orders reach Tally only after approval.
            </div>
            <S.Tbl minW={480} cols={[{ h: "Data" }, { h: "Direction" }, { h: "What moves" }]}
              rows={Z.TALLY_FLOWS.map((f) => ({
                key: f.key,
                cells: [f.label,
                  <S.Badge tone={f.dir === "both" ? "brand" : "mute"}>{f.dir === "both" ? "Two-way ⇄" : f.dir === "toTally" ? "App → Tally" : "Tally → App"}</S.Badge>,
                  <span style={{ whiteSpace: "normal", fontSize: 12 }}>{f.note}</span>],
              }))} empty={null} />
          </S.Card>
          <S.Card pad={0}>
            <div style={{ padding: `${T.space.cardPad}px ${T.space.cardPad}px 6px` }}><S.SectionTitle>Sync log</S.SectionTitle></div>
            <S.Tbl minW={480} cols={[{ h: "Time" }, { h: "Type" }, { h: "Records", right: true }, { h: "Duration", right: true }, { h: "Status" }]}
              rows={db.tallySyncLog.map((l) => ({
                key: l.id,
                cells: [Z.fmtDT(l.at), l.type, l.records, l.dur, <S.Badge tone={l.status === "Success" ? "ok" : "warn"}>{l.status}</S.Badge>],
              }))} empty={null} />
          </S.Card>
          <S.Card pad={0}>
            <div style={{ padding: `${T.space.cardPad}px ${T.space.cardPad}px 6px` }}><S.SectionTitle>Error log</S.SectionTitle></div>
            <div style={{ padding: `0 ${T.space.cardPad}px 8px`, fontSize: 11.5, color: T.color.textSoft, display: "flex", gap: 6 }}>
              <S.Icon name="Info" size={13} />Payment status syncs automatically; when a voucher fails, retry it or post the value manually here.
            </div>
            <S.Tbl minW={620} cols={[{ h: "Time" }, { h: "Reference" }, { h: "Error" }, { h: "Status" }, { h: "Fallback" }]}
              rows={db.tallyErrorLog.map((l) => ({
                key: l.id,
                cells: [Z.fmtDT(l.at), l.ref, <span style={{ whiteSpace: "normal", fontSize: 12 }}>{l.error}</span>,
                <S.Badge tone={l.resolved ? "ok" : "err"}>{l.resolved ? "Resolved" : "Open"}</S.Badge>,
                l.resolved ? <span style={{ fontSize: 11, color: T.color.textFaint }}>—</span> : (
                  <span style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                    <S.Btn size="sm" variant="outline" icon="RefreshCcwDot" onClick={() => toast("Retrying " + l.ref + " against Tally…")}>Retry</S.Btn>
                    <S.Btn size="sm" variant="secondary" icon="PenLine" onClick={() => toast("Manual entry recorded for " + l.ref)}>Enter manually</S.Btn>
                  </span>
                )],
              }))} empty={null} />
          </S.Card>
        </div>
      </div>
    </div>
  );
}

/* ================= OFFERS & PAYMENT REMINDERS ================= */
function AdmOffers() {
  const { T, db, act, role } = S.useApp();
  const vp = S.useVp();
  const { toast, confirm } = S.useOv();
  const R = Z.ROLES[role] || Z.ROLES.admin;
  const [edit, setEdit] = useState(null);
  const [q, setQ] = useState("");
  const [days, setDays] = useState(String(db.settings.reminderDays));
  const offers = db.proformaOffers.filter((o) => !q || o.label.toLowerCase().includes(q.toLowerCase()));
  return (
    <div style={{ display: "grid", gridTemplateColumns: S.gridCols(vp, "minmax(0,1.5fr) minmax(0,1fr)"), gap: T.space.gap, alignItems: "start" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
        <div style={{ display: "flex", gap: 9, alignItems: "center", flexWrap: "wrap" }}>
          <S.SearchBar value={q} onChange={setQ} placeholder="Search offers" style={{ width: 230 }} />
          <div style={{ flex: 1 }} />
          <S.Btn icon="Plus" onClick={() => setEdit({ id: "", label: "", minAmount: 100000, pct: 5, active: true, note: "" })}>Add offer</S.Btn>
        </div>
        <S.Tbl minW={640}
          cols={[{ h: "Proforma offer" }, { h: "Min order value", right: true }, { h: "Discount", right: true }, { h: "Active" }, { h: "" }]}
          empty={<S.EmptyState icon="BadgePercent" title="No offers match" body="Proforma discounts you configure here appear at customer checkout." action={<S.Btn size="sm" variant="outline" onClick={() => setQ("")}>Clear search</S.Btn>} />}
          rows={offers.map((o) => ({
            key: o.id,
            cells: [
              <div><div style={{ fontWeight: T.font.wSemi }}>{o.label}</div><div style={{ fontSize: 10.5, color: T.color.textSoft }}>{o.note || "—"}</div></div>,
              <span style={{ fontVariantNumeric: "tabular-nums" }}>{Z.INR(o.minAmount)}</span>,
              <S.Badge tone="ok">{o.pct}% off</S.Badge>,
              <S.Toggle on={o.active} onChange={() => { act.toggleOffer(o.id); toast(o.active ? "Offer paused" : "Offer activated"); }} />,
              <span style={{ display: "flex", gap: 2, justifyContent: "flex-end" }}>
                <S.IconBtn name="Pencil" title="Edit offer" onClick={() => setEdit({ ...o })} />
                <S.IconBtn name="Trash2" tone="danger" title="Delete offer" onClick={() => confirm({
                  title: "Delete offer?", danger: true, confirmLabel: "Delete offer",
                  body: `"${o.label}" will no longer be offered at proforma checkout.`,
                  onYes: () => { act.deleteOffer(o.id); toast("Offer deleted"); },
                })} />
              </span>,
            ],
          }))} />
        <S.Card>
          <S.SectionTitle>How proforma pricing works</S.SectionTitle>
          <div style={{ fontSize: 12.5, color: T.color.textMid, lineHeight: 1.6 }}>
            A customer choosing <b>Proforma</b> at checkout pays in advance against a proforma invoice and receives the best
            eligible discount above. Volume slab discounts still apply first; the proforma discount is then shown as its own
            line so the order amount, discount and final payable are all visible before the order is submitted.
          </div>
        </S.Card>
      </div>
      <S.Card>
        <S.SectionTitle>Payment reminders</S.SectionTitle>
        <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "9px 12px", background: T.color.bgSubtle, borderRadius: T.radius.input, border: `1px solid ${T.color.border}` }}>
            <div>
              <div style={{ fontSize: 12.5, fontWeight: T.font.wBold }}>Send payment reminders</div>
              <div style={{ fontSize: 11, color: T.color.textSoft }}>Countdown shown to customers on each invoice</div>
            </div>
            <S.Toggle on={db.settings.remindersOn} onChange={() => { act.setSettings({ remindersOn: !db.settings.remindersOn }); toast(db.settings.remindersOn ? "Reminders paused" : "Reminders enabled"); }} />
          </div>
          <S.Field label="Credit period (days after invoice)" hint="Customers see “3 days left”, “1 day left”, then a due notification.">
            <S.Input type="number" value={days} onChange={setDays} />
          </S.Field>
          <S.Btn icon="Check" disabled={!Number(days) || Number(days) === db.settings.reminderDays}
            onClick={() => { act.setSettings({ reminderDays: Number(days) }); toast("Credit period set to " + days + " days"); }}>Save reminder settings</S.Btn>
          <div style={{ borderTop: `1px solid ${T.color.border}`, paddingTop: 11 }}>
            <div style={{ fontSize: 11.5, fontWeight: T.font.wBold, color: T.color.textMid, marginBottom: 7 }}>Live preview across open invoices</div>
            {db.invoices.filter((i) => isTallyInv(i) && i.total > i.paid).slice(0, 4).map((i) => {
              const rem = Z.reminderFor(db, i);
              return <S.ListRow key={i.id} icon="ReceiptIndianRupee" title={i.id} sub={custName(db, i.customerId)} right={<S.ReminderPill rem={rem} size="sm" />} />;
            })}
          </div>
        </div>
      </S.Card>
      {edit && (
        <S.Modal title={edit.id ? "Edit offer" : "Add proforma offer"} icon="BadgePercent" w={460} onClose={() => setEdit(null)}
          footer={<React.Fragment><S.Btn variant="ghost" onClick={() => setEdit(null)}>Cancel</S.Btn>
            <S.Btn icon="Check" disabled={!edit.label.trim() || !(edit.pct > 0)} onClick={() => { act.saveOffer(edit); setEdit(null); toast(edit.id ? "Offer updated" : "Offer created"); }}>
              {edit.id ? "Save changes" : "Create offer"}</S.Btn></React.Fragment>}>
          <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
            <S.Field label="Offer name" required><S.Input value={edit.label} onChange={(v) => setEdit({ ...edit, label: v })} placeholder="e.g. Proforma advance — 5% off" /></S.Field>
            <div style={{ display: "grid", gridTemplateColumns: S.gridCols(vp, "1fr 1fr", "1fr 1fr"), gap: 11 }}>
              <S.Field label="Minimum order value (₹)"><S.Input type="number" value={edit.minAmount} onChange={(v) => setEdit({ ...edit, minAmount: Number(v) })} /></S.Field>
              <S.Field label="Discount %"><S.Input type="number" value={edit.pct} onChange={(v) => setEdit({ ...edit, pct: Number(v) })} /></S.Field>
            </div>
            <S.Field label="Note"><S.Input value={edit.note} onChange={(v) => setEdit({ ...edit, note: v })} placeholder="Shown to the customer" /></S.Field>
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <S.Toggle on={edit.active} onChange={(v) => setEdit({ ...edit, active: v })} />
              <span style={{ fontSize: 12.5, color: T.color.textMid }}>{edit.active ? "Available at checkout" : "Paused"}</span>
            </div>
          </div>
        </S.Modal>
      )}
    </div>
  );
}

/* ================= AUDIT LOGS ================= */
function AdmAudit() {
  const { T, db } = S.useApp();
  const { toast } = S.useOv();
  const [view, setView] = useState("changes");
  const [q, setQ] = useState(""); const [modF, setModF] = useState(""); const [actF, setActF] = useState("");
  const [lq, setLq] = useState(""); const [roleF, setRoleF] = useState("");
  const mods = Array.from(new Set(db.auditLog.map((l) => l.module)));
  const acts = Array.from(new Set(db.auditLog.map((l) => l.action)));
  const rows = db.auditLog.filter((l) =>
    (!q || (l.ref + l.user + l.before + l.after).toLowerCase().includes(q.toLowerCase())) &&
    (!modF || l.module === modF) && (!actF || l.action === actF));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: T.space.gap }}>
      <S.Seg tabs={[{ key: "changes", label: "Change log" }, { key: "logins", label: "Login & location log" }]} val={view} onChange={setView} />
      {view === "logins" ? (
        <React.Fragment>
          <div style={{ display: "flex", gap: 9, flexWrap: "wrap", alignItems: "center" }}>
            <S.SearchBar value={lq} onChange={setLq} placeholder="Search user, login ID or place" style={{ width: 260 }} />
            <S.Select value={roleF} onChange={setRoleF} placeholder="All roles" options={["Agent", "Customer"]} style={{ width: 150 }} />
            <div style={{ flex: 1 }} />
            <S.Btn variant="outline" icon="Download" onClick={() => toast("Login log exported as CSV (demo)")}>Export log</S.Btn>
          </div>
          <div style={{ fontSize: 11.5, color: T.color.textSoft, display: "flex", gap: 6, alignItems: "center" }}>
            <S.Icon name="MapPin" size={13} />Sign-in time and location are captured for every agent and customer, so unusual access can be spotted early.
          </div>
          <S.Tbl minW={980}
            cols={[{ h: "When" }, { h: "User" }, { h: "Role" }, { h: "Login ID" }, { h: "Device" }, { h: "IP" }, { h: "Location" }, { h: "Result" }]}
            empty={<S.EmptyState icon="MapPin" title="No sign-ins match" action={<S.Btn size="sm" variant="outline" onClick={() => { setLq(""); setRoleF(""); }}>Clear filters</S.Btn>} />}
            rows={db.loginLog.filter((l) => (!lq || (l.user + l.loginId + l.place).toLowerCase().includes(lq.toLowerCase())) && (!roleF || l.role === roleF)).map((l) => ({
              key: l.id,
              cells: [
                <span style={{ fontSize: 11.5, color: T.color.textMid }}>{Z.fmtDT(l.at)}</span>,
                <span style={{ fontWeight: T.font.wSemi }}>{l.user}</span>,
                <S.Badge tone="mute">{l.role}</S.Badge>,
                <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 11.5 }}>{l.loginId}</span>,
                <span style={{ fontSize: 11.5 }}>{l.device}</span>,
                <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 11.5, color: T.color.textSoft }}>{l.ip}</span>,
                <span style={{ display: "inline-flex", gap: 5, alignItems: "center", fontSize: 12 }}><S.Icon name="MapPin" size={12} color={T.color.textFaint} />{l.place}</span>,
                l.ok
                  ? (l.flag ? <S.Badge tone="warn">{l.flag}</S.Badge> : <S.Badge tone="ok">Success</S.Badge>)
                  : <S.Badge tone="err">{l.flag || "Failed"}</S.Badge>,
              ],
            }))} />
        </React.Fragment>
      ) : (
      <React.Fragment>
      <div style={{ display: "flex", gap: 9, flexWrap: "wrap", alignItems: "center" }}>
        <S.SearchBar value={q} onChange={setQ} placeholder="Search reference, user or value" style={{ width: 260 }} />
        <S.Select value={modF} onChange={setModF} placeholder="All modules" options={mods} style={{ width: 170 }} />
        <S.Select value={actF} onChange={setActF} placeholder="All actions" options={acts} style={{ width: 170 }} />
        <div style={{ flex: 1 }} />
        <S.Btn variant="outline" icon="Download" onClick={() => toast("Audit log exported as CSV (demo)")}>Export log</S.Btn>
      </div>
      <div style={{ fontSize: 11.5, color: T.color.textSoft, display: "flex", gap: 6, alignItems: "center" }}>
        <S.Icon name="ShieldCheck" size={13} />Every create, update, delete and status change in the admin portal is recorded automatically — {db.auditLog.length} entries.
      </div>
      <S.Tbl minW={980}
        cols={[{ h: "When" }, { h: "User" }, { h: "Role" }, { h: "Module" }, { h: "Action" }, { h: "Reference" }, { h: "Old value" }, { h: "New value" }]}
        empty={<S.EmptyState icon="ScrollText" title="No log entries match" body="Try another module or clear the filters." action={<S.Btn size="sm" variant="outline" onClick={() => { setQ(""); setModF(""); setActF(""); }}>Clear filters</S.Btn>} />}
        rows={rows.map((l) => ({
          key: l.id,
          cells: [
            <span style={{ fontSize: 11.5, color: T.color.textMid }}>{Z.fmtDT(l.at)}</span>,
            <span style={{ fontWeight: T.font.wSemi }}>{l.user}</span>,
            <S.Badge tone="mute">{l.role}</S.Badge>,
            l.module,
            <S.Badge tone={/Delete|Reject|Cancel/.test(l.action) ? "err" : /Create|Approve|Verify|Confirm/.test(l.action) ? "ok" : "info"}>{l.action}</S.Badge>,
            <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 11.5 }}>{l.ref}</span>,
            <span style={{ fontSize: 11.5, color: T.color.textSoft, whiteSpace: "normal", maxWidth: 220, display: "inline-block" }}>{l.before}</span>,
            <span style={{ fontSize: 11.5, color: T.color.text, whiteSpace: "normal", maxWidth: 220, display: "inline-block" }}>{l.after}</span>,
          ],
        }))} />
      </React.Fragment>
      )}
    </div>
  );
}

window.AdminUI = { AdminPortal };
function AdminReady() { return null; }
module.exports = { AdminReady };

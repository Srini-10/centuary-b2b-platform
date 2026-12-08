/* Centuary Design System screen — renders ONLY from live theme tokens + the shared component kit. */
const S = new Proxy({}, { get: (t, k) => window.CS[k] });
const Z = new Proxy({}, { get: (t, k) => window.CENTUARY[k] });
const { useState, useRef } = React;

function Sw({ hex, name, big }) {
  const { T } = S.useApp();
  const { toast } = S.useOv();
  const light = /^#F|^#E[0-9A-F]|^#fff/i.test(hex) || hex === "#FFFFFF";
  return (
    <div onClick={() => S.copyText(hex, toast, "Copied " + hex)} title="Click to copy" style={{ cursor: "pointer", width: big ? 120 : 92 }}>
      <div style={{ height: big ? 64 : 48, borderRadius: T.radius.input, background: hex, border: `1px solid ${light ? T.color.border : "transparent"}`, display: "flex", alignItems: "flex-end", padding: 6 }}>
        <S.Icon name="Copy" size={11} color={light ? T.color.textFaint : "rgba(255,255,255,0.7)"} />
      </div>
      <div style={{ fontSize: 10.5, fontWeight: T.font.wBold, marginTop: 4, color: T.color.text }}>{name}</div>
      <div style={{ fontSize: 10, color: T.color.textSoft, fontFamily: "ui-monospace, monospace" }}>{hex}</div>
    </div>
  );
}
function Spec({ children }) {
  const { T } = S.useApp();
  return <span style={{ fontSize: 10.5, color: T.color.textSoft, fontFamily: "ui-monospace, monospace", background: T.color.bgInset, borderRadius: 5, padding: "2px 7px", whiteSpace: "nowrap" }}>{children}</span>;
}
function DsSection({ id, n, title, sub, children, refMap }) {
  const { T } = S.useApp();
  return (
    <section ref={(el) => (refMap.current[id] = el)} style={{ scrollMarginTop: 70 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 4 }}>
        <span style={{ fontSize: 12, fontWeight: 800, color: T.color.primary, fontVariantNumeric: "tabular-nums" }}>{n}</span>
        <h2 style={{ fontSize: T.type.h1.s, fontWeight: T.type.h1.w, color: T.color.text, margin: 0, fontFamily: T.font.display }}>{title}</h2>
      </div>
      {sub && <div style={{ fontSize: 12.5, color: T.color.textSoft, marginBottom: 14, maxWidth: 640, lineHeight: 1.5 }}>{sub}</div>}
      {children}
    </section>
  );
}

function DesignSystem() {
  const { T, db } = S.useApp();
  const vp = S.useVp();
  const ov = S.useOverlays(false);
  const refMap = useRef({});
  const contRef = useRef(null);
  const [demoModal, setDemoModal] = useState(false);
  const [demoDrawer, setDemoDrawer] = useState(false);
  const [demoQty, setDemoQty] = useState(0);
  const [demoQtyDlg, setDemoQtyDlg] = useState(false);
  const P = Z.THEMES.professional, M = Z.THEMES.modern;
  const sections = [["brand", "Brand"], ["colors", "Colors"], ["type", "Typography"], ["buttons", "Buttons"], ["forms", "Forms"], ["cards", "Cards & surfaces"], ["chips", "Status chips"], ["icons", "Icons"], ["compare", "Theme comparison"], ["extras", "Extras"]];
  const jump = (id) => {
    const el = refMap.current[id], c = contRef.current;
    if (el && c) c.scrollTo({ top: el.offsetTop - 62, behavior: "smooth" });
  };
  const semRows = [["Success", T.color.success, T.color.successBg], ["Pending / warning", T.color.pending, T.color.pendingBg], ["Info", T.color.info, T.color.infoBg], ["Error / destructive", T.color.error, T.color.errorBg]];
  const typeRows = [["Display", "display"], ["H1", "h1"], ["H2", "h2"], ["H3", "h3"], ["H4", "h4"], ["Body", "body"], ["Caption", "caption"], ["KPI numeral", "kpi"]];
  const sampleProduct = db.products[0];
  return (
    <S.OvCtx.Provider value={{ toast: ov.toast, confirm: ov.confirm }}>
      <div style={{ height: "100%", position: "relative", display: "flex", flexDirection: "column", background: T.color.bgApp, fontFamily: T.font.family, color: T.color.text, overflow: "hidden" }} data-screen-label="Design System">
        <div style={{ background: T.color.headerBg, color: T.color.headerText, borderBottom: `1px solid ${T.color.headerBorder}`, boxShadow: T.shadow.header, padding: "10px 26px", display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", zIndex: 10 }}>
          <S.CentuaryLogo size={34} wordmark="none" light={T.misc.headerStyle === "solid"} />
          <div style={{ flex: "0 0 auto" }}>
            <div style={{ fontSize: 15.5, fontWeight: T.font.wBold }}>Centuary Design System</div>
            <div style={{ fontSize: 11, color: T.misc.headerStyle === "solid" ? T.color.headerSub : T.color.textSoft }}>Rendering live from the <b>{T.name}</b> theme tokens — flip the theme switcher to compare.</div>
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {sections.map(([id, label]) => (
              <button key={id} type="button" onClick={() => jump(id)} style={{
                border: "none", cursor: "pointer", background: T.misc.headerStyle === "solid" ? "rgba(255,255,255,0.14)" : T.color.bgInset,
                color: "inherit", borderRadius: 999, padding: "4px 11px", fontSize: 11, fontWeight: T.font.wSemi, fontFamily: T.font.family,
              }}>{label}</button>
            ))}
          </div>
        </div>
        <div ref={contRef} style={{ flex: 1, overflowY: "auto", padding: "26px clamp(18px, 4vw, 46px) 80px", display: "flex", flexDirection: "column", gap: 42, position: "relative" }}>

          <DsSection id="brand" n="01" title="Brand" refMap={refMap}
            sub={<span>The official Centuary mark — red rounded square, white Atlas figure carrying the CENTUARY globe — rendered by the shared <b>&lt;CentuaryLogo /&gt;</b> component. <b>Centuary Red {T.color.primary}</b> is the primary color of the entire platform in both themes.</span>}>
            <S.Card>
              <div style={{ display: "flex", gap: 34, alignItems: "flex-end", flexWrap: "wrap" }}>
                <div><S.CentuaryLogo size={84} wordmark="inside" /><div style={{ marginTop: 8 }}><Spec>84 px · login screens</Spec></div></div>
                <div><S.CentuaryLogo size={40} /><div style={{ marginTop: 8 }}><Spec>40 px + wordmark · sidebar</Spec></div></div>
                <div><S.CentuaryLogo size={30} wordmark="none" /><div style={{ marginTop: 8 }}><Spec>30 px tile · mobile headers</Spec></div></div>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <Sw hex={T.color.primary} name="Centuary Red — primary" big />
                  <div style={{ fontSize: 11.5, color: T.color.textSoft, marginTop: 8, lineHeight: 1.55 }}>Primary buttons, active nav, key figures. Destructive actions use the deeper {T.color.error} so errors never masquerade as brand.</div>
                </div>
              </div>
            </S.Card>
          </DsSection>

          <DsSection id="colors" n="02" title="Colors" refMap={refMap} sub="Click any swatch to copy its hex.">
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div>
                <S.SectionTitle>Brand red scale</S.SectionTitle>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {Object.keys(T.color.brand).map((k) => <Sw key={k} hex={T.color.brand[k]} name={"red-" + k} />)}
                </div>
              </div>
              <div>
                <S.SectionTitle>Warm neutrals</S.SectionTitle>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {Object.keys(T.color.neutral).map((k) => <Sw key={k} hex={T.color.neutral[k]} name={"neutral-" + k} />)}
                </div>
              </div>
              <div>
                <S.SectionTitle>Surfaces & lines — {T.name} theme</S.SectionTitle>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <Sw hex={T.color.bgApp} name="bgApp" /><Sw hex={T.color.bgSurface} name="bgSurface" /><Sw hex={T.color.bgSubtle} name="bgSubtle" />
                  <Sw hex={T.color.bgInset} name="bgInset" /><Sw hex={T.color.border} name="border" /><Sw hex={T.color.borderStrong} name="borderStrong" />
                  <Sw hex={T.color.headerBg} name="headerBg" /><Sw hex={T.color.navActiveBg} name="navActiveBg" />
                </div>
              </div>
              <div>
                <S.SectionTitle>Semantic</S.SectionTitle>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {semRows.map(([n, fg, bg]) => (
                    <React.Fragment key={n}><Sw hex={fg} name={n} /><Sw hex={bg} name={n + " bg"} /></React.Fragment>
                  ))}
                </div>
                <div style={{ fontSize: 11.5, color: T.color.textSoft, marginTop: 8 }}>Success is always green, pending amber, info blue — never red. Red is reserved for brand and (deeper tone) errors.</div>
              </div>
            </div>
          </DsSection>

          <DsSection id="type" n="03" title="Typography" refMap={refMap}
            sub={<span>{T.name} uses <b>{T.font.family.split(",")[0].replaceAll('"', "")}</b>. Professional pairs calm medium weights; Modern goes heavier with extra-large numerals.</span>}>
            <S.Card>
              {typeRows.map(([label, key]) => {
                const t = T.type[key];
                return (
                  <div key={key} style={{ display: "flex", alignItems: "baseline", gap: 18, padding: "11px 0", borderBottom: `1px dashed ${T.color.border}`, flexWrap: "wrap" }}>
                    <div style={{ width: 100, fontSize: 11, color: T.color.textSoft, fontWeight: 600, flexShrink: 0 }}>{label}</div>
                    <div style={{ fontSize: t.s, fontWeight: t.w, lineHeight: t.lh, fontFamily: T.font.display, minWidth: 0, fontVariantNumeric: key === "kpi" ? "tabular-nums" : undefined, flex: 1 }}>
                      {key === "kpi" ? "₹12,45,800" : "Centuary Processing Mill"}
                    </div>
                    <Spec>{t.s}px / {t.w} / {t.lh}</Spec>
                  </div>
                );
              })}
            </S.Card>
          </DsSection>

          <DsSection id="buttons" n="04" title="Buttons" refMap={refMap}
            sub={<span>Radius <Spec>{T.radius.button === 999 ? "pill (999px)" : T.radius.button + "px"}</Spec> · heights <Spec>28 / {T.space.controlH} / 46 px</Spec> · primary rests on {T.color.primary}, hovers {T.color.primaryHover}.</span>}>
            <S.Card>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                  <S.Btn onClick={() => ov.toast("Primary action")}>Primary</S.Btn>
                  <S.Btn variant="secondary" onClick={() => ov.toast("Secondary action")}>Secondary</S.Btn>
                  <S.Btn variant="outline" onClick={() => ov.toast("Outline action")}>Outline</S.Btn>
                  <S.Btn variant="ghost" onClick={() => ov.toast("Ghost action")}>Ghost</S.Btn>
                  <S.Btn variant="destructive" icon="Trash2" onClick={() => ov.toast("Careful — destructive", "err")}>Destructive</S.Btn>
                  <S.Btn disabled>Disabled</S.Btn>
                  <S.IconBtn name="Pencil" title="Icon-only" onClick={() => ov.toast("Icon-only button")} />
                </div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                  <S.Btn size="sm" icon="Plus" onClick={() => ov.toast("Small")}>Small</S.Btn>
                  <S.Btn size="md" icon="Plus" onClick={() => ov.toast("Medium")}>Medium</S.Btn>
                  <S.Btn size="lg" icon="Plus" onClick={() => ov.toast("Large")}>Large</S.Btn>
                  <div style={{ display: "flex", alignItems: "center", gap: 9, marginLeft: 8 }}>
                    <S.Stepper compact qty={demoQty} step={50} onSet={(q) => setDemoQty(q < 50 ? 0 : q)} />
                    <Spec>"ADD" → stepper — Modern: white ADD with red border, becomes a solid red stepper once added</Spec>
                  </div>
                </div>
              </div>
            </S.Card>
          </DsSection>

          <DsSection id="forms" n="05" title="Form elements" refMap={refMap} sub="Focus draws the brand ring; errors switch the border and message to the deep error red.">
            <S.Card>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 16 }}>
                <S.Field label="Input (click to focus)"><S.Input value="Sri Lakshmi Textiles" onChange={() => { }} /></S.Field>
                <S.Field label="Input — error state" error="GST number looks invalid"><S.Input value="33AAB-BAD" onChange={() => { }} error="x" /></S.Field>
                <S.Field label="Dropdown"><S.Select value="Cotton Poplin" onChange={() => { }} options={["Cotton Poplin", "Voile", "Suiting"]} /></S.Field>
                <S.Field label="Search bar"><S.SearchBar value="" onChange={() => { }} placeholder="Search fabrics" /></S.Field>
                <S.Field label="Toggle & checkbox">
                  <div style={{ display: "flex", gap: 18, alignItems: "center", height: T.space.controlH }}>
                    <S.Toggle on={true} onChange={() => ov.toast("Toggled")} />
                    <S.Checkbox on={true} onChange={() => ov.toast("Checked")} label="In stock only" />
                  </div>
                </S.Field>
                <S.Field label="Quantity stepper">
                  <div style={{ height: T.space.controlH, display: "flex", alignItems: "center" }}><S.Stepper qty={500} step={50} onSet={() => ov.toast("Stepper — 50 m steps")} /></div>
                </S.Field>
              </div>
            </S.Card>
          </DsSection>

          <DsSection id="cards" n="06" title="Cards & surfaces" refMap={refMap}
            sub={<span>Card radius <Spec>{T.radius.card}px</Spec> · padding <Spec>{T.space.cardPad}px</Spec> · shadow <Spec>{T.shadow.card}</Spec> · modal radius <Spec>{T.radius.modal}px</Spec></span>}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: T.space.gap, alignItems: "start" }}>
              <div><S.KPI icon="TrendingUp" label="KPI card" value="₹24,80,000" sub="White card · red-50 icon square" tint={0} /></div>
              <S.Card pad={10} style={{ maxWidth: 210 }}>
                <S.ProdImg product={sampleProduct} h={80} />
                <div style={{ display: "flex", gap: 5, marginTop: 7 }}><S.Badge tone="brand">MOQ 500 m</S.Badge></div>
                <div style={{ fontSize: 12.5, fontWeight: T.font.wBold, marginTop: 5 }}>{sampleProduct.name}</div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 7 }}>
                  <span style={{ fontSize: 14, fontWeight: T.font.wBold }}>₹118</span>
                  <S.Stepper compact qty={0} step={50} onSet={() => ov.toast("Product card ADD")} />
                </div>
              </S.Card>
              <S.Card pad={6}>
                <S.ListRow iconEl={<S.Ava name="Sri Lakshmi Textiles" />} title="List row" sub="Avatar · title · meta · right slot" right={<S.Chip state="Approved" size="sm" />} style={{ borderBottom: "none" }} />
              </S.Card>
              <S.Card>
                <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
                  <S.Btn size="sm" variant="outline" onClick={() => setDemoModal(true)}>Open modal</S.Btn>
                  <S.Btn size="sm" variant="outline" onClick={() => setDemoDrawer(true)}>Open drawer</S.Btn>
                  <S.Btn size="sm" variant="outline" onClick={() => ov.toast("Toasts confirm every action")}>Show toast</S.Btn>
                </div>
                <div style={{ fontSize: 11.5, color: T.color.textSoft, marginTop: 10, lineHeight: 1.5 }}>Modals centre on desktop and bottom-sheet on mobile; drawers slide from the right for admin detail views.</div>
              </S.Card>
            </div>
          </DsSection>

          <DsSection id="chips" n="07" title="Status chips" refMap={refMap} sub="One state → one color + one icon, identical across Admin, Agent and Customer in both themes. An order starts at Pending Approval, is packed against a slip, invoiced from that slip, and becomes Dispatched when the accountant enters the LR number in Tally.">
            <div style={{ display: "grid", gridTemplateColumns: vp.isPhone ? "1fr" : "repeat(auto-fit, minmax(300px, 1fr))", gap: T.space.gap, alignItems: "start" }}>
              <S.Card pad={0}>
                <div style={{ padding: `${T.space.cardPad}px ${T.space.cardPad}px 4px` }}><S.SectionTitle>Order lifecycle (Normal + Proforma + branches)</S.SectionTitle></div>
                {Array.from(new Set([].concat(Z.ORDER_FLOW, Z.PROFORMA_FLOW, Z.ORDER_BRANCHES))).map((st) => (
                  <div key={st} style={{ display: "flex", alignItems: "center", gap: 12, padding: `7px ${T.space.cardPad}px`, borderTop: `1px solid ${T.color.border}` }}>
                    <S.Chip state={st} />
                    <div style={{ flex: 1 }} />
                    <Spec>{Z.stateMeta(T, st).c}</Spec><Spec>{Z.stateMeta(T, st).icon}</Spec>
                    {Z.ORDER_BRANCHES.includes(st) && <S.Badge tone="mute">branch</S.Badge>}
                    {st === "Payment Confirmed" && <S.Badge tone="ok">proforma only</S.Badge>}
                  </div>
                ))}
              </S.Card>
              <S.Card pad={0}>
                <div style={{ padding: `${T.space.cardPad}px ${T.space.cardPad}px 4px` }}><S.SectionTitle>Payment status</S.SectionTitle></div>
                {Z.PAY_FLOW.map((st) => (
                  <div key={st} style={{ display: "flex", alignItems: "center", gap: 12, padding: `7px ${T.space.cardPad}px`, borderTop: `1px solid ${T.color.border}` }}>
                    <S.Chip state={st} kind="pay" />
                    <div style={{ flex: 1 }} />
                    <Spec>{Z.stateMeta(T, st, "pay").c}</Spec><Spec>{Z.stateMeta(T, st, "pay").icon}</Spec>
                  </div>
                ))}
                <div style={{ padding: `${T.space.cardPad}px ${T.space.cardPad}px 4px` }}><S.SectionTitle>Sample request status</S.SectionTitle></div>
                {Z.SAMPLE_STATUS.map((st) => (
                  <div key={st} style={{ display: "flex", alignItems: "center", gap: 12, padding: `7px ${T.space.cardPad}px`, borderTop: `1px solid ${T.color.border}` }}>
                    <S.SampleChip state={st} />
                    <div style={{ flex: 1 }} />
                    <Spec>{Z.SAMPLE_META[st].c}</Spec><Spec>{Z.SAMPLE_META[st].icon}</Spec>
                  </div>
                ))}
                <div style={{ padding: `${T.space.cardPad}px ${T.space.cardPad}px 4px` }}><S.SectionTitle>Payment reminder pill</S.SectionTitle></div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", padding: `0 ${T.space.cardPad}px ${T.space.cardPad}px` }}>
                  <S.ReminderPill rem={{ tone: "ok", text: "12 days left" }} />
                  <S.ReminderPill rem={{ tone: "soon", text: "2 days left" }} />
                  <S.ReminderPill rem={{ tone: "urgent", text: "Due today" }} />
                  <S.ReminderPill rem={{ tone: "overdue", text: "5 days overdue" }} />
                </div>
                <div style={{ padding: `0 ${T.space.cardPad}px ${T.space.cardPad}px`, fontSize: 11.5, color: T.color.textSoft, lineHeight: 1.5 }}>Payments happen outside the platform; these chips only reflect Admin-verified status. The reminder pill counts down from the Admin-configured credit period.</div>
              </S.Card>
            </div>
          </DsSection>

          <DsSection id="icons" n="08" title="Icons" refMap={refMap}
            sub={<span>lucide, stroke 2. Sizing rule: <Spec>14–16px inside buttons</Spec> <Spec>18px default</Spec> <Spec>21px tab bar</Spec>.</span>}>
            <S.Card>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(104px, 1fr))", gap: 8 }}>
                {Z.ICONS_USED.map((n) => (
                  <div key={n} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: "12px 4px", background: T.color.bgSubtle, borderRadius: T.radius.input, border: `1px solid ${T.color.border}` }}>
                    <S.Icon name={n} size={19} color={T.color.textMid} />
                    <span style={{ fontSize: 9.5, color: T.color.textSoft, fontFamily: "ui-monospace, monospace", textAlign: "center", overflowWrap: "anywhere" }}>{n}</span>
                  </div>
                ))}
              </div>
            </S.Card>
          </DsSection>

          <DsSection id="compare" n="09" title="Theme comparison — Professional vs Modern" refMap={refMap} sub="Every switchable token, both values, one table. Colors, states, spacing grid, icons, copy and data are identical; only these tokens change.">
            <S.Card pad={0}>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", minWidth: 640, borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      {["Token", "Professional", "Modern"].map((h) => (
                        <th key={h} style={{ textAlign: "left", padding: "10px 16px", fontSize: 11, fontWeight: 800, color: T.color.textSoft, background: T.color.bgSubtle, borderBottom: `1px solid ${T.color.border}` }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Z.TOKEN_DOC.map((row, i) => {
                      const pv = Z.getPath(P, row.path), mv = Z.getPath(M, row.path);
                      const cell = (v) => row.kind === "color" ? (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                          <span style={{ width: 15, height: 15, borderRadius: 4, background: v, border: `1px solid ${T.color.border}`, display: "inline-block" }} />
                          <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 11 }}>{v}</span>
                        </span>
                      ) : row.kind === "px" ? <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 11 }}>{v === 999 ? "pill" : v + "px"}</span>
                        : row.kind === "font" ? <span style={{ fontSize: 11.5 }}>{String(v).split(",")[0].replaceAll('"', "")}</span>
                          : <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 11, overflowWrap: "anywhere" }}>{String(v)}</span>;
                      const groupStart = i === 0 || Z.TOKEN_DOC[i - 1].g !== row.g;
                      return (
                        <React.Fragment key={row.path}>
                          {groupStart && (
                            <tr><td colSpan={3} style={{ padding: "10px 16px 4px", fontSize: 10.5, fontWeight: 800, color: T.color.primary, letterSpacing: "0.06em", textTransform: "uppercase", borderBottom: `1px solid ${T.color.border}`, background: T.color.bgSurface }}>{row.g}</td></tr>
                          )}
                          <tr>
                            <td style={{ padding: "8px 16px", fontSize: 12, fontWeight: T.font.wSemi, borderBottom: `1px solid ${T.color.border}`, whiteSpace: "nowrap" }}>{row.label}</td>
                            <td style={{ padding: "8px 16px", borderBottom: `1px solid ${T.color.border}`, background: T.key === "professional" ? T.color.primarySoft : "transparent" }}>{cell(pv)}</td>
                            <td style={{ padding: "8px 16px", borderBottom: `1px solid ${T.color.border}`, background: T.key === "modern" ? T.color.primarySoft : "transparent" }}>{cell(mv)}</td>
                          </tr>
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div style={{ padding: "10px 16px", fontSize: 11, color: T.color.textSoft }}>Highlighted column = currently active theme.</div>
            </S.Card>
          </DsSection>

          <DsSection id="extras" n="10" title="Extras" refMap={refMap} sub="Theme signatures, admin roles, the quantity popup and the shared empty-state pattern.">
            <div style={{ display: "grid", gridTemplateColumns: vp.isPhone ? "1fr" : "repeat(auto-fit, minmax(270px, 1fr))", gap: T.space.gap, alignItems: "start" }}>
              <S.Card>
                <S.SectionTitle>Woven divider — Professional</S.SectionTitle>
                <div style={{
                  height: 5, backgroundImage: `repeating-linear-gradient(90deg, ${P.color.primarySoftBorder} 0 3px, transparent 3px 9px), repeating-linear-gradient(0deg, ${P.color.border} 0 1px, transparent 1px 4px)`, opacity: 0.55, margin: "8px 0 10px",
                }} />
                <div style={{ fontSize: 11.5, color: T.color.textSoft, lineHeight: 1.5 }}>A warp-and-weft hairline used under the sidebar logo and on login screens. Subtle nod to the loom; never louder than 60% opacity.</div>
              </S.Card>
              <S.Card>
                <S.SectionTitle>Promo banner — Modern</S.SectionTitle>
                <div style={{ background: `linear-gradient(105deg, ${M.color.primary}, ${M.color.brand[900]})`, borderRadius: M.radius.card, padding: "13px 15px", color: "#fff", position: "relative", overflow: "hidden" }}>
                  <div style={{ position: "absolute", right: -14, top: -14, width: 80, height: 80, borderRadius: 999, background: "rgba(255,255,255,0.12)" }} />
                  <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.08em" }}>VOLUME OFFER</div>
                  <div style={{ fontSize: 14.5, fontWeight: 800, marginTop: 2 }}>Save up to 5% above ₹2.5L</div>
                </div>
                <div style={{ fontSize: 11.5, color: T.color.textSoft, marginTop: 10, lineHeight: 1.5 }}>Customer-home only. Brand red gradient, {M.radius.card}px radius, soft red shadow.</div>
              </S.Card>
              <S.Card pad={0}>
                <S.EmptyState icon="Search" title="Empty-state pattern" body="Icon in an inset tile, one-line title, short help text, and always an action to recover."
                  action={<S.Btn size="sm" variant="outline" onClick={() => ov.toast("Filters cleared (sample)")}>Clear filters</S.Btn>} />
              </S.Card>
              <S.Card>
                <S.SectionTitle>Dark mode</S.SectionTitle>
                <div style={{ fontSize: 11.5, color: T.color.textSoft, lineHeight: 1.6, marginBottom: 10 }}>A light-surface swap layered on top of either theme — same components, same radii and spacing, dark neutrals + a brightened accent red for contrast. Toggle it from the demo bar.</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <span style={{ width: 26, height: 26, borderRadius: 7, background: "#1C1A19", border: "1px solid #332F2E" }} />
                  <span style={{ width: 26, height: 26, borderRadius: 7, background: "#232120", border: "1px solid #332F2E" }} />
                  <span style={{ width: 26, height: 26, borderRadius: 7, background: Z.RED[700] }} />
                </div>
              </S.Card>
              <S.Card pad={0}>
                <div style={{ padding: `${T.space.cardPad}px ${T.space.cardPad}px 4px` }}><S.SectionTitle>Admin roles</S.SectionTitle></div>
                {Object.keys(Z.ROLES).map((k) => {
                  const r = Z.ROLES[k];
                  return (
                    <div key={k} style={{ padding: `8px ${T.space.cardPad}px`, borderTop: `1px solid ${T.color.border}` }}>
                      <div style={{ fontSize: 12.5, fontWeight: T.font.wBold }}>{r.label}</div>
                      <div style={{ fontSize: 11, color: T.color.textSoft, marginTop: 2 }}>{r.desc} · {r.nav.length} modules</div>
                    </div>
                  );
                })}
              </S.Card>
              <S.Card>
                <S.SectionTitle>Quantity popup — by metre or by cut</S.SectionTitle>
                <div style={{ fontSize: 11.5, color: T.color.textSoft, lineHeight: 1.6, marginBottom: 10 }}>Customers and agents set order quantity either directly in metres, or as Cut × Cut piece — the popup computes Meter = Cut × Cut piece live and blocks below-MOQ confirmation.</div>
                <S.Btn size="sm" variant="outline" icon="Ruler" onClick={() => setDemoQtyDlg(true)}>Preview popup</S.Btn>
              </S.Card>
            </div>
          </DsSection>
        </div>

        {demoQtyDlg && (
          <S.QtyDialog product={sampleProduct} ctaLabel="Set quantity" onClose={() => setDemoQtyDlg(false)} onConfirm={() => { setDemoQtyDlg(false); ov.toast("Quantity set"); }} />
        )}

        {demoModal && (
          <S.Modal title="Modal sample" icon="Info" w={420} onClose={() => setDemoModal(false)}
            footer={<React.Fragment><S.Btn variant="ghost" onClick={() => setDemoModal(false)}>Cancel</S.Btn><S.Btn onClick={() => { setDemoModal(false); ov.toast("Confirmed"); }}>Confirm</S.Btn></React.Fragment>}>
            <div style={{ fontSize: 13, color: T.color.textMid, lineHeight: 1.55 }}>Radius {T.radius.modal}px, shadow from <Spec>shadow.modal</Spec>, header and footer separated by hairlines. Destructive confirmations pair a warning icon with a red confirm button.</div>
          </S.Modal>
        )}
        {demoDrawer && (
          <S.Drawer title="Drawer sample" sub="Right-hand detail surface" onClose={() => setDemoDrawer(false)}>
            <div style={{ fontSize: 13, color: T.color.textMid, lineHeight: 1.6 }}>Used for customer and invoice detail in the Admin portal. Width 470–540px, full height, scrollable body, sticky header with close.</div>
          </S.Drawer>
        )}
        {ov.host}
      </div>
    </S.OvCtx.Provider>
  );
}

window.DesignUI = { DesignSystem };
function DesignReady() { return null; }
module.exports = { DesignReady };

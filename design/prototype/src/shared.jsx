/* Centuary shared UI kit — every visual value comes from the active theme tokens (window.CENTUARY.THEMES). */
const { useState, useEffect, useMemo, useRef, useContext, createContext } = React;

const AppCtx = createContext({});
const OvCtx = createContext({});
const useApp = () => useContext(AppCtx);
const useOv = () => useContext(OvCtx);
const CZ = () => window.CENTUARY;

/* ---------- icons (lucide UMD data rendered as React SVG) ---------- */
const camel = (s) => s.replace(/-([a-z])/g, (m, c) => c.toUpperCase());
function Icon({ name, size = 18, sw, color, style, className }) {
  const node = window.lucide && window.lucide.icons && window.lucide.icons[name];
  if (!node) return <span style={{ width: size, height: size, display: "inline-block" }} />;
  const kids = node[2] || [];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color || "currentColor"}
      strokeWidth={sw || 2} strokeLinecap="round" strokeLinejoin="round" className={className}
      style={{ flexShrink: 0, ...style }}>
      {kids.map((k, i) => {
        const attrs = {};
        Object.keys(k[1] || {}).forEach((a) => (attrs[camel(a)] = k[1][a]));
        return React.createElement(k[0], { ...attrs, key: i }, (k[2] || []).map((g, j) => {
          const a2 = {}; Object.keys(g[1] || {}).forEach((a) => (a2[camel(a)] = g[1][a]));
          return React.createElement(g[0], { ...a2, key: j });
        }));
      })}
    </svg>
  );
}

/* ---------- brand logo ----------
   Uses the real Centuary logo asset (uploads/34ba585d-38bc-4fea-be65-32f875fafbab.png):
   red rounded square, white Atlas figure carrying the CENTUARY globe + wordmark. */
function CentuaryLogo({ size = 40, wordmark = "beside", light = false }) {
  const { T } = useApp();
  const tile = (
    <div style={{
      width: size, height: size, borderRadius: Math.max(8, size * 0.22), background: T.color.primary,
      overflow: "hidden", flexShrink: 0, boxShadow: T.key === "modern" ? T.shadow.card : "none",
      border: light ? "1px solid rgba(255,255,255,0.35)" : "none",
    }}>
      <img src={window.CENTUARY_LOGO || "uploads/centuary-logo.png"} alt="Centuary logo"
        style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.02)", display: "block" }} />
    </div>
  );
  if (wordmark !== "beside") return tile;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      {tile}
      <div>
        <div style={{ fontWeight: T.font.wBold, fontSize: size * 0.42, lineHeight: 1.1, letterSpacing: "0.02em", color: light ? "#fff" : T.color.text, fontFamily: T.font.display }}>CENTUARY</div>
        <div style={{ fontSize: size * 0.24, color: light ? "rgba(255,255,255,0.85)" : T.color.textSoft, fontWeight: T.font.wMed, letterSpacing: "0.06em" }}>B2B ORDERING</div>
      </div>
    </div>
  );
}

/* ---------- woven motif (Professional signature) ---------- */
function Woven({ style }) {
  const { T } = useApp();
  if (T.misc.motif !== "woven") return null;
  return <div style={{
    height: 5, backgroundImage:
      `repeating-linear-gradient(90deg, ${T.color.primarySoftBorder} 0 3px, transparent 3px 9px), repeating-linear-gradient(0deg, ${T.color.border} 0 1px, transparent 1px 4px)`,
    opacity: 0.55, ...style,
  }} />;
}

/* ---------- buttons ---------- */
function Btn({ variant = "primary", size = "md", icon, iconRight, children, onClick, disabled, full, style, title }) {
  const { T } = useApp();
  const vp = useVp();
  const [hov, setHov] = useState(false);
  const [foc, setFoc] = useState(false);
  const [down, setDown] = useState(false);
  const C = T.color;
  const V = {
    primary: { bg: T.key === "modern" && down ? C.primaryDown : hov ? C.primaryHover : C.primary, fg: C.onPrimary, bd: "transparent" },
    secondary: T.key === "modern"
      ? { bg: hov ? C.primarySoft : C.bgSurface, fg: C.primary, bd: C.primary }
      : { bg: hov ? C.primaryTint : C.primarySoft, fg: C.brand[700], bd: C.primarySoftBorder },
    outline: { bg: hov ? C.bgSubtle : C.bgSurface, fg: C.text, bd: C.borderStrong },
    ghost: { bg: hov ? C.bgInset : "transparent", fg: C.textMid, bd: "transparent" },
    destructive: { bg: hov ? "#991B1B" : C.error, fg: "#fff", bd: "transparent" },
    dangerGhost: { bg: hov ? C.errorBg : "transparent", fg: C.error, bd: "transparent" },
  }[variant];
  const S0 = { sm: { h: 28, px: 10, fs: 12, ic: 14 }, md: { h: T.space.controlH, px: T.space.controlPadX, fs: 13, ic: 16 }, lg: { h: 46, px: 22, fs: 14.5, ic: 18 } }[size];
  // phones get a 44px minimum hit area; small buttons stay compact but reach 38px
  const S = vp.isTouch ? { ...S0, h: Math.max(S0.h, size === "sm" ? 38 : 44), px: S0.px + 2 } : S0;
  return (
    <button type="button" title={title} onClick={disabled ? undefined : onClick} disabled={disabled}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => { setHov(false); setDown(false); }}
      onMouseDown={() => setDown(true)} onMouseUp={() => setDown(false)}
      onFocus={() => setFoc(true)} onBlur={() => setFoc(false)}
      style={{
        display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7,
        height: S.h, padding: `0 ${children ? S.px : (S.h - S.ic) / 2}px`, width: full ? "100%" : undefined,
        background: V.bg, color: V.fg, border: `1px solid ${V.bd}`, borderRadius: T.radius.button,
        fontSize: S.fs, fontWeight: T.font.wSemi, fontFamily: T.font.family, cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.45 : 1, transition: "background 0.15s, box-shadow 0.15s", whiteSpace: "nowrap",
        boxShadow: foc ? `0 0 0 3px ${C.primaryTint}` : "none", outline: "none", ...style,
      }}>
      {icon && <Icon name={icon} size={S.ic} />}
      {children}
      {iconRight && <Icon name={iconRight} size={S.ic} />}
    </button>
  );
}
function IconBtn({ name, onClick, size = 16, tone, title, style }) {
  const { T } = useApp();
  const vp = useVp();
  const [hov, setHov] = useState(false);
  const box = vp.isTouch ? 44 : 30;
  return (
    <button type="button" title={title} onClick={onClick} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{
        width: box, height: box, display: "inline-flex", alignItems: "center", justifyContent: "center",
        background: hov ? (tone === "danger" ? T.color.errorBg : T.color.bgInset) : "transparent",
        color: tone === "danger" ? T.color.error : T.color.textMid, border: "none", borderRadius: T.radius.button === 999 ? 999 : T.radius.button - 2,
        cursor: "pointer", flexShrink: 0, ...style,
      }}>
      <Icon name={name} size={size} />
    </button>
  );
}

/* ---------- chips / badges ---------- */
function Chip({ state, kind = "order", size = "md" }) {
  const { T } = useApp();
  const meta = CZ().stateMeta(T, state, kind);
  if (!meta) return null;
  const sm = size === "sm";
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5, background: meta.bg, color: meta.c,
      borderRadius: T.radius.chip, padding: sm ? "2px 8px" : "3px 10px", fontSize: sm ? 10.5 : 11.5,
      fontWeight: T.font.wSemi, whiteSpace: "nowrap", lineHeight: 1.6,
    }}>
      <Icon name={meta.icon} size={sm ? 11 : 12} sw={2.4} />{state}
    </span>
  );
}
function Badge({ children, tone = "brand", style }) {
  const { T } = useApp();
  const C = T.color;
  const tones = {
    brand: { bg: C.primarySoft, fg: C.brand[700] }, solid: { bg: C.primary, fg: C.onPrimary },
    ok: { bg: C.successBg, fg: C.success }, warn: { bg: C.pendingBg, fg: C.pending },
    info: { bg: C.infoBg, fg: C.info }, err: { bg: C.errorBg, fg: C.error },
    mute: { bg: C.bgInset, fg: C.textMid },
  }[tone];
  return <span style={{ background: tones.bg, color: tones.fg, borderRadius: T.radius.chip, padding: "2px 9px", fontSize: 10.5, fontWeight: T.font.wBold, whiteSpace: "nowrap", ...style }}>{children}</span>;
}

/* ---------- surfaces ---------- */
function Card({ children, style, pad, hoverable, onClick }) {
  const { T } = useApp();
  const [hov, setHov] = useState(false);
  return (
    <div onClick={onClick} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{
        background: T.color.bgSurface, border: `1px solid ${T.color.border}`, borderRadius: T.radius.card,
        boxShadow: hoverable && hov ? T.shadow.cardHover : T.shadow.card, padding: pad == null ? T.space.cardPad : pad,
        cursor: onClick ? "pointer" : undefined, transition: "box-shadow 0.15s", ...style,
      }}>{children}</div>
  );
}
function KPI({ icon, label, value, sub, tint = 0, onClick }) {
  const { T } = useApp();
  const C = T.color, S = CZ().SEM;
  const tinted = T.misc.statCardStyle === "tinted";
  const tints = [
    { bg: C.primarySoft, chip: C.primary }, { bg: S.infoBg, chip: S.info }, { bg: S.successBg, chip: S.success },
    { bg: S.pendingBg, chip: S.pending }, { bg: S.violetBg, chip: S.violet }, { bg: S.tealBg, chip: S.teal },
  ][tint % 6];
  // The numeral must hold ONE line inside the card's text column (~98px after icon, gap,
  // padding and the nav chevron). Size is derived from that budget — not a fixed multiplier —
  // so Modern's larger 30px/800 numerals shrink as much as they need to, same as Professional's 26px.
  const chars = String(value == null ? "" : value).length;
  const base = T.type.kpi.s, wBase = T.type.kpi.w;
  const BUDGET = 98, PER_CHAR = 0.55; // measured advance ratio for tabular numerals
  const needed = chars * base * PER_CHAR;
  const size = needed <= BUDGET ? base : Math.max(base * 0.45, BUDGET / (chars * PER_CHAR));
  const ratio = size / base;
  const fit = {
    s: size,
    w: ratio > 0.9 ? wBase : ratio > 0.75 ? Math.max(650, wBase - 50) : Math.max(600, wBase - 100),
    ls: ratio > 0.9 ? "0" : ratio > 0.75 ? "-0.01em" : "-0.02em",
  };
  return (
    <Card onClick={onClick} hoverable={!!onClick} style={{ background: tinted ? tints.bg : C.bgSurface, border: tinted ? "1px solid transparent" : `1px solid ${C.border}`, minWidth: 0, overflow: "hidden" }}>
      <div style={{ display: "flex", gap: 12, alignItems: "flex-start", minWidth: 0 }}>
        <div style={{
          width: 36, height: 36, borderRadius: tinted ? 12 : 9, background: tinted ? tints.chip : C.kpiIconBg,
          color: tinted ? "#fff" : C.kpiIconFg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}><Icon name={icon} size={18} sw={2.2} /></div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: T.type.caption.s, fontWeight: T.type.caption.w, color: C.textMid }}>{label}</div>
          {/* Long figures step the numeral down in size/weight rather than wrapping to a second line */}
          <div style={{ fontSize: fit.s, fontWeight: fit.w, lineHeight: T.type.kpi.lh, color: C.text, fontVariantNumeric: "tabular-nums", marginTop: 2, whiteSpace: "nowrap", letterSpacing: fit.ls }}>{value}</div>
          {sub && <div style={{ fontSize: 11, color: C.textSoft, marginTop: 3 }}>{sub}</div>}
        </div>
        {onClick && <Icon name="ChevronRight" size={15} color={C.textFaint} style={{ marginTop: 10 }} />}
      </div>
    </Card>
  );
}
function SectionTitle({ children, right, style }) {
  const { T } = useApp();
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, margin: "2px 0 10px", ...style }}>
      <div style={{ fontSize: T.type.h3.s, fontWeight: T.type.h3.w, color: T.color.text }}>{children}</div>
      {right}
    </div>
  );
}
function ListRow({ icon, iconEl, title, sub, right, onClick, style }) {
  const { T } = useApp();
  const [hov, setHov] = useState(false);
  return (
    <div onClick={onClick} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{
        display: "flex", alignItems: "center", gap: 12, padding: "11px 4px",
        borderBottom: `1px solid ${T.color.border}`, cursor: onClick ? "pointer" : undefined,
        background: onClick && hov ? T.color.bgSubtle : "transparent", borderRadius: 6, ...style,
      }}>
      {iconEl || (icon && (
        <div style={{ width: 34, height: 34, borderRadius: T.key === "modern" ? 12 : 8, background: T.color.bgInset, color: T.color.textMid, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Icon name={icon} size={16} />
        </div>))}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: T.font.wSemi, color: T.color.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</div>
        {sub && <div style={{ fontSize: 11.5, color: T.color.textSoft, marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</div>}
      </div>
      <div style={{ flexShrink: 0, textAlign: "right" }}>{right}</div>
    </div>
  );
}
function Ava({ name, size = 32 }) {
  const { T } = useApp();
  const S = CZ().SEM;
  const tones = [[S.infoBg, S.info], [S.successBg, S.success], [S.violetBg, S.violet], [S.tealBg, S.teal], [S.pendingBg, S.pending], [T.color.primarySoft, T.color.primary]];
  let h = 0; for (let i = 0; i < name.length; i++) h = (h * 31 + (name.codePointAt(i) ?? 0)) % 6;
  const ini = name.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <div style={{ width: size, height: size, borderRadius: 999, background: tones[h][0], color: tones[h][1], display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.36, fontWeight: 700, flexShrink: 0 }}>{ini}</div>
  );
}

/* ---------- form controls ---------- */
function Field({ label, error, children, required, hint, style }) {
  const { T } = useApp();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5, minWidth: 0, ...style }}>
      {label && <label style={{ fontSize: 12, fontWeight: T.font.wSemi, color: T.color.textMid }}>{label}{required && <span style={{ color: T.color.primary }}> *</span>}</label>}
      {children}
      {hint && !error && <div style={{ fontSize: 11, color: T.color.textSoft }}>{hint}</div>}
      {error && <div style={{ fontSize: 11.5, color: T.color.error, display: "flex", gap: 4, alignItems: "center" }}><Icon name="AlertTriangle" size={12} />{error}</div>}
    </div>
  );
}
const TOUCH_H = 44; // touch minimum for inputs, selects and multi-select triggers
/* Caller styles are spread AFTER inputStyle, so a hardcoded height would win.
   touchFix drops any sub-minimum height on touch layouts instead of fighting it. */
function touchFix(style, touch) {
  if (!touch || !style) return style;
  const h = style.height;
  if (h == null) return style;
  const num = typeof h === "number" ? h : parseFloat(h);
  if (Number.isNaN(num) || num >= TOUCH_H) return style;
  const out = { ...style };
  delete out.height;
  out.minHeight = TOUCH_H;
  return out;
}
function inputStyle(T, foc, error, phone) {
  return {
    height: phone ? TOUCH_H : T.space.controlH, padding: `0 12px`, fontSize: phone ? 14 : 13, fontFamily: T.font.family, color: T.color.text,
    background: T.color.bgSurface, borderRadius: T.radius.input, width: "100%", boxSizing: "border-box",
    border: `1px solid ${error ? T.color.error : foc ? T.color.primary : T.color.borderStrong}`,
    boxShadow: foc ? `0 0 0 3px ${error ? T.color.errorBg : T.color.primaryTint}` : "none",
    outline: "none", transition: "box-shadow 0.15s, border-color 0.15s",
  };
}
function Input({ value, onChange, placeholder, type = "text", error, style, disabled }) {
  const { T } = useApp();
  const vp = useVp();
  const [foc, setFoc] = useState(false);
  const [reveal, setReveal] = useState(false); // password fields get an eye toggle
  const isPass = type === "password";
  const field = (
    <input type={isPass && reveal ? "text" : type} value={value} disabled={disabled} placeholder={placeholder}
      onChange={(e) => onChange && onChange(e.target.value)} onFocus={() => setFoc(true)} onBlur={() => setFoc(false)}
      style={{ ...inputStyle(T, foc, error, vp.isTouch), opacity: disabled ? 0.55 : 1, paddingRight: isPass ? (vp.isTouch ? 46 : 38) : undefined, ...touchFix(style, vp.isTouch) }} />
  );
  if (!isPass) return field;
  return (
    <div style={{ position: "relative", width: "100%" }}>
      {field}
      <button type="button" onClick={() => setReveal(!reveal)} title={reveal ? "Hide password" : "Show password"}
        style={{
          position: "absolute", right: vp.isTouch ? 2 : 6, top: "50%", transform: "translateY(-50%)", border: "none",
          background: "transparent", color: T.color.textSoft, cursor: "pointer", padding: 0, display: "flex",
          alignItems: "center", justifyContent: "center",
          width: vp.isTouch ? 40 : 26, height: vp.isTouch ? 40 : 26, borderRadius: 999,
        }}>
        <Icon name={reveal ? "EyeOff" : "Eye"} size={vp.isTouch ? 18 : 15} />
      </button>
    </div>
  );
}
function TextArea({ value, onChange, placeholder, rows = 3, error, style }) {
  const { T } = useApp(); const vp = useVp(); const [foc, setFoc] = useState(false);
  return <textarea value={value} rows={rows} placeholder={placeholder} onChange={(e) => onChange && onChange(e.target.value)}
    onFocus={() => setFoc(true)} onBlur={() => setFoc(false)}
    style={{ ...inputStyle(T, foc, error, vp.isTouch), height: "auto", padding: "9px 12px", resize: "vertical", lineHeight: 1.5, ...style }} />;
}
function Select({ value, onChange, options, placeholder, style = {}, error, disabled }) {
  const { T } = useApp(); const vp = useVp(); const [foc, setFoc] = useState(false);
  const { width, flex, ...rest } = style;
  return (
    <div style={{ position: "relative", minWidth: 0, width: width || "100%", flex, flexShrink: width ? 0 : undefined, opacity: disabled ? 0.55 : 1 }}>
      <select value={value} disabled={disabled} onChange={(e) => onChange && onChange(e.target.value)} onFocus={() => setFoc(true)} onBlur={() => setFoc(false)}
        style={{ ...inputStyle(T, foc, error, vp.isTouch), appearance: "none", WebkitAppearance: "none", MozAppearance: "none", paddingRight: 40, cursor: disabled ? "not-allowed" : "pointer", ...touchFix(rest, vp.isTouch), width: "100%" }}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => typeof o === "string" ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <Icon name="ChevronDown" size={16} color={T.color.textSoft}
        style={{ position: "absolute", top: "50%", right: 12, transform: `translateY(-50%) rotate(${foc ? 180 : 0}deg)`, pointerEvents: "none", transition: "transform 0.15s" }} />
    </div>
  );
}
/* Type-to-search single select (Sep 22) — the fabric picker on the order form. Typing filters the
   list; Enter takes the first match, a click takes that row. Closed, the field shows the chosen label. */
function SearchSelect({ value, onChange, options, placeholder = "Type to search", style = {}, disabled, emptyText = "No matches" }) {
  const { T } = useApp();
  const vp = useVp();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [foc, setFoc] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const off = (e) => { if (ref.current && !ref.current.contains(e.target)) { setOpen(false); setQ(""); } };
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);
  const opts = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  const sel = opts.find((o) => o.value === value);
  const shown = opts.filter((o) => !q || (o.label + " " + (o.sub || "")).toLowerCase().includes(q.toLowerCase()));
  const pick = (v) => { onChange(v); setOpen(false); setQ(""); };
  const { width, flex, ...rest } = style;
  return (
    <div ref={ref} style={{ position: "relative", minWidth: 0, width: width || "100%", flex, opacity: disabled ? 0.55 : 1 }}>
      <input value={open ? q : (sel ? sel.label : "")} disabled={disabled}
        placeholder={sel && open ? sel.label : placeholder}
        onFocus={() => { if (disabled) return; setFoc(true); setOpen(true); setQ(""); }} onBlur={() => setFoc(false)}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && shown.length) { e.preventDefault(); pick(shown[0].value); e.currentTarget.blur(); }
          if (e.key === "Escape") { setOpen(false); setQ(""); }
        }}
        style={{ ...inputStyle(T, foc || open, false, vp.isTouch), paddingRight: 34, cursor: disabled ? "not-allowed" : "text", ...touchFix(rest, vp.isTouch) }} />
      <Icon name={open ? "Search" : "ChevronDown"} size={15} color={T.color.textSoft}
        style={{ position: "absolute", right: 12, top: "50%", marginTop: -7.5, pointerEvents: "none" }} />
      {open && !disabled && (
        <div style={{
          position: "absolute", top: "calc(100% + 5px)", left: 0, right: 0, maxHeight: 220, overflowY: "auto",
          background: T.color.bgSurface, border: "1px solid " + T.color.border, borderRadius: T.radius.card,
          boxShadow: T.shadow.pop, zIndex: 70,
        }}>
          {shown.length === 0
            ? <div style={{ fontSize: 12, color: T.color.textSoft, padding: "10px 12px" }}>{emptyText}</div>
            : shown.map((o) => {
              const on = o.value === value;
              return (
                <div key={o.value} onMouseDown={(e) => { e.preventDefault(); pick(o.value); }} style={{
                  padding: vp.isTouch ? "12px 12px" : "8px 12px", fontSize: 12.8, cursor: "pointer", color: on ? T.color.primary : T.color.text,
                  fontWeight: on ? T.font.wBold : T.font.wBody, background: on ? T.color.primarySoft : "transparent",
                  display: "flex", justifyContent: "space-between", gap: 8, borderBottom: "1px solid " + T.color.border,
                }}>
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{o.label}</span>
                  {o.sub && <span style={{ fontSize: 11, color: T.color.textSoft, flexShrink: 0 }}>{o.sub}</span>}
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
/* Multi-select filter — reuses the Select/Input shell, adds a checkbox panel with
   search, Select all and Clear all. Used across Customers, Agents, Invoices and Payments. */
function MultiSelect({ value = [], onChange, options, placeholder = "All", style, searchable = true, label }) {
  const { T } = useApp();
  const vp = useVp();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [foc, setFoc] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const off = (e) => { if (ref.current && !ref.current.contains(e.target)) { setOpen(false); setQ(""); } };
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);
  const opts = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  const shown = opts.filter((o) => !q || o.label.toLowerCase().includes(q.toLowerCase()));
  const isOn = (v) => value.indexOf(v) !== -1;
  const toggle = (v) => onChange(isOn(v) ? value.filter((x) => x !== v) : value.concat(v));
  const summary = value.length === 0 ? placeholder
    : value.length === 1 ? (opts.find((o) => o.value === value[0]) || { label: value[0] }).label
      : value.length + " selected";
  return (
    <div ref={ref} style={{ position: "relative", ...style }}>
      <button type="button" onClick={() => setOpen(!open)} onFocus={() => setFoc(true)} onBlur={() => setFoc(false)}
        style={{
          ...inputStyle(T, foc || open, false, vp.isTouch), display: "flex", alignItems: "center", gap: 7, cursor: "pointer",
          textAlign: "left", fontWeight: value.length ? T.font.wSemi : T.font.wBody,
          color: value.length ? T.color.text : T.color.textSoft, paddingRight: 34, position: "relative",
        }}>
        <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{summary}</span>
        {value.length > 1 && (
          <span style={{
            background: T.color.primary, color: "#fff", borderRadius: 999, fontSize: 10, fontWeight: 800,
            minWidth: 17, height: 17, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 4px",
          }}>{value.length}</span>
        )}
        <Icon name="ChevronDown" size={15} color={T.color.textFaint} style={{ position: "absolute", right: 11, top: "50%", marginTop: -7.5 }} />
      </button>
      {open && (
        <div style={{
          position: "absolute", top: "calc(100% + 5px)", left: 0, minWidth: "100%", width: "max-content", maxWidth: 300,
          background: T.color.bgSurface, border: "1px solid " + T.color.border, borderRadius: T.radius.card,
          boxShadow: T.shadow.pop, zIndex: 70, overflow: "hidden",
        }}>
          {label && <div style={{ padding: "9px 12px 0", fontSize: 10.5, fontWeight: T.font.wBold, color: T.color.textFaint, letterSpacing: "0.05em" }}>{label.toUpperCase()}</div>}
          {searchable && opts.length > 6 && (
            <div style={{ padding: "9px 10px 6px" }}>
              <SearchBar value={q} onChange={setQ} placeholder="Search" style={vp.isTouch ? {} : { height: 32 }} />
            </div>
          )}
          <div style={{ maxHeight: 210, overflowY: "auto", padding: "4px 12px 6px" }}>
            {shown.length === 0
              ? <div style={{ fontSize: 12, color: T.color.textSoft, padding: "8px 0" }}>No matches</div>
              : shown.map((o) => (
                <div key={o.value} style={{ padding: "6px 0" }}>
                  <Checkbox on={isOn(o.value)} label={o.label} onChange={() => toggle(o.value)} />
                </div>
              ))}
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "space-between", padding: "8px 12px", borderTop: "1px solid " + T.color.border, background: T.color.bgSubtle }}>
            <Btn size="sm" variant="ghost" onClick={() => onChange(shown.map((o) => o.value))}>Select all</Btn>
            <Btn size="sm" variant="ghost" onClick={() => onChange([])}>Clear all</Btn>
          </div>
        </div>
      )}
    </div>
  );
}

/* Date range as a SINGLE control — one field in the filter row that opens a small panel
   holding both ends plus quick presets, styled like Select/MultiSelect. */
function DateRange({ from, to, onFrom, onTo, style, compact, placeholder = "Any date" }) {
  const { T } = useApp();
  const vp = useVp();
  const [open, setOpen] = useState(false);
  const [foc, setFoc] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const off = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);
  const short = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit" }) : "");
  const summary = from && to ? short(from) + " – " + short(to)
    : from ? "From " + short(from)
      : to ? "Until " + short(to)
        : placeholder;
  const set = (days) => {
    const now = new Date();
    const startD = new Date(now.getTime() - days * 86400000);
    onFrom(startD.toISOString().slice(0, 10));
    onTo(now.toISOString().slice(0, 10));
  };
  const has = !!(from || to);
  return (
    <div ref={ref} style={{ position: "relative", width: compact ? 190 : 210, ...style }}>
      <button type="button" onClick={() => setOpen(!open)} onFocus={() => setFoc(true)} onBlur={() => setFoc(false)}
        style={{
          ...inputStyle(T, foc || open, false, vp.isTouch), display: "flex", alignItems: "center", gap: 7, cursor: "pointer",
          textAlign: "left", fontWeight: has ? T.font.wSemi : T.font.wBody,
          color: has ? T.color.text : T.color.textSoft, paddingRight: 32, position: "relative",
        }}>
        <Icon name="CalendarDays" size={14} color={has ? T.color.primary : T.color.textFaint} />
        <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{summary}</span>
        <Icon name="ChevronDown" size={15} color={T.color.textFaint} style={{ position: "absolute", right: 10, top: "50%", marginTop: -7.5 }} />
      </button>
      {open && (
        <div style={{
          position: "absolute", top: "calc(100% + 5px)", left: 0, width: 258,
          background: T.color.bgSurface, border: "1px solid " + T.color.border, borderRadius: T.radius.card,
          boxShadow: T.shadow.pop, zIndex: 70, overflow: "hidden",
        }}>
          <div style={{ padding: "10px 12px 4px", display: "flex", flexDirection: "column", gap: 10 }}>
            <Field label="From date"><Input type="date" value={from} onChange={onFrom} /></Field>
            <Field label="To date"><Input type="date" value={to} onChange={onTo} /></Field>
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", padding: "8px 12px 10px" }}>
            {[["7d", 7], ["30d", 30], ["90d", 90], ["1y", 365]].map(([lb, dy]) => (
              <button key={lb} type="button" onClick={() => set(dy)} style={{
                border: "1px solid " + T.color.border, background: T.color.bgSubtle, color: T.color.textMid,
                borderRadius: 999, padding: "4px 11px", fontSize: 11.5, fontWeight: T.font.wSemi,
                cursor: "pointer", fontFamily: T.font.family,
              }}>Last {lb}</button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "space-between", padding: "8px 12px", borderTop: "1px solid " + T.color.border, background: T.color.bgSubtle }}>
            <Btn size="sm" variant="ghost" onClick={() => { onFrom(""); onTo(""); }}>Clear</Btn>
            <Btn size="sm" onClick={() => setOpen(false)}>Done</Btn>
          </div>
        </div>
      )}
    </div>
  );
}
/* Filter bar shell — keeps every table on the same control rhythm, with an active count + reset */
function FilterBar({ children, onReset, active, style }) {
  const vp = useVp();
  return (
    <div data-r-filters={vp.isPhone ? "1" : undefined} style={{
      display: "flex", gap: 9, flexWrap: "wrap", alignItems: vp.isPhone ? "stretch" : "center",
      flexDirection: vp.isPhone ? "column" : "row", ...style,
    }}>
      {children}
      {active > 0 && (
        <React.Fragment>
          <Badge tone="brand">{active} filter{active > 1 ? "s" : ""} on</Badge>
          <Btn size="sm" variant="ghost" icon="RotateCcw" onClick={onReset}>Reset</Btn>
        </React.Fragment>
      )}
    </div>
  );
}

function SearchBar({ value, onChange, placeholder = "Search", style, prominent }) {
  const { T } = useApp(); const vp = useVp(); const [foc, setFoc] = useState(false);
  const big = prominent && T.misc.searchStyle === "prominent";
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 8, padding: "0 12px", height: big ? 42 : vp.isTouch ? 44 : T.space.controlH,
      background: T.color.bgSurface, borderRadius: big ? 12 : T.radius.input,
      border: `1px solid ${foc ? T.color.primary : T.color.border}`, boxShadow: foc ? `0 0 0 3px ${T.color.primaryTint}` : big ? T.shadow.search : "none",
      transition: "box-shadow 0.15s", ...touchFix(style, vp.isTouch),
    }}>
      <Icon name="Search" size={15} color={T.color.textFaint} />
      {/* alignSelf stretch: without it the borderless input collapses to its line box and the
          shell's remaining height becomes an unfocusable dead strip */}
      <input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} onFocus={() => setFoc(true)} onBlur={() => setFoc(false)}
        style={{ border: "none", outline: "none", background: "transparent", fontSize: vp.isTouch ? 14 : 13, fontFamily: T.font.family, color: T.color.text, flex: 1, minWidth: 0, alignSelf: "stretch", padding: 0 }} />
      {value && <IconBtn name="X" size={13} onClick={() => onChange("")} title="Clear search" />}
    </div>
  );
}
function Toggle({ on, onChange, disabled }) {
  const { T } = useApp();
  const vp = useVp();
  return (
    <button type="button" onClick={disabled ? undefined : () => onChange(!on)}
      style={{
        width: vp.isTouch ? 48 : 40, height: vp.isTouch ? 28 : 23, borderRadius: 999, border: "none", cursor: disabled ? "not-allowed" : "pointer", padding: 2,
        background: on ? T.color.primary : T.color.borderStrong, transition: "background 0.15s", display: "flex",
        justifyContent: on ? "flex-end" : "flex-start", alignItems: "center", opacity: disabled ? 0.5 : 1, flexShrink: 0,
      }}>
      <span style={{ width: vp.isTouch ? 24 : 19, height: vp.isTouch ? 24 : 19, borderRadius: 999, background: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,0.25)", transition: "transform 0.15s" }} />
    </button>
  );
}
function Checkbox({ on, onChange, label }) {
  const { T } = useApp();
  const vp = useVp();
  return (
    <div onClick={() => onChange(!on)} style={{ display: "flex", gap: 9, alignItems: "center", cursor: "pointer", userSelect: "none", minHeight: vp.isTouch ? 40 : undefined }}>
      <span style={{
        width: vp.isTouch ? 22 : 17, height: vp.isTouch ? 22 : 17, borderRadius: 5, border: `1.5px solid ${on ? T.color.primary : T.color.borderStrong}`,
        background: on ? T.color.primary : T.color.bgSurface, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
      }}>{on && <Icon name="Check" size={12} sw={3.2} />}</span>
      {label && <span style={{ fontSize: 13, color: T.color.text }}>{label}</span>}
    </div>
  );
}
/* Quantity stepper; Blinkit pattern in Modern: white ADD w/ red border → solid red stepper (same footprint) */
function Stepper({ qty, onSet, min = 0, step = 50, compact }) {
  const { T } = useApp();
  const vp = useVp();
  const modern = T.key === "modern";
  if (compact && (!qty || qty <= 0)) {
    return (
      <Btn size="sm" variant="secondary" onClick={() => onSet(step)}
        style={{ minWidth: 66, fontWeight: T.font.wBold, letterSpacing: "0.05em", ...(modern ? { background: "#fff", border: `1.5px solid ${T.color.primary}`, color: T.color.primary, borderRadius: 8 } : {}) }}>ADD</Btn>
    );
  }
  const btn = (name, fn, dis) => (
    <button type="button" onClick={dis ? undefined : fn} style={{
      width: vp.isTouch ? 34 : 26, height: vp.isTouch ? 34 : 26, border: "none", background: compact ? "transparent" : T.color.bgInset, color: compact ? T.color.onPrimary : T.color.text,
      borderRadius: T.key === "modern" ? 6 : (T.radius.button === 999 ? 999 : 6), cursor: dis ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", opacity: dis ? 0.4 : 1,
    }}><Icon name={name} size={14} sw={2.6} /></button>
  );
  return (
    <div style={{
      display: "inline-flex", alignItems: "center", gap: 2, padding: 2,
      background: compact ? T.color.primary : T.color.bgSurface, color: compact ? T.color.onPrimary : T.color.text,
      border: compact ? "none" : `1px solid ${T.color.borderStrong}`, borderRadius: T.key === "modern" ? 8 : (T.radius.button === 999 ? 999 : 8),
    }}>
      {btn("Minus", () => onSet(Math.max(min, qty - step)), false)}
      <span style={{ minWidth: 40, textAlign: "center", fontSize: 12.5, fontWeight: T.font.wBold, fontVariantNumeric: "tabular-nums" }}>{qty}</span>
      {btn("Plus", () => onSet(qty + step), false)}
    </div>
  );
}
function Seg({ tabs, val, onChange, style }) {
  const { T } = useApp();
  const vp = useVp();
  return (
    <div style={{ display: "inline-flex", gap: 3, background: T.color.bgInset, padding: 3, borderRadius: T.radius.button === 999 ? 999 : T.radius.button + 2, overflowX: "auto", maxWidth: "100%", ...style }}>
      {tabs.map((t) => {
        const k = typeof t === "string" ? t : t.key, lb = typeof t === "string" ? t : t.label;
        const on = k === val;
        return (
          <button key={k} type="button" onClick={() => onChange(k)} style={{
            border: "none", cursor: "pointer", padding: vp.isTouch ? "10px 15px" : "6px 13px", borderRadius: T.radius.button === 999 ? 999 : T.radius.button,
            background: on ? T.color.bgSurface : "transparent", color: on ? T.color.text : T.color.textMid,
            fontSize: 12.5, fontWeight: on ? T.font.wBold : T.font.wMed, fontFamily: T.font.family,
            boxShadow: on ? T.shadow.card : "none", whiteSpace: "nowrap",
          }}>{lb}</button>
        );
      })}
    </div>
  );
}

/* ---------- overlays: modal, drawer, toasts, confirm ---------- */
function Modal({ title, onClose, children, footer, w = 520, pos = "center", icon }) {
  const { T } = useApp();
  const vp = useVp();
  const bottom = pos === "bottom" || vp.isPhone; // phones always get a bottom sheet
  return (
    <div onClick={onClose} style={{
      position: "absolute", inset: 0, background: "rgba(27,25,23,0.45)", zIndex: 60,
      display: "flex", alignItems: bottom ? "flex-end" : "center", justifyContent: "center", padding: bottom ? 0 : 18,
    }}>
      <div onClick={(e) => e.stopPropagation()} style={{
        background: T.color.bgSurface, borderRadius: bottom ? `${T.radius.modal}px ${T.radius.modal}px 0 0` : T.radius.modal,
        boxShadow: T.shadow.modal, width: "100%", maxWidth: vp.isPhone ? "100%" : w, maxHeight: bottom ? (vp.isPhone ? "94%" : "86%") : "92%",
        display: "flex", flexDirection: "column", overflow: "hidden",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: `14px ${T.space.cardPad}px`, borderBottom: `1px solid ${T.color.border}` }}>
          {icon && <Icon name={icon} size={18} color={T.color.primary} />}
          <div style={{ fontSize: T.type.h3.s, fontWeight: T.type.h3.w, color: T.color.text, flex: 1 }}>{title}</div>
          <IconBtn name="X" onClick={onClose} title="Close" />
        </div>
        <div style={{ padding: T.space.cardPad, overflowY: "auto", flex: 1 }}>{children}</div>
        {footer && <div style={{ display: "flex", justifyContent: "flex-end", gap: 9, padding: `12px ${T.space.cardPad}px`, borderTop: `1px solid ${T.color.border}`, background: T.color.bgSubtle }}>{footer}</div>}
      </div>
    </div>
  );
}
function Drawer({ title, sub, onClose, children, w = 470, footer }) {
  const { T } = useApp();
  const vp = useVp();
  return (
    <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgba(27,25,23,0.35)", zIndex: 55, display: "flex", justifyContent: "flex-end", overflow: "hidden" }}>
      <div onClick={(e) => e.stopPropagation()} style={{
        width: vp.isPhone ? "100%" : w, maxWidth: vp.isPhone ? "100%" : "94%", background: T.color.bgSurface, boxShadow: T.shadow.modal, height: "100%",
        display: "flex", flexDirection: "column", borderRadius: vp.isPhone ? 0 : `${T.radius.card}px 0 0 ${T.radius.card}px`,
      }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: T.space.cardPad, borderBottom: `1px solid ${T.color.border}` }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: T.type.h2.s, fontWeight: T.type.h2.w, color: T.color.text }}>{title}</div>
            {sub && <div style={{ fontSize: 12, color: T.color.textSoft, marginTop: 2 }}>{sub}</div>}
          </div>
          <IconBtn name="X" onClick={onClose} title="Close" />
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: T.space.cardPad }}>{children}</div>
        {footer && <div style={{ display: "flex", gap: 9, padding: T.space.cardPad, borderTop: `1px solid ${T.color.border}` }}>{footer}</div>}
      </div>
    </div>
  );
}
function useOverlays(mobile) {
  const [toasts, setToasts] = useState([]);
  const [conf, setConf] = useState(null);
  const idRef = useRef(0);
  const toast = (msg, tone = "ok") => {
    const id = ++idRef.current;
    setToasts((t) => [...t, { id, msg, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  };
  const confirm = (opts) => setConf(opts);
  const host = (
    <OvHost toasts={toasts} conf={conf} mobile={mobile}
      onCancel={() => setConf(null)}
      onYes={() => { const c = conf; setConf(null); c && c.onYes && c.onYes(); }} />
  );
  return { toast, confirm, host };
}
function OvHost({ toasts, conf, onCancel, onYes, mobile }) {
  const { T } = useApp();
  const toneIcon = { ok: "CheckCircle2", err: "AlertTriangle", info: "Info" };
  /* Modern toasts are white Blinkit-style cards (accent only on the icon); Professional keeps the dark pill */
  const modernToast = T.key === "modern";
  const toneColor = modernToast
    ? { ok: T.color.success, err: T.color.error, info: T.color.info }
    : { ok: "#4ADE80", err: "#FCA5A5", info: "#93C5FD" };
  return (
    <React.Fragment>
      <div style={{
        position: "absolute", zIndex: 100, display: "flex", flexDirection: "column", gap: 8, pointerEvents: "none",
        ...(mobile ? { bottom: 84, left: 14, right: 14, alignItems: "center" } : { bottom: 22, right: 22, alignItems: "flex-end" }),
      }}>
        {toasts.map((t) => (
          <div key={t.id} style={{
            display: "flex", alignItems: "center", gap: 9,
            background: modernToast ? T.color.bgSurface : T.color.toastBg, color: modernToast ? T.color.text : T.color.toastText,
            border: modernToast ? `1px solid ${T.color.border}` : "none",
            borderRadius: modernToast ? T.radius.card : T.radius.button === 999 ? 999 : T.radius.button + 2, padding: "10px 15px", fontSize: 12.5,
            fontWeight: modernToast ? T.font.wSemi : T.font.wMed,
            boxShadow: T.shadow.pop, maxWidth: mobile ? "100%" : 360, fontFamily: T.font.family,
          }}>
            <Icon name={toneIcon[t.tone]} size={15} color={toneColor[t.tone]} />{t.msg}
          </div>
        ))}
      </div>
      {conf && (
        <Modal title={conf.title} icon={conf.danger ? "AlertTriangle" : "Info"} w={400} onClose={onCancel}
          footer={
            <React.Fragment>
              <Btn variant="ghost" onClick={onCancel}>Cancel</Btn>
              <Btn variant={conf.danger ? "destructive" : "primary"} onClick={onYes}>{conf.confirmLabel || "Confirm"}</Btn>
            </React.Fragment>
          }>
          <div style={{ fontSize: 13.5, color: T.color.textMid, lineHeight: 1.55 }}>{conf.body}</div>
        </Modal>
      )}
    </React.Fragment>
  );
}

/* ---------- sample / pricelist chip (own state sets, same visual language as order chips) ---------- */
function SampleChip({ state, size = "md", kind = "sample" }) {
  const { T } = useApp();
  const meta = (kind === "pricelist" ? CZ().PRICELIST_META : CZ().SAMPLE_META)[state];
  if (!meta) return null;
  const sm = size === "sm";
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5, background: meta.bg, color: meta.c,
      borderRadius: T.radius.chip, padding: sm ? "2px 8px" : "3px 10px", fontSize: sm ? 10.5 : 11.5,
      fontWeight: T.font.wSemi, whiteSpace: "nowrap", lineHeight: 1.6,
    }}>
      <Icon name={meta.icon} size={sm ? 11 : 12} sw={2.4} />{state}
    </span>
  );
}

/* ---------- empty state ---------- */
function EmptyState({ icon = "Search", title, body, action }) {
  const { T } = useApp();
  return (
    <div style={{ padding: "38px 20px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 6 }}>
      <div style={{ width: 52, height: 52, borderRadius: T.key === "modern" ? 18 : 12, background: T.color.bgInset, color: T.color.textFaint, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 6 }}>
        <Icon name={icon} size={24} />
      </div>
      <div style={{ fontSize: 14, fontWeight: T.font.wBold, color: T.color.text }}>{title}</div>
      {body && <div style={{ fontSize: 12.5, color: T.color.textSoft, maxWidth: 300, lineHeight: 1.5 }}>{body}</div>}
      {action && <div style={{ marginTop: 10 }}>{action}</div>}
    </div>
  );
}

/* ---------- table ---------- */
function Tbl({ cols, rows, empty, minW = 640 }) {
  const { T } = useApp();
  const vp = useVp();
  // A phone gets one card per row — label/value pairs, first cell as the heading
  if (vp.isPhone) {
    if (!rows.length) return <div style={{ background: T.color.bgSurface, border: `1px solid ${T.color.border}`, borderRadius: T.radius.card }}>{empty}</div>;
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {rows.map((r, ri) => (
          <div key={r.key || ri} onClick={r.onClick} style={{
            background: T.color.bgSurface, border: `1px solid ${T.color.border}`, borderRadius: T.radius.card,
            boxShadow: T.shadow.card, padding: 13, cursor: r.onClick ? "pointer" : undefined,
          }}>
            <div style={{ fontSize: 13.5, fontWeight: T.font.wBold, color: T.color.text, marginBottom: 8, display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
              <span style={{ minWidth: 0 }}>{r.cells[0]}</span>
              {r.onClick && <Icon name="ChevronRight" size={15} color={T.color.textFaint} />}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {r.cells.slice(1).map((cell, ci) => {
                const head = cols[ci + 1] && cols[ci + 1].h;
                if (!head && !cell) return null;
                return (
                  <div key={ci} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", minWidth: 0 }}>
                    <span style={{ fontSize: 11, color: T.color.textSoft, flexShrink: 0 }}>{head}</span>
                    <span style={{ fontSize: 12.5, color: T.color.text, textAlign: "right", minWidth: 0 }}>{cell}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div style={{ overflowX: "auto", border: `1px solid ${T.color.border}`, borderRadius: T.radius.card, background: T.color.bgSurface, boxShadow: T.shadow.card }}>
      <table style={{ width: "100%", minWidth: minW, borderCollapse: "collapse", fontFamily: T.font.family }}>
        <thead>
          <tr>
            {cols.map((c, i) => (
              <th key={i} style={{ textAlign: c.right ? "right" : "left", padding: "10px 13px", fontSize: 11, fontWeight: T.font.wBold, color: T.color.textSoft, background: T.color.bgSubtle, borderBottom: `1px solid ${T.color.border}`, whiteSpace: "nowrap", letterSpacing: "0.02em" }}>{c.h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={cols.length}>{empty}</td></tr>
          ) : rows.map((r, ri) => (
            <TblRow key={r.key || ri} r={r} cols={cols} last={ri === rows.length - 1} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
function TblRow({ r, cols, last }) {
  const { T } = useApp();
  const [hov, setHov] = useState(false);
  return (
    <tr onClick={r.onClick} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ cursor: r.onClick ? "pointer" : undefined, background: hov && r.onClick ? T.color.bgSubtle : "transparent" }}>
      {r.cells.map((cell, ci) => (
        <td key={ci} style={{ padding: "11px 13px", fontSize: 12.8, color: T.color.text, borderBottom: last ? "none" : `1px solid ${T.color.border}`, textAlign: cols[ci] && cols[ci].right ? "right" : "left", whiteSpace: "nowrap" }}>{cell}</td>
      ))}
    </tr>
  );
}

/* ---------- charts (recharts wrappers, theme-driven) ---------- */
function lakh(v) { return v >= 100000 ? "₹" + (v / 100000).toFixed(v % 100000 === 0 ? 0 : 1) + "L" : v >= 1000 ? "₹" + Math.round(v / 1000) + "k" : "₹" + v; }
function tooltipStyle(T) {
  return { background: T.color.toastBg, border: "none", borderRadius: 8, fontSize: 11.5, color: T.color.toastText, fontFamily: T.font.family, boxShadow: T.shadow.pop };
}
function TrendLine({ data, h = 200, x = "m", y = "v", money = true, area }) {
  const { T } = useApp(); const R = window.Recharts;
  return (
    <div style={{ width: "100%", height: h, fontFamily: T.font.family }}>
      <R.ResponsiveContainer width="100%" height="100%">
        <R.ComposedChart data={data} margin={{ top: 6, right: 8, left: money ? 0 : -18, bottom: 0 }}>
          <R.CartesianGrid stroke={T.color.chartGrid} strokeDasharray="3 4" vertical={false} />
          <R.XAxis dataKey={x} tick={{ fontSize: 10.5, fill: T.color.chartAxis }} axisLine={false} tickLine={false} />
          <R.YAxis tick={{ fontSize: 10.5, fill: T.color.chartAxis }} tickFormatter={money ? lakh : undefined} axisLine={false} tickLine={false} width={money ? 44 : 30} />
          <R.Tooltip contentStyle={tooltipStyle(T)} itemStyle={{ color: "#fff" }} labelStyle={{ color: "#fff", fontWeight: 700 }} formatter={(v) => [money ? CZ().INR(v) : v, ""]} separator="" cursor={{ stroke: T.color.borderStrong }} />
          {area && <R.Area type="monotone" dataKey={y} fill={T.color.chartFill} stroke="none" fillOpacity={0.7} />}
          <R.Line type="monotone" dataKey={y} stroke={T.color.chartLine} strokeWidth={2.4} dot={{ r: 2.6, fill: T.color.chartLine, strokeWidth: 0 }} activeDot={{ r: 4 }} />
        </R.ComposedChart>
      </R.ResponsiveContainer>
    </div>
  );
}
function BarsC({ data, h = 200, x = "m", y = "v", money = true, horizontal }) {
  const { T } = useApp(); const R = window.Recharts;
  return (
    <div style={{ width: "100%", height: h, fontFamily: T.font.family }}>
      <R.ResponsiveContainer width="100%" height="100%">
        <R.BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 6, right: 8, left: horizontal ? 10 : 0, bottom: 0 }}>
          <R.CartesianGrid stroke={T.color.chartGrid} strokeDasharray="3 4" vertical={!!horizontal} horizontal={!horizontal} />
          {horizontal ? (
            <React.Fragment>
              <R.XAxis type="number" tick={{ fontSize: 10.5, fill: T.color.chartAxis }} tickFormatter={money ? lakh : undefined} axisLine={false} tickLine={false} />
              <R.YAxis type="category" dataKey={x} tick={{ fontSize: 10.5, fill: T.color.chartAxis }} axisLine={false} tickLine={false} width={92} />
            </React.Fragment>
          ) : (
            <React.Fragment>
              <R.XAxis dataKey={x} tick={{ fontSize: 10.5, fill: T.color.chartAxis }} axisLine={false} tickLine={false} />
              <R.YAxis tick={{ fontSize: 10.5, fill: T.color.chartAxis }} tickFormatter={money ? lakh : undefined} axisLine={false} tickLine={false} width={money ? 44 : 30} />
            </React.Fragment>
          )}
          <R.Tooltip contentStyle={tooltipStyle(T)} itemStyle={{ color: "#fff" }} labelStyle={{ color: "#fff", fontWeight: 700 }} formatter={(v) => [money ? CZ().INR(v) : v, ""]} separator="" cursor={{ fill: T.color.bgInset }} />
          <R.Bar dataKey={y} fill={T.color.chartBar} radius={T.key === "modern" ? [7, 7, 0, 0] : [3, 3, 0, 0]} maxBarSize={38} />
        </R.BarChart>
      </R.ResponsiveContainer>
    </div>
  );
}
function DonutC({ data, h = 210 }) {
  const { T } = useApp(); const R = window.Recharts;
  return (
    <div style={{ width: "100%", height: h, fontFamily: T.font.family }}>
      <R.ResponsiveContainer width="100%" height="100%">
        <R.PieChart>
          <R.Pie data={data} dataKey="v" nameKey="m" innerRadius="55%" outerRadius="82%" paddingAngle={2} stroke={T.color.bgSurface}>
            {data.map((d, i) => <R.Cell key={i} fill={d.c} />)}
          </R.Pie>
          <R.Tooltip contentStyle={tooltipStyle(T)} itemStyle={{ color: "#fff" }} />
          <R.Legend formatter={(v) => <span style={{ fontSize: 11, color: T.color.textMid }}>{v}</span>} iconSize={9} />
        </R.PieChart>
      </R.ResponsiveContainer>
    </div>
  );
}
function Spark({ data, h = 44, w = 120 }) {
  const { T } = useApp(); const R = window.Recharts;
  const d = data.map((v, i) => ({ i, v }));
  return (
    <div style={{ width: w, height: h }}>
      <R.ResponsiveContainer width="100%" height="100%">
        <R.LineChart data={d} margin={{ top: 4, bottom: 4, left: 2, right: 2 }}>
          <R.Line type="monotone" dataKey="v" stroke={T.color.chartLine} strokeWidth={2} dot={false} />
        </R.LineChart>
      </R.ResponsiveContainer>
    </div>
  );
}

/* ---------- order timeline ---------- */
function Timeline({ order, compact }) {
  const { T } = useApp();
  const Z = CZ();
  const done = order.timeline.map((t) => t.state);
  const branch = ["Rejected", "On Hold", "Cancelled"].includes(order.status);
  const steps = branch ? order.timeline.map((t) => t.state) : Z.flowFor(order);
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      {steps.map((st, i) => {
        const ev = order.timeline.find((t) => t.state === st);
        const isDone = !!ev, isCurrent = st === order.status;
        const meta = Z.stateMeta(T, st);
        const filled = T.misc.timelineNode === "filled";
        /* Modern (filled): completed nodes are solid brand red, pending gray — Blinkit-style; state colors stay on chips/notes */
        const nodeColor = filled ? T.color.primary : meta.c;
        const nodeBg = isDone ? (filled ? nodeColor : T.color.bgSurface) : T.color.bgInset;
        const nodeBd = isDone ? nodeColor : T.color.borderStrong;
        const last = i === steps.length - 1;
        return (
          <div key={st} style={{ display: "flex", gap: 12, minHeight: compact ? 40 : 48 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 26 }}>
              <div style={{
                width: isCurrent ? 26 : 22, height: isCurrent ? 26 : 22, borderRadius: 999, flexShrink: 0,
                background: nodeBg, border: `2px solid ${nodeBd}`, color: isDone ? (filled ? "#fff" : meta.c) : T.color.textFaint,
                display: "flex", alignItems: "center", justifyContent: "center",
                boxShadow: isCurrent ? `0 0 0 4px ${filled ? T.color.primaryTint : meta.bg}` : "none", marginTop: 2,
              }}>
                <Icon name={meta.icon} size={isCurrent ? 13 : 11} sw={2.4} />
              </div>
              {!last && <div style={{ width: 2, flex: 1, background: isDone && steps[i + 1] && order.timeline.find((t) => t.state === steps[i + 1]) ? nodeColor : T.color.border, opacity: filled ? 0.55 : 1, margin: "3px 0" }} />}
            </div>
            <div style={{ paddingBottom: last ? 0 : 10, minWidth: 0 }}>
              <div style={{ fontSize: 12.5, fontWeight: isCurrent ? T.font.wBold : isDone ? T.font.wSemi : T.font.wMed, color: isDone ? T.color.text : T.color.textFaint, marginTop: 4 }}>
                {st}{isCurrent && <Badge tone="brand" style={{ marginLeft: 8 }}>Current</Badge>}
              </div>
              {ev && <div style={{ fontSize: 10.5, color: T.color.textSoft, marginTop: 1 }}>{Z.fmtDT(ev.at)}</div>}
              {ev && ev.note && <div style={{ fontSize: 11.5, color: meta.c, marginTop: 3, background: meta.bg, borderRadius: 7, padding: "5px 9px", lineHeight: 1.45 }}>{ev.note}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- product image placeholder (real photography drops in here) ---------- */
function ProdImg({ product, h = 110, style }) {
  const { T } = useApp();
  return (
    <div style={{
      height: h, borderRadius: T.radius.image, background: `repeating-linear-gradient(45deg, ${T.color.bgInset} 0 10px, ${T.color.bgSubtle} 10px 20px)`,
      border: `1px dashed ${T.color.borderStrong}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, ...style,
    }}>
      <Icon name="Image" size={Math.min(22, h * 0.24)} color={T.color.textFaint} />
      <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 9.5, color: T.color.textFaint }}>fabric photo</span>
    </div>
  );
}

/* ---------- phone frame ---------- */
function PhoneFrame({ children, statusLight }) {
  const { T } = useApp();
  return (
    <div style={{ padding: 11, borderRadius: T.radius.phone + 11, background: "#111112", boxShadow: "0 24px 60px rgba(27,25,23,0.35), inset 0 0 0 2px #2c2c2e", flexShrink: 0 }}>
      <div style={{ width: 390, height: 782, borderRadius: T.radius.phone, background: T.color.bgApp, color: T.color.text, overflow: "hidden", position: "relative", display: "flex", flexDirection: "column", fontFamily: T.font.family }}>
        <div style={{
          height: 36, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px", flexShrink: 0,
          background: statusLight ? T.color.headerBg : "transparent", color: statusLight ? T.color.headerText : T.color.text, zIndex: 5,
        }}>
          <span style={{ fontSize: 12.5, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>9:41</span>
          <span style={{ display: "flex", gap: 5, alignItems: "center" }}>
            <Icon name="Signal" size={13} /><Icon name="Wifi" size={13} /><Icon name="BatteryFull" size={16} />
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}
function MobileHeader({ title, sub, back, onBack, right, logo }) {
  const { T } = useApp();
  const solid = T.misc.headerStyle === "solid";
  return (
    <div style={{ background: T.color.headerBg, color: T.color.headerText, padding: "6px 16px 12px", flexShrink: 0, boxShadow: T.shadow.header, borderBottom: solid ? "none" : `1px solid ${T.color.headerBorder}`, zIndex: 4 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 34 }}>
        {back && (
          <button type="button" onClick={onBack} style={{ border: "none", background: "transparent", color: "inherit", cursor: "pointer", padding: 4, margin: -4, display: "flex" }}>
            <Icon name="ArrowLeft" size={20} />
          </button>
        )}
        {logo && <CentuaryLogo size={30} wordmark="none" light={solid} />}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 16.5, fontWeight: T.font.wBold, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</div>
          {sub && <div style={{ fontSize: 11, color: solid ? T.color.headerSub : T.color.textSoft, fontWeight: T.font.wMed }}>{sub}</div>}
        </div>
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>{right}</div>
      </div>
    </div>
  );
}
function TabBar({ tabs, val, onChange }) {
  const { T } = useApp();
  return (
    <div style={{ background: T.color.tabBarBg, borderTop: `1px solid ${T.color.border}`, display: "flex", padding: "6px 4px 14px", flexShrink: 0, zIndex: 5 }}>
      {tabs.map((t) => {
        const on = t.key === val;
        return (
          <button key={t.key} type="button" onClick={() => onChange(t.key)} style={{
            flex: 1, border: "none", background: "transparent", cursor: "pointer", display: "flex", flexDirection: "column",
            alignItems: "center", gap: 3, padding: "5px 0", color: on ? T.color.tabActive : T.color.tabIdle, fontFamily: T.font.family, position: "relative",
          }}>
            <span style={{
              display: "flex", alignItems: "center", justifyContent: "center", position: "relative",
              background: "transparent", borderRadius: 999, padding: "4px 0",
            }}>
              <Icon name={t.icon} size={21} sw={on ? 2.4 : 2} />
              {t.badge > 0 && (
                <span style={{ position: "absolute", top: -4, right: -10, background: T.color.primary, color: "#fff", fontSize: 9.5, fontWeight: 800, minWidth: 16, height: 16, borderRadius: 999, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 4px", border: `2px solid ${T.color.tabBarBg}` }}>{t.badge}</span>
              )}
            </span>
            <span style={{ fontSize: 10, fontWeight: on ? T.font.wBold : T.font.wMed }}>{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- persistent alert bell (sits in every mobile header) ---------- */
function AlertBell({ count, onClick, light }) {
  const { T } = useApp();
  return (
    <button type="button" onClick={onClick} title="Alerts" style={{
      position: "relative", border: "none", background: "transparent", color: "inherit",
      cursor: "pointer", padding: 6, margin: -6, display: "flex", alignItems: "center",
    }}>
      <Icon name="Bell" size={20} />
      {count > 0 && (
        <span style={{
          position: "absolute", top: 1, right: 1, minWidth: 15, height: 15, borderRadius: 999,
          background: light ? "#fff" : T.color.primary, color: light ? T.color.primary : "#fff",
          fontSize: 9, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 3px",
        }}>{count}</span>
      )}
    </button>
  );
}

/* ---------- width filter (replaces the stock filter for agents & customers) ---------- */
function WidthFilter({ widths, value, onChange, scroll }) {
  const { T } = useApp();
  return (
    <div style={{ display: "flex", gap: 7, overflowX: scroll ? "auto" : "visible", flexWrap: scroll ? "nowrap" : "wrap", scrollbarWidth: "none" }}>
      {[{ v: "", l: "All widths" }].concat(widths.map((w) => ({ v: w, l: w }))).map((o) => {
        const on = value === o.v;
        return (
          <button key={o.v || "all"} type="button" onClick={() => onChange(o.v)} style={{
            border: `1px solid ${on ? T.color.primary : T.color.border}`,
            background: on ? T.color.primarySoft : T.color.bgSurface,
            color: on ? T.color.primary : T.color.textMid, borderRadius: 999, padding: "5px 12px",
            fontSize: 11.5, fontWeight: on ? T.font.wBold : T.font.wMed, cursor: "pointer",
            whiteSpace: "nowrap", flexShrink: 0, fontFamily: T.font.family,
          }}>{o.l}</button>
        );
      })}
    </div>
  );
}

/* ---------- print: renders a printable document in its own window ---------- */
/* ---------- print: pad-faithful stationery ----------
   The mill's printed books are the spec: same cells, same rules, same order. This writer keeps
   the CSS deliberately bare (no themed table styling) so each document can draw its own pad. */
function printPad(title, bodyHtml) {
  const w = window.open("", "_blank", "width=980,height=1100");
  if (!w) return false;
  var css = "*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}"
    + 'body{margin:0;padding:8mm;font-family:"Arial Narrow",Arial,Helvetica,sans-serif;color:#000;font-size:11px}'
    + ".pad{border:1.6px solid #000}"
    + ".row{display:flex;border-bottom:1px solid #000}.row.nb{border-bottom:none}"
    + ".cell{border-right:1px solid #000;padding:2px 5px;flex:1;min-width:0}.cell.last{border-right:none}"
    + ".lbl{font-size:7.6px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
    + ".val{font-size:11.5px;font-weight:700;min-height:16px;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
    + ".ctr{text-align:center}.rt{text-align:right}.bold{font-weight:700}"
    + ".tab{display:inline-block;background:#000;color:#fff;font-size:9.5px;font-weight:700;letter-spacing:.06em;padding:1px 9px}"
    + ".name{font-size:15.5px;font-weight:800;letter-spacing:.01em;line-height:1.15}"
    + ".sub{font-size:9.5px;line-height:1.35}"
    + ".dots{flex:1;border-bottom:1px dotted #000;min-width:24px;margin:0 3px;font-size:11px;font-weight:700;text-align:left;padding-left:2px}"
    + ".dotline{display:flex;align-items:flex-end;gap:2px;padding:2px 5px}"
    + ".th{border-right:1px solid #000;border-bottom:1px solid #000;padding:2px 4px;font-size:8.4px;font-weight:700;text-align:center;line-height:1.15}"
    + ".td{border-right:1px solid #000;border-bottom:1px solid #000;padding:2px 4px;font-size:10.5px;min-height:17px;line-height:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
    + ".grid{display:grid}.logo{width:36px;height:36px;object-fit:contain}"
    + "@page{size:A4;margin:8mm}@media print{body{padding:0}}";
  w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>' + title + "</title><style>" + css + "</style></head><body>" + bodyHtml + "</body></html>");
  w.document.close();
  setTimeout(function () { w.focus(); w.print(); }, 400);
  return true;
}
/* The pads' own masthead: logo, black document tab, GST line, then the company block */
function padHeadHtml(docTab, opts) {
  var S2 = CZ().SELLER;
  var o = opts || {};
  var logo = window.CENTUARY_LOGO ? '<img class="logo" src="' + window.CENTUARY_LOGO + '" alt="">' : "";
  return '<div class="row">'
    + '<div class="cell last" style="display:flex;gap:8px;align-items:flex-start;padding:5px 7px">'
    + '<div style="width:40px;flex:0 0 40px;text-align:center">' + logo + '<div style="font-size:6px;font-weight:700;letter-spacing:.04em">CENTUARY</div></div>'
    + '<div style="flex:1;min-width:0;text-align:center">'
    + (o.jurisdiction ? '<div class="sub" style="font-size:8.4px;letter-spacing:.06em;text-transform:uppercase">' + S2.jurisdiction + "</div>" : "")
    + '<div style="margin-bottom:1px">' + (o.underlineTab
      ? '<span style="font-size:10.5px;font-weight:800;text-decoration:underline;letter-spacing:.04em">' + docTab + "</span>"
      : '<span class="tab">' + docTab + "</span>"
      + (o.gst ? '<span style="float:right;font-size:9.5px;font-weight:700">GST NO : ' + S2.gstin + "</span>" : "")) + "</div>"
    + '<div class="name">' + S2.name + ",</div>"
    + '<div class="sub">' + S2.office + (o.oneLineAddr ? " " + S2.addr : "") + "</div>"
    + (o.oneLineAddr ? "" : '<div class="sub">' + S2.addr + "</div>")
    + '<div class="sub">Phone : ' + S2.phone + ", Mob : " + S2.mobile + ", Off. Mob : " + S2.offMobile + "</div>"
    + (o.emailLine ? '<div class="sub">GST NO : ' + S2.gstin + " &nbsp; E-mail : " + S2.email + "</div>" : "")
    + "</div>"
    + '<div style="width:40px;flex:0 0 40px"></div>'
    + "</div></div>";
}
/* A dotted fill-in line: label, then the value written over the rule */
function padDots(label, value, opts) {
  var o = opts || {};
  return '<div class="dotline" style="flex:' + (o.flex || 1) + ';min-width:0' + (o.style || "") + '">'
    + '<span style="font-size:9.5px;font-weight:700;white-space:nowrap' + (o.underline ? ";text-decoration:underline" : "") + '">' + label + "</span>"
    + '<span class="dots">' + (value == null ? "" : value) + "</span></div>";
}
function printDoc(title, bodyHtml) {
  const w = window.open("", "_blank", "width=900,height=1000");
  if (!w) return false;
  var css = "*{box-sizing:border-box}body{margin:0;padding:26px;font-family:Inter,Arial,sans-serif;color:#1B1917;font-size:12px}"
    + "table{width:100%;border-collapse:collapse;margin-top:8px}th,td{border:1px solid #444;padding:5px 7px;font-size:11px;text-align:left}"
    + "th{background:#f2f0ee;font-weight:700}h1{font-size:17px;margin:0}h2{font-size:13px;margin:16px 0 4px}"
    + ".hd{text-align:center;border:2px solid #111;padding:10px;margin-bottom:12px}.rt{text-align:right}"
    + ".kv{display:flex;gap:18px;flex-wrap:wrap;margin:6px 0}.kv div{font-size:11px}"
    + "@media print{body{padding:12px}}";
  w.document.write("<!doctype html><html><head><meta charset=\"utf-8\"><title>" + title + "</title><style>" + css + "</style></head><body>" + bodyHtml + "</body></html>");
  w.document.close();
  setTimeout(function () { w.focus(); w.print(); }, 350);
  return true;
}
/* Shared letterhead used by every printed document */
function sellerHeadHtml(docLabel) {
  var S2 = CZ().SELLER;
  return '<div class="hd"><div style="font-size:10px;letter-spacing:.08em">' + S2.jurisdiction + "</div>"
    + '<div style="font-weight:800;font-size:11px;margin:2px 0 4px">' + docLabel + "</div>"
    + "<h1>" + S2.name + "</h1>"
    + '<div style="font-size:10.5px;margin-top:3px">' + S2.office + ", " + S2.addr + "</div>"
    + '<div style="font-size:10.5px">Phone: ' + S2.phone + " &middot; Mob: " + S2.mobile + " &middot; Off. Mob: " + S2.offMobile + "</div>"
    + '<div style="font-size:10.5px">GST NO: ' + S2.gstin + " &middot; E-mail: " + S2.email + "</div></div>";
}

/* ---------- misc helpers ---------- */
function copyText(text, toast, label) {
  const done = () => toast(label || "Copied " + text, "ok");
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => { fallbackCopy(text); done(); });
  } else { fallbackCopy(text); done(); }
}
function fallbackCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select();
  try { document.execCommand("copy"); } catch (e) { }
  document.body.removeChild(ta);
}
function KV({ k, v, style }) {
  const { T } = useApp();
  const long = typeof v === "string" && v.length > 26; // addresses/emails wrap; figures & short values never break
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 14, padding: "7px 0", borderBottom: `1px dashed ${T.color.border}`, ...style }}>
      <span style={{ fontSize: 12, color: T.color.textSoft, flexShrink: 0 }}>{k}</span>
      <span style={{ fontSize: 12.5, fontWeight: T.font.wSemi, color: T.color.text, textAlign: "right", minWidth: 0, whiteSpace: long ? "normal" : "nowrap", overflowWrap: long ? "anywhere" : "normal", fontVariantNumeric: "tabular-nums" }}>{v}</span>
    </div>
  );
}
function TotalsBlock({ t, showSlab, hideTax }) {
  const { T } = useApp(); const Z = CZ();
  return (
    <div>
      <KV k="Subtotal" v={Z.INR(t.subtotal)} />
      {t.discount > 0 && <KV k={`Volume discount (${t.discountPct}%)`} v={<span style={{ color: T.color.success }}>− {Z.INR(t.discount)}</span>} />}
      {t.proformaDiscount > 0 && <KV k={`Proforma advance discount (${t.proformaPct}%)`} v={<span style={{ color: T.color.success }}>− {Z.INR(t.proformaDiscount)}</span>} />}
      <KV k="Taxable value" v={Z.INR(t.taxable)} />
      {!hideTax && <KV k="CGST" v={Z.INR(t.cgst)} />}
      {!hideTax && <KV k="SGST" v={Z.INR(t.sgst)} />}
      <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0 2px" }}>
        <span style={{ fontSize: 13.5, fontWeight: T.font.wBold, color: T.color.text }}>Total</span>
        <span style={{ fontSize: 16, fontWeight: T.font.wBold, color: T.color.text, fontVariantNumeric: "tabular-nums" }}>{Z.INR(t.total)}</span>
      </div>
      {showSlab && t.discount > 0 && (
        <div style={{ marginTop: 8, background: T.color.successBg, color: T.color.success, borderRadius: T.radius.input, padding: "7px 11px", fontSize: 12, fontWeight: T.font.wBold, display: "flex", gap: 6, alignItems: "center" }}>
          <Icon name="BadgePercent" size={14} />You saved {Z.INR(t.discount + (t.proformaDiscount || 0))} with {t.proformaDiscount > 0 ? "volume + proforma pricing" : "volume pricing"}
        </div>
      )}
    </div>
  );
}

/* ---------- viewport ----------
   Inline styles cannot carry media queries, so layout decisions read one shared
   viewport measurement instead. Breakpoints: <720 phone, 720–1023 tablet, 1024+ desktop. */
function useViewport() {
  const get = () => (typeof window === "undefined" ? 1280 : window.innerWidth);
  const getH = () => (typeof window === "undefined" ? 900 : window.innerHeight);
  const [w, setW] = useState(get);
  const [h, setH] = useState(getH);
  useEffect(() => {
    let raf = 0;
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { setW(get()); setH(getH()); }); };
    window.addEventListener("resize", on);
    window.addEventListener("orientationchange", on);
    return () => { window.removeEventListener("resize", on); window.removeEventListener("orientationchange", on); cancelAnimationFrame(raf); };
  }, []);
  // isTouch = phones AND tablets: both are finger-driven, so both get 44px hit areas
  // isShort = small-screen laptops (13" at scaled resolutions): vertical chrome is compacted
  return { w: w, h: h, isPhone: w < 720, isTablet: w >= 720 && w < 1024, isNarrow: w < 1024, isTouch: w < 1024, isWide: w >= 1280, isShort: h < 820, isVeryShort: h < 700 };
}
function useVp() {
  const ctx = useApp();
  const vp = ctx.vp || { w: 1280, h: 900, isPhone: false, isTablet: false, isNarrow: false, isWide: true, isShort: false, isVeryShort: false };
  // isTouch drives hit-area sizing: phones AND tablets (iPad portrait is 768) get 44px minimums
  return vp.isTouch === undefined ? { ...vp, isTouch: vp.isNarrow } : vp;
}
/* Collapses a multi-column grid template to a single column below the desktop breakpoint */
function gridCols(vp, desktop, tablet) { return vp.isPhone ? "1fr" : vp.isTablet ? (tablet || "1fr") : desktop; }

/* ---------- motion & loading primitives ---------- */
function Skeleton({ w = "100%", h = 12, r, style }) {
  const { T } = useApp();
  return <div style={{
    width: w, height: h, borderRadius: r == null ? 6 : r, flexShrink: 0,
    background: `linear-gradient(90deg, ${T.color.skeleton} 25%, ${T.color.skeletonHi} 37%, ${T.color.skeleton} 63%)`,
    backgroundSize: "400% 100%", animation: "czshimmer 1.4s ease-in-out infinite", ...style,
  }} />;
}
/* Card-shaped skeleton so first paint reserves the same box the real card will occupy (no layout jump) */
function SkeletonCard({ lines = 3, h, style }) {
  const { T } = useApp();
  return (
    <div style={{
      background: T.color.bgSurface, border: `1px solid ${T.color.border}`, borderRadius: T.radius.card,
      boxShadow: T.shadow.card, padding: T.space.cardPad, height: h, display: "flex", flexDirection: "column", gap: 9, ...style,
    }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <Skeleton w={34} h={34} r={T.key === "modern" ? 12 : 9} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
          <Skeleton w="55%" h={9} /><Skeleton w="32%" h={14} />
        </div>
      </div>
      {Array.from({ length: Math.max(0, lines - 1) }).map((_, i) => <Skeleton key={i} w={i % 2 ? "72%" : "88%"} h={8} />)}
    </div>
  );
}
function SkeletonGrid({ n = 6, cols = "repeat(auto-fit, minmax(170px, 1fr))", lines = 2 }) {
  const { T } = useApp();
  return (
    <div style={{ display: "grid", gridTemplateColumns: cols, gap: T.space.gap }}>
      {Array.from({ length: n }).map((_, i) => <SkeletonCard key={i} lines={lines} />)}
    </div>
  );
}
/* Fires a short skeleton phase on mount / when `key` changes, so screens fade in instead of snapping */
function useBoot(ms = 550, dep) {
  const [booting, setBooting] = useState(true);
  useEffect(() => {
    setBooting(true);
    const t = setTimeout(() => setBooting(false), ms);
    return () => clearTimeout(t);
  }, [dep]);
  return booting;
}
/* Scroll-reveal: fades + lifts a block the first time it enters the viewport. Parallax = per-index delay. */
function Reveal({ children, delay = 0, y = 14, style, as = "div" }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) { setSeen(true); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } });
    }, { threshold: 0.06, rootMargin: "0px 0px -6% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return React.createElement(as, {
    ref, style: {
      opacity: seen ? 1 : 0, transform: seen ? "none" : `translateY(${y}px) scale(0.995)`,
      transition: `opacity 0.5s cubic-bezier(.22,.7,.3,1) ${delay}ms, transform 0.55s cubic-bezier(.22,.7,.3,1) ${delay}ms`,
      willChange: "opacity, transform", ...style,
    },
  }, children);
}

/* ---------- sidebar welcome / profile block ---------- */
function greeting(d) {
  const h = (d || new Date()).getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 21 ? "Good evening" : "Working late";
}
function SidebarProfile({ name, roleLabel, sub, onSignOut, compact }) {
  const { T } = useApp();
  const first = String(name || "").split(" ")[0];
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  return (
    <div style={{
      margin: "0 10px 8px", padding: compact ? "9px 10px" : "11px 12px", borderRadius: T.radius.card,
      background: T.color.bgSubtle, border: `1px solid ${T.color.border}`, display: "flex", gap: 10, alignItems: "center",
    }}>
      <Ava name={name} size={compact ? 30 : 34} />
      <div style={{ flex: 1, minWidth: 0 }}>
        {!compact && (
          <div style={{ fontSize: 10.5, color: T.color.textSoft, fontWeight: T.font.wMed, display: "flex", alignItems: "center", gap: 4 }}>
            {greeting()}<Icon name="Hand" size={11} color={T.color.pending} />
          </div>
        )}
        <div style={{ fontSize: 13, fontWeight: T.font.wBold, color: T.color.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{first}</div>
        {(roleLabel || sub) && <div style={{ fontSize: 10, color: T.color.primary, fontWeight: T.font.wBold, marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{roleLabel || sub}</div>}
        <div style={{ fontSize: 9.5, color: T.color.textFaint, marginTop: 3, display: compact ? "none" : "flex", gap: 4, alignItems: "center", whiteSpace: "nowrap" }}>
          <Icon name="Clock" size={10} />
          {now.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · {now.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
        </div>
      </div>
      {onSignOut && <IconBtn name="LogOut" title="Sign out" onClick={onSignOut} />}
    </div>
  );
}

/* ---------- payment reminder pill ---------- */
function ReminderPill({ rem, size = "md" }) {
  const { T } = useApp();
  if (!rem) return null;
  const map = {
    overdue: [T.color.error, T.color.errorBg, "AlertTriangle"],
    urgent: [T.color.error, T.color.errorBg, "AlarmClock"],
    soon: [T.color.pending, T.color.pendingBg, "Clock4"],
    ok: [T.color.info, T.color.infoBg, "CalendarClock"],
  }[rem.tone];
  const sm = size === "sm";
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5, background: map[1], color: map[0], borderRadius: T.radius.chip,
      padding: sm ? "2px 8px" : "3px 10px", fontSize: sm ? 10.5 : 11.5, fontWeight: T.font.wBold, whiteSpace: "nowrap",
    }}>
      <Icon name={map[2]} size={sm ? 11 : 12} sw={2.4} />{rem.text}
    </span>
  );
}

/* ---------- quantity entry: Meter, or Tan × Cut piece ----------
   Aug 29 decision: adding a product opens a DETAIL SCREEN (not a pop-up) that computes
   total metres from tan and cut-piece counts. MOQ was removed from the product master,
   so nothing here blocks on a minimum. Rendered inline as a screen, or as a sheet when embedded. */
function QtyPanel({ product, initial, onCancel, onConfirm, ctaLabel = "Add to cart", extras }) {
  const { T } = useApp();
  const Z = CZ();
  const [mode, setMode] = useState(initial && initial.tan ? "tan" : "meter");
  const [meter, setMeter] = useState(initial && initial.qty ? String(initial.qty) : "500");
  const [tan, setTan] = useState(initial && initial.tan ? String(initial.tan) : "4");
  // Sep 16: no default — the cut piece counts only when the party types one in
  const [cutPiece, setCutPiece] = useState(initial && initial.cutPiece ? String(initial.cutPiece) : "");
  // Optional cut specification beneath the quantity field (non-compulsory; blank = mill default)
  const [cutLen, setCutLen] = useState(initial && initial.cutLen ? String(initial.cutLen) : "");
  const derived = Z.metresFor(tan, cutPiece);
  const qty = mode === "meter" ? Number(meter) || 0 : derived;
  const err = mode === "meter"
    ? (!Number(meter) ? "Enter the quantity in metres" : "")
    : (!Number(tan) || !Number(cutPiece) ? "Enter both tan and cut piece" : "");
  const unit = product.units === "Kgs" ? "kg" : "m";
  /* Sep 16: the cut is considered only when a value is actually entered — an untouched field
     means no cut instruction at all, not a silent 30 m. */
  const cutGiven = Number(cutLen) > 0;
  const cutUsed = Number(cutLen) || 0;
  const wholePieces = Math.floor((Number(meter) || 0) / cutUsed);
  const remainder = Math.round(((Number(meter) || 0) - wholePieces * cutUsed) * 100) / 100;
  // Visual instruction box for the mill (Sep 12) — shows the cut the floor should follow
  const millBox = (
    <div style={{
      background: T.color.bgSubtle || T.color.primarySoft, border: `1px dashed ${T.color.primarySoftBorder}`,
      borderRadius: T.radius.input, padding: "10px 13px", display: "flex", gap: 10, alignItems: "flex-start",
    }}>
      <Icon name="Scissors" size={14} color={T.color.primary} style={{ marginTop: 2, flexShrink: 0 }} />
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 11.5, fontWeight: T.font.wBold, color: T.color.text }}>Instruction to the mill</div>
        <div style={{ fontSize: 11.5, color: T.color.textMid, lineHeight: 1.55, marginTop: 2 }}>
          Cut every piece to <b>{mode === "tan" ? (Number(cutPiece) || 0) : cutUsed} {unit}</b>. Example — <span style={{ fontFamily: "ui-monospace, monospace" }}>{mode === "meter" ? (Number(meter) || 0) : derived} {unit}</span>
          {mode === "meter"
            ? <React.Fragment> becomes <b>{wholePieces} × {cutUsed} {unit}</b>{remainder > 0 ? <React.Fragment> + one short piece of <b>{remainder} {unit}</b></React.Fragment> : null}.</React.Fragment>
            : <React.Fragment> is <b>{tan || 0} × {cutPiece || 0} {unit}</b>.</React.Fragment>}
        </div>
      </div>
    </div>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
      <Seg tabs={[{ key: "meter", label: "Total " + (unit === "kg" ? "weight" : "metres") }, { key: "tan", label: "Tan × cut piece" }]} val={mode} onChange={setMode} />
      {mode === "meter" ? (
        <Field label={"Quantity (" + unit + ")"} required error={err} hint={"Sold in " + product.units.toLowerCase()}>
          <Input type="number" value={meter} onChange={setMeter} error={err} placeholder="e.g. 500" />
        </Field>
      ) : null}
      {mode === "meter" ? (
        <React.Fragment>
          <Field label={"Cut (" + unit + ")"} hint="Optional — leave blank and the mill cuts as it sees fit">
            <Input type="number" value={cutLen} onChange={setCutLen} placeholder={"e.g. " + Z.DEFAULT_CUT_LENGTH} />
          </Field>
          {cutGiven ? millBox : (
            <div style={{ fontSize: 11.5, color: T.color.textFaint, lineHeight: 1.5 }}>No cut specified — the order carries no cut instruction to the mill.</div>
          )}
        </React.Fragment>
      ) : (
        <React.Fragment>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 11 }}>
            <Field label="Tan" required hint="Number of tans"><Input type="number" value={tan} onChange={setTan} placeholder="e.g. 4" /></Field>
            <Field label={"Cut piece (" + unit + ")"} required hint="Length per tan"><Input type="number" value={cutPiece} onChange={setCutPiece} placeholder={"e.g. " + Z.DEFAULT_CUT_LENGTH} /></Field>
          </div>
          <div style={{
            background: T.color.primarySoft, border: `1px solid ${T.color.primarySoftBorder}`, borderRadius: T.radius.input,
            padding: "11px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10,
          }}>
            <span style={{ fontSize: 12, color: T.color.textMid }}>Total <span style={{ fontFamily: "ui-monospace, monospace" }}>({tan || 0} tan × {cutPiece || 0} {unit})</span></span>
            <span style={{ fontSize: 19, fontWeight: T.font.wBold, color: T.color.primary, fontVariantNumeric: "tabular-nums" }}>{derived} {unit}</span>
          </div>
          {millBox}
          {err && <div style={{ fontSize: 11.5, color: T.color.error, display: "flex", gap: 5, alignItems: "center" }}><Icon name="AlertTriangle" size={12} />{err}</div>}
        </React.Fragment>
      )}
      {extras}
      <div style={{ display: "flex", justifyContent: "space-between", borderTop: `1px solid ${T.color.border}`, paddingTop: 11 }}>
        <span style={{ fontSize: 12.5, color: T.color.textMid }}>Line value (before GST)</span>
        <span style={{ fontSize: 16, fontWeight: T.font.wBold, fontVariantNumeric: "tabular-nums" }}>{Z.INR(qty * product.price)}</span>
      </div>
      <div style={{ display: "flex", gap: 9 }}>
        {onCancel && <Btn variant="ghost" onClick={onCancel} full>Cancel</Btn>}
        <Btn icon="ShoppingCart" full disabled={!!err} onClick={() => onConfirm({ qty, tan: mode === "tan" ? Number(tan) : null, cutPiece: mode === "tan" ? Number(cutPiece) : null, cutLen: mode === "meter" && Number(cutLen) ? Number(cutLen) : null, mode })}>{ctaLabel}</Btn>
      </div>
    </div>
  );
}
/* Sheet wrapper — used where an existing cart line's quantity is edited in place */
function QtyDialog({ product, initial, onClose, onConfirm, ctaLabel = "Add to cart", title }) {
  const { T } = useApp();
  const Z = CZ();
  return (
    <Modal title={title || "Order quantity"} icon="Ruler" w={430} pos="bottom" onClose={onClose}>
      <div style={{ fontSize: 12.5, color: T.color.textMid, lineHeight: 1.5, marginBottom: 12 }}>
        {product.name} · <b>{Z.INR(product.price)}</b>/{product.units === "Kgs" ? "kg" : "m"} · {product.shortNo}
      </div>
      <QtyPanel product={product} initial={initial} onCancel={onClose} onConfirm={onConfirm} ctaLabel={ctaLabel} />
    </Modal>
  );
}

/* ---------- login shell (shared by all three portals) ---------- */
function LoginShell({ portal, sub, userLabel, defUser, defPass, onLogin, helper, mobile, extra }) {
  const { T } = useApp();
  const [u, setU] = useState(defUser);
  const [p, setP] = useState(defPass);
  useEffect(() => { setU(defUser); }, [defUser]);
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "safe center", justifyContent: "safe center", padding: 24, background: T.color.bgApp, minHeight: 0, overflowY: "auto" }}>
      <div style={{ width: "100%", maxWidth: 370 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, marginBottom: 22 }}>
          <CentuaryLogo size={64} wordmark="inside" />
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: T.type.h1.s, fontWeight: T.type.h1.w, color: T.color.text }}>{portal}</div>
            <div style={{ fontSize: 12.5, color: T.color.textSoft, marginTop: 3 }}>{sub}</div>
            <div style={{ fontSize: 11.5, color: T.color.primary, fontWeight: T.font.wSemi, marginTop: 7, display: "inline-flex", gap: 6, alignItems: "center" }}>
              <Icon name="CalendarDays" size={13} />{CZ().todayLine()}
            </div>
          </div>
        </div>
        <Card pad={T.space.cardPad + 6}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <Field label={userLabel}><Input value={u} onChange={setU} /></Field>
            <Field label="Password"><Input type="password" value={p} onChange={setP} /></Field>
            {extra}
            <Btn size="lg" full onClick={() => onLogin(u, p)} iconRight="ArrowRight">Sign in</Btn>
            {helper && (
              <div style={{ background: T.color.bgSubtle, border: `1px solid ${T.color.border}`, borderRadius: T.radius.input, padding: "9px 12px", fontSize: 11.5, color: T.color.textMid, lineHeight: 1.5, display: "flex", gap: 8 }}>
                <Icon name="Info" size={14} color={T.color.info} style={{ marginTop: 1 }} />{helper}
              </div>
            )}
          </div>
        </Card>
        <Woven style={{ margin: "18px 30px 0" }} />
        <div style={{ textAlign: "center", fontSize: 10.5, color: T.color.textFaint, marginTop: 14, lineHeight: 1.6 }}>
          {CZ().SELLER.name}<br />{CZ().SELLER.addr}<br />GST NO: {CZ().SELLER.gstin}
        </div>
      </div>
    </div>
  );
}

window.CS = {
  AppCtx, OvCtx, useApp, useOv, Icon, CentuaryLogo, Woven, Btn, IconBtn, Chip, Badge, Card, KPI,
  SectionTitle, ListRow, Ava, Field, Input, TextArea, Select, SearchSelect, MultiSelect, DateRange, FilterBar, SearchBar, Toggle, Checkbox, Stepper, Seg,
  Modal, Drawer, useOverlays, EmptyState, Tbl, TrendLine, BarsC, DonutC, Spark, Timeline, ProdImg,
  PhoneFrame, MobileHeader, TabBar, copyText, KV, TotalsBlock, LoginShell, lakh,
  Skeleton, SkeletonCard, SkeletonGrid, useBoot, Reveal, SidebarProfile, greeting, ReminderPill, QtyDialog, QtyPanel, AlertBell, WidthFilter,
  printDoc, printPad, padHeadHtml, padDots, sellerHeadHtml, SampleChip, useViewport, useVp, gridCols,
};
function SharedReady() { return null; }
module.exports = { SharedReady };

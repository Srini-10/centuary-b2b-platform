# Design system spec (from the prototype)

Sources: `design/prototype/tokens-and-data.js` (tokens, L1-152 themes; L153-200 status metas), `src/shared.jsx`
(components), `src/design.jsx` (the Design System page), `src/app.jsx` (theme selection, splash). The machine-readable
source for both apps is `packages/design-tokens/tokens.json`; this file explains it.

## 1. Tokens

### Palettes
- RED: 50 `#FEF1F1` · 100 `#FDE2E3` · 200 `#FAC5C7` · 300 `#F59A9E` · 400 `#EE5F66` · 500 `#E4232B` · 600 `#C61B22` ·
  700 `#A3161C` · 800 `#7E1216` · 900 `#5A0D10`.
- NEUT (warm): 0 `#FFFFFF` · 25 `#FCFBFA` · 50 `#F7F5F3` · 100 `#F0EDEA` · 200 `#E4E0DB` · 300 `#CFC9C2` · 400 `#A9A29A` ·
  500 `#7F7970` · 600 `#5D5850` · 700 `#443F3A` · 800 `#2D2A26` · 900 `#1B1917`.
- DNEUT (dark): app `#121110` · surface `#1C1A19` · subtle `#232120` · inset `#2B2827` · border `#332F2E` · borderStrong
  `#443F3D`.
- SEM / DSEM (fg / bg): success, pending, info, error, teal, indigo, violet, cyan, orange, slate, gray — see
  `tokens.json`.

### Themes
`THEME_PROFESSIONAL` and `THEME_MODERN` share the shape `{key, name, dark, font, type, color, radius, shadow, space,
misc}`; `makeDark(base)` keeps font/type/misc/radius/space and replaces colours and shadows.

| | Professional | Modern |
|---|---|---|
| Header | flat white, bottom border | solid RED 700, white text, red glow |
| Radius card/button/input/modal/image | 10 / 8 / 8 / 12 / 8 | 14 / 10 / 12 / 16 / 12 |
| Space pagePad/cardPad/gap/controlH/controlPadX | 24 / 16 / 12 / 36 / 14 | 18 / 14 / 12 / 40 / 16 |
| Weights body/med/semi/bold | 400/500/600/700 | 450/550/650/750 |
| Type scale (size/weight/lh) | display 30/700/1.15, h1 22/700/1.25, h2 18/650/1.3, h3 15.5/650/1.35, h4 13.5/600/1.4, body 13.5/400/1.55, caption 11.5/550/1.4, kpi 26/700/1.1 | display 32/800/1.12, h1 23/750/1.22, h2 19/700/1.28, h3 16/700/1.32, h4 14/650/1.38, body 13.5/450/1.55, caption 11.5/600/1.4, kpi 30/800/1.05 |
| misc | headerStyle flat, motif woven, banner false, timelineNode outline, searchStyle quiet | headerStyle solid, motif none, banner true, timelineNode filled, searchStyle prominent |

Dark mode: primary becomes RED 500 (hover 600, pressed 700); surfaces DNEUT; header RED 600 on Modern or the dark
surface on Professional; tab-active and chart line stay RED 700 (client question Q6); KPI icon tile stays RED 100;
status chips switch to the dark palettes. The prototype's light-only colours get dark variants (D23), kept in the
`overrides` block of `tokens.json` so the parity check still covers every other value:
- `brandText` / `brandTextHover` for red text on surfaces: RED 700 / 800 in light, RED 400 / 300 in dark.
- Sample and pricelist chips use the dark palettes like every other chip.
- Avatar tones follow the mode's palette; the scrollbar thumb uses `borderStrong`.
- The Modern ADD button uses the surface colour instead of white.

### Shadows (light, per theme; dark in tokens.json)
card `0 1px 2px rgba(27,25,23,.05)` (Modern none) · cardHover `0 4px 12px rgba(27,25,23,.08)` · modal `0 20px 50px
rgba(27,25,23,.22)` · header none (Modern `0 2px 10px rgba(228,35,43,.22)`) · pop `0 8px 24px rgba(27,25,23,.12)` ·
search none (Modern `0 1px 4px rgba(20,18,16,.10)`) · cartBar `0 8px 24px rgba(27,25,23,.18)` (Modern `0 8px 22px
rgba(228,35,43,.35)`). Focus ring everywhere: `0 0 0 3px primaryTint` (`errorBg` on error).

Flutter note: CSS blur `b` maps to `blurRadius = (b/2 − .5)/.57735`; the token build does the conversion.

### Motion
Keyframes czspin, czshimmer (skeleton 1.4 s), czpop, czfade, czpulse, czslide; reduced motion shortens everything to
0.001 s. Hover/focus transitions .15 s; admin nav drawer .22 s `cubic-bezier(.3,.7,.3,1)`; `Reveal` opacity .5 s /
transform .55 s `cubic-bezier(.22,.7,.3,1)`; toasts 2.8 s without animation; modals and drawers appear instantly.
Splash: 108 px pulse ring (`czpulse 2.1s`), 74 px logo tile (`czpop .75s cubic-bezier(.16,1,.3,1)`), title/sub
(`czfade .7s .28s`), 132×3 progress bar (`czslide 1.15s`).

### Breakpoints and touch
isPhone < 720, isTablet 720–1023, isNarrow/isTouch < 1024, isWide ≥ 1280, isShort h < 820, isVeryShort h < 700.
Touch targets 44 px (`TOUCH_H`). Web implements these as CSS media queries; Flutter uses the touch metrics throughout.

### Text metrics
Both apps render Inter with line-height `normal` unless a style sets one. Chrome rounds Inter's ascent (1984/2048) and
descent (494/2048) to whole pixels, so a 12 px line is 15 px and a 16 px line 20 px. `czNormalHeight` reproduces that
in Flutter, and `czTextStyle` always sets height and letter-spacing, so Material's `bodyMedium` (1.43, 0.25) never
leaks in. Spec pills and codes use Menlo, which is what the prototype's `ui-monospace` renders as, with the same
rounding.

### Global CSS
Body background `#F7F5F3`; links `#A3161C` (hover `#7E1216` + underline); 10 px scrollbar (thumb `#CFC9C2`).

## 2. Component catalogue
React names in `@cz/ui`, Flutter names in `cz_ui`. Metrics are the prototype's (S = shared.jsx line).

| Prototype | @cz/ui | cz_ui | Key metrics |
|---|---|---|---|
| Icon (S:12) | `Icon` | `CzIcon` | Lucide, 24 viewBox, size 18, stroke 2; `tone` (faint/soft/mid/primary/info) instead of raw colours in screens |
| CentuaryLogo (S:35) | `Logo` | `CzLogo` | tile radius max(8, .22·size); wordmark "CENTUARY" .42·size + "B2B ORDERING" .24·size |
| Woven (S:60) | `WovenMotif` | `CzWovenMotif` | 5 px stripe, opacity .55, Professional only |
| Btn (S:71) | `Button` | `CzButton` | variants primary/secondary/outline/ghost/destructive/dangerGhost; sizes sm 28 / md controlH / lg 46; touch ≥ 44 |
| IconBtn (S:110) | `IconButton` | `CzIconButton` | 30×30 (touch 44), radius button−2 |
| Chip (S:129) | `StatusChip` | `CzStatusChip` | md `3px 10px` 11.5 px icon 12; sm `2px 8px` 10.5 px |
| Badge (S:144) | `Badge` | `CzBadge` | tones brand/solid/ok/warn/info/err/mute, `2px 9px` 10.5 px bold; optional leading icon (the Lock "View only"); `large` `5px 11px` 11.5 px for the accepted payment methods |
| SampleChip (S:752) | `StatusChip kind="sample"/"pricelist"` | `CzStatusChip` | as Chip |
| ReminderPill (S:1361) | `ReminderPill` | `CzReminderPill` | overdue/urgent/soon/ok |
| Card (S:157) | `Card` | `CzCard` | radius card, padding cardPad, shadow card |
| KPI (S:169) | `KpiCard` | `CzKpiCard` | 36 px icon tile; value auto-fit to ~98 px (0.55 × size per char) |
| SectionTitle (S:209) | `SectionTitle` | `CzSectionTitle` | h3, margin `2px 0 10px` |
| ListRow (S:218) | `ListRow` | `CzListRow` | 34 px tile, padding `11px 4px`, title 13 / sub 11.5; optional `chevron`; every row keeps its rule, the last one too, unless `divider` is off where the prototype drops it (the agent closing the order's Customer & agent card, the account menu's last row) |
| Ava (S:240) | `Avatar` | `CzAvatar` | initials, 6 tone pairs by name hash |
| Field (S:252) | `Field` | `CzField` | label 12 semi, hint 11, error 11.5 + AlertTriangle |
| Input (S:286) | `TextInput` | `CzTextInput` | height controlH (touch 44), password reveal |
| TextArea (S:313) | `TextArea` | `CzTextArea` | padding `9px 12px`, lh 1.5 |
| Select (S:319) | `Select` | `CzSelect` | chevron rotates on focus; the app picks from a sheet |
| SearchSelect (S:336) | `SearchSelect` | — (admin only) | panel max-height 220, shadow pop |
| MultiSelect (S:395) | `MultiSelect` | `CzMultiSelect` | "N selected" + count bubble; search above 6 options; Select all / Clear all; a sheet in the app |
| DateRange (S:465) | `DateRange` | `CzDateRange`, `CzDateInput` | presets Last 7d/30d/90d/1y in IST; summary "27 Sept 26"; dd/mm/yyyy inputs in the app; `compact` is 190 wide |
| FilterBar (S:530) | `FilterBar` | — (admin only) | "{n} filter(s) on" + Reset |
| SearchBar (S:548) | `SearchBar` | `CzSearchBar` | prominent (Modern) 42 px radius 12 + shadow; fixed `width` in toolbars, full width on phones |
| Toggle (S:567) | `Toggle` | `CzToggle` | 40×23 (touch 48×28); `caption` beside it on the control-height row ("Visible to agents & customers") |
| Checkbox (S:581) | `Checkbox` | `CzCheckbox` | 17 (touch 22), radius 5 |
| Stepper (S:595) | `Stepper` | `CzStepper` | step 50, buttons 26 (touch 34); compact ADD |
| Seg (S:623) | `SegmentedControl` | `CzSegmentedControl` | track radius button+2, item `6px 13px`; `scroll` keeps each tab's width and scrolls inside a full-width track (the agent's five account tabs) |
| Modal (S:645) | `Modal` | `CzSheet`, `showCzSheet` | scrim `rgba(27,25,23,.45)`; bottom sheet on phone and in the app, over the tab bar; header `14px cardPad` around the 44 px close; `actions` sit right, 9 apart |
| Drawer (S:670) | `Drawer` | — (admin only) | scrim `.35`, width 470 |
| useOverlays/OvHost (S:692) | `OverlayProvider`, `useToast`, `useConfirm` | `CzToaster`, `showCzToast`, `showCzConfirm` | toasts 2.8 s (Professional dark pill, Modern card); confirm centred, width 400 |
| EmptyState (S:769) | `EmptyState` | `CzEmptyState` | 52 px tile, title 14 bold |
| Tbl/TblRow (S:784) | `DataTable` | — (admin only) | th 11 px bold; phone renders cards |
| TrendLine/BarsC/DonutC/Spark (S:857-927) | `TrendChart`, `BarChart`, `DonutChart`, `Sparkline` | `CzTrendChart` (the app's only chart) | chart tokens; Recharts' nice ticks and lakh axis |
| Timeline (S:930) | `Timeline` | `CzTimeline` | nodes 22 (current 26), outline vs filled |
| ProdImg (S:976) | `ProductImage` | `CzProductImage` | striped placeholder when no photo; a photo covers the box (`width` for list thumbnails) |
| PhoneFrame (S:990) | — (demo only) | — | not shipped |
| MobileHeader (S:1009) | — | `CzMobileHeader` | see mobile.md |
| TabBar (S:1030) | — | `CzTabBar` | see mobile.md |
| AlertBell (S:1059) | — | `CzAlertBell` | badge 15 px |
| WidthFilter and chip rows (S:1079) | `FilterChips` | `CzFilterChips` | variants width / status / category / option; pills `5px 12px` 11.5 px; `scroll` keeps one line |
| KV (S:1197) | `KeyValueRow` | `CzKeyValueRow` | dashed bottom border (`divider`), which takes its own pixel below the row as a CSS border does |
| TotalsBlock (S:1207) | `TotalsBlock` | `CzTotalsBlock` | savings strip for volume and/or proforma discounts (D17) |
| Skeleton* (S:1259-1292) | `Skeleton`, `SkeletonCard`, `SkeletonGrid` | `CzSkeleton`, `CzSkeletonCard` | shimmer 1.4 s |
| Reveal/useBoot (S:1294-1324) | `Reveal` | — (admin only) | .5 s / .55 s |
| SidebarProfile (S:1331) | `AdminShell` part | — | |
| QtyPanel/QtyDialog (S:1385-1483) | `QtyPanel`, `QtyDialog` | `CzQtyPanel`, `showCzQtySheet` | metres or Tan × Cut piece; unit-aware error; see mobile.md |
| Promo banner (customer.jsx) | `PromoBanner` | `CzPromoBanner` | Modern only; `compact` for the Design System |
| Notice boxes (A:856, S:1512, agent.jsx:668) | `Callout` | `CzCallout` | subtle panel + tinted icon + 11.5 px copy; compact is the agent's customer-list note |
| CredsModal (A:656) | `CredentialsDialog` | — | login ID and temporary password with Copy, shown once; `secret` shows one labelled value instead, such as the connector key |
| Category card (A:485) | `CategoryCard` | — | 38 px Tags tile, name, description, product count |
| AgentDetail header (A:699) | `ProfileHeader` | — | 52 px avatar, h2 name, two identity lines, status |
| Top products lists (A:932, agent.jsx:763) | `RankedList` | `CzRankedList` | numbered top-N card with an empty line |
| Account identity rows (C:784, 800; agent.jsx:680) | — | `CzPersonRow` | avatar, bold name, soft line, optional trailing button |
| Card of list rows (agent.jsx:773) | — | `CzListCard` | pad-6 card with a flush section title |
| LoginShell (S:1486) | `LoginShell` | `CzLoginShell` | max-width 370, logo 64 |
| Splash (app.jsx:403) | `Splash` | `CzSplash` | see Motion |
| — (added) | `Stack` | `CzStack`, `CzPage` | token gap scale (0–42); `CzPage` scrolls with padding pagePad − 6, the prototype's page body |
| — (added) | `Inline` | `CzInline` | wrapping row with token gaps and alignment |
| — (added) | `Text` | `CzText` | the prototype's small copy on the type scale: size, tone, weight, mono / tabular; `wrap` lets long copy wrap inside a table cell |
| — (added) | `Figure` | — | tabular money and counts; `hero` is the big outstanding total (KPI size + 4); pending and success tones mark packed metres short of or meeting the order |
| flex: 1 spacers | `Spacer` | — | pushes toolbar actions to the far end |
| 1.6fr/1fr and 1.7fr/1fr grids | `Split` | — | two columns in a ratio on desktop, stacked below 1024 px; `align="start"` for the grids the prototype top-aligns (order detail, offers, Tally) |
| — (added) | `ScrollArea` | — | a list with a max height (the agent's customers card) |
| Modal form grids | `FormGrid`, `FormSection`; Field `wide` | — | two columns (one on phones), wide fields span both; the bordered "Variants" section |
| VariantEditor (A:395) | `OptionListEditor` | — | chips with X, "Add option" input and Add; repeats are refused |
| Category mapping list (A:530) | `CheckList` | — | bordered 200 px scrolling checkboxes |
| Table cells | `TableTitle`, `RowActions` | — | avatar + name + small line; end-of-row icon buttons that don't trigger the row |
| — (added) | `FileButton` | — | a button that opens the file picker (product photo upload) |
| — (added) | `Grid` | `CzGrid` | auto-fit columns (min width), one column on phones |
| — (added) | `AuthShell` | `CzAuthShell` | LoginShell's frame, reused by Change password |
| — (added) | `ThemeSwitcher` | `CzThemeSwitcher` | "APPEARANCE" + theme and colour-mode segments; replaces the DEMO bar toggles |
| — (added) | — | `CzScreen` | MobileHeader + scrolling page, the shape of every mobile screen; `toolbar` pins tabs and search under the header, `onRefresh` adds pull-to-refresh |
| IconBtn in MobileHeader `right` | — | `CzHeaderButton` | 44 px target, icon 16 in `headerText` (the prototype's `color: inherit`) |
| TagBadge (A:1576) | `TagBadge` | — (office only) | Tag icon; `/urgent\|hold/i` in the err tone, others in the KPI icon-tile pair; `small` in table rows |
| Tag presets and custom tag (A:1602) | `ToggleChips`, `AddInput` | — | pills that switch on and off, ticked when on; a text box with Add (Enter adds too) |
| ReasonModal (A:1657) | `ReasonDialog` | — | required reason ("A reason is required") the party will read; `placeholder` and `requiredMessage` for the LR number |
| Reason boxes (A:1230-1574, C:523) | `ReasonBox` | `CzReasonBox` | "Rejected by Centuary:" / "On hold:" in the state's own colours |
| Order line items (A:1230-1574, C:503, agent.jsx:488) | `OrderLines` | `CzOrderItem` | rejected lines struck through with their reason; the office card keeps its totals in a shaded footer |
| Edit-lines and partial-approval boxes (A:1549, A:1688) | `Panel` | — | a bordered box per order line; `roomy` for the approve / reject decision; `shaded` holds quoted remarks |
| Mill instruction (A:1189) | `InstructionStrip` | — | dashed brand strip, the instruction on the left and its action on the right |
| QUALITIES row (A:1170) | `QualityGrid` | — | fabric · colour · cut · cut piece at 1.6fr / 1fr / 74 px / 88 px, stacked on phones |
| Group labels ("DOCUMENTS & EDITS", A:1434) | `Overline` | — | 10.5 px bold spaced capitals |
| Order number above its detail (A:1389) | `Heading` | — | h2 on the type scale |
| — (added) | `RuledSection` | `CzRule`, `CzDashedRule` | a block under a hairline, `stacked` inside a Stack's gap (the reminders preview), `flush` for stacked form sections, `dashed` for a card's closing tally ("Ordered … · Packed"); solid and dashed rules in the app |
| ProdCard (C:128) | — | `CzProductCard` | photo with Modern's volume ribbon, width and unit badges, two-line name, a price that wraps as CSS min-content does, ADD or stepper slot |
| Agent catalogue row (AgProducts, agent.jsx:150) | — | `CzProductRow` | thumbnail, name, short number, width badges, price per unit, ADD or "in cart" |
| ProdCard ADD (C:128) | — | `CzAddButton` | soft brand button on Professional, solid red on Modern; min width 64 |
| Variant pills (C:251, agent.jsx:224) | — | `CzOptionGroup` | labelled pill rows: Colour, Size / width, GSM |
| Cart line (CuCart C:314, AgCart agent.jsx:286) | — | `CzCartLine` | thumbnail, name and remove, variant and cut line, stepper, line value |
| Order rows (C:464, agent.jsx:446) | — | `CzOrderRow` | icon tile, number and detail line, the value over its status chip; `large` on the Orders tab |
| Delivery details (C:395, agent.jsx:397) | — | `CzDeliveryOptions` | ready delivery by default; the checkbox adds the dispatch date and the price-lock note |
| CuPlaced, Request sent (C:445, agent.jsx:302) | — | `CzSuccessState` | centred icon, title, note capped at 260 px, actions |
| FloatingCartBar (C:87) | — | `CzFloatingCartBar` | Modern only, above the tab bar while the cart has items |
| "View cart" (agent.jsx:204) | — | `CzFloatingButton` | large primary button over the list with the cart-bar shadow |
| Top customers (agent.jsx:127) | — | `CzTopList` | ranked rows with a detail line and an amount |
| Pending collections (agent.jsx:109) | — | `CzCollectionsCard` | amount to collect, top debtors, billed / received working |
| Catalogue filters (C:218, agent.jsx:150) | — | `CzCatalogToolbar`, `CzHeaderBand` | search and widths on a band in Modern's header colour, then the category chips |
| Cart nudge, offer and lock lines (CuCart, C:314) | — | `CzNotice` | a tinted strip in the state's colour; `small` for lock and late-payer notes |
| "No payment is collected in the app" (C:424) | — | `CzIconNote` | a leading icon, no panel |
| "All products ›" (C:195) | — | `CzLinkButton` | quiet link beside a section title; brand red on Modern |
| — (added) | — | `CzCarousel`, `CzGridRows` | the home's latest products and the catalogue grid, each row as tall as its tallest card |
| — (added) | — | `CzInsets`, `CzMeasure` | theme-spaced page paddings; a reading-width cap for centred notes |
| PackingSlipEditor paper (A:2056) | `PackingSlipPaper` | — | the mill's slip: header cells, four qualities a page up to twenty, twenty piece slots with sort pickers, grey cells that calculate themselves; `readOnly` without the dispatch right |
| Slip facts (A:2228) | `FactStrip` | — | order · party · ordered · cut length with a small note |
| InvoiceDrawer paper (A:2688) | `InvoicePad` | — | the yellow pad: INVOICE / COPY INVOICE tab, transport, booked-to and LR saved on blur, lines, figures and the "As ordered (variance)" row |
| Payments queue (A:2924) | `QueueCard`, `QueueRow` | — | a titled card with its note; rows of number, party, badge, working and actions; `settled` for verified and closed |
| Remarks cell (A:2459, A:2553) | `NoteButton` | — | the note's first words, opening the full remarks; "—" when none |
| Reminder switch (A:3334) | `TogglePanel` | — | bordered row with title, sub-line and toggle |
| Tally sync bar (A:3235) | `SyncProgress` | — | spinning RefreshCw 14 in primary beside the step (12 px, mid), over an 8 px inset track filled to the percentage |
| Tally log cards (A:3250, A:3258) | `TableCard` | — | an unpadded card: title at cardPad / 6 px above a flush table, with an optional Info note (11.5 px, soft) |
| Print window (S.printDoc) | `DocumentFrame` | — | the document page in a frame; `autoPrint` opens the print dialog once it loads |
| Invoice sheet seller box (agent.jsx:709, C:611) | — | `CzSellerBox` | mill name, address and GSTIN on the subtle panel; `compact` for the customer's sheet |
| Outstanding amount (C:643) | — | `CzBalanceCard` | brand tint (subtle on Modern), the amount four points above the KPI numeral in brand red |

Flutter draws Lucide from fonts, which exist at strokes 2, 2.5 and 3, so `CzIcon` maps the prototype's 2.2–2.6 to 2.5
and 3–3.2 to 3 (`CzStroke.bold` / `CzStroke.heavy`). Inter is the prototype's own cut: `opsz` pinned at 14 and the
latin + latin-ext subsets, with weight on the variable `wght` axis.

Patterns are extracted when their first screen is built. Done: PromoBanner, QtyPanel, Callout, CredentialsDialog,
CategoryCard, ProfileHeader, RankedList and (Flutter) CzListCard; in Phase 3 ReasonDialog, ReasonBox, OrderLines,
InstructionStrip (the MillInstructionBox), QualityGrid and, in Flutter, ProductCard, ProductRow (ProductListItem),
OptionGroup (VariantOptionPicker), CartLine (CartLineCard), OrderRow, OrderItem, DeliveryOptions (DeliveryDetailsForm),
SuccessState and FloatingCartBar. CustomerPickerCard and PaymentModeSelector turned out to be plain compositions (a
card with a Select or a SegmentedControl) and need no pattern. Phase 4 added PackingSlipPaper (with its paper cells and
inputs), InvoicePad (the YellowPad), FactStrip, QueueCard and QueueRow and, in Flutter, SellerBox and BalanceCard;
InvoiceRow is a ListRow with its amount and chip. Phase 5 added SyncProgress and TableCard.

## 3. Status chips

| Kind | State | Icon | Tone |
|---|---|---|---|
| order | Pending Approval | Clock4 | pending |
| order | Approved | CheckCircle2 | success |
| order | Packed | Package | teal |
| order | Proforma Invoice | FileText | cyan |
| order | Payment Confirmed | BadgeCheck | teal |
| order | Invoice Generated | Receipt | cyan |
| order | Dispatched | Truck | indigo |
| order | Closed | Archive | slate |
| order | Rejected | XCircle | error |
| order | On Hold | PauseCircle | orange |
| order | Cancelled | Ban | gray |
| pay | Pending Payment | Hourglass | pending |
| pay | Partially Paid | IndianRupee | info |
| pay | Fully Paid | Banknote | success |
| pay | Verified | ShieldCheck | teal |
| pay | Closed | Archive | slate |
| sample | Requested / Approved / Dispatched / Closed / Rejected | FlaskConical / CheckCircle2 / Truck / Archive / XCircle | pending / success / indigo / slate / error |
| pricelist | Requested / Sent / Closed / Rejected | FileSpreadsheet / Send / Archive / XCircle | pending / indigo / slate / error |
| reminder | overdue / urgent / soon / ok | AlertTriangle / AlarmClock / Clock4 / CalendarClock | error / error / pending / info |

## 4. Formatting (packages/domain `format.ts`, cz_ui `format/`)
- `INR(n)`: whole rupees, en-IN grouping, negatives `−₹` — ₹12,45,800.
- `INRc(v)`: ≥ 1e7 "₹X.XX Cr", ≥ 1e5 "₹X.X L", else INR (note the space).
- `lakh(v)` (chart axes): "₹1L", "₹1.5L", "₹45k" (no space).
- `fmtDate` "18 Aug 2026"; `fmtDT` "18 Aug, 3:05 pm"; `todayLine` "Sunday, 27 September 2026"; DateRange "27 Sept 26".
- `greeting()`: < 12 Good morning, < 17 Good afternoon, < 21 Good evening, else Working late.
- Implemented without `Intl` so web and Flutter print identical strings.

## 5. Design System page (design.jsx)
Ported as the living catalogue, built only from library components:
- **Admin:** `/design-system`, admin role only (`proxy.ts`); source `packages/ui/src/showcase/`.
- **App:** `/dev/design-system` in dev builds (`APP_ENV=dev`), opened from Account → Design system; source
  `packages/cz_ui/lib/src/showcase/`. It adds an Appearance card, since the app has no DEMO bar.

Sections: 01 Brand · 02 Colors · 03 Typography · 04 Buttons · 05 Form elements · 06 Cards & surfaces · 07 Status
chips · 08 Icons · 09 Theme comparison (TOKEN_DOC rows) · 10 Extras (woven divider, promo banner, empty state, dark
mode, admin roles on the admin, quantity popup/sheet) · 11 Data & pickers (added: filters, pickers, timeline, totals,
chart, loading states).

Changes from the prototype page:
- Stale copy corrected: MOQ removed, "Tan × Cut piece", real logo sizes (D24).
- On phones, typography specimens wrap below their label instead of running under the spec pill, and the ADD note
  wraps beside the button instead of running off the card (D29).
- The app's copy follows the app: touch heights, "tap", sheets instead of modals and drawers, no sidebar lockup.

## 6. Icons
All 99 Lucide names used by the prototype exist in lucide-react 1.48 (same names) and lucide_icons_flutter 3.1.20
(lowerCamelCase). The registry lives in `tokens.json` (`icons`) and generates `icons.gen.ts` and `cz_icons.g.dart`.

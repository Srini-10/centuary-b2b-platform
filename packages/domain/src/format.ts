// Formatting avoids Intl so web and Flutter print identical strings; business time is IST (UTC+5:30, no DST).
const IST_OFFSET = 330 * 60 * 1000;
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export type DateInput = string | number | Date;

function ist(value: DateInput) {
  const d = new Date(new Date(value).getTime() + IST_OFFSET);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth(),
    day: d.getUTCDate(),
    weekday: d.getUTCDay(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  };
}

export function groupIndian(digits: string): string {
  if (digits.length <= 3) return digits;
  const lastThree = digits.slice(-3);
  const leading = digits.slice(0, -3);
  const parts: string[] = [];
  let i = leading.length;
  while (i > 0) {
    const start = Math.max(0, i - 2);
    parts.unshift(leading.slice(start, i));
    i = start;
  }
  return parts.join(',') + ',' + lastThree;
}

export function formatNumber(n: number, maxFractionDigits = 3): string {
  const [int, fraction = ''] = Math.abs(n).toFixed(maxFractionDigits).split('.');
  let end = fraction.length;
  while (end > 0 && fraction[end - 1] === '0') {
    end--;
  }
  const trimmed = fraction.slice(0, end);
  return (n < 0 ? '-' : '') + groupIndian(int!) + (trimmed ? '.' + trimmed : '');
}

export function round2(n: number): number {
  const num = Number(n) || 0;
  return (num < 0 ? -1 : 1) * (wholePaise(num) / 100);
}

export function INR(n: number): string {
  return (n < 0 ? '−₹' : '₹') + inr2(Math.abs(n));
}

export function INRc(v: number): string {
  if (v >= 1e7) return '₹' + (v / 1e7).toFixed(2) + ' Cr';
  if (v >= 1e5) return '₹' + (v / 1e5).toFixed(1) + ' L';
  return INR(v);
}

export function lakh(v: number): string {
  if (v >= 100000) return '₹' + (v / 100000).toFixed(v % 100000 === 0 ? 0 : 1) + 'L';
  if (v >= 1000) return '₹' + Math.round(v / 1000) + 'k';
  return '₹' + v;
}

export function fmtDate(value: DateInput): string {
  const d = ist(value);
  return `${d.day} ${MONTHS_SHORT[d.month]} ${d.year}`;
}

export function fmtDayMonth(value: DateInput): string {
  const d = ist(value);
  return `${d.day} ${MONTHS_SHORT[d.month]}`;
}

// Calendar date in IST as YYYY-MM-DD, for date inputs and API date fields.
export function istDate(value: DateInput): string {
  const d = ist(value);
  return `${d.year}-${String(d.month + 1).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
}

// Printed slip/document calendar date in IST as DD/MM/YYYY.
export function fmtSlashDate(value: DateInput | null | undefined): string {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return '';
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) return trimmed;
  }
  const d = ist(value);
  if (Number.isNaN(d.year)) return '';
  return `${String(d.day).padStart(2, '0')}/${String(d.month + 1).padStart(2, '0')}/${d.year}`;
}

// Date-range summaries: "27 Sept 26".
export function fmtShortDate(value: DateInput): string {
  const d = ist(value);
  return `${d.day} ${MONTHS_SHORT[d.month]} ${String(d.year % 100).padStart(2, '0')}`;
}

// Tally voucher dates: "2-Dec-26", "26-Sep-26".
export function fmtVoucherDate(value: DateInput | null | undefined): string {
  if (!value) return '';
  const d = ist(value);
  if (Number.isNaN(d.day)) return '';
  return `${d.day}-${MONTHS_SHORT[d.month]!.slice(0, 3)}-${String(d.year % 100).padStart(2, '0')}`;
}

export function fmtTime(value: DateInput): string {
  const d = ist(value);
  return `${d.hour % 12 || 12}:${String(d.minute).padStart(2, '0')} ${d.hour < 12 ? 'am' : 'pm'}`;
}

export function fmtDT(value: DateInput): string {
  const d = ist(value);
  return `${d.day} ${MONTHS_SHORT[d.month]}, ${fmtTime(value)}`;
}

export function todayLine(value: DateInput): string {
  const d = ist(value);
  return `${WEEKDAYS[d.weekday]}, ${d.day} ${MONTHS_LONG[d.month]} ${d.year}`;
}

export function greeting(value: DateInput): string {
  const h = ist(value).hour;
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Working late';
}

// The financial year runs April to March in IST; its quarters are Apr–Jun, Jul–Sep, Oct–Dec and Jan–Mar.
export function fyStart(value: DateInput): string {
  const [year, month] = istDate(value).split('-').map(Number) as [number, number];
  return `${month >= 4 ? year : year - 1}-04-01`;
}

export function fyQuarterStart(value: DateInput): string {
  const [year, month] = istDate(value).split('-').map(Number) as [number, number];
  const first = month - ((month - 4 + 12) % 3);
  return `${first <= 0 ? year - 1 : year}-${String(first <= 0 ? first + 12 : first).padStart(2, '0')}-01`;
}

// Printed pads split an amount into grouped rupees and a two-digit paise column. The split is done in whole paise, so a
// value a hair under a rupee (128.2 m x Rs 100 = 12819.999999999998) prints as 12,820 | 00, never 12,819 | 100.
// toPrecision(15) drops binary noise first, so 1.005 is 1 rupee 1 paisa, not 1 rupee 0 paise.
export const wholePaise = (v: number) => Math.round(Number((Math.abs(Number(v) || 0) * 100).toPrecision(15)));
export const rupeesOf = (v: number) => groupIndian(String(Math.trunc(wholePaise(v) / 100)));
export const paiseOf = (v: number) => String(wholePaise(v) % 100).padStart(2, '0');

export function financialYear(value: DateInput = new Date()): string {
  const [year, month] = istDate(value).split('-').map(Number) as [number, number];
  const start = month >= 4 ? year : year - 1;
  const startYY = String(start % 100).padStart(2, '0');
  const endYY = String((start + 1) % 100).padStart(2, '0');
  return `${startYY}-${endYY}`;
}

export function formatOrderRef(number: number | string, placedAt?: DateInput | null): string {
  if (typeof number === 'string' && number.includes('/')) return number;
  const num = typeof number === 'string' ? number.replace(/\D/g, '') : number;
  return `${num}/${financialYear(placedAt ?? new Date())}`;
}

export function parseOrderNumber(ref: string | null | undefined): number | null {
  if (!ref) return null;
  const trimmed = ref.trim();
  const fyMatch = /(?:^|[^\d/])(\d+)\/\d{2}-\d{2}/.exec(trimmed);
  if (fyMatch) return Number(fyMatch[1]);
  const ordMatch = /ORD-?(\d+)/i.exec(trimmed);
  if (ordMatch) return Number(ordMatch[1]);
  const numMatch = /^(\d+)$/.exec(trimmed);
  if (numMatch) return Number(numMatch[1]);
  return null;
}

const PLACEHOLDER_VOUCHER_RE = /^(?:APP\/[^/]+\/WEB-|LEGACY\/)/i;

/** Synthetic pre-Tally voucher stamps (`APP/<fy>/WEB-<n>` or `LEGACY/<n>`) that must never count as real Tally numbers. */
export function isPlaceholderVoucher(value: string | null | undefined): boolean {
  return typeof value === 'string' && PLACEHOLDER_VOUCHER_RE.test(value.trim());
}

/** Returns a real voucher number or `null` when missing or synthetic (`WEB-` / `LEGACY/`). */
export function realVoucherNo(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed && !isPlaceholderVoucher(trimmed) ? trimmed : null;
}

export function inr2(n: number): string {
  const sign = n < 0 ? '-' : '';
  return `${sign}${rupeesOf(n)}.${paiseOf(n)}`;
}

export function companyPanFromGstin(gstin: string | null | undefined): string {
  const clean = (gstin ?? '').trim().toUpperCase();
  return clean.length >= 12 ? clean.slice(2, 12) : '';
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function wordsBelow100(n: number): string {
  if (n < 20) return ONES[n]!;
  return [TENS[Math.trunc(n / 10)], ONES[n % 10]].filter(Boolean).join(' ');
}

function wordsBelow1000(n: number): string {
  const hundreds = Math.trunc(n / 100);
  const rest = n % 100;
  return [hundreds ? `${ONES[hundreds]} Hundred` : '', rest ? wordsBelow100(rest) : ''].filter(Boolean).join(' ');
}

function indianIntWords(n: number): string {
  if (n === 0) return 'Zero';
  const parts: string[] = [];
  const crores = Math.trunc(n / 10_000_000);
  if (crores) parts.push(`${indianIntWords(crores)} Crore`);
  const lakhs = Math.trunc((n % 10_000_000) / 100_000);
  if (lakhs) parts.push(`${wordsBelow100(lakhs)} Lakh`);
  const thousands = Math.trunc((n % 100_000) / 1_000);
  if (thousands) parts.push(`${wordsBelow100(thousands)} Thousand`);
  const tail = n % 1_000;
  if (tail) parts.push(wordsBelow1000(tail));
  return parts.join(' ');
}

export function amountInWords(amount: number): string {
  const paise = wholePaise(amount);
  const rupees = Math.trunc(paise / 100);
  const frac = paise % 100;
  const rupeePart = `Indian Rupees ${indianIntWords(rupees)}`;
  return frac ? `${rupeePart} and ${wordsBelow100(frac)} Paise Only` : `${rupeePart} Only`;
}

export function parseBaleDescription(description: string | null | undefined): { baleNo: string; remarks: string } {
  const text = (description ?? '').trim();
  if (!text) return { baleNo: '', remarks: '' };
  const prefix = /^Bale[ \t]+/i.exec(text);
  if (!prefix) return { baleNo: '', remarks: text };
  const rest = text.slice(prefix[0].length);
  if (!rest || rest.includes('\n')) return { baleNo: '', remarks: text };
  const dot = rest.indexOf('·');
  if (dot < 0) return { baleNo: rest.trim(), remarks: '' };
  const baleNo = rest.slice(0, dot).trim();
  if (!baleNo) return { baleNo: '', remarks: text };
  return { baleNo, remarks: rest.slice(dot + 1).trim() };
}

export function formatBaleDescription(baleNo: string, remarks: string): string {
  const cleanBale = baleNo.trim();
  const cleanRemarks = remarks.trim();
  if (cleanBale && cleanRemarks) return `Bale ${cleanBale} · ${cleanRemarks}`;
  if (cleanBale) return `Bale ${cleanBale}`;
  return cleanRemarks;
}


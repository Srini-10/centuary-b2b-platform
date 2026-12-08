import 'dart:math' as math;

// Port of @cz/domain format.ts: no intl, so web and Flutter print identical strings; business time is IST (UTC+5:30).
const _istOffset = Duration(minutes: 330);
const _monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
const _monthsLong = [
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
const _weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
final _lakhGroups = RegExp(r'\B(?=(\d{2})+(?!\d))');

DateTime _ist(DateTime value) => value.toUtc().add(_istOffset);

// JS Math.round: halves go up (towards +∞), unlike Dart's round().
double jsRound(num x) {
  final floor = x.floorToDouble();
  return x - floor >= 0.5 ? floor + 1 : floor;
}

// Tan × cut piece in whole metres, as the prototype's metresFor.
double metresFor(num? cut, num? cutPiece) => math.max(0, jsRound((cut ?? 0) * (cutPiece ?? 0)));

// Calendar date in IST as YYYY-MM-DD, for date fields and API dates.
String istDate(DateTime value) {
  final d = _ist(value);
  return '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
}

String _jsNumber(num v) => v.isFinite && v == v.truncateToDouble() ? v.toInt().toString() : v.toString();

// A quantity, percentage or width as the TS domain prints it: rounded to 2 decimals, trailing zeros dropped (300.3, not
// 300.29999999999995; 2, not 2.0).
String qtyLabel(num? value) {
  if (value == null || !value.isFinite) return '0';
  final rounded = jsRound(value * 100) / 100;
  if (rounded == rounded.truncateToDouble()) return rounded.toInt().toString();
  return rounded.toStringAsFixed(2).replaceFirst(RegExp(r'0+$'), '');
}

// Rounds a summed quantity to the 2 decimals the API stores, so float noise never reaches a label or a request.
num roundQty(num value) {
  final rounded = jsRound(value * 100) / 100;
  return rounded == rounded.truncateToDouble() ? rounded.toInt() : rounded;
}

String groupIndian(String digits) {
  if (digits.length <= 3) return digits;
  final head = digits.substring(0, digits.length - 3).replaceAll(_lakhGroups, ',');
  return '$head,${digits.substring(digits.length - 3)}';
}

String inr(num n) {
  final paise = jsRound(n.abs() * 100).round();
  final rupees = paise ~/ 100;
  final p = (paise % 100).toString().padLeft(2, '0');
  return '${n < 0 ? '−₹' : '₹'}${groupIndian(rupees.toString())}.$p';
}

String inrCompact(num v) {
  if (v >= 1e7) return '₹${(v / 1e7).toStringAsFixed(2)} Cr';
  if (v >= 1e5) return '₹${(v / 1e5).toStringAsFixed(1)} L';
  return inr(v);
}

String lakh(num v) {
  if (v >= 100000) return '₹${(v / 100000).toStringAsFixed(v % 100000 == 0 ? 0 : 1)}L';
  if (v >= 1000) return '₹${_jsNumber(jsRound(v / 1000))}k';
  return '₹${_jsNumber(v)}';
}

String fmtDate(DateTime value) {
  final d = _ist(value);
  return '${d.day} ${_monthsShort[d.month - 1]} ${d.year}';
}

String fmtShortDate(DateTime value) {
  final d = _ist(value);
  return '${d.day} ${_monthsShort[d.month - 1]} ${(d.year % 100).toString().padLeft(2, '0')}';
}

String fmtTime(DateTime value) {
  final d = _ist(value);
  final hour = d.hour % 12 == 0 ? 12 : d.hour % 12;
  return '$hour:${d.minute.toString().padLeft(2, '0')} ${d.hour < 12 ? 'am' : 'pm'}';
}

String fmtDT(DateTime value) {
  final d = _ist(value);
  return '${d.day} ${_monthsShort[d.month - 1]}, ${fmtTime(value)}';
}

String todayLine(DateTime value) {
  final d = _ist(value);
  return '${_weekdays[d.weekday % 7]}, ${d.day} ${_monthsLong[d.month - 1]} ${d.year}';
}

String greeting(DateTime value) {
  final h = _ist(value).hour;
  return h < 12
      ? 'Good morning'
      : h < 17
      ? 'Good afternoon'
      : h < 21
      ? 'Good evening'
      : 'Working late';
}

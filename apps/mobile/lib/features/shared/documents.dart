import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:pdf/pdf.dart';
import 'package:printing/printing.dart';

import '../../core/api/api_failure.dart';
import 'documents_stub.dart' if (dart.library.js_interop) 'documents_web.dart';

// A4 with the 8 mm margin the office prints with.
const _a4 = PdfPageFormat(21 * PdfPageFormat.cm, 29.7 * PdfPageFormat.cm, marginAll: 8 * PdfPageFormat.mm);

// Invoice numbers may carry slashes or other separators that a file name can't hold.
String _pdfName(String name) => '${name.replaceAll(RegExp(r'[^A-Za-z0-9._-]+'), '_')}.pdf';

// The API renders the page the office prints. Native converts HTML to PDF for the share sheet; Web opens/downloads the
// printable HTML directly because printing.convertHtml throws UnimplementedError on web.
Future<void> sharePdf(BuildContext context, {required String name, required Future<String> Function() page}) async {
  try {
    final html = await page();
    if (!context.mounted) return;
    if (kIsWeb) {
      await openHtmlDocumentWeb(context, filename: _pdfName(name), html: html);
      return;
    }
    // ignore: deprecated_member_use
    final bytes = await Printing.convertHtml(html: html, format: _a4);
    await Printing.sharePdf(bytes: bytes, filename: _pdfName(name));
  } catch (error) {
    if (context.mounted) showCzToast(context, ApiFailure.from(error).message, tone: CzToastTone.err);
  }
}

// A PDF the office filed, such as an invoice typed in from Tally's copy, is handed over as it is.
Future<void> sharePdfBytes(BuildContext context, {required String name, required Uint8List bytes}) async {
  try {
    await Printing.sharePdf(bytes: bytes, filename: _pdfName(name));
  } catch (error) {
    if (context.mounted) showCzToast(context, ApiFailure.from(error).message, tone: CzToastTone.err);
  }
}

import 'dart:js_interop';

import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/widgets.dart';
import 'package:web/web.dart' as web;

Future<void> openHtmlDocumentWeb(BuildContext context, {required String filename, required String html}) async {
  final htmlFile = filename.endsWith('.pdf') ? '${filename.substring(0, filename.length - 4)}.html' : '$filename.html';
  final blob = web.Blob(<JSAny>[html.toJS].toJS, web.BlobPropertyBag(type: 'text/html;charset=utf-8'));
  final url = web.URL.createObjectURL(blob);
  final opened = web.window.open(url, '_blank');
  if (opened == null) {
    final anchor = web.document.createElement('a') as web.HTMLAnchorElement
      ..href = url
      ..download = htmlFile
      ..style.display = 'none';
    web.document.body?.appendChild(anchor);
    anchor.click();
    anchor.remove();
    if (context.mounted) showCzToast(context, 'Downloaded printable invoice ($htmlFile)');
  }
  Future<void>.delayed(const Duration(seconds: 60), () => web.URL.revokeObjectURL(url));
}

import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/widgets.dart';
import 'package:url_launcher/url_launcher.dart';

// Opens the phone dialer; the prototype's "Call" only showed a toast.
Future<void> callNumber(BuildContext context, String number) async {
  final opened = await launchUrl(Uri(scheme: 'tel', path: number.replaceAll(RegExp(r'[^\d+]'), '')));
  if (!opened && context.mounted) showCzToast(context, "Couldn't start the call", tone: CzToastTone.err);
}

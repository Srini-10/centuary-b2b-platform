import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/widgets.dart';

import '../../core/api/generated/export.dart';

// The API's payment reminder as the prototype's small countdown pill.
class InvoiceReminder extends StatelessWidget {
  const InvoiceReminder(this.reminder, {super.key});

  final Reminder reminder;

  @override
  Widget build(BuildContext context) => CzReminderPill(
    tone: CzReminderTone.values.asNameMap()[reminder.tone.name] ?? CzReminderTone.ok,
    text: reminder.text,
    small: true,
  );
}

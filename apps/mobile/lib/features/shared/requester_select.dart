import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api/generated/export.dart';
import '../../core/auth/session.dart';
import '../../data/account_repository.dart';

// The agent's own choice in "Requesting for"; customer ids are UUIDs, so it can't clash.
const selfRequester = 'self';

// Who an agent's sample or pricelist request is for: themselves or one of their active customers.
class RequesterSelect extends ConsumerWidget {
  const RequesterSelect({super.key, required this.value, required this.onChanged});

  final String? value;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final name = ref.watch(currentUserProvider)?.name ?? '';
    final customers = ref.watch(myCustomersProvider).value?.items ?? const <AgentCustomer>[];
    return CzField(
      label: 'Requesting for',
      required: true,
      child: CzSelect<String>(
        value: value,
        placeholder: 'Choose party or Self',
        options: [
          CzSegment(selfRequester, 'Self ($name)'),
          for (final c in customers)
            if (c.status == RecordStatus.active) CzSegment(c.id, c.business),
        ],
        onChanged: onChanged,
      ),
    );
  }
}

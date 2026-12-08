import 'dart:convert';

import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../api/generated/export.dart';
import '../auth/session.dart';
import '../settings/settings.dart';

const companyHeader = 'x-cz-company';

// The company an agent works in, remembered per login and kept to those they are assigned; customers work across all of theirs and never set one.
final activeCompanyProvider = NotifierProvider<ActiveCompanyController, String?>(ActiveCompanyController.new);

class ActiveCompanyController extends Notifier<String?> {
  SharedPreferencesWithCache get _prefs => ref.read(preferencesProvider);

  Map<String, Object?> get _saved {
    try {
      return jsonDecode(_prefs.getString(PrefKeys.company) ?? '{}') as Map<String, Object?>;
    } on FormatException {
      return {};
    }
  }

  @override
  String? build() {
    final user = ref.watch(currentUserProvider);
    if (user == null || user.role != Role.agent) return null;
    final saved = _saved[user.id];
    return user.companies.any((c) => c.id == saved) ? saved as String : user.defaultCompanyId;
  }

  Future<void> select(String id) async {
    final user = ref.read(currentUserProvider);
    if (user == null || id == state) return;
    state = id;
    await _prefs.setString(PrefKeys.company, jsonEncode({..._saved, user.id: id}));
  }
}

// A tab's own filters and searches start afresh in the company the agent switches to.
class CompanyScope extends ConsumerWidget {
  const CompanyScope({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context, WidgetRef ref) => KeyedSubtree(key: ValueKey(ref.watch(activeCompanyProvider)), child: child);
}

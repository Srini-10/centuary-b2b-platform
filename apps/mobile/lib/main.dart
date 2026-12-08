import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'app.dart';
import 'core/api/api.dart';
import 'core/api/retry.dart';
import 'core/settings/settings.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final (preferences, package) = await (
    SharedPreferencesWithCache.create(cacheOptions: const SharedPreferencesWithCacheOptions(allowList: PrefKeys.all)),
    PackageInfo.fromPlatform(),
  ).wait;
  final platform = kIsWeb
      ? 'Web'
      : (defaultTargetPlatform == TargetPlatform.iOS ? 'iOS' : 'Android');
  runApp(
    ProviderScope(
      retry: apiRetry,
      overrides: [
        preferencesProvider.overrideWithValue(preferences),
        deviceLabelProvider.overrideWithValue('$platform · Centuary ${package.version}'),
      ],
      child: const CentuaryApp(),
    ),
  );
}

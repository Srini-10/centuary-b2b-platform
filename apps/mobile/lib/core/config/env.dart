import 'package:flutter/foundation.dart';

abstract final class Env {
  static const _rawApiUrl = String.fromEnvironment('API_URL', defaultValue: '');
  static const name = String.fromEnvironment('APP_ENV', defaultValue: 'dev');

  static String get apiUrl {
    if (_rawApiUrl.isNotEmpty) {
      if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android && _rawApiUrl.contains('localhost')) {
        return _rawApiUrl.replaceAll('localhost', '10.0.2.2');
      }
      return _rawApiUrl;
    }
    // Hosted Flutter web uses same-origin `/v1/*` proxied by Vercel; release native defaults to production API.
    if (kIsWeb && kReleaseMode) return '';
    if (!kIsWeb && kReleaseMode) return 'https://centuary-api.vercel.app';
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) return 'http://10.0.2.2:4100';
    return 'http://localhost:4100';
  }
  // Dev tooling (the design-system screen) never ships in a release build, whatever APP_ENV a build forgot to set.
  static const isDev = name == 'dev' && !kReleaseMode;
}

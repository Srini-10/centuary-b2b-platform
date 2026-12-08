import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../api/generated/export.dart';
import '../settings/settings.dart';

typedef StoredSession = ({String refreshToken, SessionUser user});

final sessionStoreProvider = Provider(
  (ref) => SessionStore(const FlutterSecureStorage(), ref.watch(preferencesProvider)),
);

class SessionStore {
  const SessionStore(this._secure, this._prefs);

  final FlutterSecureStorage _secure;
  final SharedPreferencesWithCache _prefs;

  static const _refreshToken = 'cz.refresh_token';
  static const _user = 'cz.session_user';

  Future<StoredSession?> read() async {
    // The iOS keychain outlives an uninstall; preferences do not, so a fresh install starts signed out.
    if (_prefs.getBool(PrefKeys.installed) != true) {
      await clear();
      await _prefs.setBool(PrefKeys.installed, true);
      return null;
    }
    try {
      final token = await _secure.read(key: _refreshToken);
      final user = await _secure.read(key: _user);
      if (token != null && user != null) {
        return (refreshToken: token, user: SessionUser.fromJson(jsonDecode(user) as Map<String, Object?>));
      }
    } catch (_) {
      // Unreadable secure storage on native or blocked WebCrypto on web falls through.
    }
    if (kIsWeb) {
      final raw = _prefs.getString(PrefKeys.webSession);
      if (raw != null) {
        try {
          final decoded = jsonDecode(raw) as Map<String, Object?>;
          final token = decoded['refreshToken'] as String?;
          final user = decoded['user'] as Map<String, Object?>?;
          if (token != null && user != null) {
            return (refreshToken: token, user: SessionUser.fromJson(user));
          }
        } catch (_) {
          await clear();
        }
      }
      return null;
    }
    await clear();
    return null;
  }

  Future<void> write(String refreshToken, SessionUser user) async {
    final userJson = jsonEncode(user.toJson());
    var savedSecure = false;
    try {
      await _secure.write(key: _refreshToken, value: refreshToken);
      await _secure.write(key: _user, value: userJson);
      savedSecure = true;
    } catch (_) {
      if (!kIsWeb) rethrow;
    }
    if (kIsWeb) {
      if (!savedSecure) {
        await _prefs.setString(
          PrefKeys.webSession,
          jsonEncode({'refreshToken': refreshToken, 'user': user.toJson()}),
        );
      } else {
        await _prefs.remove(PrefKeys.webSession);
      }
    }
  }

  Future<void> clear() async {
    try {
      await _secure.delete(key: _refreshToken);
      await _secure.delete(key: _user);
    } catch (_) {}
    if (kIsWeb) {
      await _prefs.remove(PrefKeys.webSession);
    }
  }
}

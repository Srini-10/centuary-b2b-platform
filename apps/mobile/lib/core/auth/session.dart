import 'dart:math' as math;

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../api/api.dart';
import '../api/api_failure.dart';
import '../api/generated/export.dart';
import '../settings/settings.dart';
import 'session_store.dart';

sealed class SessionState {
  const SessionState();
}

final class SessionRestoring extends SessionState {
  const SessionRestoring();
}

final class SignedOut extends SessionState {
  const SignedOut({this.notice});

  final String? notice;
}

final class SignedIn extends SessionState {
  const SignedIn(this.user);

  final SessionUser user;
}

final sessionProvider = NotifierProvider<SessionController, SessionState>(SessionController.new);

final currentUserProvider = Provider<SessionUser?>(
  (ref) => switch (ref.watch(sessionProvider)) {
    SignedIn(:final user) => user,
    _ => null,
  },
);

class SessionController extends Notifier<SessionState> {
  // The prototype holds its splash until the reveal animation finishes, so the app never snaps in.
  static const _splashHold = Duration(milliseconds: 1000);

  String? _accessToken;
  DateTime _accessExpiry = DateTime(0);
  String? _refreshToken;
  Future<String?>? _refreshing;

  SessionStore get _store => ref.read(sessionStoreProvider);
  AuthClient get _auth => ref.read(publicApiProvider).auth;

  @override
  SessionState build() {
    _restore().ignore();
    return const SessionRestoring();
  }

  Future<void> _restore() async {
    final (stored, _) = await (_store.read(), Future<void>.delayed(_splashHold)).wait;
    if (stored == null) {
      state = const SignedOut();
      return;
    }
    _refreshToken = stored.refreshToken;
    state = SignedIn(stored.user);
    // Validates the session and refreshes the cached profile; offline keeps the cached one.
    accessToken(force: true).ignore();
  }

  Future<void> signIn(AppRole role, String loginId, String password) async {
    final session = await _auth.appLogin(
      body: AppLogin(role: role, loginId: loginId, password: password),
    );
    await _accept(session);
    await ref.read(settingsProvider.notifier).setRole(role);
  }

  Future<void> changePassword(String currentPassword, String newPassword) async {
    await ref
        .read(apiProvider)
        .auth
        .changePassword(
          body: ChangePassword(currentPassword: currentPassword, newPassword: newPassword),
        );
    await accessToken(force: true);
  }

  Future<void> signOut({String? notice}) async {
    final token = _refreshToken;
    _refreshToken = null;
    _accessToken = null;
    state = SignedOut(notice: notice);
    await _store.clear();
    if (token != null && notice == null) _auth.appLogout(body: AppRefresh(refreshToken: token)).ignore();
  }

  Future<String?> accessToken({bool force = false, String? failedToken}) {
    final valid = _accessToken != null && DateTime.now().isBefore(_accessExpiry);
    if (!force && valid) return Future.value(_accessToken);
    // If another concurrent call already rotated away from failedToken, reuse the fresh token instead of rotating twice.
    if (failedToken != null && valid && _accessToken != failedToken) return Future.value(_accessToken);
    return _refreshing ??= _rotate().whenComplete(() => _refreshing = null);
  }

  Future<String?> _rotate() async {
    final token = _refreshToken;
    if (token == null) return null;
    try {
      final session = await _auth.appRefresh(body: AppRefresh(refreshToken: token));
      if (_refreshToken != token) return null;
      await _accept(session);
      return session.accessToken;
    } on DioException catch (error) {
      final status = error.response?.statusCode;
      if (status != 401 && status != 403) rethrow;
      if (_refreshToken == token) await signOut(notice: ApiFailure.from(error).message);
      return null;
    }
  }

  Future<void> _accept(AppSession session) async {
    _accessToken = session.accessToken;
    _accessExpiry = DateTime.now().add(Duration(seconds: math.max(10, session.expiresIn - 30)));
    _refreshToken = session.refreshToken;
    await _store.write(session.refreshToken, session.user);
    state = SignedIn(session.user);
  }
}

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../auth/session.dart';
import 'api.dart';

class AuthInterceptor extends Interceptor {
  AuthInterceptor(this._ref);

  final Ref _ref;

  SessionController get _session => _ref.read(sessionProvider.notifier);

  @override
  Future<void> onRequest(RequestOptions options, RequestInterceptorHandler handler) async {
    try {
      final token = await _session.accessToken();
      if (token != null) options.headers['authorization'] = 'Bearer $token';
      handler.next(options);
    } on DioException catch (error) {
      handler.reject(error);
    }
  }

  // A 401 on a token we believed valid (keys rotated, clock skew) gets one forced refresh and one retry.
  @override
  Future<void> onError(DioException err, ErrorInterceptorHandler handler) async {
    final options = err.requestOptions;
    if (err.response?.statusCode != 401 || options.extra['retried'] == true) return handler.next(err);
    try {
      final header = options.headers['authorization'] as String?;
      final failedToken = header != null && header.startsWith('Bearer ') ? header.substring(7) : null;
      final token = await _session.accessToken(force: true, failedToken: failedToken);
      if (token == null) return handler.next(err);
      options
        ..headers['authorization'] = 'Bearer $token'
        ..extra['retried'] = true;
      handler.resolve(await _ref.read(dioProvider).fetch<Object?>(options));
    } on DioException catch (retry) {
      handler.next(retry);
    } catch (_) {
      handler.next(err);
    }
  }
}

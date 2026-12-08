import 'package:dio/dio.dart';

// Riverpod's default retries every exception ten times over ~38 s, so offline refreshes hang and 4xx answers are asked
// again. Only a dropped connection, a timeout or a server error is worth a quick second (and third) try.
Duration? apiRetry(int retryCount, Object error) {
  if (retryCount >= 2 || error is! DioException) return null;
  final transient = switch (error.type) {
    DioExceptionType.connectionTimeout ||
    DioExceptionType.sendTimeout ||
    DioExceptionType.receiveTimeout ||
    DioExceptionType.connectionError => true,
    DioExceptionType.badResponse => (error.response?.statusCode ?? 0) >= 500,
    _ => false,
  };
  return transient ? Duration(milliseconds: 400 * (retryCount + 1)) : null;
}

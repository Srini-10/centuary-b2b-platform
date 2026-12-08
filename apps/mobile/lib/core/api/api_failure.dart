import 'package:dio/dio.dart';

// Reads the API's problem+json body (title, detail, code, field errors) straight from the response.
class ApiFailure implements Exception {
  const ApiFailure(this.message, {this.code, this.fieldErrors = const {}});

  factory ApiFailure.from(Object error) {
    if (error is ApiFailure) return error;
    if (error is DioException) {
      final response = error.response;
      if (response == null) {
        return switch (error.type) {
          DioExceptionType.connectionTimeout ||
          DioExceptionType.sendTimeout ||
          DioExceptionType.receiveTimeout => const ApiFailure('Request timed out. Please try again.'),
          _ => const ApiFailure('Could not reach the server.'),
        };
      }
      if (response.data case {'title': final String title} && final Map<String, Object?> problem) {
        return ApiFailure(
          problem['detail'] as String? ?? title,
          code: problem['code'] as String?,
          fieldErrors: {
            if (problem['errors'] case final List<Object?> errors)
              for (final entry in errors)
                if (entry case {'path': final String path, 'message': final String message}) path: message,
          },
        );
      }
    }
    return const ApiFailure('Something went wrong. Please try again.');
  }

  final String message;
  final String? code;
  final Map<String, String> fieldErrors;

  @override
  String toString() => message;
}

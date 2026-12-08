import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../company/active_company.dart';
import '../config/env.dart';
import 'auth_interceptor.dart';
import 'generated/centuary_api.dart';

final deviceLabelProvider = Provider<String>((ref) => throw UnimplementedError('Overridden in main'));

Dio _dio(Ref ref) => Dio(
  BaseOptions(
    baseUrl: Env.apiUrl,
    connectTimeout: const Duration(seconds: 10),
    receiveTimeout: const Duration(seconds: 20),
    headers: {'x-cz-device': Uri.encodeComponent(ref.watch(deviceLabelProvider))},
  ),
);

// Login, refresh and logout carry no bearer, so they bypass the interceptor that would otherwise wait on them.
final publicApiProvider = Provider((ref) {
  final dio = _dio(ref);
  ref.onDispose(dio.close);
  return CentuaryApi(dio);
});

// An agent's calls name the company they work in; switching it rebuilds the client, so every screen reads that company afresh.
final dioProvider = Provider((ref) {
  final company = ref.watch(activeCompanyProvider);
  final dio = _dio(ref)..interceptors.add(AuthInterceptor(ref));
  if (company != null) dio.options.headers[companyHeader] = company;
  ref.onDispose(dio.close);
  return dio;
});

final apiProvider = Provider((ref) => CentuaryApi(ref.watch(dioProvider)));

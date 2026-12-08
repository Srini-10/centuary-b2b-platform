// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';

import 'clients/auth_client.dart';
import 'clients/health_client.dart';
import 'clients/shop_client.dart';
import 'clients/account_client.dart';
import 'clients/my_orders_client.dart';
import 'clients/cart_client.dart';
import 'clients/my_invoices_client.dart';
import 'clients/my_requests_client.dart';
import 'clients/my_documents_client.dart';

/// Centuary API `v1`.
///
///
class CentuaryApi {
  CentuaryApi(
    Dio dio, {
    String? baseUrl,
  })  : _dio = dio,
        _baseUrl = baseUrl;

  final Dio _dio;
  final String? _baseUrl;

  static String get version => '1';

  AuthClient? _auth;
  HealthClient? _health;
  ShopClient? _shop;
  AccountClient? _account;
  MyOrdersClient? _myOrders;
  CartClient? _cart;
  MyInvoicesClient? _myInvoices;
  MyRequestsClient? _myRequests;
  MyDocumentsClient? _myDocuments;

  AuthClient get auth => _auth ??= AuthClient(_dio, baseUrl: _baseUrl);

  HealthClient get health => _health ??= HealthClient(_dio, baseUrl: _baseUrl);

  ShopClient get shop => _shop ??= ShopClient(_dio, baseUrl: _baseUrl);

  AccountClient get account => _account ??= AccountClient(_dio, baseUrl: _baseUrl);

  MyOrdersClient get myOrders => _myOrders ??= MyOrdersClient(_dio, baseUrl: _baseUrl);

  CartClient get cart => _cart ??= CartClient(_dio, baseUrl: _baseUrl);

  MyInvoicesClient get myInvoices => _myInvoices ??= MyInvoicesClient(_dio, baseUrl: _baseUrl);

  MyRequestsClient get myRequests => _myRequests ??= MyRequestsClient(_dio, baseUrl: _baseUrl);

  MyDocumentsClient get myDocuments => _myDocuments ??= MyDocumentsClient(_dio, baseUrl: _baseUrl);
}

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/catalog.dart';

part 'shop_client.g.dart';

@RestApi()
abstract class ShopClient {
  factory ShopClient(Dio dio, {String? baseUrl}) = _ShopClient;

  @GET('/v1/catalog')
  Future<Catalog> getCatalog();
}

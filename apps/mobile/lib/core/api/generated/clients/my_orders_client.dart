// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/cart.dart';
import '../models/my_order_page.dart';
import '../models/order_detail.dart';
import '../models/order_placed.dart';
import '../models/order_status.dart';
import '../models/order_version.dart';

part 'my_orders_client.g.dart';

@RestApi()
abstract class MyOrdersClient {
  factory MyOrdersClient(Dio dio, {String? baseUrl}) = _MyOrdersClient;

  @GET('/v1/me/orders')
  Future<MyOrderPage> listMyOrders({
    @Query('status') OrderStatus? status,
    @Query('q') String? q,
    @Query('offset') int? offset = 0,
    @Query('limit') int? limit = 200,
  });

  @POST('/v1/me/orders')
  Future<OrderPlaced> placeOrder({
    @Header('idempotency-key') String? idempotencyKey,
  });

  @GET('/v1/me/orders/{id}')
  Future<OrderDetail> getMyOrder({
    @Path('id') required String id,
  });

  @POST('/v1/me/orders/{id}/cancel')
  Future<OrderDetail> cancelOrder({
    @Path('id') required String id,
    @Body() required OrderVersion body,
  });

  @POST('/v1/me/orders/{id}/withdraw')
  Future<Cart> withdrawOrder({
    @Path('id') required String id,
    @Body() required OrderVersion body,
  });
}

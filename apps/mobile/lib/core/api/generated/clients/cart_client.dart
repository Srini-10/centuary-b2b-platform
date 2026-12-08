// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/cart.dart';
import '../models/cart_line_input.dart';
import '../models/cart_line_quantity.dart';
import '../models/cart_line_step.dart';
import '../models/checkout_input.dart';

part 'cart_client.g.dart';

@RestApi()
abstract class CartClient {
  factory CartClient(Dio dio, {String? baseUrl}) = _CartClient;

  @GET('/v1/cart')
  Future<Cart> getCart();

  @POST('/v1/cart/lines')
  Future<Cart> addCartLine({
    @Body() required CartLineInput body,
  });

  @PUT('/v1/cart/lines/{id}')
  Future<Cart> setCartLine({
    @Path('id') required String id,
    @Body() required CartLineQuantity body,
  });

  @DELETE('/v1/cart/lines/{id}')
  Future<Cart> removeCartLine({
    @Path('id') required String id,
  });

  @PUT('/v1/cart/lines/{id}/qty')
  Future<Cart> stepCartLine({
    @Path('id') required String id,
    @Body() required CartLineStep body,
  });

  @PUT('/v1/cart/checkout')
  Future<Cart> setCheckout({
    @Body() required CheckoutInput body,
  });
}

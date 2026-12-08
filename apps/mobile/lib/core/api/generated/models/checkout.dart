// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'delivery_mode.dart';
import 'pay_mode.dart';

part 'checkout.freezed.dart';
part 'checkout.g.dart';

@Freezed()
abstract class Checkout with _$Checkout {
  const factory Checkout({
    required String? customerId,
    required PayMode payMode,
    required DeliveryMode deliveryMode,
    required String? deliveryDate,
    required String transport,
    required String deliveryPlace,
    required String remarks,
  }) = _Checkout;
  
  factory Checkout.fromJson(Map<String, Object?> json) => _$CheckoutFromJson(json);
}

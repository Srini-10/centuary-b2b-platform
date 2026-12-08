// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'delivery_mode.dart';
import 'pay_mode.dart';

part 'checkout_input.freezed.dart';
part 'checkout_input.g.dart';

@Freezed()
abstract class CheckoutInput with _$CheckoutInput {
  const factory CheckoutInput({
    required String? customerId,
    required PayMode payMode,
    required DeliveryMode deliveryMode,
    required String? deliveryDate,
    required String transport,
    required String remarks,
    @Default('')
    String deliveryPlace,
  }) = _CheckoutInput;
  
  factory CheckoutInput.fromJson(Map<String, Object?> json) => _$CheckoutInputFromJson(json);
}

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'pay_method.dart';

part 'payment.freezed.dart';
part 'payment.g.dart';

@Freezed()
abstract class Payment with _$Payment {
  const factory Payment({
    required String id,
    required PayMethod method,
    required String ref,
    required num amount,
    required DateTime receivedAt,
    required String notes,
  }) = _Payment;
  
  factory Payment.fromJson(Map<String, Object?> json) => _$PaymentFromJson(json);
}

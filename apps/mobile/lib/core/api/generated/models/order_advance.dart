// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'pay_method.dart';

part 'order_advance.freezed.dart';
part 'order_advance.g.dart';

@Freezed()
abstract class OrderAdvance with _$OrderAdvance {
  const factory OrderAdvance({
    required PayMethod method,
    required String ref,
    required num amount,
    required DateTime at,
    required String notes,
  }) = _OrderAdvance;
  
  factory OrderAdvance.fromJson(Map<String, Object?> json) => _$OrderAdvanceFromJson(json);
}

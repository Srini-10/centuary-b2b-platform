// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'order_status.dart';

part 'customer_order.freezed.dart';
part 'customer_order.g.dart';

@Freezed()
abstract class CustomerOrder with _$CustomerOrder {
  const factory CustomerOrder({
    required String id,
    required String ref,
    required bool numbered,
    required DateTime placedAt,
    required DateTime? orderedAt,
    required int itemCount,
    required num value,
    required OrderStatus status,
  }) = _CustomerOrder;
  
  factory CustomerOrder.fromJson(Map<String, Object?> json) => _$CustomerOrderFromJson(json);
}

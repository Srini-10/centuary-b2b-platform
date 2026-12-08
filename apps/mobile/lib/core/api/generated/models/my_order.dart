// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'order_status.dart';

part 'my_order.freezed.dart';
part 'my_order.g.dart';

@Freezed()
abstract class MyOrder with _$MyOrder {
  const factory MyOrder({
    required String id,
    required String ref,
    required DateTime placedAt,
    required DateTime? orderedAt,
    required String business,
    required int itemCount,
    required num value,
    required OrderStatus status,
    @Default(0)
    num orderedMetres,
    @Default(0)
    num packedMetres,
  }) = _MyOrder;
  
  factory MyOrder.fromJson(Map<String, Object?> json) => _$MyOrderFromJson(json);
}

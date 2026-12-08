// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'placed_order_ref.dart';

part 'order_placed.freezed.dart';
part 'order_placed.g.dart';

@Freezed()
abstract class OrderPlaced with _$OrderPlaced {
  const factory OrderPlaced({
    required String id,
    required String ref,
    required String requestNo,
    required String business,
    required num total,
    required List<PlacedOrderRef> also,
  }) = _OrderPlaced;
  
  factory OrderPlaced.fromJson(Map<String, Object?> json) => _$OrderPlacedFromJson(json);
}

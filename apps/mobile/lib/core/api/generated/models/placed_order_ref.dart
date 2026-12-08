// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'placed_order_ref.freezed.dart';
part 'placed_order_ref.g.dart';

@Freezed()
abstract class PlacedOrderRef with _$PlacedOrderRef {
  const factory PlacedOrderRef({
    required String id,
    required String ref,
    required String requestNo,
    required num total,
  }) = _PlacedOrderRef;
  
  factory PlacedOrderRef.fromJson(Map<String, Object?> json) => _$PlacedOrderRefFromJson(json);
}

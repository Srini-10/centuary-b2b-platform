// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'cart_line_quantity.freezed.dart';
part 'cart_line_quantity.g.dart';

@Freezed()
abstract class CartLineQuantity with _$CartLineQuantity {
  const factory CartLineQuantity({
    required num qty,
    required num? tan,
    required num? cutPiece,
    required num? cutLen,
  }) = _CartLineQuantity;
  
  factory CartLineQuantity.fromJson(Map<String, Object?> json) => _$CartLineQuantityFromJson(json);
}

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'unit.dart';

part 'cart_line.freezed.dart';
part 'cart_line.g.dart';

@Freezed()
abstract class CartLine with _$CartLine {
  const factory CartLine({
    required String id,
    required String productId,
    required String name,
    required String shortNo,
    required Unit unit,
    required num price,
    required num gstRate,
    required String? imageUrl,
    required String? color,
    required String? size,
    required int? gsm,
    required num qty,
    required num? tan,
    required num? cutPiece,
    required num? cutLen,
  }) = _CartLine;
  
  factory CartLine.fromJson(Map<String, Object?> json) => _$CartLineFromJson(json);
}

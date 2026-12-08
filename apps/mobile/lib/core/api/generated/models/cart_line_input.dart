// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'cart_line_input.freezed.dart';
part 'cart_line_input.g.dart';

@Freezed()
abstract class CartLineInput with _$CartLineInput {
  const factory CartLineInput({
    required String productId,
    required num qty,
    required num? tan,
    required num? cutPiece,
    required num? cutLen,
    String? color,
    String? size,
    int? gsm,
  }) = _CartLineInput;
  
  factory CartLineInput.fromJson(Map<String, Object?> json) => _$CartLineInputFromJson(json);
}

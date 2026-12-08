// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'cart_line_step.freezed.dart';
part 'cart_line_step.g.dart';

@Freezed()
abstract class CartLineStep with _$CartLineStep {
  const factory CartLineStep({
    required num qty,
  }) = _CartLineStep;
  
  factory CartLineStep.fromJson(Map<String, Object?> json) => _$CartLineStepFromJson(json);
}

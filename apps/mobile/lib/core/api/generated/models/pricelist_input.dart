// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'pricelist_input.freezed.dart';
part 'pricelist_input.g.dart';

@Freezed()
abstract class PricelistInput with _$PricelistInput {
  const factory PricelistInput({
    required bool forSelf,
    required String? customerId,
    required String notes,
    required List<String> categoryIds,
  }) = _PricelistInput;
  
  factory PricelistInput.fromJson(Map<String, Object?> json) => _$PricelistInputFromJson(json);
}

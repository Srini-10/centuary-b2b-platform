// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'pricelist_category.freezed.dart';
part 'pricelist_category.g.dart';

@Freezed()
abstract class PricelistCategory with _$PricelistCategory {
  const factory PricelistCategory({
    required String id,
    required String name,
    num? productCount,
    String? priceRange,
  }) = _PricelistCategory;
  
  factory PricelistCategory.fromJson(Map<String, Object?> json) => _$PricelistCategoryFromJson(json);
}

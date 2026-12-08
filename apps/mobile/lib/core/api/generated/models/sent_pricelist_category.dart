// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'sent_pricelist_product.dart';

part 'sent_pricelist_category.freezed.dart';
part 'sent_pricelist_category.g.dart';

@Freezed()
abstract class SentPricelistCategory with _$SentPricelistCategory {
  const factory SentPricelistCategory({
    required String name,
    required List<SentPricelistProduct> products,
  }) = _SentPricelistCategory;
  
  factory SentPricelistCategory.fromJson(Map<String, Object?> json) => _$SentPricelistCategoryFromJson(json);
}

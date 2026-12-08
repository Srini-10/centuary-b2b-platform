// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'sent_pricelist_product.freezed.dart';
part 'sent_pricelist_product.g.dart';

@Freezed()
abstract class SentPricelistProduct with _$SentPricelistProduct {
  const factory SentPricelistProduct({
    required String shortNo,
    required String name,
    required num price,
    required String unit,
    num? gstRate,
    num? wth,
  }) = _SentPricelistProduct;
  
  factory SentPricelistProduct.fromJson(Map<String, Object?> json) => _$SentPricelistProductFromJson(json);
}

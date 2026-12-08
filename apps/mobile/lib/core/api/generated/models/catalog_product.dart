// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'unit.dart';

part 'catalog_product.freezed.dart';
part 'catalog_product.g.dart';

@Freezed()
abstract class CatalogProduct with _$CatalogProduct {
  const factory CatalogProduct({
    required String id,
    required String shortNo,
    required String name,
    required String? categoryId,
    required num wth,
    required Unit unit,
    required num price,
    required num gstRate,
    required bool batchEnabled,
    required String batch,
    required List<String> colors,
    required List<String> sizes,
    required List<int> gsm,
    required String description,
    required String? imageUrl,
    num? stockQty,
  }) = _CatalogProduct;
  
  factory CatalogProduct.fromJson(Map<String, Object?> json) => _$CatalogProductFromJson(json);
}

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'catalog_category.dart';
import 'catalog_product.dart';

part 'catalog.freezed.dart';
part 'catalog.g.dart';

@Freezed()
abstract class Catalog with _$Catalog {
  const factory Catalog({
    required List<CatalogCategory> categories,
    required List<CatalogProduct> products,
    required List<String> widths,
  }) = _Catalog;
  
  factory Catalog.fromJson(Map<String, Object?> json) => _$CatalogFromJson(json);
}

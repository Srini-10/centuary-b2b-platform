// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'catalog_category.freezed.dart';
part 'catalog_category.g.dart';

@Freezed()
abstract class CatalogCategory with _$CatalogCategory {
  const factory CatalogCategory({
    required String id,
    required String name,
  }) = _CatalogCategory;
  
  factory CatalogCategory.fromJson(Map<String, Object?> json) => _$CatalogCategoryFromJson(json);
}

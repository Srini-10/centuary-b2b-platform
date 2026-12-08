// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'top_product.freezed.dart';
part 'top_product.g.dart';

@Freezed()
abstract class TopProduct with _$TopProduct {
  const factory TopProduct({
    required String id,
    required String name,
    required String shortNo,
    required num metres,
  }) = _TopProduct;
  
  factory TopProduct.fromJson(Map<String, Object?> json) => _$TopProductFromJson(json);
}

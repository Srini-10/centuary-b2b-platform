// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'sample_product.freezed.dart';
part 'sample_product.g.dart';

@Freezed()
abstract class SampleProduct with _$SampleProduct {
  const factory SampleProduct({
    required String id,
    required String name,
    num? price,
    String? unit,
    String? shortNo,
  }) = _SampleProduct;
  
  factory SampleProduct.fromJson(Map<String, Object?> json) => _$SampleProductFromJson(json);
}

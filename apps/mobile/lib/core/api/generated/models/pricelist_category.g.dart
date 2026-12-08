// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'pricelist_category.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_PricelistCategory _$PricelistCategoryFromJson(Map<String, dynamic> json) =>
    _PricelistCategory(
      id: json['id'] as String,
      name: json['name'] as String,
      productCount: json['productCount'] as num?,
      priceRange: json['priceRange'] as String?,
    );

Map<String, dynamic> _$PricelistCategoryToJson(_PricelistCategory instance) =>
    <String, dynamic>{
      'id': instance.id,
      'name': instance.name,
      'productCount': instance.productCount,
      'priceRange': instance.priceRange,
    };

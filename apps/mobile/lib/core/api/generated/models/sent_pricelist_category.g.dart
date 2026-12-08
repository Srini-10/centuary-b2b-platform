// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'sent_pricelist_category.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_SentPricelistCategory _$SentPricelistCategoryFromJson(
  Map<String, dynamic> json,
) => _SentPricelistCategory(
  name: json['name'] as String,
  products: (json['products'] as List<dynamic>)
      .map((e) => SentPricelistProduct.fromJson(e as Map<String, dynamic>))
      .toList(),
);

Map<String, dynamic> _$SentPricelistCategoryToJson(
  _SentPricelistCategory instance,
) => <String, dynamic>{'name': instance.name, 'products': instance.products};

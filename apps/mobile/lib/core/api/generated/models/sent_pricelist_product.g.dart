// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'sent_pricelist_product.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_SentPricelistProduct _$SentPricelistProductFromJson(
  Map<String, dynamic> json,
) => _SentPricelistProduct(
  shortNo: json['shortNo'] as String,
  name: json['name'] as String,
  price: json['price'] as num,
  unit: json['unit'] as String,
  gstRate: json['gstRate'] as num?,
  wth: json['wth'] as num?,
);

Map<String, dynamic> _$SentPricelistProductToJson(
  _SentPricelistProduct instance,
) => <String, dynamic>{
  'shortNo': instance.shortNo,
  'name': instance.name,
  'price': instance.price,
  'unit': instance.unit,
  'gstRate': instance.gstRate,
  'wth': instance.wth,
};

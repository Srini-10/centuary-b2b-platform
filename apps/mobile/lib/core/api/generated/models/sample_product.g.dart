// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'sample_product.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_SampleProduct _$SampleProductFromJson(Map<String, dynamic> json) =>
    _SampleProduct(
      id: json['id'] as String,
      name: json['name'] as String,
      price: json['price'] as num?,
      unit: json['unit'] as String?,
      shortNo: json['shortNo'] as String?,
    );

Map<String, dynamic> _$SampleProductToJson(_SampleProduct instance) =>
    <String, dynamic>{
      'id': instance.id,
      'name': instance.name,
      'price': instance.price,
      'unit': instance.unit,
      'shortNo': instance.shortNo,
    };

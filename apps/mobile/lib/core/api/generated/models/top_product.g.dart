// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'top_product.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_TopProduct _$TopProductFromJson(Map<String, dynamic> json) => _TopProduct(
  id: json['id'] as String,
  name: json['name'] as String,
  shortNo: json['shortNo'] as String,
  metres: json['metres'] as num,
);

Map<String, dynamic> _$TopProductToJson(_TopProduct instance) =>
    <String, dynamic>{
      'id': instance.id,
      'name': instance.name,
      'shortNo': instance.shortNo,
      'metres': instance.metres,
    };

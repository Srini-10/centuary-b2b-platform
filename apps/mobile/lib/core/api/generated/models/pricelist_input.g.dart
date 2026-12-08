// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'pricelist_input.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_PricelistInput _$PricelistInputFromJson(Map<String, dynamic> json) =>
    _PricelistInput(
      forSelf: json['forSelf'] as bool,
      customerId: json['customerId'] as String?,
      notes: json['notes'] as String,
      categoryIds: (json['categoryIds'] as List<dynamic>)
          .map((e) => e as String)
          .toList(),
    );

Map<String, dynamic> _$PricelistInputToJson(_PricelistInput instance) =>
    <String, dynamic>{
      'forSelf': instance.forSelf,
      'customerId': instance.customerId,
      'notes': instance.notes,
      'categoryIds': instance.categoryIds,
    };

// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'sample_input.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_SampleInput _$SampleInputFromJson(Map<String, dynamic> json) => _SampleInput(
  forSelf: json['forSelf'] as bool,
  customerId: json['customerId'] as String?,
  notes: json['notes'] as String,
  productIds: (json['productIds'] as List<dynamic>)
      .map((e) => e as String)
      .toList(),
  colour: json['colour'] as String? ?? '',
);

Map<String, dynamic> _$SampleInputToJson(_SampleInput instance) =>
    <String, dynamic>{
      'forSelf': instance.forSelf,
      'customerId': instance.customerId,
      'notes': instance.notes,
      'productIds': instance.productIds,
      'colour': instance.colour,
    };

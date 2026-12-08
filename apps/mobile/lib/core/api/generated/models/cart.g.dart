// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cart.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_Cart _$CartFromJson(Map<String, dynamic> json) => _Cart(
  lines: (json['lines'] as List<dynamic>)
      .map((e) => CartLine.fromJson(e as Map<String, dynamic>))
      .toList(),
  checkout: Checkout.fromJson(json['checkout'] as Map<String, dynamic>),
  offers: (json['offers'] as List<dynamic>)
      .map((e) => ProformaOffer.fromJson(e as Map<String, dynamic>))
      .toList(),
  editing: json['editing'] == null
      ? null
      : CartEditing.fromJson(json['editing'] as Map<String, dynamic>),
);

Map<String, dynamic> _$CartToJson(_Cart instance) => <String, dynamic>{
  'lines': instance.lines,
  'checkout': instance.checkout,
  'offers': instance.offers,
  'editing': instance.editing,
};

// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cart_line_quantity.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_CartLineQuantity _$CartLineQuantityFromJson(Map<String, dynamic> json) =>
    _CartLineQuantity(
      qty: json['qty'] as num,
      tan: json['tan'] as num?,
      cutPiece: json['cutPiece'] as num?,
      cutLen: json['cutLen'] as num?,
    );

Map<String, dynamic> _$CartLineQuantityToJson(_CartLineQuantity instance) =>
    <String, dynamic>{
      'qty': instance.qty,
      'tan': instance.tan,
      'cutPiece': instance.cutPiece,
      'cutLen': instance.cutLen,
    };

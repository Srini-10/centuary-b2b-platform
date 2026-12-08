// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cart_line_input.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_CartLineInput _$CartLineInputFromJson(Map<String, dynamic> json) =>
    _CartLineInput(
      productId: json['productId'] as String,
      qty: json['qty'] as num,
      tan: json['tan'] as num?,
      cutPiece: json['cutPiece'] as num?,
      cutLen: json['cutLen'] as num?,
      color: json['color'] as String?,
      size: json['size'] as String?,
      gsm: (json['gsm'] as num?)?.toInt(),
    );

Map<String, dynamic> _$CartLineInputToJson(_CartLineInput instance) =>
    <String, dynamic>{
      'productId': instance.productId,
      'qty': instance.qty,
      'tan': instance.tan,
      'cutPiece': instance.cutPiece,
      'cutLen': instance.cutLen,
      'color': instance.color,
      'size': instance.size,
      'gsm': instance.gsm,
    };

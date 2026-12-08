// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cart_line.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_CartLine _$CartLineFromJson(Map<String, dynamic> json) => _CartLine(
  id: json['id'] as String,
  productId: json['productId'] as String,
  name: json['name'] as String,
  shortNo: json['shortNo'] as String,
  unit: Unit.fromJson(json['unit'] as String),
  price: json['price'] as num,
  gstRate: json['gstRate'] as num,
  imageUrl: json['imageUrl'] as String?,
  color: json['color'] as String?,
  size: json['size'] as String?,
  gsm: (json['gsm'] as num?)?.toInt(),
  qty: json['qty'] as num,
  tan: json['tan'] as num?,
  cutPiece: json['cutPiece'] as num?,
  cutLen: json['cutLen'] as num?,
);

Map<String, dynamic> _$CartLineToJson(_CartLine instance) => <String, dynamic>{
  'id': instance.id,
  'productId': instance.productId,
  'name': instance.name,
  'shortNo': instance.shortNo,
  'unit': _$UnitEnumMap[instance.unit]!,
  'price': instance.price,
  'gstRate': instance.gstRate,
  'imageUrl': instance.imageUrl,
  'color': instance.color,
  'size': instance.size,
  'gsm': instance.gsm,
  'qty': instance.qty,
  'tan': instance.tan,
  'cutPiece': instance.cutPiece,
  'cutLen': instance.cutLen,
};

const _$UnitEnumMap = {
  Unit.meters: 'Meters',
  Unit.kgs: 'Kgs',
  Unit.pieces: 'Pieces',
  Unit.pairs: 'Pairs',
  Unit.bundles: 'Bundles',
  Unit.$unknown: r'$unknown',
};

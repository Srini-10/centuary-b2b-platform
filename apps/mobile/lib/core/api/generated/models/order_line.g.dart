// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_line.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_OrderLine _$OrderLineFromJson(Map<String, dynamic> json) => _OrderLine(
  id: json['id'] as String,
  productId: json['productId'] as String,
  name: json['name'] as String,
  shortNo: json['shortNo'] as String,
  unit: Unit.fromJson(json['unit'] as String),
  color: json['color'] as String?,
  size: json['size'] as String?,
  gsm: (json['gsm'] as num?)?.toInt(),
  qty: json['qty'] as num,
  price: json['price'] as num,
  tan: json['tan'] as num?,
  cutPiece: json['cutPiece'] as num?,
  cutLen: json['cutLen'] as num?,
  lineStatus: LineStatus.fromJson(json['lineStatus'] as String),
  rejectReason: json['rejectReason'] as String,
);

Map<String, dynamic> _$OrderLineToJson(_OrderLine instance) =>
    <String, dynamic>{
      'id': instance.id,
      'productId': instance.productId,
      'name': instance.name,
      'shortNo': instance.shortNo,
      'unit': _$UnitEnumMap[instance.unit]!,
      'color': instance.color,
      'size': instance.size,
      'gsm': instance.gsm,
      'qty': instance.qty,
      'price': instance.price,
      'tan': instance.tan,
      'cutPiece': instance.cutPiece,
      'cutLen': instance.cutLen,
      'lineStatus': _$LineStatusEnumMap[instance.lineStatus]!,
      'rejectReason': instance.rejectReason,
    };

const _$UnitEnumMap = {
  Unit.meters: 'Meters',
  Unit.kgs: 'Kgs',
  Unit.pieces: 'Pieces',
  Unit.pairs: 'Pairs',
  Unit.bundles: 'Bundles',
  Unit.$unknown: r'$unknown',
};

const _$LineStatusEnumMap = {
  LineStatus.approved: 'approved',
  LineStatus.rejected: 'rejected',
  LineStatus.$unknown: r'$unknown',
};

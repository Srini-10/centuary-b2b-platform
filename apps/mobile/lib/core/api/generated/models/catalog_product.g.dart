// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'catalog_product.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_CatalogProduct _$CatalogProductFromJson(
  Map<String, dynamic> json,
) => _CatalogProduct(
  id: json['id'] as String,
  shortNo: json['shortNo'] as String,
  name: json['name'] as String,
  categoryId: json['categoryId'] as String?,
  wth: json['wth'] as num,
  unit: Unit.fromJson(json['unit'] as String),
  price: json['price'] as num,
  gstRate: json['gstRate'] as num,
  batchEnabled: json['batchEnabled'] as bool,
  batch: json['batch'] as String,
  colors: (json['colors'] as List<dynamic>).map((e) => e as String).toList(),
  sizes: (json['sizes'] as List<dynamic>).map((e) => e as String).toList(),
  gsm: (json['gsm'] as List<dynamic>).map((e) => (e as num).toInt()).toList(),
  description: json['description'] as String,
  imageUrl: json['imageUrl'] as String?,
  stockQty: json['stockQty'] as num?,
);

Map<String, dynamic> _$CatalogProductToJson(_CatalogProduct instance) =>
    <String, dynamic>{
      'id': instance.id,
      'shortNo': instance.shortNo,
      'name': instance.name,
      'categoryId': instance.categoryId,
      'wth': instance.wth,
      'unit': _$UnitEnumMap[instance.unit]!,
      'price': instance.price,
      'gstRate': instance.gstRate,
      'batchEnabled': instance.batchEnabled,
      'batch': instance.batch,
      'colors': instance.colors,
      'sizes': instance.sizes,
      'gsm': instance.gsm,
      'description': instance.description,
      'imageUrl': instance.imageUrl,
      'stockQty': instance.stockQty,
    };

const _$UnitEnumMap = {
  Unit.meters: 'Meters',
  Unit.kgs: 'Kgs',
  Unit.pieces: 'Pieces',
  Unit.pairs: 'Pairs',
  Unit.bundles: 'Bundles',
  Unit.$unknown: r'$unknown',
};

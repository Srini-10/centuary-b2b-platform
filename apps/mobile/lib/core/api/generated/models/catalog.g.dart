// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'catalog.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_Catalog _$CatalogFromJson(Map<String, dynamic> json) => _Catalog(
  categories: (json['categories'] as List<dynamic>)
      .map((e) => CatalogCategory.fromJson(e as Map<String, dynamic>))
      .toList(),
  products: (json['products'] as List<dynamic>)
      .map((e) => CatalogProduct.fromJson(e as Map<String, dynamic>))
      .toList(),
  widths: (json['widths'] as List<dynamic>).map((e) => e as String).toList(),
);

Map<String, dynamic> _$CatalogToJson(_Catalog instance) => <String, dynamic>{
  'categories': instance.categories,
  'products': instance.products,
  'widths': instance.widths,
};

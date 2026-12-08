// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'my_order_page.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_MyOrderPage _$MyOrderPageFromJson(Map<String, dynamic> json) => _MyOrderPage(
  items: (json['items'] as List<dynamic>)
      .map((e) => MyOrder.fromJson(e as Map<String, dynamic>))
      .toList(),
  total: (json['total'] as num).toInt(),
);

Map<String, dynamic> _$MyOrderPageToJson(_MyOrderPage instance) =>
    <String, dynamic>{'items': instance.items, 'total': instance.total};

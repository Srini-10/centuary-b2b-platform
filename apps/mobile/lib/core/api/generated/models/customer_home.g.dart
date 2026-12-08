// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'customer_home.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_CustomerHome _$CustomerHomeFromJson(Map<String, dynamic> json) =>
    _CustomerHome(
      activeOrders: (json['activeOrders'] as num).toInt(),
      outstanding: json['outstanding'] as num,
      recentOrders: (json['recentOrders'] as List<dynamic>)
          .map((e) => MyOrder.fromJson(e as Map<String, dynamic>))
          .toList(),
    );

Map<String, dynamic> _$CustomerHomeToJson(_CustomerHome instance) =>
    <String, dynamic>{
      'activeOrders': instance.activeOrders,
      'outstanding': instance.outstanding,
      'recentOrders': instance.recentOrders,
    };

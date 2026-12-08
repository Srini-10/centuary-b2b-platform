// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'agent_top_customer.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_AgentTopCustomer _$AgentTopCustomerFromJson(Map<String, dynamic> json) =>
    _AgentTopCustomer(
      id: json['id'] as String,
      business: json['business'] as String,
      city: json['city'] as String,
      orders: (json['orders'] as num).toInt(),
      value: json['value'] as num,
    );

Map<String, dynamic> _$AgentTopCustomerToJson(_AgentTopCustomer instance) =>
    <String, dynamic>{
      'id': instance.id,
      'business': instance.business,
      'city': instance.city,
      'orders': instance.orders,
      'value': instance.value,
    };

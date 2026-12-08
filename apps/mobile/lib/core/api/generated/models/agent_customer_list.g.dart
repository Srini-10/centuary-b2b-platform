// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'agent_customer_list.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_AgentCustomerList _$AgentCustomerListFromJson(Map<String, dynamic> json) =>
    _AgentCustomerList(
      items: (json['items'] as List<dynamic>)
          .map((e) => AgentCustomer.fromJson(e as Map<String, dynamic>))
          .toList(),
    );

Map<String, dynamic> _$AgentCustomerListToJson(_AgentCustomerList instance) =>
    <String, dynamic>{'items': instance.items};

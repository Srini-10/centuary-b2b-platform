// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'agent_home.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_AgentHome _$AgentHomeFromJson(Map<String, dynamic> json) => _AgentHome(
  customers: (json['customers'] as num).toInt(),
  activeCustomers: (json['activeCustomers'] as num).toInt(),
  ordersThisMonth: (json['ordersThisMonth'] as num).toInt(),
  monthlySales: json['monthlySales'] as num,
  billed: json['billed'] as num,
  received: json['received'] as num,
  pending: json['pending'] as num,
  parties: (json['parties'] as num).toInt(),
  debtors: (json['debtors'] as List<dynamic>)
      .map((e) => AgentDebtor.fromJson(e as Map<String, dynamic>))
      .toList(),
  topCustomers: (json['topCustomers'] as List<dynamic>)
      .map((e) => AgentTopCustomer.fromJson(e as Map<String, dynamic>))
      .toList(),
  trend: (json['trend'] as List<dynamic>)
      .map((e) => TrendPoint.fromJson(e as Map<String, dynamic>))
      .toList(),
);

Map<String, dynamic> _$AgentHomeToJson(_AgentHome instance) =>
    <String, dynamic>{
      'customers': instance.customers,
      'activeCustomers': instance.activeCustomers,
      'ordersThisMonth': instance.ordersThisMonth,
      'monthlySales': instance.monthlySales,
      'billed': instance.billed,
      'received': instance.received,
      'pending': instance.pending,
      'parties': instance.parties,
      'debtors': instance.debtors,
      'topCustomers': instance.topCustomers,
      'trend': instance.trend,
    };

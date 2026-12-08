// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'agent_outstanding.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_AgentOutstanding _$AgentOutstandingFromJson(Map<String, dynamic> json) =>
    _AgentOutstanding(
      outstanding: json['outstanding'] as num,
      receipts: json['receipts'] as num,
      avgDays: json['avgDays'] as num?,
      latePayers: (json['latePayers'] as num).toInt(),
      creditDays: (json['creditDays'] as num).toInt(),
      remindersOn: json['remindersOn'] as bool,
      customers: (json['customers'] as List<dynamic>)
          .map((e) => OutstandingCustomer.fromJson(e as Map<String, dynamic>))
          .toList(),
    );

Map<String, dynamic> _$AgentOutstandingToJson(_AgentOutstanding instance) =>
    <String, dynamic>{
      'outstanding': instance.outstanding,
      'receipts': instance.receipts,
      'avgDays': instance.avgDays,
      'latePayers': instance.latePayers,
      'creditDays': instance.creditDays,
      'remindersOn': instance.remindersOn,
      'customers': instance.customers,
    };

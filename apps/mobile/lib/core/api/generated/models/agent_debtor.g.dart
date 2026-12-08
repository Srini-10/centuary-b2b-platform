// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'agent_debtor.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_AgentDebtor _$AgentDebtorFromJson(Map<String, dynamic> json) => _AgentDebtor(
  id: json['id'] as String,
  business: json['business'] as String,
  amount: json['amount'] as num,
  latePayer: json['latePayer'] as bool,
);

Map<String, dynamic> _$AgentDebtorToJson(_AgentDebtor instance) =>
    <String, dynamic>{
      'id': instance.id,
      'business': instance.business,
      'amount': instance.amount,
      'latePayer': instance.latePayer,
    };

// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'customer_agent.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_CustomerAgent _$CustomerAgentFromJson(Map<String, dynamic> json) =>
    _CustomerAgent(
      name: json['name'] as String,
      agency: json['agency'] as String,
      mobile: json['mobile'] as String,
      territory: json['territory'] as String,
    );

Map<String, dynamic> _$CustomerAgentToJson(_CustomerAgent instance) =>
    <String, dynamic>{
      'name': instance.name,
      'agency': instance.agency,
      'mobile': instance.mobile,
      'territory': instance.territory,
    };

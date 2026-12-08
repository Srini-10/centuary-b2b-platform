// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'agent_profile.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_AgentProfile _$AgentProfileFromJson(Map<String, dynamic> json) =>
    _AgentProfile(
      loginId: json['loginId'] as String,
      name: json['name'] as String,
      agency: json['agency'] as String,
      gstPan: json['gstPan'] as String,
      mobile: json['mobile'] as String,
      territory: json['territory'] as String,
      address: json['address'] as String,
      joinedOn: DateTime.parse(json['joinedOn'] as String),
    );

Map<String, dynamic> _$AgentProfileToJson(_AgentProfile instance) =>
    <String, dynamic>{
      'loginId': instance.loginId,
      'name': instance.name,
      'agency': instance.agency,
      'gstPan': instance.gstPan,
      'mobile': instance.mobile,
      'territory': instance.territory,
      'address': instance.address,
      'joinedOn': instance.joinedOn.toIso8601String(),
    };

// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'app_login.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_AppLogin _$AppLoginFromJson(Map<String, dynamic> json) => _AppLogin(
  role: AppRole.fromJson(json['role'] as String),
  loginId: json['loginId'] as String,
  password: json['password'] as String,
);

Map<String, dynamic> _$AppLoginToJson(_AppLogin instance) => <String, dynamic>{
  'role': _$AppRoleEnumMap[instance.role]!,
  'loginId': instance.loginId,
  'password': instance.password,
};

const _$AppRoleEnumMap = {
  AppRole.agent: 'agent',
  AppRole.customer: 'customer',
  AppRole.$unknown: r'$unknown',
};

// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'bank.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_Bank _$BankFromJson(Map<String, dynamic> json) => _Bank(
  name: json['name'] as String,
  account: json['account'] as String,
  branchIfsc: json['branchIfsc'] as String,
);

Map<String, dynamic> _$BankToJson(_Bank instance) => <String, dynamic>{
  'name': instance.name,
  'account': instance.account,
  'branchIfsc': instance.branchIfsc,
};

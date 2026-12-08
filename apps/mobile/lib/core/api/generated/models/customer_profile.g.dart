// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'customer_profile.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_CustomerProfile _$CustomerProfileFromJson(Map<String, dynamic> json) =>
    _CustomerProfile(
      loginId: json['loginId'] as String,
      business: json['business'] as String,
      contact: json['contact'] as String,
      mobile: json['mobile'] as String,
      email: json['email'] as String?,
      gstNo: json['gstNo'] as String?,
      address: json['address'] as String,
      city: json['city'] as String,
      memberSince: DateTime.parse(json['memberSince'] as String),
      agent: json['agent'] == null
          ? null
          : CustomerAgent.fromJson(json['agent'] as Map<String, dynamic>),
    );

Map<String, dynamic> _$CustomerProfileToJson(_CustomerProfile instance) =>
    <String, dynamic>{
      'loginId': instance.loginId,
      'business': instance.business,
      'contact': instance.contact,
      'mobile': instance.mobile,
      'email': instance.email,
      'gstNo': instance.gstNo,
      'address': instance.address,
      'city': instance.city,
      'memberSince': instance.memberSince.toIso8601String(),
      'agent': instance.agent,
    };

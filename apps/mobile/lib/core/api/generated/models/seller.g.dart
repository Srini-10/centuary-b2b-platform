// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'seller.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_Seller _$SellerFromJson(Map<String, dynamic> json) => _Seller(
  name: json['name'] as String,
  office: json['office'] as String,
  addr: json['addr'] as String,
  gstin: json['gstin'] as String,
  phone: json['phone'] as String,
  mobile: json['mobile'] as String,
  offMobile: json['offMobile'] as String,
  email: json['email'] as String,
  jurisdiction: json['jurisdiction'] as String,
  cin: json['cin'] as String?,
  udyam: json['udyam'] as String?,
  bank: json['bank'] == null
      ? null
      : Bank.fromJson(json['bank'] as Map<String, dynamic>),
);

Map<String, dynamic> _$SellerToJson(_Seller instance) => <String, dynamic>{
  'name': instance.name,
  'office': instance.office,
  'addr': instance.addr,
  'gstin': instance.gstin,
  'phone': instance.phone,
  'mobile': instance.mobile,
  'offMobile': instance.offMobile,
  'email': instance.email,
  'jurisdiction': instance.jurisdiction,
  'cin': instance.cin,
  'udyam': instance.udyam,
  'bank': instance.bank,
};

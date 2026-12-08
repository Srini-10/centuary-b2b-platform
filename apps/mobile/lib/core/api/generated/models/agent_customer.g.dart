// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'agent_customer.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_AgentCustomer _$AgentCustomerFromJson(Map<String, dynamic> json) =>
    _AgentCustomer(
      id: json['id'] as String,
      loginId: json['loginId'] as String,
      business: json['business'] as String,
      contact: json['contact'] as String,
      mobile: json['mobile'] as String,
      gstNo: json['gstNo'] as String?,
      city: json['city'] as String,
      address: json['address'] as String,
      status: RecordStatus.fromJson(json['status'] as String),
      outstanding: json['outstanding'] as num,
      orders: (json['orders'] as num).toInt(),
      avgPaymentDays: (json['avgPaymentDays'] as num?)?.toInt(),
      lateInvoices: (json['lateInvoices'] as num).toInt(),
      latePayer: json['latePayer'] as bool,
    );

Map<String, dynamic> _$AgentCustomerToJson(_AgentCustomer instance) =>
    <String, dynamic>{
      'id': instance.id,
      'loginId': instance.loginId,
      'business': instance.business,
      'contact': instance.contact,
      'mobile': instance.mobile,
      'gstNo': instance.gstNo,
      'city': instance.city,
      'address': instance.address,
      'status': _$RecordStatusEnumMap[instance.status]!,
      'outstanding': instance.outstanding,
      'orders': instance.orders,
      'avgPaymentDays': instance.avgPaymentDays,
      'lateInvoices': instance.lateInvoices,
      'latePayer': instance.latePayer,
    };

const _$RecordStatusEnumMap = {
  RecordStatus.active: 'active',
  RecordStatus.inactive: 'inactive',
  RecordStatus.$unknown: r'$unknown',
};

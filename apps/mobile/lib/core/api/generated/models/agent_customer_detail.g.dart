// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'agent_customer_detail.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_AgentCustomerDetail _$AgentCustomerDetailFromJson(Map<String, dynamic> json) =>
    _AgentCustomerDetail(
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
      topProducts: (json['topProducts'] as List<dynamic>)
          .map((e) => TopProduct.fromJson(e as Map<String, dynamic>))
          .toList(),
      orderHistory: (json['orderHistory'] as List<dynamic>)
          .map((e) => CustomerOrder.fromJson(e as Map<String, dynamic>))
          .toList(),
    );

Map<String, dynamic> _$AgentCustomerDetailToJson(
  _AgentCustomerDetail instance,
) => <String, dynamic>{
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
  'topProducts': instance.topProducts,
  'orderHistory': instance.orderHistory,
};

const _$RecordStatusEnumMap = {
  RecordStatus.active: 'active',
  RecordStatus.inactive: 'inactive',
  RecordStatus.$unknown: r'$unknown',
};

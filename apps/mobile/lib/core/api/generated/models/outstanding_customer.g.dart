// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'outstanding_customer.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_OutstandingCustomer _$OutstandingCustomerFromJson(Map<String, dynamic> json) =>
    _OutstandingCustomer(
      id: json['id'] as String,
      business: json['business'] as String,
      amount: json['amount'] as num,
      openInvoices: (json['openInvoices'] as num).toInt(),
      avgDays: json['avgDays'] as num?,
      reminder: json['reminder'] == null
          ? null
          : Reminder.fromJson(json['reminder'] as Map<String, dynamic>),
    );

Map<String, dynamic> _$OutstandingCustomerToJson(
  _OutstandingCustomer instance,
) => <String, dynamic>{
  'id': instance.id,
  'business': instance.business,
  'amount': instance.amount,
  'openInvoices': instance.openInvoices,
  'avgDays': instance.avgDays,
  'reminder': instance.reminder,
};

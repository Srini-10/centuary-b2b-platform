// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'my_invoice.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_MyInvoice _$MyInvoiceFromJson(Map<String, dynamic> json) => _MyInvoice(
  id: json['id'] as String,
  number: json['number'] as String,
  date: DateTime.parse(json['date'] as String),
  orderRef: json['orderRef'] as String,
  customerId: json['customerId'] as String,
  business: json['business'] as String,
  total: json['total'] as num,
  paid: json['paid'] as num,
  payStatus: PayStatus.fromJson(json['payStatus'] as String),
  reminder: json['reminder'] == null
      ? null
      : Reminder.fromJson(json['reminder'] as Map<String, dynamic>),
);

Map<String, dynamic> _$MyInvoiceToJson(_MyInvoice instance) =>
    <String, dynamic>{
      'id': instance.id,
      'number': instance.number,
      'date': instance.date.toIso8601String(),
      'orderRef': instance.orderRef,
      'customerId': instance.customerId,
      'business': instance.business,
      'total': instance.total,
      'paid': instance.paid,
      'payStatus': _$PayStatusEnumMap[instance.payStatus]!,
      'reminder': instance.reminder,
    };

const _$PayStatusEnumMap = {
  PayStatus.pendingPayment: 'Pending Payment',
  PayStatus.partiallyPaid: 'Partially Paid',
  PayStatus.fullyPaid: 'Fully Paid',
  PayStatus.verified: 'Verified',
  PayStatus.closed: 'Closed',
  PayStatus.$unknown: r'$unknown',
};

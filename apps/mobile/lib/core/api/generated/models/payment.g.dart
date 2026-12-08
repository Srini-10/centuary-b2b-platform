// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'payment.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_Payment _$PaymentFromJson(Map<String, dynamic> json) => _Payment(
  id: json['id'] as String,
  method: PayMethod.fromJson(json['method'] as String),
  ref: json['ref'] as String,
  amount: json['amount'] as num,
  receivedAt: DateTime.parse(json['receivedAt'] as String),
  notes: json['notes'] as String,
);

Map<String, dynamic> _$PaymentToJson(_Payment instance) => <String, dynamic>{
  'id': instance.id,
  'method': _$PayMethodEnumMap[instance.method]!,
  'ref': instance.ref,
  'amount': instance.amount,
  'receivedAt': instance.receivedAt.toIso8601String(),
  'notes': instance.notes,
};

const _$PayMethodEnumMap = {
  PayMethod.bankTransfer: 'Bank Transfer',
  PayMethod.upi: 'UPI',
  PayMethod.neft: 'NEFT',
  PayMethod.rtgs: 'RTGS',
  PayMethod.cheque: 'Cheque',
  PayMethod.cash: 'Cash',
  PayMethod.$unknown: r'$unknown',
};

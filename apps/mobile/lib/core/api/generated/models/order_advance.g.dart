// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_advance.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_OrderAdvance _$OrderAdvanceFromJson(Map<String, dynamic> json) =>
    _OrderAdvance(
      method: PayMethod.fromJson(json['method'] as String),
      ref: json['ref'] as String,
      amount: json['amount'] as num,
      at: DateTime.parse(json['at'] as String),
      notes: json['notes'] as String,
    );

Map<String, dynamic> _$OrderAdvanceToJson(_OrderAdvance instance) =>
    <String, dynamic>{
      'method': _$PayMethodEnumMap[instance.method]!,
      'ref': instance.ref,
      'amount': instance.amount,
      'at': instance.at.toIso8601String(),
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

// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'advance.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_Advance _$AdvanceFromJson(Map<String, dynamic> json) => _Advance(
  method: PayMethod.fromJson(json['method'] as String),
  ref: json['ref'] as String,
  amount: json['amount'] as num,
  at: DateTime.parse(json['at'] as String),
  notes: json['notes'] as String,
);

Map<String, dynamic> _$AdvanceToJson(_Advance instance) => <String, dynamic>{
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

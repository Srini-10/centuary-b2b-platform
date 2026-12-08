// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'tally_ledger_row_output.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_TallyLedgerRowOutput _$TallyLedgerRowOutputFromJson(
  Map<String, dynamic> json,
) => _TallyLedgerRowOutput(
  label: json['label'] as String,
  amount: json['amount'] as num,
  kind: TallyLedgerRowOutputKind.fromJson(json['kind'] as String),
  pct: json['pct'] as num? ?? 0,
);

Map<String, dynamic> _$TallyLedgerRowOutputToJson(
  _TallyLedgerRowOutput instance,
) => <String, dynamic>{
  'label': instance.label,
  'amount': instance.amount,
  'kind': _$TallyLedgerRowOutputKindEnumMap[instance.kind]!,
  'pct': instance.pct,
};

const _$TallyLedgerRowOutputKindEnumMap = {
  TallyLedgerRowOutputKind.discount: 'discount',
  TallyLedgerRowOutputKind.charge: 'charge',
  TallyLedgerRowOutputKind.tax: 'tax',
  TallyLedgerRowOutputKind.roundOff: 'roundOff',
  TallyLedgerRowOutputKind.$unknown: r'$unknown',
};

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'tally_ledger_row_output_kind.dart';

part 'tally_ledger_row_output.freezed.dart';
part 'tally_ledger_row_output.g.dart';

@Freezed()
abstract class TallyLedgerRowOutput with _$TallyLedgerRowOutput {
  const factory TallyLedgerRowOutput({
    required String label,
    required num amount,
    required TallyLedgerRowOutputKind kind,
    @Default(0)
    num pct,
  }) = _TallyLedgerRowOutput;
  
  factory TallyLedgerRowOutput.fromJson(Map<String, Object?> json) => _$TallyLedgerRowOutputFromJson(json);
}

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'offers.dart';
import 'tally_ledger_row_output.dart';

part 'invoice_figures.freezed.dart';
part 'invoice_figures.g.dart';

@Freezed()
abstract class InvoiceFigures with _$InvoiceFigures {
  const factory InvoiceFigures({
    required num goods,
    required num discountPct,
    required num discount,
    required num proformaPct,
    required num proformaDiscount,
    required num taxable,
    required num cgst,
    required num sgst,
    required num total,
    num? roundOff,
    List<TallyLedgerRowOutput>? ledgerRows,
    List<Offers>? offers,
    @Default(0)
    num igst,
  }) = _InvoiceFigures;
  
  factory InvoiceFigures.fromJson(Map<String, Object?> json) => _$InvoiceFiguresFromJson(json);
}

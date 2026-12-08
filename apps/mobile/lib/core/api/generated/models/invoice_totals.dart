// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'invoice_totals.freezed.dart';
part 'invoice_totals.g.dart';

@Freezed()
abstract class InvoiceTotals with _$InvoiceTotals {
  const factory InvoiceTotals({
    required num subtotal,
    required num discountPct,
    required num discount,
    required num proformaPct,
    required num proformaDiscount,
    required num taxable,
    required num cgst,
    required num sgst,
    required num total,
    num? roundOff,
    @Default(0)
    num igst,
  }) = _InvoiceTotals;
  
  factory InvoiceTotals.fromJson(Map<String, Object?> json) => _$InvoiceTotalsFromJson(json);
}

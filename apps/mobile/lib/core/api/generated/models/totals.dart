// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'applied_offer.dart';

part 'totals.freezed.dart';
part 'totals.g.dart';

@Freezed()
abstract class Totals with _$Totals {
  const factory Totals({
    required num subtotal,
    required num discountPct,
    required num discount,
    required num taxable,
    required num cgst,
    required num sgst,
    required num igst,
    required num gst,
    required num total,
    required num proformaPct,
    required num proformaDiscount,
    List<AppliedOffer>? offers,
  }) = _Totals;
  
  factory Totals.fromJson(Map<String, Object?> json) => _$TotalsFromJson(json);
}

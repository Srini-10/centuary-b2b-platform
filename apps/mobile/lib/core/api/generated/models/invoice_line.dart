// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'invoice_part.dart';

part 'invoice_line.freezed.dart';
part 'invoice_line.g.dart';

@Freezed()
abstract class InvoiceLine with _$InvoiceLine {
  const factory InvoiceLine({
    required String lNo,
    required String orderNo,
    required String desc,
    required String bale,
    required String pieces,
    required num metres,
    required num rate,
    required num amount,
    required List<InvoicePart> parts,
    num? gstRate,
    String? hsn,
  }) = _InvoiceLine;
  
  factory InvoiceLine.fromJson(Map<String, Object?> json) => _$InvoiceLineFromJson(json);
}

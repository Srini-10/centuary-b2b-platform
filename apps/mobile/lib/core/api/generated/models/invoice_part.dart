// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'invoice_part.freezed.dart';
part 'invoice_part.g.dart';

@Freezed()
abstract class InvoicePart with _$InvoicePart {
  const factory InvoicePart({
    required String lNo,
    required String pieces,
    required num metres,
  }) = _InvoicePart;
  
  factory InvoicePart.fromJson(Map<String, Object?> json) => _$InvoicePartFromJson(json);
}

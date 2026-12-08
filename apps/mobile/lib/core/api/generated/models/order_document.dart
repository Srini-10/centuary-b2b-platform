// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'invoice_source.dart';

part 'order_document.freezed.dart';
part 'order_document.g.dart';

@Freezed()
abstract class OrderDocument with _$OrderDocument {
  const factory OrderDocument({
    required String id,
    required InvoiceSource source,
    required String ref,
    required String? slipId,
    required String? slipRef,
  }) = _OrderDocument;
  
  factory OrderDocument.fromJson(Map<String, Object?> json) => _$OrderDocumentFromJson(json);
}

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'my_invoice.dart';

part 'my_invoices.freezed.dart';
part 'my_invoices.g.dart';

@Freezed()
abstract class MyInvoices with _$MyInvoices {
  const factory MyInvoices({
    required List<MyInvoice> items,
    required bool remindersOn,
  }) = _MyInvoices;
  
  factory MyInvoices.fromJson(Map<String, Object?> json) => _$MyInvoicesFromJson(json);
}

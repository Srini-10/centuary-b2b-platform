// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'pay_status.dart';
import 'reminder.dart';

part 'my_invoice.freezed.dart';
part 'my_invoice.g.dart';

@Freezed()
abstract class MyInvoice with _$MyInvoice {
  const factory MyInvoice({
    required String id,
    required String number,
    required DateTime date,
    required String orderRef,
    required String customerId,
    required String business,
    required num total,
    required num paid,
    required PayStatus payStatus,
    required Reminder? reminder,
  }) = _MyInvoice;
  
  factory MyInvoice.fromJson(Map<String, Object?> json) => _$MyInvoiceFromJson(json);
}

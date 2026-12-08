// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'invoice_line.dart';
import 'invoice_totals.dart';
import 'pay_status.dart';
import 'payment.dart';
import 'reminder.dart';
import 'seller.dart';
import 'tally_ledger_row_output.dart';

part 'my_invoice_detail.freezed.dart';
part 'my_invoice_detail.g.dart';

@Freezed()
abstract class MyInvoiceDetail with _$MyInvoiceDetail {
  const factory MyInvoiceDetail({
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
    required String? gstNo,
    required InvoiceTotals totals,
    required bool remindersOn,
    required Seller seller,
    @Default([])
    List<Payment> payments,
    String? pdfUrl,
    List<InvoiceLine>? lines,
    List<TallyLedgerRowOutput>? ledgerRows,
    String? irn,
    String? ackNo,
    String? ackDate,
    String? qrCode,
    String? eWayBillNo,
    String? dispatchDocNo,
    String? baleNo,
    String? deliveryNote,
    String? deliveryNoteDate,
    DateTime? orderDate,
    String? agentName,
    String? paymentTerms,
  }) = _MyInvoiceDetail;
  
  factory MyInvoiceDetail.fromJson(Map<String, Object?> json) => _$MyInvoiceDetailFromJson(json);
}

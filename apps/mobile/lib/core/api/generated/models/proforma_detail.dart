// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'advance.dart';
import 'customer2.dart';
import 'head.dart';
import 'invoice_figures.dart';
import 'invoice_line.dart';
import 'order_status.dart';
import 'pay_mode.dart';
import 'pay_status.dart';
import 'payment.dart';
import 'proforma_detail_source.dart';
import 'seller.dart';

part 'proforma_detail.freezed.dart';
part 'proforma_detail.g.dart';

@Freezed()
abstract class ProformaDetail with _$ProformaDetail {
  const factory ProformaDetail({
    required String? orderId,
    required String orderRef,
    required DateTime? orderDate,
    required OrderStatus? orderStatus,
    required String? slipId,
    required String slipRef,
    required DateTime date,
    required String? deliveryNote,
    required String? deliveryNoteDate,
    required String? baleNo,
    required String? eWayBillNo,
    required PayMode payMode,
    required PayStatus payStatus,
    required String? tallyInvoiceId,
    required String? tallyInvoiceNumber,
    required Seller seller,
    required Customer2 customer,
    required Head head,
    required List<InvoiceLine> lines,
    required num orderedMetres,
    required num packedMetres,
    required InvoiceFigures figures,
    required Advance? advance,
    required num paid,
    required num balanceDue,
    required List<Payment> payments,
    required String narration,
    String? id,
    ProformaDetailSource? source,
    String? tallyNumber,
    String? dispatchDocNo,
    String? paymentTerms,
  }) = _ProformaDetail;
  
  factory ProformaDetail.fromJson(Map<String, Object?> json) => _$ProformaDetailFromJson(json);
}

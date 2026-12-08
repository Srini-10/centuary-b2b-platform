// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'order_status.dart';
import 'pay_mode.dart';
import 'pay_status.dart';
import 'proforma_row_source.dart';

part 'proforma_row.freezed.dart';
part 'proforma_row.g.dart';

@Freezed()
abstract class ProformaRow with _$ProformaRow {
  const factory ProformaRow({
    required String? orderId,
    required String orderRef,
    required String? slipId,
    required String slipRef,
    required DateTime date,
    required String? customerId,
    required String business,
    required PayMode payMode,
    required OrderStatus? orderStatus,
    required num orderedMetres,
    required num packedMetres,
    required num total,
    required num paid,
    required PayStatus payStatus,
    required String? tallyInvoiceId,
    required String? tallyInvoiceNumber,
    String? id,
    ProformaRowSource? source,
    String? tallyNumber,
  }) = _ProformaRow;
  
  factory ProformaRow.fromJson(Map<String, Object?> json) => _$ProformaRowFromJson(json);
}

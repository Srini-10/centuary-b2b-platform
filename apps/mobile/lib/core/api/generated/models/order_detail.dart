// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'delivery_mode.dart';
import 'order_advance.dart';
import 'order_agent.dart';
import 'order_document.dart';
import 'order_line.dart';
import 'order_party.dart';
import 'order_proforma.dart';
import 'order_slip.dart';
import 'order_status.dart';
import 'order_tally.dart';
import 'pay_mode.dart';
import 'timeline_step.dart';
import 'totals.dart';

part 'order_detail.freezed.dart';
part 'order_detail.g.dart';

@Freezed()
abstract class OrderDetail with _$OrderDetail {
  const factory OrderDetail({
    required String holdReason,
    required Totals totals,
    required String ref,
    required String requestNo,
    required int version,
    required OrderStatus status,
    required DateTime placedAt,
    required DateTime? orderedAt,
    required String placedBy,
    required bool partial,
    required PayMode payMode,
    required OrderProforma? proforma,
    required String rejectReason,
    required String id,
    required String lr,
    required num? cutLength,
    required DeliveryMode deliveryMode,
    required DateTime? deliveryDate,
    required DateTime? expectedDelivery,
    required String transport,
    required String deliveryPlace,
    required String remarks,
    required bool withdrawn,
    required OrderTally? tally,
    required List<OrderLine> lines,
    required List<TimelineStep> timeline,
    required List<OrderDocument> documents,
    required OrderAgent? agent,
    required String? proformaSlipId,
    required num proformaDue,
    required OrderAdvance? advance,
    required String bookedGstNo,
    required String bookedMobile,
    required List<String> approvalIssues,
    required OrderParty customer,
    required List<OrderSlip> slips,
    List<String>? tags,
    List<String>? voucherNo,
    bool? fullyPacked,
  }) = _OrderDetail;
  
  factory OrderDetail.fromJson(Map<String, Object?> json) => _$OrderDetailFromJson(json);
}

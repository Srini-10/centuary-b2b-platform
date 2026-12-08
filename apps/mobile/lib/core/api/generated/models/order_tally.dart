// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'order_tally_state.dart';

part 'order_tally.freezed.dart';
part 'order_tally.g.dart';

@Freezed()
abstract class OrderTally with _$OrderTally {
  const factory OrderTally({
    required OrderTallyState state,
    required String voucherNo,
    required String orderNo,
    required String transporterName,
    required String deliveryPlace,
    required String narration,
    String? invoiceNo,
    String? lineAgentName,
    DateTime? sentAt,
    String? message,
  }) = _OrderTally;
  
  factory OrderTally.fromJson(Map<String, Object?> json) => _$OrderTallyFromJson(json);
}

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'order_slip_source.dart';
import 'slip_status.dart';

part 'order_slip.freezed.dart';
part 'order_slip.g.dart';

@Freezed()
abstract class OrderSlip with _$OrderSlip {
  const factory OrderSlip({
    required String id,
    required String ref,
    required String packingType,
    required DateTime date,
    required int pieces,
    required num metres,
    required SlipStatus status,
    String? cancelReason,
    OrderSlipSource? source,
    String? tallyDnNumber,
  }) = _OrderSlip;
  
  factory OrderSlip.fromJson(Map<String, Object?> json) => _$OrderSlipFromJson(json);
}

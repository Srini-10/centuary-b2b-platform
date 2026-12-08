// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'line_status.dart';
import 'unit.dart';

part 'order_line.freezed.dart';
part 'order_line.g.dart';

@Freezed()
abstract class OrderLine with _$OrderLine {
  const factory OrderLine({
    required String id,
    required String productId,
    required String name,
    required String shortNo,
    required Unit unit,
    required String? color,
    required String? size,
    required int? gsm,
    required num qty,
    required num price,
    required num? tan,
    required num? cutPiece,
    required num? cutLen,
    required LineStatus lineStatus,
    required String rejectReason,
  }) = _OrderLine;
  
  factory OrderLine.fromJson(Map<String, Object?> json) => _$OrderLineFromJson(json);
}

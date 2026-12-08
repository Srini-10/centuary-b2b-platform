// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'order_proforma.freezed.dart';
part 'order_proforma.g.dart';

@Freezed()
abstract class OrderProforma with _$OrderProforma {
  const factory OrderProforma({
    required String label,
    required num pct,
  }) = _OrderProforma;
  
  factory OrderProforma.fromJson(Map<String, Object?> json) => _$OrderProformaFromJson(json);
}

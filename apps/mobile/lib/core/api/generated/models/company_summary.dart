// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'company_summary.freezed.dart';
part 'company_summary.g.dart';

@Freezed()
abstract class CompanySummary with _$CompanySummary {
  const factory CompanySummary({
    required String id,
    required String name,
  }) = _CompanySummary;
  
  factory CompanySummary.fromJson(Map<String, Object?> json) => _$CompanySummaryFromJson(json);
}

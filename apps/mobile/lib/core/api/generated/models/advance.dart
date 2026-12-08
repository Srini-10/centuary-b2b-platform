// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'pay_method.dart';

part 'advance.freezed.dart';
part 'advance.g.dart';

@Freezed()
abstract class Advance with _$Advance {
  const factory Advance({
    required PayMethod method,
    required String ref,
    required num amount,
    required DateTime at,
    required String notes,
  }) = _Advance;
  
  factory Advance.fromJson(Map<String, Object?> json) => _$AdvanceFromJson(json);
}

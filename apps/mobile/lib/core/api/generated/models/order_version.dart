// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'order_version.freezed.dart';
part 'order_version.g.dart';

@Freezed()
abstract class OrderVersion with _$OrderVersion {
  const factory OrderVersion({
    required int version,
  }) = _OrderVersion;
  
  factory OrderVersion.fromJson(Map<String, Object?> json) => _$OrderVersionFromJson(json);
}

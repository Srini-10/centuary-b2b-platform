// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'head.freezed.dart';
part 'head.g.dart';

@Freezed()
abstract class Head with _$Head {
  const factory Head({
    required String transport,
    required String bookedTo,
    required String lr,
  }) = _Head;
  
  factory Head.fromJson(Map<String, Object?> json) => _$HeadFromJson(json);
}

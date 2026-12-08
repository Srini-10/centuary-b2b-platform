// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'sample_input.freezed.dart';
part 'sample_input.g.dart';

@Freezed()
abstract class SampleInput with _$SampleInput {
  const factory SampleInput({
    required bool forSelf,
    required String? customerId,
    required String notes,
    required List<String> productIds,
    @Default('')
    String colour,
  }) = _SampleInput;
  
  factory SampleInput.fromJson(Map<String, Object?> json) => _$SampleInputFromJson(json);
}

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'pricelist_request.dart';
import 'sample_request.dart';

part 'my_requests.freezed.dart';
part 'my_requests.g.dart';

@Freezed()
abstract class MyRequests with _$MyRequests {
  const factory MyRequests({
    required List<SampleRequest> samples,
    required List<PricelistRequest> pricelists,
  }) = _MyRequests;
  
  factory MyRequests.fromJson(Map<String, Object?> json) => _$MyRequestsFromJson(json);
}

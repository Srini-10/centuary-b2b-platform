// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'sample_product.dart';
import 'sample_status.dart';

part 'sample_request.freezed.dart';
part 'sample_request.g.dart';

@Freezed()
abstract class SampleRequest with _$SampleRequest {
  const factory SampleRequest({
    required String id,
    required String ref,
    required DateTime createdAt,
    required bool forSelf,
    required String? customerId,
    required String? business,
    required String? agentId,
    required String? agentName,
    required String notes,
    required String raisedBy,
    required List<SampleProduct> products,
    required String colour,
    required SampleStatus status,
    String? contact,
    String? mobile,
    String? city,
    String? address,
    DateTime? dispatchedAt,
  }) = _SampleRequest;
  
  factory SampleRequest.fromJson(Map<String, Object?> json) => _$SampleRequestFromJson(json);
}

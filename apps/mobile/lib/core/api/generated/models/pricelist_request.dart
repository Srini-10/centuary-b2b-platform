// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'pricelist_category.dart';
import 'pricelist_status.dart';
import 'sent_pricelist_contract.dart';

part 'pricelist_request.freezed.dart';
part 'pricelist_request.g.dart';

@Freezed()
abstract class PricelistRequest with _$PricelistRequest {
  const factory PricelistRequest({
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
    required List<PricelistCategory> categories,
    required PricelistStatus status,
    required DateTime? sentAt,
    String? contact,
    String? mobile,
    String? city,
    String? address,
    SentPricelistContract? sentList,
  }) = _PricelistRequest;
  
  factory PricelistRequest.fromJson(Map<String, Object?> json) => _$PricelistRequestFromJson(json);
}

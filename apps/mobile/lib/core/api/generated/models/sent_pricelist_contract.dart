// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'sent_pricelist_category.dart';

part 'sent_pricelist_contract.freezed.dart';
part 'sent_pricelist_contract.g.dart';

@Freezed()
abstract class SentPricelistContract with _$SentPricelistContract {
  const factory SentPricelistContract({
    required List<SentPricelistCategory> categories,
  }) = _SentPricelistContract;
  
  factory SentPricelistContract.fromJson(Map<String, Object?> json) => _$SentPricelistContractFromJson(json);
}

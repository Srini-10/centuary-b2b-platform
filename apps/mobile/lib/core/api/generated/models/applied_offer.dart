// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'offer_type.dart';

part 'applied_offer.freezed.dart';
part 'applied_offer.g.dart';

@Freezed()
abstract class AppliedOffer with _$AppliedOffer {
  const factory AppliedOffer({
    required String label,
    required num pct,
    required OfferType type,
    String? id,
  }) = _AppliedOffer;
  
  factory AppliedOffer.fromJson(Map<String, Object?> json) => _$AppliedOfferFromJson(json);
}

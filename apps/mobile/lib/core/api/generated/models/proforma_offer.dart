// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'offer_type.dart';

part 'proforma_offer.freezed.dart';
part 'proforma_offer.g.dart';

@Freezed()
abstract class ProformaOffer with _$ProformaOffer {
  const factory ProformaOffer({
    required String id,
    required String label,
    required num minAmount,
    required num pct,
    @Default(OfferType.proforma)
    OfferType type,
  }) = _ProformaOffer;
  
  factory ProformaOffer.fromJson(Map<String, Object?> json) => _$ProformaOfferFromJson(json);
}

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'type.dart';

part 'offers.freezed.dart';
part 'offers.g.dart';

@Freezed()
abstract class Offers with _$Offers {
  const factory Offers({
    required String label,
    required num pct,
    required Type type,
    String? id,
  }) = _Offers;
  
  factory Offers.fromJson(Map<String, Object?> json) => _$OffersFromJson(json);
}

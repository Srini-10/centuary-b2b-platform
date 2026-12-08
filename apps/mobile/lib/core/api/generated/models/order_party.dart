// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'order_party.freezed.dart';
part 'order_party.g.dart';

@Freezed()
abstract class OrderParty with _$OrderParty {
  const factory OrderParty({
    required String id,
    required String business,
    required String contact,
    required String mobile,
    required String? gstNo,
    required String address,
  }) = _OrderParty;
  
  factory OrderParty.fromJson(Map<String, Object?> json) => _$OrderPartyFromJson(json);
}

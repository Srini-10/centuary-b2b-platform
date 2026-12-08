// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'bank.dart';

part 'seller.freezed.dart';
part 'seller.g.dart';

@Freezed()
abstract class Seller with _$Seller {
  const factory Seller({
    required String name,
    required String office,
    required String addr,
    required String gstin,
    required String phone,
    required String mobile,
    required String offMobile,
    required String email,
    required String jurisdiction,
    String? cin,
    String? udyam,
    Bank? bank,
  }) = _Seller;
  
  factory Seller.fromJson(Map<String, Object?> json) => _$SellerFromJson(json);
}

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'customer_agent.dart';

part 'customer_profile.freezed.dart';
part 'customer_profile.g.dart';

@Freezed()
abstract class CustomerProfile with _$CustomerProfile {
  const factory CustomerProfile({
    required String loginId,
    required String business,
    required String contact,
    required String mobile,
    required String? email,
    required String? gstNo,
    required String address,
    required String city,
    required DateTime memberSince,
    required CustomerAgent? agent,
  }) = _CustomerProfile;
  
  factory CustomerProfile.fromJson(Map<String, Object?> json) => _$CustomerProfileFromJson(json);
}

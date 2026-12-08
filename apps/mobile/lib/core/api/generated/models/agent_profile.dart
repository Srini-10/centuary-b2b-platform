// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'agent_profile.freezed.dart';
part 'agent_profile.g.dart';

@Freezed()
abstract class AgentProfile with _$AgentProfile {
  const factory AgentProfile({
    required String loginId,
    required String name,
    required String agency,
    required String gstPan,
    required String mobile,
    required String territory,
    required String address,
    required DateTime joinedOn,
  }) = _AgentProfile;
  
  factory AgentProfile.fromJson(Map<String, Object?> json) => _$AgentProfileFromJson(json);
}

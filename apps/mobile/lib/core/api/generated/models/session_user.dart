// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'capability.dart';
import 'company_summary.dart';
import 'nav_key.dart';
import 'role.dart';
import 'user_kind.dart';

part 'session_user.freezed.dart';
part 'session_user.g.dart';

@Freezed()
abstract class SessionUser with _$SessionUser {
  const factory SessionUser({
    required String id,
    required UserKind kind,
    required Role role,
    required String roleLabel,
    required String name,
    required String loginId,
    required bool mustChangePassword,
    required List<NavKey> nav,
    required List<Capability> can,
    required List<CompanySummary> companies,
    required String? defaultCompanyId,
  }) = _SessionUser;
  
  factory SessionUser.fromJson(Map<String, Object?> json) => _$SessionUserFromJson(json);
}

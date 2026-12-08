// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'session_user.dart';

part 'app_session.freezed.dart';
part 'app_session.g.dart';

@Freezed()
abstract class AppSession with _$AppSession {
  const factory AppSession({
    required SessionUser user,
    required String accessToken,
    required String refreshToken,
    required int expiresIn,
  }) = _AppSession;
  
  factory AppSession.fromJson(Map<String, Object?> json) => _$AppSessionFromJson(json);
}

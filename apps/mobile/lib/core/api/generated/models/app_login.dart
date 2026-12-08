// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'app_role.dart';

part 'app_login.freezed.dart';
part 'app_login.g.dart';

@Freezed()
abstract class AppLogin with _$AppLogin {
  const factory AppLogin({
    required AppRole role,
    required String loginId,
    required String password,
  }) = _AppLogin;
  
  factory AppLogin.fromJson(Map<String, Object?> json) => _$AppLoginFromJson(json);
}

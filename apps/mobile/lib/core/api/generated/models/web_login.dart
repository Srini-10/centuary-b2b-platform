// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'web_login.freezed.dart';
part 'web_login.g.dart';

@Freezed()
abstract class WebLogin with _$WebLogin {
  const factory WebLogin({
    required String email,
    required String password,
  }) = _WebLogin;
  
  factory WebLogin.fromJson(Map<String, Object?> json) => _$WebLoginFromJson(json);
}

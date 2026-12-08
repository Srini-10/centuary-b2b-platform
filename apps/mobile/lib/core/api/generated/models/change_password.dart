// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'change_password.freezed.dart';
part 'change_password.g.dart';

@Freezed()
abstract class ChangePassword with _$ChangePassword {
  const factory ChangePassword({
    required String currentPassword,
    required dynamic newPassword,
  }) = _ChangePassword;
  
  factory ChangePassword.fromJson(Map<String, Object?> json) => _$ChangePasswordFromJson(json);
}

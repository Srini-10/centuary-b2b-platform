// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'app_refresh.freezed.dart';
part 'app_refresh.g.dart';

@Freezed()
abstract class AppRefresh with _$AppRefresh {
  const factory AppRefresh({
    required String refreshToken,
  }) = _AppRefresh;
  
  factory AppRefresh.fromJson(Map<String, Object?> json) => _$AppRefreshFromJson(json);
}

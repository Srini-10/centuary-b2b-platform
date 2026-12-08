// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'cart_editing.freezed.dart';
part 'cart_editing.g.dart';

@Freezed()
abstract class CartEditing with _$CartEditing {
  const factory CartEditing({
    required String id,
    required String ref,
  }) = _CartEditing;
  
  factory CartEditing.fromJson(Map<String, Object?> json) => _$CartEditingFromJson(json);
}

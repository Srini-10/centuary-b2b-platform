// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'order_agent.freezed.dart';
part 'order_agent.g.dart';

@Freezed()
abstract class OrderAgent with _$OrderAgent {
  const factory OrderAgent({
    required String id,
    required String name,
    required String territory,
  }) = _OrderAgent;
  
  factory OrderAgent.fromJson(Map<String, Object?> json) => _$OrderAgentFromJson(json);
}

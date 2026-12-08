// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'customer_agent.freezed.dart';
part 'customer_agent.g.dart';

@Freezed()
abstract class CustomerAgent with _$CustomerAgent {
  const factory CustomerAgent({
    required String name,
    required String agency,
    required String mobile,
    required String territory,
  }) = _CustomerAgent;
  
  factory CustomerAgent.fromJson(Map<String, Object?> json) => _$CustomerAgentFromJson(json);
}

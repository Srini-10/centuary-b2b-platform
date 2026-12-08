// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'agent_debtor.freezed.dart';
part 'agent_debtor.g.dart';

@Freezed()
abstract class AgentDebtor with _$AgentDebtor {
  const factory AgentDebtor({
    required String id,
    required String business,
    required num amount,
    required bool latePayer,
  }) = _AgentDebtor;
  
  factory AgentDebtor.fromJson(Map<String, Object?> json) => _$AgentDebtorFromJson(json);
}

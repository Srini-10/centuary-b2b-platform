// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'outstanding_customer.dart';

part 'agent_outstanding.freezed.dart';
part 'agent_outstanding.g.dart';

@Freezed()
abstract class AgentOutstanding with _$AgentOutstanding {
  const factory AgentOutstanding({
    required num outstanding,
    required num receipts,
    required num? avgDays,
    required int latePayers,
    required int creditDays,
    required bool remindersOn,
    required List<OutstandingCustomer> customers,
  }) = _AgentOutstanding;
  
  factory AgentOutstanding.fromJson(Map<String, Object?> json) => _$AgentOutstandingFromJson(json);
}

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'agent_top_customer.freezed.dart';
part 'agent_top_customer.g.dart';

@Freezed()
abstract class AgentTopCustomer with _$AgentTopCustomer {
  const factory AgentTopCustomer({
    required String id,
    required String business,
    required String city,
    required int orders,
    required num value,
  }) = _AgentTopCustomer;
  
  factory AgentTopCustomer.fromJson(Map<String, Object?> json) => _$AgentTopCustomerFromJson(json);
}

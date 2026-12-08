// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'agent_customer.dart';

part 'agent_customer_list.freezed.dart';
part 'agent_customer_list.g.dart';

@Freezed()
abstract class AgentCustomerList with _$AgentCustomerList {
  const factory AgentCustomerList({
    required List<AgentCustomer> items,
  }) = _AgentCustomerList;
  
  factory AgentCustomerList.fromJson(Map<String, Object?> json) => _$AgentCustomerListFromJson(json);
}

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'record_status.dart';

part 'agent_customer.freezed.dart';
part 'agent_customer.g.dart';

@Freezed()
abstract class AgentCustomer with _$AgentCustomer {
  const factory AgentCustomer({
    required String id,
    required String loginId,
    required String business,
    required String contact,
    required String mobile,
    required String? gstNo,
    required String city,
    required String address,
    required RecordStatus status,
    required num outstanding,
    required int orders,
    required int? avgPaymentDays,
    required int lateInvoices,
    required bool latePayer,
  }) = _AgentCustomer;
  
  factory AgentCustomer.fromJson(Map<String, Object?> json) => _$AgentCustomerFromJson(json);
}

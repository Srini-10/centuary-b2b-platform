// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'customer_order.dart';
import 'record_status.dart';
import 'top_product.dart';

part 'agent_customer_detail.freezed.dart';
part 'agent_customer_detail.g.dart';

@Freezed()
abstract class AgentCustomerDetail with _$AgentCustomerDetail {
  const factory AgentCustomerDetail({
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
    required List<TopProduct> topProducts,
    required List<CustomerOrder> orderHistory,
  }) = _AgentCustomerDetail;
  
  factory AgentCustomerDetail.fromJson(Map<String, Object?> json) => _$AgentCustomerDetailFromJson(json);
}

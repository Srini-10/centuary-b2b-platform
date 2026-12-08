// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'agent_debtor.dart';
import 'agent_top_customer.dart';
import 'trend_point.dart';

part 'agent_home.freezed.dart';
part 'agent_home.g.dart';

@Freezed()
abstract class AgentHome with _$AgentHome {
  const factory AgentHome({
    required int customers,
    required int activeCustomers,
    required int ordersThisMonth,
    required num monthlySales,
    required num billed,
    required num received,
    required num pending,
    required int parties,
    required List<AgentDebtor> debtors,
    required List<AgentTopCustomer> topCustomers,
    required List<TrendPoint> trend,
  }) = _AgentHome;
  
  factory AgentHome.fromJson(Map<String, Object?> json) => _$AgentHomeFromJson(json);
}

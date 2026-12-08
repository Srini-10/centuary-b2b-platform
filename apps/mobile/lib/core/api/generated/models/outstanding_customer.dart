// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'reminder.dart';

part 'outstanding_customer.freezed.dart';
part 'outstanding_customer.g.dart';

@Freezed()
abstract class OutstandingCustomer with _$OutstandingCustomer {
  const factory OutstandingCustomer({
    required String id,
    required String business,
    required num amount,
    required int openInvoices,
    required num? avgDays,
    required Reminder? reminder,
  }) = _OutstandingCustomer;
  
  factory OutstandingCustomer.fromJson(Map<String, Object?> json) => _$OutstandingCustomerFromJson(json);
}

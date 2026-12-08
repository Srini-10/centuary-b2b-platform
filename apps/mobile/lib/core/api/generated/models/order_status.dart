// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

@JsonEnum()
enum OrderStatus {
  @JsonValue('Pending Approval')
  pendingApproval('Pending Approval'),
  @JsonValue('Approved')
  approved('Approved'),
  @JsonValue('Packed')
  packed('Packed'),
  @JsonValue('Proforma Invoice')
  proformaInvoice('Proforma Invoice'),
  @JsonValue('Payment Confirmed')
  paymentConfirmed('Payment Confirmed'),
  @JsonValue('Invoice Generated')
  invoiceGenerated('Invoice Generated'),
  @JsonValue('Dispatched')
  dispatched('Dispatched'),
  @JsonValue('Closed')
  closed('Closed'),
  @JsonValue('Rejected')
  rejected('Rejected'),
  @JsonValue('On Hold')
  onHold('On Hold'),
  @JsonValue('Cancelled')
  cancelled('Cancelled'),
  /// Default value for all unparsed values, allows backward compatibility when adding new values on the backend.
  $unknown(null);

  const OrderStatus(this.json);

  factory OrderStatus.fromJson(String json) => values.firstWhere(
        (e) => e.json == json,
        orElse: () => $unknown,
      );

  final String? json;

  @override
  String toString() => json?.toString() ?? super.toString();
  /// Returns all defined enum values excluding the $unknown value.
  static List<OrderStatus> get $valuesDefined => values.where((value) => value != $unknown).toList();
}

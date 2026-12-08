// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

@JsonEnum()
enum PayStatus {
  @JsonValue('Pending Payment')
  pendingPayment('Pending Payment'),
  @JsonValue('Partially Paid')
  partiallyPaid('Partially Paid'),
  @JsonValue('Fully Paid')
  fullyPaid('Fully Paid'),
  @JsonValue('Verified')
  verified('Verified'),
  @JsonValue('Closed')
  closed('Closed'),
  /// Default value for all unparsed values, allows backward compatibility when adding new values on the backend.
  $unknown(null);

  const PayStatus(this.json);

  factory PayStatus.fromJson(String json) => values.firstWhere(
        (e) => e.json == json,
        orElse: () => $unknown,
      );

  final String? json;

  @override
  String toString() => json?.toString() ?? super.toString();
  /// Returns all defined enum values excluding the $unknown value.
  static List<PayStatus> get $valuesDefined => values.where((value) => value != $unknown).toList();
}

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

@JsonEnum()
enum PayMethod {
  @JsonValue('Bank Transfer')
  bankTransfer('Bank Transfer'),
  @JsonValue('UPI')
  upi('UPI'),
  @JsonValue('NEFT')
  neft('NEFT'),
  @JsonValue('RTGS')
  rtgs('RTGS'),
  @JsonValue('Cheque')
  cheque('Cheque'),
  @JsonValue('Cash')
  cash('Cash'),
  /// Default value for all unparsed values, allows backward compatibility when adding new values on the backend.
  $unknown(null);

  const PayMethod(this.json);

  factory PayMethod.fromJson(String json) => values.firstWhere(
        (e) => e.json == json,
        orElse: () => $unknown,
      );

  final String? json;

  @override
  String toString() => json?.toString() ?? super.toString();
  /// Returns all defined enum values excluding the $unknown value.
  static List<PayMethod> get $valuesDefined => values.where((value) => value != $unknown).toList();
}

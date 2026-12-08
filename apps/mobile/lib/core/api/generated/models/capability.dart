// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

@JsonEnum()
enum Capability {
  @JsonValue('edit')
  edit('edit'),
  @JsonValue('approve')
  approve('approve'),
  @JsonValue('verifyPayment')
  verifyPayment('verifyPayment'),
  @JsonValue('dispatch')
  dispatch('dispatch'),
  @JsonValue('manageMasters')
  manageMasters('manageMasters'),
  @JsonValue('placeOrder')
  placeOrder('placeOrder'),
  /// Default value for all unparsed values, allows backward compatibility when adding new values on the backend.
  $unknown(null);

  const Capability(this.json);

  factory Capability.fromJson(String json) => values.firstWhere(
        (e) => e.json == json,
        orElse: () => $unknown,
      );

  final String? json;

  @override
  String toString() => json?.toString() ?? super.toString();
  /// Returns all defined enum values excluding the $unknown value.
  static List<Capability> get $valuesDefined => values.where((value) => value != $unknown).toList();
}

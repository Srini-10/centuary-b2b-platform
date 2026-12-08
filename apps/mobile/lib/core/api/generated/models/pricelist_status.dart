// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

@JsonEnum()
enum PricelistStatus {
  @JsonValue('Requested')
  requested('Requested'),
  @JsonValue('Sent')
  sent('Sent'),
  @JsonValue('Closed')
  closed('Closed'),
  @JsonValue('Rejected')
  rejected('Rejected'),
  /// Default value for all unparsed values, allows backward compatibility when adding new values on the backend.
  $unknown(null);

  const PricelistStatus(this.json);

  factory PricelistStatus.fromJson(String json) => values.firstWhere(
        (e) => e.json == json,
        orElse: () => $unknown,
      );

  final String? json;

  @override
  String toString() => json?.toString() ?? super.toString();
  /// Returns all defined enum values excluding the $unknown value.
  static List<PricelistStatus> get $valuesDefined => values.where((value) => value != $unknown).toList();
}

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

@JsonEnum()
enum NavKey {
  @JsonValue('dashboard')
  dashboard('dashboard'),
  @JsonValue('products')
  products('products'),
  @JsonValue('categories')
  categories('categories'),
  @JsonValue('agents')
  agents('agents'),
  @JsonValue('customers')
  customers('customers'),
  @JsonValue('requests')
  requests('requests'),
  @JsonValue('orders')
  orders('orders'),
  @JsonValue('packing')
  packing('packing'),
  @JsonValue('invoices')
  invoices('invoices'),
  @JsonValue('payments')
  payments('payments'),
  @JsonValue('samples')
  samples('samples'),
  @JsonValue('pricelists')
  pricelists('pricelists'),
  @JsonValue('offers')
  offers('offers'),
  @JsonValue('notifications')
  notifications('notifications'),
  @JsonValue('reports')
  reports('reports'),
  @JsonValue('audit')
  audit('audit'),
  @JsonValue('tally')
  tally('tally'),
  @JsonValue('staff')
  staff('staff'),
  @JsonValue('companies')
  companies('companies'),
  /// Default value for all unparsed values, allows backward compatibility when adding new values on the backend.
  $unknown(null);

  const NavKey(this.json);

  factory NavKey.fromJson(String json) => values.firstWhere(
        (e) => e.json == json,
        orElse: () => $unknown,
      );

  final String? json;

  @override
  String toString() => json?.toString() ?? super.toString();
  /// Returns all defined enum values excluding the $unknown value.
  static List<NavKey> get $valuesDefined => values.where((value) => value != $unknown).toList();
}

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'my_order.dart';

part 'customer_home.freezed.dart';
part 'customer_home.g.dart';

@Freezed()
abstract class CustomerHome with _$CustomerHome {
  const factory CustomerHome({
    required int activeOrders,
    required num outstanding,
    required List<MyOrder> recentOrders,
  }) = _CustomerHome;
  
  factory CustomerHome.fromJson(Map<String, Object?> json) => _$CustomerHomeFromJson(json);
}

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'my_order.dart';

part 'my_order_page.freezed.dart';
part 'my_order_page.g.dart';

@Freezed()
abstract class MyOrderPage with _$MyOrderPage {
  const factory MyOrderPage({
    required List<MyOrder> items,
    required int total,
  }) = _MyOrderPage;
  
  factory MyOrderPage.fromJson(Map<String, Object?> json) => _$MyOrderPageFromJson(json);
}

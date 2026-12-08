// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'cart_editing.dart';
import 'cart_line.dart';
import 'checkout.dart';
import 'proforma_offer.dart';

part 'cart.freezed.dart';
part 'cart.g.dart';

@Freezed()
abstract class Cart with _$Cart {
  const factory Cart({
    required List<CartLine> lines,
    required Checkout checkout,
    required List<ProformaOffer> offers,
    required CartEditing? editing,
  }) = _Cart;
  
  factory Cart.fromJson(Map<String, Object?> json) => _$CartFromJson(json);
}

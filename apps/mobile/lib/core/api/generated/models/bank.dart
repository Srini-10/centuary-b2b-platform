// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'bank.freezed.dart';
part 'bank.g.dart';

@Freezed()
abstract class Bank with _$Bank {
  const factory Bank({
    required String name,
    required String account,
    required String branchIfsc,
  }) = _Bank;
  
  factory Bank.fromJson(Map<String, Object?> json) => _$BankFromJson(json);
}

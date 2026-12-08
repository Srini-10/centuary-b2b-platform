// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'proforma_row.dart';

part 'proforma_page.freezed.dart';
part 'proforma_page.g.dart';

@Freezed()
abstract class ProformaPage with _$ProformaPage {
  const factory ProformaPage({
    required List<ProformaRow> items,
    required int total,
  }) = _ProformaPage;
  
  factory ProformaPage.fromJson(Map<String, Object?> json) => _$ProformaPageFromJson(json);
}

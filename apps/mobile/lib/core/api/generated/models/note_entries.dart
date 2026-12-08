// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

part 'note_entries.freezed.dart';
part 'note_entries.g.dart';

@Freezed()
abstract class NoteEntries with _$NoteEntries {
  const factory NoteEntries({
    required String text,
    required DateTime? at,
  }) = _NoteEntries;
  
  factory NoteEntries.fromJson(Map<String, Object?> json) => _$NoteEntriesFromJson(json);
}

// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'note_entries.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_NoteEntries _$NoteEntriesFromJson(Map<String, dynamic> json) => _NoteEntries(
  text: json['text'] as String,
  at: json['at'] == null ? null : DateTime.parse(json['at'] as String),
);

Map<String, dynamic> _$NoteEntriesToJson(_NoteEntries instance) =>
    <String, dynamic>{
      'text': instance.text,
      'at': instance.at?.toIso8601String(),
    };

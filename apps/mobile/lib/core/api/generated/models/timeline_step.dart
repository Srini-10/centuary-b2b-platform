// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'note_entries.dart';
import 'order_status.dart';

part 'timeline_step.freezed.dart';
part 'timeline_step.g.dart';

@Freezed()
abstract class TimelineStep with _$TimelineStep {
  const factory TimelineStep({
    required OrderStatus state,
    required bool done,
    required bool current,
    required DateTime? at,
    required List<String> notes,
    List<NoteEntries>? noteEntries,
  }) = _TimelineStep;
  
  factory TimelineStep.fromJson(Map<String, Object?> json) => _$TimelineStepFromJson(json);
}

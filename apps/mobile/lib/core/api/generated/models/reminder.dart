// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:freezed_annotation/freezed_annotation.dart';

import 'reminder_tone.dart';

part 'reminder.freezed.dart';
part 'reminder.g.dart';

@Freezed()
abstract class Reminder with _$Reminder {
  const factory Reminder({
    required int days,
    required int left,
    required ReminderTone tone,
    required String text,
    required DateTime dueAt,
    required num amount,
  }) = _Reminder;
  
  factory Reminder.fromJson(Map<String, Object?> json) => _$ReminderFromJson(json);
}

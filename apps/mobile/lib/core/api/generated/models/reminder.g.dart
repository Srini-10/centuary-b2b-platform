// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reminder.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_Reminder _$ReminderFromJson(Map<String, dynamic> json) => _Reminder(
  days: (json['days'] as num).toInt(),
  left: (json['left'] as num).toInt(),
  tone: ReminderTone.fromJson(json['tone'] as String),
  text: json['text'] as String,
  dueAt: DateTime.parse(json['dueAt'] as String),
  amount: json['amount'] as num,
);

Map<String, dynamic> _$ReminderToJson(_Reminder instance) => <String, dynamic>{
  'days': instance.days,
  'left': instance.left,
  'tone': _$ReminderToneEnumMap[instance.tone]!,
  'text': instance.text,
  'dueAt': instance.dueAt.toIso8601String(),
  'amount': instance.amount,
};

const _$ReminderToneEnumMap = {
  ReminderTone.overdue: 'overdue',
  ReminderTone.urgent: 'urgent',
  ReminderTone.soon: 'soon',
  ReminderTone.ok: 'ok',
  ReminderTone.$unknown: r'$unknown',
};

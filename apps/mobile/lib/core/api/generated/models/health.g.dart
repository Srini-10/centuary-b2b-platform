// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'health.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_Health _$HealthFromJson(Map<String, dynamic> json) => _Health(
  status: HealthStatus.fromJson(json['status'] as String),
  db: HealthDb.fromJson(json['db'] as String),
  time: DateTime.parse(json['time'] as String),
);

Map<String, dynamic> _$HealthToJson(_Health instance) => <String, dynamic>{
  'status': _$HealthStatusEnumMap[instance.status]!,
  'db': _$HealthDbEnumMap[instance.db]!,
  'time': instance.time.toIso8601String(),
};

const _$HealthStatusEnumMap = {
  HealthStatus.ok: 'ok',
  HealthStatus.$unknown: r'$unknown',
};

const _$HealthDbEnumMap = {
  HealthDb.ok: 'ok',
  HealthDb.down: 'down',
  HealthDb.$unknown: r'$unknown',
};

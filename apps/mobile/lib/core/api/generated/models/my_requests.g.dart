// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'my_requests.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_MyRequests _$MyRequestsFromJson(Map<String, dynamic> json) => _MyRequests(
  samples: (json['samples'] as List<dynamic>)
      .map((e) => SampleRequest.fromJson(e as Map<String, dynamic>))
      .toList(),
  pricelists: (json['pricelists'] as List<dynamic>)
      .map((e) => PricelistRequest.fromJson(e as Map<String, dynamic>))
      .toList(),
);

Map<String, dynamic> _$MyRequestsToJson(_MyRequests instance) =>
    <String, dynamic>{
      'samples': instance.samples,
      'pricelists': instance.pricelists,
    };

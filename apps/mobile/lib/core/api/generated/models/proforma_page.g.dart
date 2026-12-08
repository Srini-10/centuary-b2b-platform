// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'proforma_page.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_ProformaPage _$ProformaPageFromJson(Map<String, dynamic> json) =>
    _ProformaPage(
      items: (json['items'] as List<dynamic>)
          .map((e) => ProformaRow.fromJson(e as Map<String, dynamic>))
          .toList(),
      total: (json['total'] as num).toInt(),
    );

Map<String, dynamic> _$ProformaPageToJson(_ProformaPage instance) =>
    <String, dynamic>{'items': instance.items, 'total': instance.total};

// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'invoice_part.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_InvoicePart _$InvoicePartFromJson(Map<String, dynamic> json) => _InvoicePart(
  lNo: json['lNo'] as String,
  pieces: json['pieces'] as String,
  metres: json['metres'] as num,
);

Map<String, dynamic> _$InvoicePartToJson(_InvoicePart instance) =>
    <String, dynamic>{
      'lNo': instance.lNo,
      'pieces': instance.pieces,
      'metres': instance.metres,
    };

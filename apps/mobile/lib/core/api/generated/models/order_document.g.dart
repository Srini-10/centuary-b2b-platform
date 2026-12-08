// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_document.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_OrderDocument _$OrderDocumentFromJson(Map<String, dynamic> json) =>
    _OrderDocument(
      id: json['id'] as String,
      source: InvoiceSource.fromJson(json['source'] as String),
      ref: json['ref'] as String,
      slipId: json['slipId'] as String?,
      slipRef: json['slipRef'] as String?,
    );

Map<String, dynamic> _$OrderDocumentToJson(_OrderDocument instance) =>
    <String, dynamic>{
      'id': instance.id,
      'source': _$InvoiceSourceEnumMap[instance.source]!,
      'ref': instance.ref,
      'slipId': instance.slipId,
      'slipRef': instance.slipRef,
    };

const _$InvoiceSourceEnumMap = {
  InvoiceSource.tally: 'tally',
  InvoiceSource.app: 'app',
  InvoiceSource.manualPdf: 'manual_pdf',
  InvoiceSource.$unknown: r'$unknown',
};

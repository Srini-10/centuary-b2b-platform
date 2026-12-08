// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'invoice_line.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_InvoiceLine _$InvoiceLineFromJson(Map<String, dynamic> json) => _InvoiceLine(
  lNo: json['lNo'] as String,
  orderNo: json['orderNo'] as String,
  desc: json['desc'] as String,
  bale: json['bale'] as String,
  pieces: json['pieces'] as String,
  metres: json['metres'] as num,
  rate: json['rate'] as num,
  amount: json['amount'] as num,
  parts: (json['parts'] as List<dynamic>)
      .map((e) => InvoicePart.fromJson(e as Map<String, dynamic>))
      .toList(),
  gstRate: json['gstRate'] as num?,
  hsn: json['hsn'] as String?,
);

Map<String, dynamic> _$InvoiceLineToJson(_InvoiceLine instance) =>
    <String, dynamic>{
      'lNo': instance.lNo,
      'orderNo': instance.orderNo,
      'desc': instance.desc,
      'bale': instance.bale,
      'pieces': instance.pieces,
      'metres': instance.metres,
      'rate': instance.rate,
      'amount': instance.amount,
      'parts': instance.parts,
      'gstRate': instance.gstRate,
      'hsn': instance.hsn,
    };

// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'invoice_totals.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_InvoiceTotals _$InvoiceTotalsFromJson(Map<String, dynamic> json) =>
    _InvoiceTotals(
      subtotal: json['subtotal'] as num,
      discountPct: json['discountPct'] as num,
      discount: json['discount'] as num,
      proformaPct: json['proformaPct'] as num,
      proformaDiscount: json['proformaDiscount'] as num,
      taxable: json['taxable'] as num,
      cgst: json['cgst'] as num,
      sgst: json['sgst'] as num,
      total: json['total'] as num,
      roundOff: json['roundOff'] as num?,
      igst: json['igst'] as num? ?? 0,
    );

Map<String, dynamic> _$InvoiceTotalsToJson(_InvoiceTotals instance) =>
    <String, dynamic>{
      'subtotal': instance.subtotal,
      'discountPct': instance.discountPct,
      'discount': instance.discount,
      'proformaPct': instance.proformaPct,
      'proformaDiscount': instance.proformaDiscount,
      'taxable': instance.taxable,
      'cgst': instance.cgst,
      'sgst': instance.sgst,
      'total': instance.total,
      'roundOff': instance.roundOff,
      'igst': instance.igst,
    };

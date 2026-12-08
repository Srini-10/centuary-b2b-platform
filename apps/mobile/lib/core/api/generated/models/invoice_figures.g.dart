// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'invoice_figures.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_InvoiceFigures _$InvoiceFiguresFromJson(Map<String, dynamic> json) =>
    _InvoiceFigures(
      goods: json['goods'] as num,
      discountPct: json['discountPct'] as num,
      discount: json['discount'] as num,
      proformaPct: json['proformaPct'] as num,
      proformaDiscount: json['proformaDiscount'] as num,
      taxable: json['taxable'] as num,
      cgst: json['cgst'] as num,
      sgst: json['sgst'] as num,
      total: json['total'] as num,
      roundOff: json['roundOff'] as num?,
      ledgerRows: (json['ledgerRows'] as List<dynamic>?)
          ?.map((e) => TallyLedgerRowOutput.fromJson(e as Map<String, dynamic>))
          .toList(),
      offers: (json['offers'] as List<dynamic>?)
          ?.map((e) => Offers.fromJson(e as Map<String, dynamic>))
          .toList(),
      igst: json['igst'] as num? ?? 0,
    );

Map<String, dynamic> _$InvoiceFiguresToJson(_InvoiceFigures instance) =>
    <String, dynamic>{
      'goods': instance.goods,
      'discountPct': instance.discountPct,
      'discount': instance.discount,
      'proformaPct': instance.proformaPct,
      'proformaDiscount': instance.proformaDiscount,
      'taxable': instance.taxable,
      'cgst': instance.cgst,
      'sgst': instance.sgst,
      'total': instance.total,
      'roundOff': instance.roundOff,
      'ledgerRows': instance.ledgerRows,
      'offers': instance.offers,
      'igst': instance.igst,
    };

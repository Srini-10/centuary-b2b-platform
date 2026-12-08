// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'totals.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_Totals _$TotalsFromJson(Map<String, dynamic> json) => _Totals(
  subtotal: json['subtotal'] as num,
  discountPct: json['discountPct'] as num,
  discount: json['discount'] as num,
  taxable: json['taxable'] as num,
  cgst: json['cgst'] as num,
  sgst: json['sgst'] as num,
  igst: json['igst'] as num,
  gst: json['gst'] as num,
  total: json['total'] as num,
  proformaPct: json['proformaPct'] as num,
  proformaDiscount: json['proformaDiscount'] as num,
  offers: (json['offers'] as List<dynamic>?)
      ?.map((e) => AppliedOffer.fromJson(e as Map<String, dynamic>))
      .toList(),
);

Map<String, dynamic> _$TotalsToJson(_Totals instance) => <String, dynamic>{
  'subtotal': instance.subtotal,
  'discountPct': instance.discountPct,
  'discount': instance.discount,
  'taxable': instance.taxable,
  'cgst': instance.cgst,
  'sgst': instance.sgst,
  'igst': instance.igst,
  'gst': instance.gst,
  'total': instance.total,
  'proformaPct': instance.proformaPct,
  'proformaDiscount': instance.proformaDiscount,
  'offers': instance.offers,
};

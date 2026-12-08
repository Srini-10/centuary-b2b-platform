// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'my_invoices.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_MyInvoices _$MyInvoicesFromJson(Map<String, dynamic> json) => _MyInvoices(
  items: (json['items'] as List<dynamic>)
      .map((e) => MyInvoice.fromJson(e as Map<String, dynamic>))
      .toList(),
  remindersOn: json['remindersOn'] as bool,
);

Map<String, dynamic> _$MyInvoicesToJson(_MyInvoices instance) =>
    <String, dynamic>{
      'items': instance.items,
      'remindersOn': instance.remindersOn,
    };

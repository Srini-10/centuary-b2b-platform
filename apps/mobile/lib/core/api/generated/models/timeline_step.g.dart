// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'timeline_step.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_TimelineStep _$TimelineStepFromJson(Map<String, dynamic> json) =>
    _TimelineStep(
      state: OrderStatus.fromJson(json['state'] as String),
      done: json['done'] as bool,
      current: json['current'] as bool,
      at: json['at'] == null ? null : DateTime.parse(json['at'] as String),
      notes: (json['notes'] as List<dynamic>).map((e) => e as String).toList(),
      noteEntries: (json['noteEntries'] as List<dynamic>?)
          ?.map((e) => NoteEntries.fromJson(e as Map<String, dynamic>))
          .toList(),
    );

Map<String, dynamic> _$TimelineStepToJson(_TimelineStep instance) =>
    <String, dynamic>{
      'state': _$OrderStatusEnumMap[instance.state]!,
      'done': instance.done,
      'current': instance.current,
      'at': instance.at?.toIso8601String(),
      'notes': instance.notes,
      'noteEntries': instance.noteEntries,
    };

const _$OrderStatusEnumMap = {
  OrderStatus.pendingApproval: 'Pending Approval',
  OrderStatus.approved: 'Approved',
  OrderStatus.packed: 'Packed',
  OrderStatus.proformaInvoice: 'Proforma Invoice',
  OrderStatus.paymentConfirmed: 'Payment Confirmed',
  OrderStatus.invoiceGenerated: 'Invoice Generated',
  OrderStatus.dispatched: 'Dispatched',
  OrderStatus.closed: 'Closed',
  OrderStatus.rejected: 'Rejected',
  OrderStatus.onHold: 'On Hold',
  OrderStatus.cancelled: 'Cancelled',
  OrderStatus.$unknown: r'$unknown',
};

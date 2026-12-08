// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'order_detail.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_OrderDetail _$OrderDetailFromJson(Map<String, dynamic> json) => _OrderDetail(
  holdReason: json['holdReason'] as String,
  totals: Totals.fromJson(json['totals'] as Map<String, dynamic>),
  ref: json['ref'] as String,
  requestNo: json['requestNo'] as String,
  version: (json['version'] as num).toInt(),
  status: OrderStatus.fromJson(json['status'] as String),
  placedAt: DateTime.parse(json['placedAt'] as String),
  orderedAt: json['orderedAt'] == null
      ? null
      : DateTime.parse(json['orderedAt'] as String),
  placedBy: json['placedBy'] as String,
  partial: json['partial'] as bool,
  payMode: PayMode.fromJson(json['payMode'] as String),
  proforma: json['proforma'] == null
      ? null
      : OrderProforma.fromJson(json['proforma'] as Map<String, dynamic>),
  rejectReason: json['rejectReason'] as String,
  id: json['id'] as String,
  lr: json['lr'] as String,
  cutLength: json['cutLength'] as num?,
  deliveryMode: DeliveryMode.fromJson(json['deliveryMode'] as String),
  deliveryDate: json['deliveryDate'] == null
      ? null
      : DateTime.parse(json['deliveryDate'] as String),
  expectedDelivery: json['expectedDelivery'] == null
      ? null
      : DateTime.parse(json['expectedDelivery'] as String),
  transport: json['transport'] as String,
  deliveryPlace: json['deliveryPlace'] as String,
  remarks: json['remarks'] as String,
  withdrawn: json['withdrawn'] as bool,
  tally: json['tally'] == null
      ? null
      : OrderTally.fromJson(json['tally'] as Map<String, dynamic>),
  lines: (json['lines'] as List<dynamic>)
      .map((e) => OrderLine.fromJson(e as Map<String, dynamic>))
      .toList(),
  timeline: (json['timeline'] as List<dynamic>)
      .map((e) => TimelineStep.fromJson(e as Map<String, dynamic>))
      .toList(),
  documents: (json['documents'] as List<dynamic>)
      .map((e) => OrderDocument.fromJson(e as Map<String, dynamic>))
      .toList(),
  agent: json['agent'] == null
      ? null
      : OrderAgent.fromJson(json['agent'] as Map<String, dynamic>),
  proformaSlipId: json['proformaSlipId'] as String?,
  proformaDue: json['proformaDue'] as num,
  advance: json['advance'] == null
      ? null
      : OrderAdvance.fromJson(json['advance'] as Map<String, dynamic>),
  bookedGstNo: json['bookedGstNo'] as String,
  bookedMobile: json['bookedMobile'] as String,
  approvalIssues: (json['approvalIssues'] as List<dynamic>)
      .map((e) => e as String)
      .toList(),
  customer: OrderParty.fromJson(json['customer'] as Map<String, dynamic>),
  slips: (json['slips'] as List<dynamic>)
      .map((e) => OrderSlip.fromJson(e as Map<String, dynamic>))
      .toList(),
  tags: (json['tags'] as List<dynamic>?)?.map((e) => e as String).toList(),
  voucherNo: (json['voucherNo'] as List<dynamic>?)
      ?.map((e) => e as String)
      .toList(),
  fullyPacked: json['fullyPacked'] as bool?,
);

Map<String, dynamic> _$OrderDetailToJson(_OrderDetail instance) =>
    <String, dynamic>{
      'holdReason': instance.holdReason,
      'totals': instance.totals,
      'ref': instance.ref,
      'requestNo': instance.requestNo,
      'version': instance.version,
      'status': _$OrderStatusEnumMap[instance.status]!,
      'placedAt': instance.placedAt.toIso8601String(),
      'orderedAt': instance.orderedAt?.toIso8601String(),
      'placedBy': instance.placedBy,
      'partial': instance.partial,
      'payMode': _$PayModeEnumMap[instance.payMode]!,
      'proforma': instance.proforma,
      'rejectReason': instance.rejectReason,
      'id': instance.id,
      'lr': instance.lr,
      'cutLength': instance.cutLength,
      'deliveryMode': _$DeliveryModeEnumMap[instance.deliveryMode]!,
      'deliveryDate': instance.deliveryDate?.toIso8601String(),
      'expectedDelivery': instance.expectedDelivery?.toIso8601String(),
      'transport': instance.transport,
      'deliveryPlace': instance.deliveryPlace,
      'remarks': instance.remarks,
      'withdrawn': instance.withdrawn,
      'tally': instance.tally,
      'lines': instance.lines,
      'timeline': instance.timeline,
      'documents': instance.documents,
      'agent': instance.agent,
      'proformaSlipId': instance.proformaSlipId,
      'proformaDue': instance.proformaDue,
      'advance': instance.advance,
      'bookedGstNo': instance.bookedGstNo,
      'bookedMobile': instance.bookedMobile,
      'approvalIssues': instance.approvalIssues,
      'customer': instance.customer,
      'slips': instance.slips,
      'tags': instance.tags,
      'voucherNo': instance.voucherNo,
      'fullyPacked': instance.fullyPacked,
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

const _$PayModeEnumMap = {
  PayMode.normal: 'Normal',
  PayMode.proforma: 'Proforma',
  PayMode.$unknown: r'$unknown',
};

const _$DeliveryModeEnumMap = {
  DeliveryMode.readyDelivery: 'Ready Delivery',
  DeliveryMode.scheduledDelivery: 'Scheduled Delivery',
  DeliveryMode.$unknown: r'$unknown',
};

// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'sample_request.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_SampleRequest _$SampleRequestFromJson(Map<String, dynamic> json) =>
    _SampleRequest(
      id: json['id'] as String,
      ref: json['ref'] as String,
      createdAt: DateTime.parse(json['createdAt'] as String),
      forSelf: json['forSelf'] as bool,
      customerId: json['customerId'] as String?,
      business: json['business'] as String?,
      agentId: json['agentId'] as String?,
      agentName: json['agentName'] as String?,
      notes: json['notes'] as String,
      raisedBy: json['raisedBy'] as String,
      products: (json['products'] as List<dynamic>)
          .map((e) => SampleProduct.fromJson(e as Map<String, dynamic>))
          .toList(),
      colour: json['colour'] as String,
      status: SampleStatus.fromJson(json['status'] as String),
      contact: json['contact'] as String?,
      mobile: json['mobile'] as String?,
      city: json['city'] as String?,
      address: json['address'] as String?,
      dispatchedAt: json['dispatchedAt'] == null
          ? null
          : DateTime.parse(json['dispatchedAt'] as String),
    );

Map<String, dynamic> _$SampleRequestToJson(_SampleRequest instance) =>
    <String, dynamic>{
      'id': instance.id,
      'ref': instance.ref,
      'createdAt': instance.createdAt.toIso8601String(),
      'forSelf': instance.forSelf,
      'customerId': instance.customerId,
      'business': instance.business,
      'agentId': instance.agentId,
      'agentName': instance.agentName,
      'notes': instance.notes,
      'raisedBy': instance.raisedBy,
      'products': instance.products,
      'colour': instance.colour,
      'status': _$SampleStatusEnumMap[instance.status]!,
      'contact': instance.contact,
      'mobile': instance.mobile,
      'city': instance.city,
      'address': instance.address,
      'dispatchedAt': instance.dispatchedAt?.toIso8601String(),
    };

const _$SampleStatusEnumMap = {
  SampleStatus.requested: 'Requested',
  SampleStatus.approved: 'Approved',
  SampleStatus.dispatched: 'Dispatched',
  SampleStatus.closed: 'Closed',
  SampleStatus.rejected: 'Rejected',
  SampleStatus.$unknown: r'$unknown',
};

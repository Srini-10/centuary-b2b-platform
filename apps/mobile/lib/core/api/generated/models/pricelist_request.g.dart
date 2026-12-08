// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'pricelist_request.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_PricelistRequest _$PricelistRequestFromJson(Map<String, dynamic> json) =>
    _PricelistRequest(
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
      categories: (json['categories'] as List<dynamic>)
          .map((e) => PricelistCategory.fromJson(e as Map<String, dynamic>))
          .toList(),
      status: PricelistStatus.fromJson(json['status'] as String),
      sentAt: json['sentAt'] == null
          ? null
          : DateTime.parse(json['sentAt'] as String),
      contact: json['contact'] as String?,
      mobile: json['mobile'] as String?,
      city: json['city'] as String?,
      address: json['address'] as String?,
      sentList: json['sentList'] == null
          ? null
          : SentPricelistContract.fromJson(
              json['sentList'] as Map<String, dynamic>,
            ),
    );

Map<String, dynamic> _$PricelistRequestToJson(_PricelistRequest instance) =>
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
      'categories': instance.categories,
      'status': _$PricelistStatusEnumMap[instance.status]!,
      'sentAt': instance.sentAt?.toIso8601String(),
      'contact': instance.contact,
      'mobile': instance.mobile,
      'city': instance.city,
      'address': instance.address,
      'sentList': instance.sentList,
    };

const _$PricelistStatusEnumMap = {
  PricelistStatus.requested: 'Requested',
  PricelistStatus.sent: 'Sent',
  PricelistStatus.closed: 'Closed',
  PricelistStatus.rejected: 'Rejected',
  PricelistStatus.$unknown: r'$unknown',
};

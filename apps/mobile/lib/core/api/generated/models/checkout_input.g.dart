// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'checkout_input.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_CheckoutInput _$CheckoutInputFromJson(Map<String, dynamic> json) =>
    _CheckoutInput(
      customerId: json['customerId'] as String?,
      payMode: PayMode.fromJson(json['payMode'] as String),
      deliveryMode: DeliveryMode.fromJson(json['deliveryMode'] as String),
      deliveryDate: json['deliveryDate'] as String?,
      transport: json['transport'] as String,
      remarks: json['remarks'] as String,
      deliveryPlace: json['deliveryPlace'] as String? ?? '',
    );

Map<String, dynamic> _$CheckoutInputToJson(_CheckoutInput instance) =>
    <String, dynamic>{
      'customerId': instance.customerId,
      'payMode': _$PayModeEnumMap[instance.payMode]!,
      'deliveryMode': _$DeliveryModeEnumMap[instance.deliveryMode]!,
      'deliveryDate': instance.deliveryDate,
      'transport': instance.transport,
      'remarks': instance.remarks,
      'deliveryPlace': instance.deliveryPlace,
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

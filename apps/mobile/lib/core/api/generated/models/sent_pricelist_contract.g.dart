// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'sent_pricelist_contract.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_SentPricelistContract _$SentPricelistContractFromJson(
  Map<String, dynamic> json,
) => _SentPricelistContract(
  categories: (json['categories'] as List<dynamic>)
      .map((e) => SentPricelistCategory.fromJson(e as Map<String, dynamic>))
      .toList(),
);

Map<String, dynamic> _$SentPricelistContractToJson(
  _SentPricelistContract instance,
) => <String, dynamic>{'categories': instance.categories};

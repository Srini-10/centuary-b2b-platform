// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'session_user.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_SessionUser _$SessionUserFromJson(Map<String, dynamic> json) => _SessionUser(
  id: json['id'] as String,
  kind: UserKind.fromJson(json['kind'] as String),
  role: Role.fromJson(json['role'] as String),
  roleLabel: json['roleLabel'] as String,
  name: json['name'] as String,
  loginId: json['loginId'] as String,
  mustChangePassword: json['mustChangePassword'] as bool,
  nav: (json['nav'] as List<dynamic>)
      .map((e) => NavKey.fromJson(e as String))
      .toList(),
  can: (json['can'] as List<dynamic>)
      .map((e) => Capability.fromJson(e as String))
      .toList(),
  companies: (json['companies'] as List<dynamic>)
      .map((e) => CompanySummary.fromJson(e as Map<String, dynamic>))
      .toList(),
  defaultCompanyId: json['defaultCompanyId'] as String?,
);

Map<String, dynamic> _$SessionUserToJson(_SessionUser instance) =>
    <String, dynamic>{
      'id': instance.id,
      'kind': _$UserKindEnumMap[instance.kind]!,
      'role': _$RoleEnumMap[instance.role]!,
      'roleLabel': instance.roleLabel,
      'name': instance.name,
      'loginId': instance.loginId,
      'mustChangePassword': instance.mustChangePassword,
      'nav': instance.nav.map((e) => _$NavKeyEnumMap[e]!).toList(),
      'can': instance.can.map((e) => _$CapabilityEnumMap[e]!).toList(),
      'companies': instance.companies,
      'defaultCompanyId': instance.defaultCompanyId,
    };

const _$UserKindEnumMap = {
  UserKind.staff: 'staff',
  UserKind.agent: 'agent',
  UserKind.customer: 'customer',
  UserKind.$unknown: r'$unknown',
};

const _$RoleEnumMap = {
  Role.admin: 'admin',
  Role.finance: 'finance',
  Role.sales: 'sales',
  Role.packing: 'packing',
  Role.agent: 'agent',
  Role.customer: 'customer',
  Role.$unknown: r'$unknown',
};

const _$NavKeyEnumMap = {
  NavKey.dashboard: 'dashboard',
  NavKey.products: 'products',
  NavKey.categories: 'categories',
  NavKey.agents: 'agents',
  NavKey.customers: 'customers',
  NavKey.requests: 'requests',
  NavKey.orders: 'orders',
  NavKey.packing: 'packing',
  NavKey.invoices: 'invoices',
  NavKey.payments: 'payments',
  NavKey.samples: 'samples',
  NavKey.pricelists: 'pricelists',
  NavKey.offers: 'offers',
  NavKey.notifications: 'notifications',
  NavKey.reports: 'reports',
  NavKey.audit: 'audit',
  NavKey.tally: 'tally',
  NavKey.staff: 'staff',
  NavKey.companies: 'companies',
  NavKey.$unknown: r'$unknown',
};

const _$CapabilityEnumMap = {
  Capability.edit: 'edit',
  Capability.approve: 'approve',
  Capability.verifyPayment: 'verifyPayment',
  Capability.dispatch: 'dispatch',
  Capability.manageMasters: 'manageMasters',
  Capability.placeOrder: 'placeOrder',
  Capability.$unknown: r'$unknown',
};

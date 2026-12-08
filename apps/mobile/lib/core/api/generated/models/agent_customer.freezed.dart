// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'agent_customer.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$AgentCustomer {

 String get id; String get loginId; String get business; String get contact; String get mobile; String? get gstNo; String get city; String get address; RecordStatus get status; num get outstanding; int get orders; int? get avgPaymentDays; int get lateInvoices; bool get latePayer;
/// Create a copy of AgentCustomer
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$AgentCustomerCopyWith<AgentCustomer> get copyWith => _$AgentCustomerCopyWithImpl<AgentCustomer>(this as AgentCustomer, _$identity);

  /// Serializes this AgentCustomer to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as AgentCustomer;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is AgentCustomer&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.loginId, _this.loginId) || other.loginId == _this.loginId)&&(identical(other.business, _this.business) || other.business == _this.business)&&(identical(other.contact, _this.contact) || other.contact == _this.contact)&&(identical(other.mobile, _this.mobile) || other.mobile == _this.mobile)&&(identical(other.gstNo, _this.gstNo) || other.gstNo == _this.gstNo)&&(identical(other.city, _this.city) || other.city == _this.city)&&(identical(other.address, _this.address) || other.address == _this.address)&&(identical(other.status, _this.status) || other.status == _this.status)&&(identical(other.outstanding, _this.outstanding) || other.outstanding == _this.outstanding)&&(identical(other.orders, _this.orders) || other.orders == _this.orders)&&(identical(other.avgPaymentDays, _this.avgPaymentDays) || other.avgPaymentDays == _this.avgPaymentDays)&&(identical(other.lateInvoices, _this.lateInvoices) || other.lateInvoices == _this.lateInvoices)&&(identical(other.latePayer, _this.latePayer) || other.latePayer == _this.latePayer));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as AgentCustomer;
  return Object.hash(runtimeType,_this.id,_this.loginId,_this.business,_this.contact,_this.mobile,_this.gstNo,_this.city,_this.address,_this.status,_this.outstanding,_this.orders,_this.avgPaymentDays,_this.lateInvoices,_this.latePayer);
}

@override
String toString() {
  final _this = this as AgentCustomer;
  return 'AgentCustomer(id: ${_this.id}, loginId: ${_this.loginId}, business: ${_this.business}, contact: ${_this.contact}, mobile: ${_this.mobile}, gstNo: ${_this.gstNo}, city: ${_this.city}, address: ${_this.address}, status: ${_this.status}, outstanding: ${_this.outstanding}, orders: ${_this.orders}, avgPaymentDays: ${_this.avgPaymentDays}, lateInvoices: ${_this.lateInvoices}, latePayer: ${_this.latePayer})';
}


}

/// @nodoc
abstract mixin class $AgentCustomerCopyWith<$Res>  {
  factory $AgentCustomerCopyWith(AgentCustomer value, $Res Function(AgentCustomer) _then) = _$AgentCustomerCopyWithImpl;
@useResult
$Res call({
 String id, String loginId, String business, String contact, String mobile, String? gstNo, String city, String address, RecordStatus status, num outstanding, int orders, int? avgPaymentDays, int lateInvoices, bool latePayer
});




}
/// @nodoc
class _$AgentCustomerCopyWithImpl<$Res>
    implements $AgentCustomerCopyWith<$Res> {
  _$AgentCustomerCopyWithImpl(this._self, this._then);

  final AgentCustomer _self;
  final $Res Function(AgentCustomer) _then;

/// Create a copy of AgentCustomer
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? loginId = null,Object? business = null,Object? contact = null,Object? mobile = null,Object? gstNo = freezed,Object? city = null,Object? address = null,Object? status = null,Object? outstanding = null,Object? orders = null,Object? avgPaymentDays = freezed,Object? lateInvoices = null,Object? latePayer = null,}) {
  return _then(AgentCustomer(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,loginId: null == loginId ? _self.loginId : loginId // ignore: cast_nullable_to_non_nullable
as String,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,contact: null == contact ? _self.contact : contact // ignore: cast_nullable_to_non_nullable
as String,mobile: null == mobile ? _self.mobile : mobile // ignore: cast_nullable_to_non_nullable
as String,gstNo: freezed == gstNo ? _self.gstNo : gstNo // ignore: cast_nullable_to_non_nullable
as String?,city: null == city ? _self.city : city // ignore: cast_nullable_to_non_nullable
as String,address: null == address ? _self.address : address // ignore: cast_nullable_to_non_nullable
as String,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as RecordStatus,outstanding: null == outstanding ? _self.outstanding : outstanding // ignore: cast_nullable_to_non_nullable
as num,orders: null == orders ? _self.orders : orders // ignore: cast_nullable_to_non_nullable
as int,avgPaymentDays: freezed == avgPaymentDays ? _self.avgPaymentDays : avgPaymentDays // ignore: cast_nullable_to_non_nullable
as int?,lateInvoices: null == lateInvoices ? _self.lateInvoices : lateInvoices // ignore: cast_nullable_to_non_nullable
as int,latePayer: null == latePayer ? _self.latePayer : latePayer // ignore: cast_nullable_to_non_nullable
as bool,
  ));
}

}


/// Adds pattern-matching-related methods to [AgentCustomer].
extension AgentCustomerPatterns on AgentCustomer {
/// A variant of `map` that fallback to returning `orElse`.
///
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case final Subclass value:
///     return ...;
///   case _:
///     return orElse();
/// }
/// ```

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _AgentCustomer value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _AgentCustomer() when $default != null:
return $default(_that);case _:
  return orElse();

}
}
/// A `switch`-like method, using callbacks.
///
/// Callbacks receives the raw object, upcasted.
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case final Subclass value:
///     return ...;
///   case final Subclass2 value:
///     return ...;
/// }
/// ```

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _AgentCustomer value)  $default,){
final _that = this;
switch (_that) {
case _AgentCustomer():
return $default(_that);case _:
  throw StateError('Unexpected subclass');

}
}
/// A variant of `map` that fallback to returning `null`.
///
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case final Subclass value:
///     return ...;
///   case _:
///     return null;
/// }
/// ```

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _AgentCustomer value)?  $default,){
final _that = this;
switch (_that) {
case _AgentCustomer() when $default != null:
return $default(_that);case _:
  return null;

}
}
/// A variant of `when` that fallback to an `orElse` callback.
///
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case Subclass(:final field):
///     return ...;
///   case _:
///     return orElse();
/// }
/// ```

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String loginId,  String business,  String contact,  String mobile,  String? gstNo,  String city,  String address,  RecordStatus status,  num outstanding,  int orders,  int? avgPaymentDays,  int lateInvoices,  bool latePayer)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _AgentCustomer() when $default != null:
return $default(_that.id,_that.loginId,_that.business,_that.contact,_that.mobile,_that.gstNo,_that.city,_that.address,_that.status,_that.outstanding,_that.orders,_that.avgPaymentDays,_that.lateInvoices,_that.latePayer);case _:
  return orElse();

}
}
/// A `switch`-like method, using callbacks.
///
/// As opposed to `map`, this offers destructuring.
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case Subclass(:final field):
///     return ...;
///   case Subclass2(:final field2):
///     return ...;
/// }
/// ```

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String loginId,  String business,  String contact,  String mobile,  String? gstNo,  String city,  String address,  RecordStatus status,  num outstanding,  int orders,  int? avgPaymentDays,  int lateInvoices,  bool latePayer)  $default,) {final _that = this;
switch (_that) {
case _AgentCustomer():
return $default(_that.id,_that.loginId,_that.business,_that.contact,_that.mobile,_that.gstNo,_that.city,_that.address,_that.status,_that.outstanding,_that.orders,_that.avgPaymentDays,_that.lateInvoices,_that.latePayer);case _:
  throw StateError('Unexpected subclass');

}
}
/// A variant of `when` that fallback to returning `null`
///
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case Subclass(:final field):
///     return ...;
///   case _:
///     return null;
/// }
/// ```

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String loginId,  String business,  String contact,  String mobile,  String? gstNo,  String city,  String address,  RecordStatus status,  num outstanding,  int orders,  int? avgPaymentDays,  int lateInvoices,  bool latePayer)?  $default,) {final _that = this;
switch (_that) {
case _AgentCustomer() when $default != null:
return $default(_that.id,_that.loginId,_that.business,_that.contact,_that.mobile,_that.gstNo,_that.city,_that.address,_that.status,_that.outstanding,_that.orders,_that.avgPaymentDays,_that.lateInvoices,_that.latePayer);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _AgentCustomer implements AgentCustomer {
  const _AgentCustomer({required this.id, required this.loginId, required this.business, required this.contact, required this.mobile, required this.gstNo, required this.city, required this.address, required this.status, required this.outstanding, required this.orders, required this.avgPaymentDays, required this.lateInvoices, required this.latePayer});
  factory _AgentCustomer.fromJson(Map<String, dynamic> json) => _$AgentCustomerFromJson(json);

@override final  String id;
@override final  String loginId;
@override final  String business;
@override final  String contact;
@override final  String mobile;
@override final  String? gstNo;
@override final  String city;
@override final  String address;
@override final  RecordStatus status;
@override final  num outstanding;
@override final  int orders;
@override final  int? avgPaymentDays;
@override final  int lateInvoices;
@override final  bool latePayer;

/// Create a copy of AgentCustomer
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$AgentCustomerCopyWith<_AgentCustomer> get copyWith => __$AgentCustomerCopyWithImpl<_AgentCustomer>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$AgentCustomerToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _AgentCustomer&&(identical(other.id, id) || other.id == id)&&(identical(other.loginId, loginId) || other.loginId == loginId)&&(identical(other.business, business) || other.business == business)&&(identical(other.contact, contact) || other.contact == contact)&&(identical(other.mobile, mobile) || other.mobile == mobile)&&(identical(other.gstNo, gstNo) || other.gstNo == gstNo)&&(identical(other.city, city) || other.city == city)&&(identical(other.address, address) || other.address == address)&&(identical(other.status, status) || other.status == status)&&(identical(other.outstanding, outstanding) || other.outstanding == outstanding)&&(identical(other.orders, orders) || other.orders == orders)&&(identical(other.avgPaymentDays, avgPaymentDays) || other.avgPaymentDays == avgPaymentDays)&&(identical(other.lateInvoices, lateInvoices) || other.lateInvoices == lateInvoices)&&(identical(other.latePayer, latePayer) || other.latePayer == latePayer));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,loginId,business,contact,mobile,gstNo,city,address,status,outstanding,orders,avgPaymentDays,lateInvoices,latePayer);
}

@override
String toString() {
    return 'AgentCustomer(id: $id, loginId: $loginId, business: $business, contact: $contact, mobile: $mobile, gstNo: $gstNo, city: $city, address: $address, status: $status, outstanding: $outstanding, orders: $orders, avgPaymentDays: $avgPaymentDays, lateInvoices: $lateInvoices, latePayer: $latePayer)';
}


}

/// @nodoc
abstract mixin class _$AgentCustomerCopyWith<$Res> implements $AgentCustomerCopyWith<$Res> {
  factory _$AgentCustomerCopyWith(_AgentCustomer value, $Res Function(_AgentCustomer) _then) = __$AgentCustomerCopyWithImpl;
@override @useResult
$Res call({
 String id, String loginId, String business, String contact, String mobile, String? gstNo, String city, String address, RecordStatus status, num outstanding, int orders, int? avgPaymentDays, int lateInvoices, bool latePayer
});




}
/// @nodoc
class __$AgentCustomerCopyWithImpl<$Res>
    implements _$AgentCustomerCopyWith<$Res> {
  __$AgentCustomerCopyWithImpl(this._self, this._then);

  final _AgentCustomer _self;
  final $Res Function(_AgentCustomer) _then;

/// Create a copy of AgentCustomer
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? loginId = null,Object? business = null,Object? contact = null,Object? mobile = null,Object? gstNo = freezed,Object? city = null,Object? address = null,Object? status = null,Object? outstanding = null,Object? orders = null,Object? avgPaymentDays = freezed,Object? lateInvoices = null,Object? latePayer = null,}) {
  return _then(_AgentCustomer(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,loginId: null == loginId ? _self.loginId : loginId // ignore: cast_nullable_to_non_nullable
as String,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,contact: null == contact ? _self.contact : contact // ignore: cast_nullable_to_non_nullable
as String,mobile: null == mobile ? _self.mobile : mobile // ignore: cast_nullable_to_non_nullable
as String,gstNo: freezed == gstNo ? _self.gstNo : gstNo // ignore: cast_nullable_to_non_nullable
as String?,city: null == city ? _self.city : city // ignore: cast_nullable_to_non_nullable
as String,address: null == address ? _self.address : address // ignore: cast_nullable_to_non_nullable
as String,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as RecordStatus,outstanding: null == outstanding ? _self.outstanding : outstanding // ignore: cast_nullable_to_non_nullable
as num,orders: null == orders ? _self.orders : orders // ignore: cast_nullable_to_non_nullable
as int,avgPaymentDays: freezed == avgPaymentDays ? _self.avgPaymentDays : avgPaymentDays // ignore: cast_nullable_to_non_nullable
as int?,lateInvoices: null == lateInvoices ? _self.lateInvoices : lateInvoices // ignore: cast_nullable_to_non_nullable
as int,latePayer: null == latePayer ? _self.latePayer : latePayer // ignore: cast_nullable_to_non_nullable
as bool,
  ));
}


}

// dart format on

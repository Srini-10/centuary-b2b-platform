// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'agent_customer_detail.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$AgentCustomerDetail {

 String get id; String get loginId; String get business; String get contact; String get mobile; String? get gstNo; String get city; String get address; RecordStatus get status; num get outstanding; int get orders; int? get avgPaymentDays; int get lateInvoices; bool get latePayer; List<TopProduct> get topProducts; List<CustomerOrder> get orderHistory;
/// Create a copy of AgentCustomerDetail
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$AgentCustomerDetailCopyWith<AgentCustomerDetail> get copyWith => _$AgentCustomerDetailCopyWithImpl<AgentCustomerDetail>(this as AgentCustomerDetail, _$identity);

  /// Serializes this AgentCustomerDetail to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as AgentCustomerDetail;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is AgentCustomerDetail&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.loginId, _this.loginId) || other.loginId == _this.loginId)&&(identical(other.business, _this.business) || other.business == _this.business)&&(identical(other.contact, _this.contact) || other.contact == _this.contact)&&(identical(other.mobile, _this.mobile) || other.mobile == _this.mobile)&&(identical(other.gstNo, _this.gstNo) || other.gstNo == _this.gstNo)&&(identical(other.city, _this.city) || other.city == _this.city)&&(identical(other.address, _this.address) || other.address == _this.address)&&(identical(other.status, _this.status) || other.status == _this.status)&&(identical(other.outstanding, _this.outstanding) || other.outstanding == _this.outstanding)&&(identical(other.orders, _this.orders) || other.orders == _this.orders)&&(identical(other.avgPaymentDays, _this.avgPaymentDays) || other.avgPaymentDays == _this.avgPaymentDays)&&(identical(other.lateInvoices, _this.lateInvoices) || other.lateInvoices == _this.lateInvoices)&&(identical(other.latePayer, _this.latePayer) || other.latePayer == _this.latePayer)&&const DeepCollectionEquality().equals(other.topProducts, _this.topProducts)&&const DeepCollectionEquality().equals(other.orderHistory, _this.orderHistory));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as AgentCustomerDetail;
  return Object.hash(runtimeType,_this.id,_this.loginId,_this.business,_this.contact,_this.mobile,_this.gstNo,_this.city,_this.address,_this.status,_this.outstanding,_this.orders,_this.avgPaymentDays,_this.lateInvoices,_this.latePayer,const DeepCollectionEquality().hash(_this.topProducts),const DeepCollectionEquality().hash(_this.orderHistory));
}

@override
String toString() {
  final _this = this as AgentCustomerDetail;
  return 'AgentCustomerDetail(id: ${_this.id}, loginId: ${_this.loginId}, business: ${_this.business}, contact: ${_this.contact}, mobile: ${_this.mobile}, gstNo: ${_this.gstNo}, city: ${_this.city}, address: ${_this.address}, status: ${_this.status}, outstanding: ${_this.outstanding}, orders: ${_this.orders}, avgPaymentDays: ${_this.avgPaymentDays}, lateInvoices: ${_this.lateInvoices}, latePayer: ${_this.latePayer}, topProducts: ${_this.topProducts}, orderHistory: ${_this.orderHistory})';
}


}

/// @nodoc
abstract mixin class $AgentCustomerDetailCopyWith<$Res>  {
  factory $AgentCustomerDetailCopyWith(AgentCustomerDetail value, $Res Function(AgentCustomerDetail) _then) = _$AgentCustomerDetailCopyWithImpl;
@useResult
$Res call({
 String id, String loginId, String business, String contact, String mobile, String? gstNo, String city, String address, RecordStatus status, num outstanding, int orders, int? avgPaymentDays, int lateInvoices, bool latePayer, List<TopProduct> topProducts, List<CustomerOrder> orderHistory
});




}
/// @nodoc
class _$AgentCustomerDetailCopyWithImpl<$Res>
    implements $AgentCustomerDetailCopyWith<$Res> {
  _$AgentCustomerDetailCopyWithImpl(this._self, this._then);

  final AgentCustomerDetail _self;
  final $Res Function(AgentCustomerDetail) _then;

/// Create a copy of AgentCustomerDetail
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? loginId = null,Object? business = null,Object? contact = null,Object? mobile = null,Object? gstNo = freezed,Object? city = null,Object? address = null,Object? status = null,Object? outstanding = null,Object? orders = null,Object? avgPaymentDays = freezed,Object? lateInvoices = null,Object? latePayer = null,Object? topProducts = null,Object? orderHistory = null,}) {
  return _then(AgentCustomerDetail(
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
as bool,topProducts: null == topProducts ? _self.topProducts : topProducts // ignore: cast_nullable_to_non_nullable
as List<TopProduct>,orderHistory: null == orderHistory ? _self.orderHistory : orderHistory // ignore: cast_nullable_to_non_nullable
as List<CustomerOrder>,
  ));
}

}


/// Adds pattern-matching-related methods to [AgentCustomerDetail].
extension AgentCustomerDetailPatterns on AgentCustomerDetail {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _AgentCustomerDetail value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _AgentCustomerDetail() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _AgentCustomerDetail value)  $default,){
final _that = this;
switch (_that) {
case _AgentCustomerDetail():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _AgentCustomerDetail value)?  $default,){
final _that = this;
switch (_that) {
case _AgentCustomerDetail() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String loginId,  String business,  String contact,  String mobile,  String? gstNo,  String city,  String address,  RecordStatus status,  num outstanding,  int orders,  int? avgPaymentDays,  int lateInvoices,  bool latePayer,  List<TopProduct> topProducts,  List<CustomerOrder> orderHistory)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _AgentCustomerDetail() when $default != null:
return $default(_that.id,_that.loginId,_that.business,_that.contact,_that.mobile,_that.gstNo,_that.city,_that.address,_that.status,_that.outstanding,_that.orders,_that.avgPaymentDays,_that.lateInvoices,_that.latePayer,_that.topProducts,_that.orderHistory);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String loginId,  String business,  String contact,  String mobile,  String? gstNo,  String city,  String address,  RecordStatus status,  num outstanding,  int orders,  int? avgPaymentDays,  int lateInvoices,  bool latePayer,  List<TopProduct> topProducts,  List<CustomerOrder> orderHistory)  $default,) {final _that = this;
switch (_that) {
case _AgentCustomerDetail():
return $default(_that.id,_that.loginId,_that.business,_that.contact,_that.mobile,_that.gstNo,_that.city,_that.address,_that.status,_that.outstanding,_that.orders,_that.avgPaymentDays,_that.lateInvoices,_that.latePayer,_that.topProducts,_that.orderHistory);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String loginId,  String business,  String contact,  String mobile,  String? gstNo,  String city,  String address,  RecordStatus status,  num outstanding,  int orders,  int? avgPaymentDays,  int lateInvoices,  bool latePayer,  List<TopProduct> topProducts,  List<CustomerOrder> orderHistory)?  $default,) {final _that = this;
switch (_that) {
case _AgentCustomerDetail() when $default != null:
return $default(_that.id,_that.loginId,_that.business,_that.contact,_that.mobile,_that.gstNo,_that.city,_that.address,_that.status,_that.outstanding,_that.orders,_that.avgPaymentDays,_that.lateInvoices,_that.latePayer,_that.topProducts,_that.orderHistory);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _AgentCustomerDetail implements AgentCustomerDetail {
  const _AgentCustomerDetail({required this.id, required this.loginId, required this.business, required this.contact, required this.mobile, required this.gstNo, required this.city, required this.address, required this.status, required this.outstanding, required this.orders, required this.avgPaymentDays, required this.lateInvoices, required this.latePayer, required  List<TopProduct> topProducts, required  List<CustomerOrder> orderHistory}): _topProducts = topProducts,_orderHistory = orderHistory;
  factory _AgentCustomerDetail.fromJson(Map<String, dynamic> json) => _$AgentCustomerDetailFromJson(json);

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
 final  List<TopProduct> _topProducts;
@override List<TopProduct> get topProducts {
  if (_topProducts is EqualUnmodifiableListView) return _topProducts;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_topProducts);
}

 final  List<CustomerOrder> _orderHistory;
@override List<CustomerOrder> get orderHistory {
  if (_orderHistory is EqualUnmodifiableListView) return _orderHistory;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_orderHistory);
}


/// Create a copy of AgentCustomerDetail
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$AgentCustomerDetailCopyWith<_AgentCustomerDetail> get copyWith => __$AgentCustomerDetailCopyWithImpl<_AgentCustomerDetail>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$AgentCustomerDetailToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _AgentCustomerDetail&&(identical(other.id, id) || other.id == id)&&(identical(other.loginId, loginId) || other.loginId == loginId)&&(identical(other.business, business) || other.business == business)&&(identical(other.contact, contact) || other.contact == contact)&&(identical(other.mobile, mobile) || other.mobile == mobile)&&(identical(other.gstNo, gstNo) || other.gstNo == gstNo)&&(identical(other.city, city) || other.city == city)&&(identical(other.address, address) || other.address == address)&&(identical(other.status, status) || other.status == status)&&(identical(other.outstanding, outstanding) || other.outstanding == outstanding)&&(identical(other.orders, orders) || other.orders == orders)&&(identical(other.avgPaymentDays, avgPaymentDays) || other.avgPaymentDays == avgPaymentDays)&&(identical(other.lateInvoices, lateInvoices) || other.lateInvoices == lateInvoices)&&(identical(other.latePayer, latePayer) || other.latePayer == latePayer)&&const DeepCollectionEquality().equals(other.topProducts, _topProducts)&&const DeepCollectionEquality().equals(other.orderHistory, _orderHistory));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,loginId,business,contact,mobile,gstNo,city,address,status,outstanding,orders,avgPaymentDays,lateInvoices,latePayer,const DeepCollectionEquality().hash(_topProducts),const DeepCollectionEquality().hash(_orderHistory));
}

@override
String toString() {
    return 'AgentCustomerDetail(id: $id, loginId: $loginId, business: $business, contact: $contact, mobile: $mobile, gstNo: $gstNo, city: $city, address: $address, status: $status, outstanding: $outstanding, orders: $orders, avgPaymentDays: $avgPaymentDays, lateInvoices: $lateInvoices, latePayer: $latePayer, topProducts: $topProducts, orderHistory: $orderHistory)';
}


}

/// @nodoc
abstract mixin class _$AgentCustomerDetailCopyWith<$Res> implements $AgentCustomerDetailCopyWith<$Res> {
  factory _$AgentCustomerDetailCopyWith(_AgentCustomerDetail value, $Res Function(_AgentCustomerDetail) _then) = __$AgentCustomerDetailCopyWithImpl;
@override @useResult
$Res call({
 String id, String loginId, String business, String contact, String mobile, String? gstNo, String city, String address, RecordStatus status, num outstanding, int orders, int? avgPaymentDays, int lateInvoices, bool latePayer, List<TopProduct> topProducts, List<CustomerOrder> orderHistory
});




}
/// @nodoc
class __$AgentCustomerDetailCopyWithImpl<$Res>
    implements _$AgentCustomerDetailCopyWith<$Res> {
  __$AgentCustomerDetailCopyWithImpl(this._self, this._then);

  final _AgentCustomerDetail _self;
  final $Res Function(_AgentCustomerDetail) _then;

/// Create a copy of AgentCustomerDetail
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? loginId = null,Object? business = null,Object? contact = null,Object? mobile = null,Object? gstNo = freezed,Object? city = null,Object? address = null,Object? status = null,Object? outstanding = null,Object? orders = null,Object? avgPaymentDays = freezed,Object? lateInvoices = null,Object? latePayer = null,Object? topProducts = null,Object? orderHistory = null,}) {
  return _then(_AgentCustomerDetail(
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
as bool,topProducts: null == topProducts ? _self._topProducts : topProducts // ignore: cast_nullable_to_non_nullable
as List<TopProduct>,orderHistory: null == orderHistory ? _self._orderHistory : orderHistory // ignore: cast_nullable_to_non_nullable
as List<CustomerOrder>,
  ));
}


}

// dart format on

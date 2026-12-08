// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'order_party.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$OrderParty {

 String get id; String get business; String get contact; String get mobile; String? get gstNo; String get address;
/// Create a copy of OrderParty
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$OrderPartyCopyWith<OrderParty> get copyWith => _$OrderPartyCopyWithImpl<OrderParty>(this as OrderParty, _$identity);

  /// Serializes this OrderParty to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as OrderParty;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is OrderParty&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.business, _this.business) || other.business == _this.business)&&(identical(other.contact, _this.contact) || other.contact == _this.contact)&&(identical(other.mobile, _this.mobile) || other.mobile == _this.mobile)&&(identical(other.gstNo, _this.gstNo) || other.gstNo == _this.gstNo)&&(identical(other.address, _this.address) || other.address == _this.address));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as OrderParty;
  return Object.hash(runtimeType,_this.id,_this.business,_this.contact,_this.mobile,_this.gstNo,_this.address);
}

@override
String toString() {
  final _this = this as OrderParty;
  return 'OrderParty(id: ${_this.id}, business: ${_this.business}, contact: ${_this.contact}, mobile: ${_this.mobile}, gstNo: ${_this.gstNo}, address: ${_this.address})';
}


}

/// @nodoc
abstract mixin class $OrderPartyCopyWith<$Res>  {
  factory $OrderPartyCopyWith(OrderParty value, $Res Function(OrderParty) _then) = _$OrderPartyCopyWithImpl;
@useResult
$Res call({
 String id, String business, String contact, String mobile, String? gstNo, String address
});




}
/// @nodoc
class _$OrderPartyCopyWithImpl<$Res>
    implements $OrderPartyCopyWith<$Res> {
  _$OrderPartyCopyWithImpl(this._self, this._then);

  final OrderParty _self;
  final $Res Function(OrderParty) _then;

/// Create a copy of OrderParty
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? business = null,Object? contact = null,Object? mobile = null,Object? gstNo = freezed,Object? address = null,}) {
  return _then(OrderParty(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,contact: null == contact ? _self.contact : contact // ignore: cast_nullable_to_non_nullable
as String,mobile: null == mobile ? _self.mobile : mobile // ignore: cast_nullable_to_non_nullable
as String,gstNo: freezed == gstNo ? _self.gstNo : gstNo // ignore: cast_nullable_to_non_nullable
as String?,address: null == address ? _self.address : address // ignore: cast_nullable_to_non_nullable
as String,
  ));
}

}


/// Adds pattern-matching-related methods to [OrderParty].
extension OrderPartyPatterns on OrderParty {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _OrderParty value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _OrderParty() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _OrderParty value)  $default,){
final _that = this;
switch (_that) {
case _OrderParty():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _OrderParty value)?  $default,){
final _that = this;
switch (_that) {
case _OrderParty() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String business,  String contact,  String mobile,  String? gstNo,  String address)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _OrderParty() when $default != null:
return $default(_that.id,_that.business,_that.contact,_that.mobile,_that.gstNo,_that.address);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String business,  String contact,  String mobile,  String? gstNo,  String address)  $default,) {final _that = this;
switch (_that) {
case _OrderParty():
return $default(_that.id,_that.business,_that.contact,_that.mobile,_that.gstNo,_that.address);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String business,  String contact,  String mobile,  String? gstNo,  String address)?  $default,) {final _that = this;
switch (_that) {
case _OrderParty() when $default != null:
return $default(_that.id,_that.business,_that.contact,_that.mobile,_that.gstNo,_that.address);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _OrderParty implements OrderParty {
  const _OrderParty({required this.id, required this.business, required this.contact, required this.mobile, required this.gstNo, required this.address});
  factory _OrderParty.fromJson(Map<String, dynamic> json) => _$OrderPartyFromJson(json);

@override final  String id;
@override final  String business;
@override final  String contact;
@override final  String mobile;
@override final  String? gstNo;
@override final  String address;

/// Create a copy of OrderParty
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$OrderPartyCopyWith<_OrderParty> get copyWith => __$OrderPartyCopyWithImpl<_OrderParty>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$OrderPartyToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _OrderParty&&(identical(other.id, id) || other.id == id)&&(identical(other.business, business) || other.business == business)&&(identical(other.contact, contact) || other.contact == contact)&&(identical(other.mobile, mobile) || other.mobile == mobile)&&(identical(other.gstNo, gstNo) || other.gstNo == gstNo)&&(identical(other.address, address) || other.address == address));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,business,contact,mobile,gstNo,address);
}

@override
String toString() {
    return 'OrderParty(id: $id, business: $business, contact: $contact, mobile: $mobile, gstNo: $gstNo, address: $address)';
}


}

/// @nodoc
abstract mixin class _$OrderPartyCopyWith<$Res> implements $OrderPartyCopyWith<$Res> {
  factory _$OrderPartyCopyWith(_OrderParty value, $Res Function(_OrderParty) _then) = __$OrderPartyCopyWithImpl;
@override @useResult
$Res call({
 String id, String business, String contact, String mobile, String? gstNo, String address
});




}
/// @nodoc
class __$OrderPartyCopyWithImpl<$Res>
    implements _$OrderPartyCopyWith<$Res> {
  __$OrderPartyCopyWithImpl(this._self, this._then);

  final _OrderParty _self;
  final $Res Function(_OrderParty) _then;

/// Create a copy of OrderParty
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? business = null,Object? contact = null,Object? mobile = null,Object? gstNo = freezed,Object? address = null,}) {
  return _then(_OrderParty(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,contact: null == contact ? _self.contact : contact // ignore: cast_nullable_to_non_nullable
as String,mobile: null == mobile ? _self.mobile : mobile // ignore: cast_nullable_to_non_nullable
as String,gstNo: freezed == gstNo ? _self.gstNo : gstNo // ignore: cast_nullable_to_non_nullable
as String?,address: null == address ? _self.address : address // ignore: cast_nullable_to_non_nullable
as String,
  ));
}


}

// dart format on

// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'checkout.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$Checkout {

 String? get customerId; PayMode get payMode; DeliveryMode get deliveryMode; String? get deliveryDate; String get transport; String get deliveryPlace; String get remarks;
/// Create a copy of Checkout
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$CheckoutCopyWith<Checkout> get copyWith => _$CheckoutCopyWithImpl<Checkout>(this as Checkout, _$identity);

  /// Serializes this Checkout to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as Checkout;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is Checkout&&(identical(other.customerId, _this.customerId) || other.customerId == _this.customerId)&&(identical(other.payMode, _this.payMode) || other.payMode == _this.payMode)&&(identical(other.deliveryMode, _this.deliveryMode) || other.deliveryMode == _this.deliveryMode)&&(identical(other.deliveryDate, _this.deliveryDate) || other.deliveryDate == _this.deliveryDate)&&(identical(other.transport, _this.transport) || other.transport == _this.transport)&&(identical(other.deliveryPlace, _this.deliveryPlace) || other.deliveryPlace == _this.deliveryPlace)&&(identical(other.remarks, _this.remarks) || other.remarks == _this.remarks));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as Checkout;
  return Object.hash(runtimeType,_this.customerId,_this.payMode,_this.deliveryMode,_this.deliveryDate,_this.transport,_this.deliveryPlace,_this.remarks);
}

@override
String toString() {
  final _this = this as Checkout;
  return 'Checkout(customerId: ${_this.customerId}, payMode: ${_this.payMode}, deliveryMode: ${_this.deliveryMode}, deliveryDate: ${_this.deliveryDate}, transport: ${_this.transport}, deliveryPlace: ${_this.deliveryPlace}, remarks: ${_this.remarks})';
}


}

/// @nodoc
abstract mixin class $CheckoutCopyWith<$Res>  {
  factory $CheckoutCopyWith(Checkout value, $Res Function(Checkout) _then) = _$CheckoutCopyWithImpl;
@useResult
$Res call({
 String? customerId, PayMode payMode, DeliveryMode deliveryMode, String? deliveryDate, String transport, String deliveryPlace, String remarks
});




}
/// @nodoc
class _$CheckoutCopyWithImpl<$Res>
    implements $CheckoutCopyWith<$Res> {
  _$CheckoutCopyWithImpl(this._self, this._then);

  final Checkout _self;
  final $Res Function(Checkout) _then;

/// Create a copy of Checkout
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? customerId = freezed,Object? payMode = null,Object? deliveryMode = null,Object? deliveryDate = freezed,Object? transport = null,Object? deliveryPlace = null,Object? remarks = null,}) {
  return _then(Checkout(
customerId: freezed == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String?,payMode: null == payMode ? _self.payMode : payMode // ignore: cast_nullable_to_non_nullable
as PayMode,deliveryMode: null == deliveryMode ? _self.deliveryMode : deliveryMode // ignore: cast_nullable_to_non_nullable
as DeliveryMode,deliveryDate: freezed == deliveryDate ? _self.deliveryDate : deliveryDate // ignore: cast_nullable_to_non_nullable
as String?,transport: null == transport ? _self.transport : transport // ignore: cast_nullable_to_non_nullable
as String,deliveryPlace: null == deliveryPlace ? _self.deliveryPlace : deliveryPlace // ignore: cast_nullable_to_non_nullable
as String,remarks: null == remarks ? _self.remarks : remarks // ignore: cast_nullable_to_non_nullable
as String,
  ));
}

}


/// Adds pattern-matching-related methods to [Checkout].
extension CheckoutPatterns on Checkout {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _Checkout value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _Checkout() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _Checkout value)  $default,){
final _that = this;
switch (_that) {
case _Checkout():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _Checkout value)?  $default,){
final _that = this;
switch (_that) {
case _Checkout() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String? customerId,  PayMode payMode,  DeliveryMode deliveryMode,  String? deliveryDate,  String transport,  String deliveryPlace,  String remarks)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _Checkout() when $default != null:
return $default(_that.customerId,_that.payMode,_that.deliveryMode,_that.deliveryDate,_that.transport,_that.deliveryPlace,_that.remarks);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String? customerId,  PayMode payMode,  DeliveryMode deliveryMode,  String? deliveryDate,  String transport,  String deliveryPlace,  String remarks)  $default,) {final _that = this;
switch (_that) {
case _Checkout():
return $default(_that.customerId,_that.payMode,_that.deliveryMode,_that.deliveryDate,_that.transport,_that.deliveryPlace,_that.remarks);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String? customerId,  PayMode payMode,  DeliveryMode deliveryMode,  String? deliveryDate,  String transport,  String deliveryPlace,  String remarks)?  $default,) {final _that = this;
switch (_that) {
case _Checkout() when $default != null:
return $default(_that.customerId,_that.payMode,_that.deliveryMode,_that.deliveryDate,_that.transport,_that.deliveryPlace,_that.remarks);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _Checkout implements Checkout {
  const _Checkout({required this.customerId, required this.payMode, required this.deliveryMode, required this.deliveryDate, required this.transport, required this.deliveryPlace, required this.remarks});
  factory _Checkout.fromJson(Map<String, dynamic> json) => _$CheckoutFromJson(json);

@override final  String? customerId;
@override final  PayMode payMode;
@override final  DeliveryMode deliveryMode;
@override final  String? deliveryDate;
@override final  String transport;
@override final  String deliveryPlace;
@override final  String remarks;

/// Create a copy of Checkout
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$CheckoutCopyWith<_Checkout> get copyWith => __$CheckoutCopyWithImpl<_Checkout>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$CheckoutToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _Checkout&&(identical(other.customerId, customerId) || other.customerId == customerId)&&(identical(other.payMode, payMode) || other.payMode == payMode)&&(identical(other.deliveryMode, deliveryMode) || other.deliveryMode == deliveryMode)&&(identical(other.deliveryDate, deliveryDate) || other.deliveryDate == deliveryDate)&&(identical(other.transport, transport) || other.transport == transport)&&(identical(other.deliveryPlace, deliveryPlace) || other.deliveryPlace == deliveryPlace)&&(identical(other.remarks, remarks) || other.remarks == remarks));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,customerId,payMode,deliveryMode,deliveryDate,transport,deliveryPlace,remarks);
}

@override
String toString() {
    return 'Checkout(customerId: $customerId, payMode: $payMode, deliveryMode: $deliveryMode, deliveryDate: $deliveryDate, transport: $transport, deliveryPlace: $deliveryPlace, remarks: $remarks)';
}


}

/// @nodoc
abstract mixin class _$CheckoutCopyWith<$Res> implements $CheckoutCopyWith<$Res> {
  factory _$CheckoutCopyWith(_Checkout value, $Res Function(_Checkout) _then) = __$CheckoutCopyWithImpl;
@override @useResult
$Res call({
 String? customerId, PayMode payMode, DeliveryMode deliveryMode, String? deliveryDate, String transport, String deliveryPlace, String remarks
});




}
/// @nodoc
class __$CheckoutCopyWithImpl<$Res>
    implements _$CheckoutCopyWith<$Res> {
  __$CheckoutCopyWithImpl(this._self, this._then);

  final _Checkout _self;
  final $Res Function(_Checkout) _then;

/// Create a copy of Checkout
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? customerId = freezed,Object? payMode = null,Object? deliveryMode = null,Object? deliveryDate = freezed,Object? transport = null,Object? deliveryPlace = null,Object? remarks = null,}) {
  return _then(_Checkout(
customerId: freezed == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String?,payMode: null == payMode ? _self.payMode : payMode // ignore: cast_nullable_to_non_nullable
as PayMode,deliveryMode: null == deliveryMode ? _self.deliveryMode : deliveryMode // ignore: cast_nullable_to_non_nullable
as DeliveryMode,deliveryDate: freezed == deliveryDate ? _self.deliveryDate : deliveryDate // ignore: cast_nullable_to_non_nullable
as String?,transport: null == transport ? _self.transport : transport // ignore: cast_nullable_to_non_nullable
as String,deliveryPlace: null == deliveryPlace ? _self.deliveryPlace : deliveryPlace // ignore: cast_nullable_to_non_nullable
as String,remarks: null == remarks ? _self.remarks : remarks // ignore: cast_nullable_to_non_nullable
as String,
  ));
}


}

// dart format on

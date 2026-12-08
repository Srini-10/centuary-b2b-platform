// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'checkout_input.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$CheckoutInput {

 String? get customerId; PayMode get payMode; DeliveryMode get deliveryMode; String? get deliveryDate; String get transport; String get remarks; String get deliveryPlace;
/// Create a copy of CheckoutInput
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$CheckoutInputCopyWith<CheckoutInput> get copyWith => _$CheckoutInputCopyWithImpl<CheckoutInput>(this as CheckoutInput, _$identity);

  /// Serializes this CheckoutInput to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as CheckoutInput;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is CheckoutInput&&(identical(other.customerId, _this.customerId) || other.customerId == _this.customerId)&&(identical(other.payMode, _this.payMode) || other.payMode == _this.payMode)&&(identical(other.deliveryMode, _this.deliveryMode) || other.deliveryMode == _this.deliveryMode)&&(identical(other.deliveryDate, _this.deliveryDate) || other.deliveryDate == _this.deliveryDate)&&(identical(other.transport, _this.transport) || other.transport == _this.transport)&&(identical(other.remarks, _this.remarks) || other.remarks == _this.remarks)&&(identical(other.deliveryPlace, _this.deliveryPlace) || other.deliveryPlace == _this.deliveryPlace));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as CheckoutInput;
  return Object.hash(runtimeType,_this.customerId,_this.payMode,_this.deliveryMode,_this.deliveryDate,_this.transport,_this.remarks,_this.deliveryPlace);
}

@override
String toString() {
  final _this = this as CheckoutInput;
  return 'CheckoutInput(customerId: ${_this.customerId}, payMode: ${_this.payMode}, deliveryMode: ${_this.deliveryMode}, deliveryDate: ${_this.deliveryDate}, transport: ${_this.transport}, remarks: ${_this.remarks}, deliveryPlace: ${_this.deliveryPlace})';
}


}

/// @nodoc
abstract mixin class $CheckoutInputCopyWith<$Res>  {
  factory $CheckoutInputCopyWith(CheckoutInput value, $Res Function(CheckoutInput) _then) = _$CheckoutInputCopyWithImpl;
@useResult
$Res call({
 String? customerId, PayMode payMode, DeliveryMode deliveryMode, String? deliveryDate, String transport, String remarks, String deliveryPlace
});




}
/// @nodoc
class _$CheckoutInputCopyWithImpl<$Res>
    implements $CheckoutInputCopyWith<$Res> {
  _$CheckoutInputCopyWithImpl(this._self, this._then);

  final CheckoutInput _self;
  final $Res Function(CheckoutInput) _then;

/// Create a copy of CheckoutInput
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? customerId = freezed,Object? payMode = null,Object? deliveryMode = null,Object? deliveryDate = freezed,Object? transport = null,Object? remarks = null,Object? deliveryPlace = null,}) {
  return _then(CheckoutInput(
customerId: freezed == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String?,payMode: null == payMode ? _self.payMode : payMode // ignore: cast_nullable_to_non_nullable
as PayMode,deliveryMode: null == deliveryMode ? _self.deliveryMode : deliveryMode // ignore: cast_nullable_to_non_nullable
as DeliveryMode,deliveryDate: freezed == deliveryDate ? _self.deliveryDate : deliveryDate // ignore: cast_nullable_to_non_nullable
as String?,transport: null == transport ? _self.transport : transport // ignore: cast_nullable_to_non_nullable
as String,remarks: null == remarks ? _self.remarks : remarks // ignore: cast_nullable_to_non_nullable
as String,deliveryPlace: null == deliveryPlace ? _self.deliveryPlace : deliveryPlace // ignore: cast_nullable_to_non_nullable
as String,
  ));
}

}


/// Adds pattern-matching-related methods to [CheckoutInput].
extension CheckoutInputPatterns on CheckoutInput {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _CheckoutInput value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _CheckoutInput() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _CheckoutInput value)  $default,){
final _that = this;
switch (_that) {
case _CheckoutInput():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _CheckoutInput value)?  $default,){
final _that = this;
switch (_that) {
case _CheckoutInput() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String? customerId,  PayMode payMode,  DeliveryMode deliveryMode,  String? deliveryDate,  String transport,  String remarks,  String deliveryPlace)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _CheckoutInput() when $default != null:
return $default(_that.customerId,_that.payMode,_that.deliveryMode,_that.deliveryDate,_that.transport,_that.remarks,_that.deliveryPlace);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String? customerId,  PayMode payMode,  DeliveryMode deliveryMode,  String? deliveryDate,  String transport,  String remarks,  String deliveryPlace)  $default,) {final _that = this;
switch (_that) {
case _CheckoutInput():
return $default(_that.customerId,_that.payMode,_that.deliveryMode,_that.deliveryDate,_that.transport,_that.remarks,_that.deliveryPlace);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String? customerId,  PayMode payMode,  DeliveryMode deliveryMode,  String? deliveryDate,  String transport,  String remarks,  String deliveryPlace)?  $default,) {final _that = this;
switch (_that) {
case _CheckoutInput() when $default != null:
return $default(_that.customerId,_that.payMode,_that.deliveryMode,_that.deliveryDate,_that.transport,_that.remarks,_that.deliveryPlace);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _CheckoutInput implements CheckoutInput {
  const _CheckoutInput({required this.customerId, required this.payMode, required this.deliveryMode, required this.deliveryDate, required this.transport, required this.remarks, this.deliveryPlace = ''});
  factory _CheckoutInput.fromJson(Map<String, dynamic> json) => _$CheckoutInputFromJson(json);

@override final  String? customerId;
@override final  PayMode payMode;
@override final  DeliveryMode deliveryMode;
@override final  String? deliveryDate;
@override final  String transport;
@override final  String remarks;
@override@JsonKey() final  String deliveryPlace;

/// Create a copy of CheckoutInput
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$CheckoutInputCopyWith<_CheckoutInput> get copyWith => __$CheckoutInputCopyWithImpl<_CheckoutInput>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$CheckoutInputToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _CheckoutInput&&(identical(other.customerId, customerId) || other.customerId == customerId)&&(identical(other.payMode, payMode) || other.payMode == payMode)&&(identical(other.deliveryMode, deliveryMode) || other.deliveryMode == deliveryMode)&&(identical(other.deliveryDate, deliveryDate) || other.deliveryDate == deliveryDate)&&(identical(other.transport, transport) || other.transport == transport)&&(identical(other.remarks, remarks) || other.remarks == remarks)&&(identical(other.deliveryPlace, deliveryPlace) || other.deliveryPlace == deliveryPlace));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,customerId,payMode,deliveryMode,deliveryDate,transport,remarks,deliveryPlace);
}

@override
String toString() {
    return 'CheckoutInput(customerId: $customerId, payMode: $payMode, deliveryMode: $deliveryMode, deliveryDate: $deliveryDate, transport: $transport, remarks: $remarks, deliveryPlace: $deliveryPlace)';
}


}

/// @nodoc
abstract mixin class _$CheckoutInputCopyWith<$Res> implements $CheckoutInputCopyWith<$Res> {
  factory _$CheckoutInputCopyWith(_CheckoutInput value, $Res Function(_CheckoutInput) _then) = __$CheckoutInputCopyWithImpl;
@override @useResult
$Res call({
 String? customerId, PayMode payMode, DeliveryMode deliveryMode, String? deliveryDate, String transport, String remarks, String deliveryPlace
});




}
/// @nodoc
class __$CheckoutInputCopyWithImpl<$Res>
    implements _$CheckoutInputCopyWith<$Res> {
  __$CheckoutInputCopyWithImpl(this._self, this._then);

  final _CheckoutInput _self;
  final $Res Function(_CheckoutInput) _then;

/// Create a copy of CheckoutInput
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? customerId = freezed,Object? payMode = null,Object? deliveryMode = null,Object? deliveryDate = freezed,Object? transport = null,Object? remarks = null,Object? deliveryPlace = null,}) {
  return _then(_CheckoutInput(
customerId: freezed == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String?,payMode: null == payMode ? _self.payMode : payMode // ignore: cast_nullable_to_non_nullable
as PayMode,deliveryMode: null == deliveryMode ? _self.deliveryMode : deliveryMode // ignore: cast_nullable_to_non_nullable
as DeliveryMode,deliveryDate: freezed == deliveryDate ? _self.deliveryDate : deliveryDate // ignore: cast_nullable_to_non_nullable
as String?,transport: null == transport ? _self.transport : transport // ignore: cast_nullable_to_non_nullable
as String,remarks: null == remarks ? _self.remarks : remarks // ignore: cast_nullable_to_non_nullable
as String,deliveryPlace: null == deliveryPlace ? _self.deliveryPlace : deliveryPlace // ignore: cast_nullable_to_non_nullable
as String,
  ));
}


}

// dart format on

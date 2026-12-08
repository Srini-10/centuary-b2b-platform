// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'order_tally.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$OrderTally {

 OrderTallyState get state; String get voucherNo; String get orderNo; String get transporterName; String get deliveryPlace; String get narration; String? get invoiceNo; String? get lineAgentName; DateTime? get sentAt; String? get message;
/// Create a copy of OrderTally
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$OrderTallyCopyWith<OrderTally> get copyWith => _$OrderTallyCopyWithImpl<OrderTally>(this as OrderTally, _$identity);

  /// Serializes this OrderTally to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as OrderTally;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is OrderTally&&(identical(other.state, _this.state) || other.state == _this.state)&&(identical(other.voucherNo, _this.voucherNo) || other.voucherNo == _this.voucherNo)&&(identical(other.orderNo, _this.orderNo) || other.orderNo == _this.orderNo)&&(identical(other.transporterName, _this.transporterName) || other.transporterName == _this.transporterName)&&(identical(other.deliveryPlace, _this.deliveryPlace) || other.deliveryPlace == _this.deliveryPlace)&&(identical(other.narration, _this.narration) || other.narration == _this.narration)&&(identical(other.invoiceNo, _this.invoiceNo) || other.invoiceNo == _this.invoiceNo)&&(identical(other.lineAgentName, _this.lineAgentName) || other.lineAgentName == _this.lineAgentName)&&(identical(other.sentAt, _this.sentAt) || other.sentAt == _this.sentAt)&&(identical(other.message, _this.message) || other.message == _this.message));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as OrderTally;
  return Object.hash(runtimeType,_this.state,_this.voucherNo,_this.orderNo,_this.transporterName,_this.deliveryPlace,_this.narration,_this.invoiceNo,_this.lineAgentName,_this.sentAt,_this.message);
}

@override
String toString() {
  final _this = this as OrderTally;
  return 'OrderTally(state: ${_this.state}, voucherNo: ${_this.voucherNo}, orderNo: ${_this.orderNo}, transporterName: ${_this.transporterName}, deliveryPlace: ${_this.deliveryPlace}, narration: ${_this.narration}, invoiceNo: ${_this.invoiceNo}, lineAgentName: ${_this.lineAgentName}, sentAt: ${_this.sentAt}, message: ${_this.message})';
}


}

/// @nodoc
abstract mixin class $OrderTallyCopyWith<$Res>  {
  factory $OrderTallyCopyWith(OrderTally value, $Res Function(OrderTally) _then) = _$OrderTallyCopyWithImpl;
@useResult
$Res call({
 OrderTallyState state, String voucherNo, String orderNo, String transporterName, String deliveryPlace, String narration, String? invoiceNo, String? lineAgentName, DateTime? sentAt, String? message
});




}
/// @nodoc
class _$OrderTallyCopyWithImpl<$Res>
    implements $OrderTallyCopyWith<$Res> {
  _$OrderTallyCopyWithImpl(this._self, this._then);

  final OrderTally _self;
  final $Res Function(OrderTally) _then;

/// Create a copy of OrderTally
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? state = null,Object? voucherNo = null,Object? orderNo = null,Object? transporterName = null,Object? deliveryPlace = null,Object? narration = null,Object? invoiceNo = freezed,Object? lineAgentName = freezed,Object? sentAt = freezed,Object? message = freezed,}) {
  return _then(OrderTally(
state: null == state ? _self.state : state // ignore: cast_nullable_to_non_nullable
as OrderTallyState,voucherNo: null == voucherNo ? _self.voucherNo : voucherNo // ignore: cast_nullable_to_non_nullable
as String,orderNo: null == orderNo ? _self.orderNo : orderNo // ignore: cast_nullable_to_non_nullable
as String,transporterName: null == transporterName ? _self.transporterName : transporterName // ignore: cast_nullable_to_non_nullable
as String,deliveryPlace: null == deliveryPlace ? _self.deliveryPlace : deliveryPlace // ignore: cast_nullable_to_non_nullable
as String,narration: null == narration ? _self.narration : narration // ignore: cast_nullable_to_non_nullable
as String,invoiceNo: freezed == invoiceNo ? _self.invoiceNo : invoiceNo // ignore: cast_nullable_to_non_nullable
as String?,lineAgentName: freezed == lineAgentName ? _self.lineAgentName : lineAgentName // ignore: cast_nullable_to_non_nullable
as String?,sentAt: freezed == sentAt ? _self.sentAt : sentAt // ignore: cast_nullable_to_non_nullable
as DateTime?,message: freezed == message ? _self.message : message // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}

}


/// Adds pattern-matching-related methods to [OrderTally].
extension OrderTallyPatterns on OrderTally {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _OrderTally value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _OrderTally() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _OrderTally value)  $default,){
final _that = this;
switch (_that) {
case _OrderTally():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _OrderTally value)?  $default,){
final _that = this;
switch (_that) {
case _OrderTally() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( OrderTallyState state,  String voucherNo,  String orderNo,  String transporterName,  String deliveryPlace,  String narration,  String? invoiceNo,  String? lineAgentName,  DateTime? sentAt,  String? message)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _OrderTally() when $default != null:
return $default(_that.state,_that.voucherNo,_that.orderNo,_that.transporterName,_that.deliveryPlace,_that.narration,_that.invoiceNo,_that.lineAgentName,_that.sentAt,_that.message);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( OrderTallyState state,  String voucherNo,  String orderNo,  String transporterName,  String deliveryPlace,  String narration,  String? invoiceNo,  String? lineAgentName,  DateTime? sentAt,  String? message)  $default,) {final _that = this;
switch (_that) {
case _OrderTally():
return $default(_that.state,_that.voucherNo,_that.orderNo,_that.transporterName,_that.deliveryPlace,_that.narration,_that.invoiceNo,_that.lineAgentName,_that.sentAt,_that.message);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( OrderTallyState state,  String voucherNo,  String orderNo,  String transporterName,  String deliveryPlace,  String narration,  String? invoiceNo,  String? lineAgentName,  DateTime? sentAt,  String? message)?  $default,) {final _that = this;
switch (_that) {
case _OrderTally() when $default != null:
return $default(_that.state,_that.voucherNo,_that.orderNo,_that.transporterName,_that.deliveryPlace,_that.narration,_that.invoiceNo,_that.lineAgentName,_that.sentAt,_that.message);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _OrderTally implements OrderTally {
  const _OrderTally({required this.state, required this.voucherNo, required this.orderNo, required this.transporterName, required this.deliveryPlace, required this.narration, this.invoiceNo, this.lineAgentName, this.sentAt, this.message});
  factory _OrderTally.fromJson(Map<String, dynamic> json) => _$OrderTallyFromJson(json);

@override final  OrderTallyState state;
@override final  String voucherNo;
@override final  String orderNo;
@override final  String transporterName;
@override final  String deliveryPlace;
@override final  String narration;
@override final  String? invoiceNo;
@override final  String? lineAgentName;
@override final  DateTime? sentAt;
@override final  String? message;

/// Create a copy of OrderTally
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$OrderTallyCopyWith<_OrderTally> get copyWith => __$OrderTallyCopyWithImpl<_OrderTally>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$OrderTallyToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _OrderTally&&(identical(other.state, state) || other.state == state)&&(identical(other.voucherNo, voucherNo) || other.voucherNo == voucherNo)&&(identical(other.orderNo, orderNo) || other.orderNo == orderNo)&&(identical(other.transporterName, transporterName) || other.transporterName == transporterName)&&(identical(other.deliveryPlace, deliveryPlace) || other.deliveryPlace == deliveryPlace)&&(identical(other.narration, narration) || other.narration == narration)&&(identical(other.invoiceNo, invoiceNo) || other.invoiceNo == invoiceNo)&&(identical(other.lineAgentName, lineAgentName) || other.lineAgentName == lineAgentName)&&(identical(other.sentAt, sentAt) || other.sentAt == sentAt)&&(identical(other.message, message) || other.message == message));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,state,voucherNo,orderNo,transporterName,deliveryPlace,narration,invoiceNo,lineAgentName,sentAt,message);
}

@override
String toString() {
    return 'OrderTally(state: $state, voucherNo: $voucherNo, orderNo: $orderNo, transporterName: $transporterName, deliveryPlace: $deliveryPlace, narration: $narration, invoiceNo: $invoiceNo, lineAgentName: $lineAgentName, sentAt: $sentAt, message: $message)';
}


}

/// @nodoc
abstract mixin class _$OrderTallyCopyWith<$Res> implements $OrderTallyCopyWith<$Res> {
  factory _$OrderTallyCopyWith(_OrderTally value, $Res Function(_OrderTally) _then) = __$OrderTallyCopyWithImpl;
@override @useResult
$Res call({
 OrderTallyState state, String voucherNo, String orderNo, String transporterName, String deliveryPlace, String narration, String? invoiceNo, String? lineAgentName, DateTime? sentAt, String? message
});




}
/// @nodoc
class __$OrderTallyCopyWithImpl<$Res>
    implements _$OrderTallyCopyWith<$Res> {
  __$OrderTallyCopyWithImpl(this._self, this._then);

  final _OrderTally _self;
  final $Res Function(_OrderTally) _then;

/// Create a copy of OrderTally
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? state = null,Object? voucherNo = null,Object? orderNo = null,Object? transporterName = null,Object? deliveryPlace = null,Object? narration = null,Object? invoiceNo = freezed,Object? lineAgentName = freezed,Object? sentAt = freezed,Object? message = freezed,}) {
  return _then(_OrderTally(
state: null == state ? _self.state : state // ignore: cast_nullable_to_non_nullable
as OrderTallyState,voucherNo: null == voucherNo ? _self.voucherNo : voucherNo // ignore: cast_nullable_to_non_nullable
as String,orderNo: null == orderNo ? _self.orderNo : orderNo // ignore: cast_nullable_to_non_nullable
as String,transporterName: null == transporterName ? _self.transporterName : transporterName // ignore: cast_nullable_to_non_nullable
as String,deliveryPlace: null == deliveryPlace ? _self.deliveryPlace : deliveryPlace // ignore: cast_nullable_to_non_nullable
as String,narration: null == narration ? _self.narration : narration // ignore: cast_nullable_to_non_nullable
as String,invoiceNo: freezed == invoiceNo ? _self.invoiceNo : invoiceNo // ignore: cast_nullable_to_non_nullable
as String?,lineAgentName: freezed == lineAgentName ? _self.lineAgentName : lineAgentName // ignore: cast_nullable_to_non_nullable
as String?,sentAt: freezed == sentAt ? _self.sentAt : sentAt // ignore: cast_nullable_to_non_nullable
as DateTime?,message: freezed == message ? _self.message : message // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}


}

// dart format on

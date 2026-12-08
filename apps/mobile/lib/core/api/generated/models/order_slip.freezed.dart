// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'order_slip.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$OrderSlip {

 String get id; String get ref; String get packingType; DateTime get date; int get pieces; num get metres; SlipStatus get status; String? get cancelReason; OrderSlipSource? get source; String? get tallyDnNumber;
/// Create a copy of OrderSlip
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$OrderSlipCopyWith<OrderSlip> get copyWith => _$OrderSlipCopyWithImpl<OrderSlip>(this as OrderSlip, _$identity);

  /// Serializes this OrderSlip to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as OrderSlip;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is OrderSlip&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.ref, _this.ref) || other.ref == _this.ref)&&(identical(other.packingType, _this.packingType) || other.packingType == _this.packingType)&&(identical(other.date, _this.date) || other.date == _this.date)&&(identical(other.pieces, _this.pieces) || other.pieces == _this.pieces)&&(identical(other.metres, _this.metres) || other.metres == _this.metres)&&(identical(other.status, _this.status) || other.status == _this.status)&&(identical(other.cancelReason, _this.cancelReason) || other.cancelReason == _this.cancelReason)&&(identical(other.source, _this.source) || other.source == _this.source)&&(identical(other.tallyDnNumber, _this.tallyDnNumber) || other.tallyDnNumber == _this.tallyDnNumber));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as OrderSlip;
  return Object.hash(runtimeType,_this.id,_this.ref,_this.packingType,_this.date,_this.pieces,_this.metres,_this.status,_this.cancelReason,_this.source,_this.tallyDnNumber);
}

@override
String toString() {
  final _this = this as OrderSlip;
  return 'OrderSlip(id: ${_this.id}, ref: ${_this.ref}, packingType: ${_this.packingType}, date: ${_this.date}, pieces: ${_this.pieces}, metres: ${_this.metres}, status: ${_this.status}, cancelReason: ${_this.cancelReason}, source: ${_this.source}, tallyDnNumber: ${_this.tallyDnNumber})';
}


}

/// @nodoc
abstract mixin class $OrderSlipCopyWith<$Res>  {
  factory $OrderSlipCopyWith(OrderSlip value, $Res Function(OrderSlip) _then) = _$OrderSlipCopyWithImpl;
@useResult
$Res call({
 String id, String ref, String packingType, DateTime date, int pieces, num metres, SlipStatus status, String? cancelReason, OrderSlipSource? source, String? tallyDnNumber
});




}
/// @nodoc
class _$OrderSlipCopyWithImpl<$Res>
    implements $OrderSlipCopyWith<$Res> {
  _$OrderSlipCopyWithImpl(this._self, this._then);

  final OrderSlip _self;
  final $Res Function(OrderSlip) _then;

/// Create a copy of OrderSlip
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? ref = null,Object? packingType = null,Object? date = null,Object? pieces = null,Object? metres = null,Object? status = null,Object? cancelReason = freezed,Object? source = freezed,Object? tallyDnNumber = freezed,}) {
  return _then(OrderSlip(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,packingType: null == packingType ? _self.packingType : packingType // ignore: cast_nullable_to_non_nullable
as String,date: null == date ? _self.date : date // ignore: cast_nullable_to_non_nullable
as DateTime,pieces: null == pieces ? _self.pieces : pieces // ignore: cast_nullable_to_non_nullable
as int,metres: null == metres ? _self.metres : metres // ignore: cast_nullable_to_non_nullable
as num,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as SlipStatus,cancelReason: freezed == cancelReason ? _self.cancelReason : cancelReason // ignore: cast_nullable_to_non_nullable
as String?,source: freezed == source ? _self.source : source // ignore: cast_nullable_to_non_nullable
as OrderSlipSource?,tallyDnNumber: freezed == tallyDnNumber ? _self.tallyDnNumber : tallyDnNumber // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}

}


/// Adds pattern-matching-related methods to [OrderSlip].
extension OrderSlipPatterns on OrderSlip {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _OrderSlip value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _OrderSlip() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _OrderSlip value)  $default,){
final _that = this;
switch (_that) {
case _OrderSlip():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _OrderSlip value)?  $default,){
final _that = this;
switch (_that) {
case _OrderSlip() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String ref,  String packingType,  DateTime date,  int pieces,  num metres,  SlipStatus status,  String? cancelReason,  OrderSlipSource? source,  String? tallyDnNumber)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _OrderSlip() when $default != null:
return $default(_that.id,_that.ref,_that.packingType,_that.date,_that.pieces,_that.metres,_that.status,_that.cancelReason,_that.source,_that.tallyDnNumber);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String ref,  String packingType,  DateTime date,  int pieces,  num metres,  SlipStatus status,  String? cancelReason,  OrderSlipSource? source,  String? tallyDnNumber)  $default,) {final _that = this;
switch (_that) {
case _OrderSlip():
return $default(_that.id,_that.ref,_that.packingType,_that.date,_that.pieces,_that.metres,_that.status,_that.cancelReason,_that.source,_that.tallyDnNumber);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String ref,  String packingType,  DateTime date,  int pieces,  num metres,  SlipStatus status,  String? cancelReason,  OrderSlipSource? source,  String? tallyDnNumber)?  $default,) {final _that = this;
switch (_that) {
case _OrderSlip() when $default != null:
return $default(_that.id,_that.ref,_that.packingType,_that.date,_that.pieces,_that.metres,_that.status,_that.cancelReason,_that.source,_that.tallyDnNumber);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _OrderSlip implements OrderSlip {
  const _OrderSlip({required this.id, required this.ref, required this.packingType, required this.date, required this.pieces, required this.metres, required this.status, this.cancelReason, this.source, this.tallyDnNumber});
  factory _OrderSlip.fromJson(Map<String, dynamic> json) => _$OrderSlipFromJson(json);

@override final  String id;
@override final  String ref;
@override final  String packingType;
@override final  DateTime date;
@override final  int pieces;
@override final  num metres;
@override final  SlipStatus status;
@override final  String? cancelReason;
@override final  OrderSlipSource? source;
@override final  String? tallyDnNumber;

/// Create a copy of OrderSlip
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$OrderSlipCopyWith<_OrderSlip> get copyWith => __$OrderSlipCopyWithImpl<_OrderSlip>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$OrderSlipToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _OrderSlip&&(identical(other.id, id) || other.id == id)&&(identical(other.ref, ref) || other.ref == ref)&&(identical(other.packingType, packingType) || other.packingType == packingType)&&(identical(other.date, date) || other.date == date)&&(identical(other.pieces, pieces) || other.pieces == pieces)&&(identical(other.metres, metres) || other.metres == metres)&&(identical(other.status, status) || other.status == status)&&(identical(other.cancelReason, cancelReason) || other.cancelReason == cancelReason)&&(identical(other.source, source) || other.source == source)&&(identical(other.tallyDnNumber, tallyDnNumber) || other.tallyDnNumber == tallyDnNumber));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,ref,packingType,date,pieces,metres,status,cancelReason,source,tallyDnNumber);
}

@override
String toString() {
    return 'OrderSlip(id: $id, ref: $ref, packingType: $packingType, date: $date, pieces: $pieces, metres: $metres, status: $status, cancelReason: $cancelReason, source: $source, tallyDnNumber: $tallyDnNumber)';
}


}

/// @nodoc
abstract mixin class _$OrderSlipCopyWith<$Res> implements $OrderSlipCopyWith<$Res> {
  factory _$OrderSlipCopyWith(_OrderSlip value, $Res Function(_OrderSlip) _then) = __$OrderSlipCopyWithImpl;
@override @useResult
$Res call({
 String id, String ref, String packingType, DateTime date, int pieces, num metres, SlipStatus status, String? cancelReason, OrderSlipSource? source, String? tallyDnNumber
});




}
/// @nodoc
class __$OrderSlipCopyWithImpl<$Res>
    implements _$OrderSlipCopyWith<$Res> {
  __$OrderSlipCopyWithImpl(this._self, this._then);

  final _OrderSlip _self;
  final $Res Function(_OrderSlip) _then;

/// Create a copy of OrderSlip
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? ref = null,Object? packingType = null,Object? date = null,Object? pieces = null,Object? metres = null,Object? status = null,Object? cancelReason = freezed,Object? source = freezed,Object? tallyDnNumber = freezed,}) {
  return _then(_OrderSlip(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,packingType: null == packingType ? _self.packingType : packingType // ignore: cast_nullable_to_non_nullable
as String,date: null == date ? _self.date : date // ignore: cast_nullable_to_non_nullable
as DateTime,pieces: null == pieces ? _self.pieces : pieces // ignore: cast_nullable_to_non_nullable
as int,metres: null == metres ? _self.metres : metres // ignore: cast_nullable_to_non_nullable
as num,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as SlipStatus,cancelReason: freezed == cancelReason ? _self.cancelReason : cancelReason // ignore: cast_nullable_to_non_nullable
as String?,source: freezed == source ? _self.source : source // ignore: cast_nullable_to_non_nullable
as OrderSlipSource?,tallyDnNumber: freezed == tallyDnNumber ? _self.tallyDnNumber : tallyDnNumber // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}


}

// dart format on

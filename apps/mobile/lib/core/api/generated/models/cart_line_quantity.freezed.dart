// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'cart_line_quantity.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$CartLineQuantity {

 num get qty; num? get tan; num? get cutPiece; num? get cutLen;
/// Create a copy of CartLineQuantity
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$CartLineQuantityCopyWith<CartLineQuantity> get copyWith => _$CartLineQuantityCopyWithImpl<CartLineQuantity>(this as CartLineQuantity, _$identity);

  /// Serializes this CartLineQuantity to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as CartLineQuantity;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is CartLineQuantity&&(identical(other.qty, _this.qty) || other.qty == _this.qty)&&(identical(other.tan, _this.tan) || other.tan == _this.tan)&&(identical(other.cutPiece, _this.cutPiece) || other.cutPiece == _this.cutPiece)&&(identical(other.cutLen, _this.cutLen) || other.cutLen == _this.cutLen));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as CartLineQuantity;
  return Object.hash(runtimeType,_this.qty,_this.tan,_this.cutPiece,_this.cutLen);
}

@override
String toString() {
  final _this = this as CartLineQuantity;
  return 'CartLineQuantity(qty: ${_this.qty}, tan: ${_this.tan}, cutPiece: ${_this.cutPiece}, cutLen: ${_this.cutLen})';
}


}

/// @nodoc
abstract mixin class $CartLineQuantityCopyWith<$Res>  {
  factory $CartLineQuantityCopyWith(CartLineQuantity value, $Res Function(CartLineQuantity) _then) = _$CartLineQuantityCopyWithImpl;
@useResult
$Res call({
 num qty, num? tan, num? cutPiece, num? cutLen
});




}
/// @nodoc
class _$CartLineQuantityCopyWithImpl<$Res>
    implements $CartLineQuantityCopyWith<$Res> {
  _$CartLineQuantityCopyWithImpl(this._self, this._then);

  final CartLineQuantity _self;
  final $Res Function(CartLineQuantity) _then;

/// Create a copy of CartLineQuantity
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? qty = null,Object? tan = freezed,Object? cutPiece = freezed,Object? cutLen = freezed,}) {
  return _then(CartLineQuantity(
qty: null == qty ? _self.qty : qty // ignore: cast_nullable_to_non_nullable
as num,tan: freezed == tan ? _self.tan : tan // ignore: cast_nullable_to_non_nullable
as num?,cutPiece: freezed == cutPiece ? _self.cutPiece : cutPiece // ignore: cast_nullable_to_non_nullable
as num?,cutLen: freezed == cutLen ? _self.cutLen : cutLen // ignore: cast_nullable_to_non_nullable
as num?,
  ));
}

}


/// Adds pattern-matching-related methods to [CartLineQuantity].
extension CartLineQuantityPatterns on CartLineQuantity {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _CartLineQuantity value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _CartLineQuantity() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _CartLineQuantity value)  $default,){
final _that = this;
switch (_that) {
case _CartLineQuantity():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _CartLineQuantity value)?  $default,){
final _that = this;
switch (_that) {
case _CartLineQuantity() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( num qty,  num? tan,  num? cutPiece,  num? cutLen)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _CartLineQuantity() when $default != null:
return $default(_that.qty,_that.tan,_that.cutPiece,_that.cutLen);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( num qty,  num? tan,  num? cutPiece,  num? cutLen)  $default,) {final _that = this;
switch (_that) {
case _CartLineQuantity():
return $default(_that.qty,_that.tan,_that.cutPiece,_that.cutLen);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( num qty,  num? tan,  num? cutPiece,  num? cutLen)?  $default,) {final _that = this;
switch (_that) {
case _CartLineQuantity() when $default != null:
return $default(_that.qty,_that.tan,_that.cutPiece,_that.cutLen);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _CartLineQuantity implements CartLineQuantity {
  const _CartLineQuantity({required this.qty, required this.tan, required this.cutPiece, required this.cutLen});
  factory _CartLineQuantity.fromJson(Map<String, dynamic> json) => _$CartLineQuantityFromJson(json);

@override final  num qty;
@override final  num? tan;
@override final  num? cutPiece;
@override final  num? cutLen;

/// Create a copy of CartLineQuantity
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$CartLineQuantityCopyWith<_CartLineQuantity> get copyWith => __$CartLineQuantityCopyWithImpl<_CartLineQuantity>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$CartLineQuantityToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _CartLineQuantity&&(identical(other.qty, qty) || other.qty == qty)&&(identical(other.tan, tan) || other.tan == tan)&&(identical(other.cutPiece, cutPiece) || other.cutPiece == cutPiece)&&(identical(other.cutLen, cutLen) || other.cutLen == cutLen));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,qty,tan,cutPiece,cutLen);
}

@override
String toString() {
    return 'CartLineQuantity(qty: $qty, tan: $tan, cutPiece: $cutPiece, cutLen: $cutLen)';
}


}

/// @nodoc
abstract mixin class _$CartLineQuantityCopyWith<$Res> implements $CartLineQuantityCopyWith<$Res> {
  factory _$CartLineQuantityCopyWith(_CartLineQuantity value, $Res Function(_CartLineQuantity) _then) = __$CartLineQuantityCopyWithImpl;
@override @useResult
$Res call({
 num qty, num? tan, num? cutPiece, num? cutLen
});




}
/// @nodoc
class __$CartLineQuantityCopyWithImpl<$Res>
    implements _$CartLineQuantityCopyWith<$Res> {
  __$CartLineQuantityCopyWithImpl(this._self, this._then);

  final _CartLineQuantity _self;
  final $Res Function(_CartLineQuantity) _then;

/// Create a copy of CartLineQuantity
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? qty = null,Object? tan = freezed,Object? cutPiece = freezed,Object? cutLen = freezed,}) {
  return _then(_CartLineQuantity(
qty: null == qty ? _self.qty : qty // ignore: cast_nullable_to_non_nullable
as num,tan: freezed == tan ? _self.tan : tan // ignore: cast_nullable_to_non_nullable
as num?,cutPiece: freezed == cutPiece ? _self.cutPiece : cutPiece // ignore: cast_nullable_to_non_nullable
as num?,cutLen: freezed == cutLen ? _self.cutLen : cutLen // ignore: cast_nullable_to_non_nullable
as num?,
  ));
}


}

// dart format on

// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'cart_line_input.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$CartLineInput {

 String get productId; num get qty; num? get tan; num? get cutPiece; num? get cutLen; String? get color; String? get size; int? get gsm;
/// Create a copy of CartLineInput
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$CartLineInputCopyWith<CartLineInput> get copyWith => _$CartLineInputCopyWithImpl<CartLineInput>(this as CartLineInput, _$identity);

  /// Serializes this CartLineInput to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as CartLineInput;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is CartLineInput&&(identical(other.productId, _this.productId) || other.productId == _this.productId)&&(identical(other.qty, _this.qty) || other.qty == _this.qty)&&(identical(other.tan, _this.tan) || other.tan == _this.tan)&&(identical(other.cutPiece, _this.cutPiece) || other.cutPiece == _this.cutPiece)&&(identical(other.cutLen, _this.cutLen) || other.cutLen == _this.cutLen)&&(identical(other.color, _this.color) || other.color == _this.color)&&(identical(other.size, _this.size) || other.size == _this.size)&&(identical(other.gsm, _this.gsm) || other.gsm == _this.gsm));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as CartLineInput;
  return Object.hash(runtimeType,_this.productId,_this.qty,_this.tan,_this.cutPiece,_this.cutLen,_this.color,_this.size,_this.gsm);
}

@override
String toString() {
  final _this = this as CartLineInput;
  return 'CartLineInput(productId: ${_this.productId}, qty: ${_this.qty}, tan: ${_this.tan}, cutPiece: ${_this.cutPiece}, cutLen: ${_this.cutLen}, color: ${_this.color}, size: ${_this.size}, gsm: ${_this.gsm})';
}


}

/// @nodoc
abstract mixin class $CartLineInputCopyWith<$Res>  {
  factory $CartLineInputCopyWith(CartLineInput value, $Res Function(CartLineInput) _then) = _$CartLineInputCopyWithImpl;
@useResult
$Res call({
 String productId, num qty, num? tan, num? cutPiece, num? cutLen, String? color, String? size, int? gsm
});




}
/// @nodoc
class _$CartLineInputCopyWithImpl<$Res>
    implements $CartLineInputCopyWith<$Res> {
  _$CartLineInputCopyWithImpl(this._self, this._then);

  final CartLineInput _self;
  final $Res Function(CartLineInput) _then;

/// Create a copy of CartLineInput
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? productId = null,Object? qty = null,Object? tan = freezed,Object? cutPiece = freezed,Object? cutLen = freezed,Object? color = freezed,Object? size = freezed,Object? gsm = freezed,}) {
  return _then(CartLineInput(
productId: null == productId ? _self.productId : productId // ignore: cast_nullable_to_non_nullable
as String,qty: null == qty ? _self.qty : qty // ignore: cast_nullable_to_non_nullable
as num,tan: freezed == tan ? _self.tan : tan // ignore: cast_nullable_to_non_nullable
as num?,cutPiece: freezed == cutPiece ? _self.cutPiece : cutPiece // ignore: cast_nullable_to_non_nullable
as num?,cutLen: freezed == cutLen ? _self.cutLen : cutLen // ignore: cast_nullable_to_non_nullable
as num?,color: freezed == color ? _self.color : color // ignore: cast_nullable_to_non_nullable
as String?,size: freezed == size ? _self.size : size // ignore: cast_nullable_to_non_nullable
as String?,gsm: freezed == gsm ? _self.gsm : gsm // ignore: cast_nullable_to_non_nullable
as int?,
  ));
}

}


/// Adds pattern-matching-related methods to [CartLineInput].
extension CartLineInputPatterns on CartLineInput {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _CartLineInput value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _CartLineInput() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _CartLineInput value)  $default,){
final _that = this;
switch (_that) {
case _CartLineInput():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _CartLineInput value)?  $default,){
final _that = this;
switch (_that) {
case _CartLineInput() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String productId,  num qty,  num? tan,  num? cutPiece,  num? cutLen,  String? color,  String? size,  int? gsm)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _CartLineInput() when $default != null:
return $default(_that.productId,_that.qty,_that.tan,_that.cutPiece,_that.cutLen,_that.color,_that.size,_that.gsm);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String productId,  num qty,  num? tan,  num? cutPiece,  num? cutLen,  String? color,  String? size,  int? gsm)  $default,) {final _that = this;
switch (_that) {
case _CartLineInput():
return $default(_that.productId,_that.qty,_that.tan,_that.cutPiece,_that.cutLen,_that.color,_that.size,_that.gsm);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String productId,  num qty,  num? tan,  num? cutPiece,  num? cutLen,  String? color,  String? size,  int? gsm)?  $default,) {final _that = this;
switch (_that) {
case _CartLineInput() when $default != null:
return $default(_that.productId,_that.qty,_that.tan,_that.cutPiece,_that.cutLen,_that.color,_that.size,_that.gsm);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _CartLineInput implements CartLineInput {
  const _CartLineInput({required this.productId, required this.qty, required this.tan, required this.cutPiece, required this.cutLen, this.color, this.size, this.gsm});
  factory _CartLineInput.fromJson(Map<String, dynamic> json) => _$CartLineInputFromJson(json);

@override final  String productId;
@override final  num qty;
@override final  num? tan;
@override final  num? cutPiece;
@override final  num? cutLen;
@override final  String? color;
@override final  String? size;
@override final  int? gsm;

/// Create a copy of CartLineInput
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$CartLineInputCopyWith<_CartLineInput> get copyWith => __$CartLineInputCopyWithImpl<_CartLineInput>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$CartLineInputToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _CartLineInput&&(identical(other.productId, productId) || other.productId == productId)&&(identical(other.qty, qty) || other.qty == qty)&&(identical(other.tan, tan) || other.tan == tan)&&(identical(other.cutPiece, cutPiece) || other.cutPiece == cutPiece)&&(identical(other.cutLen, cutLen) || other.cutLen == cutLen)&&(identical(other.color, color) || other.color == color)&&(identical(other.size, size) || other.size == size)&&(identical(other.gsm, gsm) || other.gsm == gsm));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,productId,qty,tan,cutPiece,cutLen,color,size,gsm);
}

@override
String toString() {
    return 'CartLineInput(productId: $productId, qty: $qty, tan: $tan, cutPiece: $cutPiece, cutLen: $cutLen, color: $color, size: $size, gsm: $gsm)';
}


}

/// @nodoc
abstract mixin class _$CartLineInputCopyWith<$Res> implements $CartLineInputCopyWith<$Res> {
  factory _$CartLineInputCopyWith(_CartLineInput value, $Res Function(_CartLineInput) _then) = __$CartLineInputCopyWithImpl;
@override @useResult
$Res call({
 String productId, num qty, num? tan, num? cutPiece, num? cutLen, String? color, String? size, int? gsm
});




}
/// @nodoc
class __$CartLineInputCopyWithImpl<$Res>
    implements _$CartLineInputCopyWith<$Res> {
  __$CartLineInputCopyWithImpl(this._self, this._then);

  final _CartLineInput _self;
  final $Res Function(_CartLineInput) _then;

/// Create a copy of CartLineInput
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? productId = null,Object? qty = null,Object? tan = freezed,Object? cutPiece = freezed,Object? cutLen = freezed,Object? color = freezed,Object? size = freezed,Object? gsm = freezed,}) {
  return _then(_CartLineInput(
productId: null == productId ? _self.productId : productId // ignore: cast_nullable_to_non_nullable
as String,qty: null == qty ? _self.qty : qty // ignore: cast_nullable_to_non_nullable
as num,tan: freezed == tan ? _self.tan : tan // ignore: cast_nullable_to_non_nullable
as num?,cutPiece: freezed == cutPiece ? _self.cutPiece : cutPiece // ignore: cast_nullable_to_non_nullable
as num?,cutLen: freezed == cutLen ? _self.cutLen : cutLen // ignore: cast_nullable_to_non_nullable
as num?,color: freezed == color ? _self.color : color // ignore: cast_nullable_to_non_nullable
as String?,size: freezed == size ? _self.size : size // ignore: cast_nullable_to_non_nullable
as String?,gsm: freezed == gsm ? _self.gsm : gsm // ignore: cast_nullable_to_non_nullable
as int?,
  ));
}


}

// dart format on

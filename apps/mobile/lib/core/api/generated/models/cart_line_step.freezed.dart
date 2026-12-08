// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'cart_line_step.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$CartLineStep {

 num get qty;
/// Create a copy of CartLineStep
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$CartLineStepCopyWith<CartLineStep> get copyWith => _$CartLineStepCopyWithImpl<CartLineStep>(this as CartLineStep, _$identity);

  /// Serializes this CartLineStep to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as CartLineStep;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is CartLineStep&&(identical(other.qty, _this.qty) || other.qty == _this.qty));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as CartLineStep;
  return Object.hash(runtimeType,_this.qty);
}

@override
String toString() {
  final _this = this as CartLineStep;
  return 'CartLineStep(qty: ${_this.qty})';
}


}

/// @nodoc
abstract mixin class $CartLineStepCopyWith<$Res>  {
  factory $CartLineStepCopyWith(CartLineStep value, $Res Function(CartLineStep) _then) = _$CartLineStepCopyWithImpl;
@useResult
$Res call({
 num qty
});




}
/// @nodoc
class _$CartLineStepCopyWithImpl<$Res>
    implements $CartLineStepCopyWith<$Res> {
  _$CartLineStepCopyWithImpl(this._self, this._then);

  final CartLineStep _self;
  final $Res Function(CartLineStep) _then;

/// Create a copy of CartLineStep
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? qty = null,}) {
  return _then(CartLineStep(
qty: null == qty ? _self.qty : qty // ignore: cast_nullable_to_non_nullable
as num,
  ));
}

}


/// Adds pattern-matching-related methods to [CartLineStep].
extension CartLineStepPatterns on CartLineStep {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _CartLineStep value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _CartLineStep() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _CartLineStep value)  $default,){
final _that = this;
switch (_that) {
case _CartLineStep():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _CartLineStep value)?  $default,){
final _that = this;
switch (_that) {
case _CartLineStep() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( num qty)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _CartLineStep() when $default != null:
return $default(_that.qty);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( num qty)  $default,) {final _that = this;
switch (_that) {
case _CartLineStep():
return $default(_that.qty);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( num qty)?  $default,) {final _that = this;
switch (_that) {
case _CartLineStep() when $default != null:
return $default(_that.qty);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _CartLineStep implements CartLineStep {
  const _CartLineStep({required this.qty});
  factory _CartLineStep.fromJson(Map<String, dynamic> json) => _$CartLineStepFromJson(json);

@override final  num qty;

/// Create a copy of CartLineStep
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$CartLineStepCopyWith<_CartLineStep> get copyWith => __$CartLineStepCopyWithImpl<_CartLineStep>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$CartLineStepToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _CartLineStep&&(identical(other.qty, qty) || other.qty == qty));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,qty);
}

@override
String toString() {
    return 'CartLineStep(qty: $qty)';
}


}

/// @nodoc
abstract mixin class _$CartLineStepCopyWith<$Res> implements $CartLineStepCopyWith<$Res> {
  factory _$CartLineStepCopyWith(_CartLineStep value, $Res Function(_CartLineStep) _then) = __$CartLineStepCopyWithImpl;
@override @useResult
$Res call({
 num qty
});




}
/// @nodoc
class __$CartLineStepCopyWithImpl<$Res>
    implements _$CartLineStepCopyWith<$Res> {
  __$CartLineStepCopyWithImpl(this._self, this._then);

  final _CartLineStep _self;
  final $Res Function(_CartLineStep) _then;

/// Create a copy of CartLineStep
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? qty = null,}) {
  return _then(_CartLineStep(
qty: null == qty ? _self.qty : qty // ignore: cast_nullable_to_non_nullable
as num,
  ));
}


}

// dart format on

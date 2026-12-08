// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'order_advance.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$OrderAdvance {

 PayMethod get method; String get ref; num get amount; DateTime get at; String get notes;
/// Create a copy of OrderAdvance
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$OrderAdvanceCopyWith<OrderAdvance> get copyWith => _$OrderAdvanceCopyWithImpl<OrderAdvance>(this as OrderAdvance, _$identity);

  /// Serializes this OrderAdvance to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as OrderAdvance;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is OrderAdvance&&(identical(other.method, _this.method) || other.method == _this.method)&&(identical(other.ref, _this.ref) || other.ref == _this.ref)&&(identical(other.amount, _this.amount) || other.amount == _this.amount)&&(identical(other.at, _this.at) || other.at == _this.at)&&(identical(other.notes, _this.notes) || other.notes == _this.notes));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as OrderAdvance;
  return Object.hash(runtimeType,_this.method,_this.ref,_this.amount,_this.at,_this.notes);
}

@override
String toString() {
  final _this = this as OrderAdvance;
  return 'OrderAdvance(method: ${_this.method}, ref: ${_this.ref}, amount: ${_this.amount}, at: ${_this.at}, notes: ${_this.notes})';
}


}

/// @nodoc
abstract mixin class $OrderAdvanceCopyWith<$Res>  {
  factory $OrderAdvanceCopyWith(OrderAdvance value, $Res Function(OrderAdvance) _then) = _$OrderAdvanceCopyWithImpl;
@useResult
$Res call({
 PayMethod method, String ref, num amount, DateTime at, String notes
});




}
/// @nodoc
class _$OrderAdvanceCopyWithImpl<$Res>
    implements $OrderAdvanceCopyWith<$Res> {
  _$OrderAdvanceCopyWithImpl(this._self, this._then);

  final OrderAdvance _self;
  final $Res Function(OrderAdvance) _then;

/// Create a copy of OrderAdvance
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? method = null,Object? ref = null,Object? amount = null,Object? at = null,Object? notes = null,}) {
  return _then(OrderAdvance(
method: null == method ? _self.method : method // ignore: cast_nullable_to_non_nullable
as PayMethod,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,amount: null == amount ? _self.amount : amount // ignore: cast_nullable_to_non_nullable
as num,at: null == at ? _self.at : at // ignore: cast_nullable_to_non_nullable
as DateTime,notes: null == notes ? _self.notes : notes // ignore: cast_nullable_to_non_nullable
as String,
  ));
}

}


/// Adds pattern-matching-related methods to [OrderAdvance].
extension OrderAdvancePatterns on OrderAdvance {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _OrderAdvance value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _OrderAdvance() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _OrderAdvance value)  $default,){
final _that = this;
switch (_that) {
case _OrderAdvance():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _OrderAdvance value)?  $default,){
final _that = this;
switch (_that) {
case _OrderAdvance() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( PayMethod method,  String ref,  num amount,  DateTime at,  String notes)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _OrderAdvance() when $default != null:
return $default(_that.method,_that.ref,_that.amount,_that.at,_that.notes);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( PayMethod method,  String ref,  num amount,  DateTime at,  String notes)  $default,) {final _that = this;
switch (_that) {
case _OrderAdvance():
return $default(_that.method,_that.ref,_that.amount,_that.at,_that.notes);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( PayMethod method,  String ref,  num amount,  DateTime at,  String notes)?  $default,) {final _that = this;
switch (_that) {
case _OrderAdvance() when $default != null:
return $default(_that.method,_that.ref,_that.amount,_that.at,_that.notes);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _OrderAdvance implements OrderAdvance {
  const _OrderAdvance({required this.method, required this.ref, required this.amount, required this.at, required this.notes});
  factory _OrderAdvance.fromJson(Map<String, dynamic> json) => _$OrderAdvanceFromJson(json);

@override final  PayMethod method;
@override final  String ref;
@override final  num amount;
@override final  DateTime at;
@override final  String notes;

/// Create a copy of OrderAdvance
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$OrderAdvanceCopyWith<_OrderAdvance> get copyWith => __$OrderAdvanceCopyWithImpl<_OrderAdvance>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$OrderAdvanceToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _OrderAdvance&&(identical(other.method, method) || other.method == method)&&(identical(other.ref, ref) || other.ref == ref)&&(identical(other.amount, amount) || other.amount == amount)&&(identical(other.at, at) || other.at == at)&&(identical(other.notes, notes) || other.notes == notes));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,method,ref,amount,at,notes);
}

@override
String toString() {
    return 'OrderAdvance(method: $method, ref: $ref, amount: $amount, at: $at, notes: $notes)';
}


}

/// @nodoc
abstract mixin class _$OrderAdvanceCopyWith<$Res> implements $OrderAdvanceCopyWith<$Res> {
  factory _$OrderAdvanceCopyWith(_OrderAdvance value, $Res Function(_OrderAdvance) _then) = __$OrderAdvanceCopyWithImpl;
@override @useResult
$Res call({
 PayMethod method, String ref, num amount, DateTime at, String notes
});




}
/// @nodoc
class __$OrderAdvanceCopyWithImpl<$Res>
    implements _$OrderAdvanceCopyWith<$Res> {
  __$OrderAdvanceCopyWithImpl(this._self, this._then);

  final _OrderAdvance _self;
  final $Res Function(_OrderAdvance) _then;

/// Create a copy of OrderAdvance
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? method = null,Object? ref = null,Object? amount = null,Object? at = null,Object? notes = null,}) {
  return _then(_OrderAdvance(
method: null == method ? _self.method : method // ignore: cast_nullable_to_non_nullable
as PayMethod,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,amount: null == amount ? _self.amount : amount // ignore: cast_nullable_to_non_nullable
as num,at: null == at ? _self.at : at // ignore: cast_nullable_to_non_nullable
as DateTime,notes: null == notes ? _self.notes : notes // ignore: cast_nullable_to_non_nullable
as String,
  ));
}


}

// dart format on

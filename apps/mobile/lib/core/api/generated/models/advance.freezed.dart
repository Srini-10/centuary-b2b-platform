// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'advance.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$Advance {

 PayMethod get method; String get ref; num get amount; DateTime get at; String get notes;
/// Create a copy of Advance
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$AdvanceCopyWith<Advance> get copyWith => _$AdvanceCopyWithImpl<Advance>(this as Advance, _$identity);

  /// Serializes this Advance to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as Advance;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is Advance&&(identical(other.method, _this.method) || other.method == _this.method)&&(identical(other.ref, _this.ref) || other.ref == _this.ref)&&(identical(other.amount, _this.amount) || other.amount == _this.amount)&&(identical(other.at, _this.at) || other.at == _this.at)&&(identical(other.notes, _this.notes) || other.notes == _this.notes));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as Advance;
  return Object.hash(runtimeType,_this.method,_this.ref,_this.amount,_this.at,_this.notes);
}

@override
String toString() {
  final _this = this as Advance;
  return 'Advance(method: ${_this.method}, ref: ${_this.ref}, amount: ${_this.amount}, at: ${_this.at}, notes: ${_this.notes})';
}


}

/// @nodoc
abstract mixin class $AdvanceCopyWith<$Res>  {
  factory $AdvanceCopyWith(Advance value, $Res Function(Advance) _then) = _$AdvanceCopyWithImpl;
@useResult
$Res call({
 PayMethod method, String ref, num amount, DateTime at, String notes
});




}
/// @nodoc
class _$AdvanceCopyWithImpl<$Res>
    implements $AdvanceCopyWith<$Res> {
  _$AdvanceCopyWithImpl(this._self, this._then);

  final Advance _self;
  final $Res Function(Advance) _then;

/// Create a copy of Advance
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? method = null,Object? ref = null,Object? amount = null,Object? at = null,Object? notes = null,}) {
  return _then(Advance(
method: null == method ? _self.method : method // ignore: cast_nullable_to_non_nullable
as PayMethod,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,amount: null == amount ? _self.amount : amount // ignore: cast_nullable_to_non_nullable
as num,at: null == at ? _self.at : at // ignore: cast_nullable_to_non_nullable
as DateTime,notes: null == notes ? _self.notes : notes // ignore: cast_nullable_to_non_nullable
as String,
  ));
}

}


/// Adds pattern-matching-related methods to [Advance].
extension AdvancePatterns on Advance {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _Advance value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _Advance() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _Advance value)  $default,){
final _that = this;
switch (_that) {
case _Advance():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _Advance value)?  $default,){
final _that = this;
switch (_that) {
case _Advance() when $default != null:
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
case _Advance() when $default != null:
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
case _Advance():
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
case _Advance() when $default != null:
return $default(_that.method,_that.ref,_that.amount,_that.at,_that.notes);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _Advance implements Advance {
  const _Advance({required this.method, required this.ref, required this.amount, required this.at, required this.notes});
  factory _Advance.fromJson(Map<String, dynamic> json) => _$AdvanceFromJson(json);

@override final  PayMethod method;
@override final  String ref;
@override final  num amount;
@override final  DateTime at;
@override final  String notes;

/// Create a copy of Advance
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$AdvanceCopyWith<_Advance> get copyWith => __$AdvanceCopyWithImpl<_Advance>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$AdvanceToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _Advance&&(identical(other.method, method) || other.method == method)&&(identical(other.ref, ref) || other.ref == ref)&&(identical(other.amount, amount) || other.amount == amount)&&(identical(other.at, at) || other.at == at)&&(identical(other.notes, notes) || other.notes == notes));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,method,ref,amount,at,notes);
}

@override
String toString() {
    return 'Advance(method: $method, ref: $ref, amount: $amount, at: $at, notes: $notes)';
}


}

/// @nodoc
abstract mixin class _$AdvanceCopyWith<$Res> implements $AdvanceCopyWith<$Res> {
  factory _$AdvanceCopyWith(_Advance value, $Res Function(_Advance) _then) = __$AdvanceCopyWithImpl;
@override @useResult
$Res call({
 PayMethod method, String ref, num amount, DateTime at, String notes
});




}
/// @nodoc
class __$AdvanceCopyWithImpl<$Res>
    implements _$AdvanceCopyWith<$Res> {
  __$AdvanceCopyWithImpl(this._self, this._then);

  final _Advance _self;
  final $Res Function(_Advance) _then;

/// Create a copy of Advance
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? method = null,Object? ref = null,Object? amount = null,Object? at = null,Object? notes = null,}) {
  return _then(_Advance(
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

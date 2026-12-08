// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'head.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$Head {

 String get transport; String get bookedTo; String get lr;
/// Create a copy of Head
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$HeadCopyWith<Head> get copyWith => _$HeadCopyWithImpl<Head>(this as Head, _$identity);

  /// Serializes this Head to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as Head;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is Head&&(identical(other.transport, _this.transport) || other.transport == _this.transport)&&(identical(other.bookedTo, _this.bookedTo) || other.bookedTo == _this.bookedTo)&&(identical(other.lr, _this.lr) || other.lr == _this.lr));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as Head;
  return Object.hash(runtimeType,_this.transport,_this.bookedTo,_this.lr);
}

@override
String toString() {
  final _this = this as Head;
  return 'Head(transport: ${_this.transport}, bookedTo: ${_this.bookedTo}, lr: ${_this.lr})';
}


}

/// @nodoc
abstract mixin class $HeadCopyWith<$Res>  {
  factory $HeadCopyWith(Head value, $Res Function(Head) _then) = _$HeadCopyWithImpl;
@useResult
$Res call({
 String transport, String bookedTo, String lr
});




}
/// @nodoc
class _$HeadCopyWithImpl<$Res>
    implements $HeadCopyWith<$Res> {
  _$HeadCopyWithImpl(this._self, this._then);

  final Head _self;
  final $Res Function(Head) _then;

/// Create a copy of Head
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? transport = null,Object? bookedTo = null,Object? lr = null,}) {
  return _then(Head(
transport: null == transport ? _self.transport : transport // ignore: cast_nullable_to_non_nullable
as String,bookedTo: null == bookedTo ? _self.bookedTo : bookedTo // ignore: cast_nullable_to_non_nullable
as String,lr: null == lr ? _self.lr : lr // ignore: cast_nullable_to_non_nullable
as String,
  ));
}

}


/// Adds pattern-matching-related methods to [Head].
extension HeadPatterns on Head {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _Head value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _Head() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _Head value)  $default,){
final _that = this;
switch (_that) {
case _Head():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _Head value)?  $default,){
final _that = this;
switch (_that) {
case _Head() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String transport,  String bookedTo,  String lr)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _Head() when $default != null:
return $default(_that.transport,_that.bookedTo,_that.lr);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String transport,  String bookedTo,  String lr)  $default,) {final _that = this;
switch (_that) {
case _Head():
return $default(_that.transport,_that.bookedTo,_that.lr);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String transport,  String bookedTo,  String lr)?  $default,) {final _that = this;
switch (_that) {
case _Head() when $default != null:
return $default(_that.transport,_that.bookedTo,_that.lr);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _Head implements Head {
  const _Head({required this.transport, required this.bookedTo, required this.lr});
  factory _Head.fromJson(Map<String, dynamic> json) => _$HeadFromJson(json);

@override final  String transport;
@override final  String bookedTo;
@override final  String lr;

/// Create a copy of Head
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$HeadCopyWith<_Head> get copyWith => __$HeadCopyWithImpl<_Head>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$HeadToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _Head&&(identical(other.transport, transport) || other.transport == transport)&&(identical(other.bookedTo, bookedTo) || other.bookedTo == bookedTo)&&(identical(other.lr, lr) || other.lr == lr));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,transport,bookedTo,lr);
}

@override
String toString() {
    return 'Head(transport: $transport, bookedTo: $bookedTo, lr: $lr)';
}


}

/// @nodoc
abstract mixin class _$HeadCopyWith<$Res> implements $HeadCopyWith<$Res> {
  factory _$HeadCopyWith(_Head value, $Res Function(_Head) _then) = __$HeadCopyWithImpl;
@override @useResult
$Res call({
 String transport, String bookedTo, String lr
});




}
/// @nodoc
class __$HeadCopyWithImpl<$Res>
    implements _$HeadCopyWith<$Res> {
  __$HeadCopyWithImpl(this._self, this._then);

  final _Head _self;
  final $Res Function(_Head) _then;

/// Create a copy of Head
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? transport = null,Object? bookedTo = null,Object? lr = null,}) {
  return _then(_Head(
transport: null == transport ? _self.transport : transport // ignore: cast_nullable_to_non_nullable
as String,bookedTo: null == bookedTo ? _self.bookedTo : bookedTo // ignore: cast_nullable_to_non_nullable
as String,lr: null == lr ? _self.lr : lr // ignore: cast_nullable_to_non_nullable
as String,
  ));
}


}

// dart format on

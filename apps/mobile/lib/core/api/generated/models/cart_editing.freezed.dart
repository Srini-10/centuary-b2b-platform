// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'cart_editing.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$CartEditing {

 String get id; String get ref;
/// Create a copy of CartEditing
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$CartEditingCopyWith<CartEditing> get copyWith => _$CartEditingCopyWithImpl<CartEditing>(this as CartEditing, _$identity);

  /// Serializes this CartEditing to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as CartEditing;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is CartEditing&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.ref, _this.ref) || other.ref == _this.ref));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as CartEditing;
  return Object.hash(runtimeType,_this.id,_this.ref);
}

@override
String toString() {
  final _this = this as CartEditing;
  return 'CartEditing(id: ${_this.id}, ref: ${_this.ref})';
}


}

/// @nodoc
abstract mixin class $CartEditingCopyWith<$Res>  {
  factory $CartEditingCopyWith(CartEditing value, $Res Function(CartEditing) _then) = _$CartEditingCopyWithImpl;
@useResult
$Res call({
 String id, String ref
});




}
/// @nodoc
class _$CartEditingCopyWithImpl<$Res>
    implements $CartEditingCopyWith<$Res> {
  _$CartEditingCopyWithImpl(this._self, this._then);

  final CartEditing _self;
  final $Res Function(CartEditing) _then;

/// Create a copy of CartEditing
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? ref = null,}) {
  return _then(CartEditing(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,
  ));
}

}


/// Adds pattern-matching-related methods to [CartEditing].
extension CartEditingPatterns on CartEditing {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _CartEditing value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _CartEditing() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _CartEditing value)  $default,){
final _that = this;
switch (_that) {
case _CartEditing():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _CartEditing value)?  $default,){
final _that = this;
switch (_that) {
case _CartEditing() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String ref)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _CartEditing() when $default != null:
return $default(_that.id,_that.ref);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String ref)  $default,) {final _that = this;
switch (_that) {
case _CartEditing():
return $default(_that.id,_that.ref);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String ref)?  $default,) {final _that = this;
switch (_that) {
case _CartEditing() when $default != null:
return $default(_that.id,_that.ref);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _CartEditing implements CartEditing {
  const _CartEditing({required this.id, required this.ref});
  factory _CartEditing.fromJson(Map<String, dynamic> json) => _$CartEditingFromJson(json);

@override final  String id;
@override final  String ref;

/// Create a copy of CartEditing
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$CartEditingCopyWith<_CartEditing> get copyWith => __$CartEditingCopyWithImpl<_CartEditing>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$CartEditingToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _CartEditing&&(identical(other.id, id) || other.id == id)&&(identical(other.ref, ref) || other.ref == ref));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,ref);
}

@override
String toString() {
    return 'CartEditing(id: $id, ref: $ref)';
}


}

/// @nodoc
abstract mixin class _$CartEditingCopyWith<$Res> implements $CartEditingCopyWith<$Res> {
  factory _$CartEditingCopyWith(_CartEditing value, $Res Function(_CartEditing) _then) = __$CartEditingCopyWithImpl;
@override @useResult
$Res call({
 String id, String ref
});




}
/// @nodoc
class __$CartEditingCopyWithImpl<$Res>
    implements _$CartEditingCopyWith<$Res> {
  __$CartEditingCopyWithImpl(this._self, this._then);

  final _CartEditing _self;
  final $Res Function(_CartEditing) _then;

/// Create a copy of CartEditing
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? ref = null,}) {
  return _then(_CartEditing(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,
  ));
}


}

// dart format on

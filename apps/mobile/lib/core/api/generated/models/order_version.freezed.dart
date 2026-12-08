// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'order_version.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$OrderVersion {

 int get version;
/// Create a copy of OrderVersion
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$OrderVersionCopyWith<OrderVersion> get copyWith => _$OrderVersionCopyWithImpl<OrderVersion>(this as OrderVersion, _$identity);

  /// Serializes this OrderVersion to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as OrderVersion;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is OrderVersion&&(identical(other.version, _this.version) || other.version == _this.version));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as OrderVersion;
  return Object.hash(runtimeType,_this.version);
}

@override
String toString() {
  final _this = this as OrderVersion;
  return 'OrderVersion(version: ${_this.version})';
}


}

/// @nodoc
abstract mixin class $OrderVersionCopyWith<$Res>  {
  factory $OrderVersionCopyWith(OrderVersion value, $Res Function(OrderVersion) _then) = _$OrderVersionCopyWithImpl;
@useResult
$Res call({
 int version
});




}
/// @nodoc
class _$OrderVersionCopyWithImpl<$Res>
    implements $OrderVersionCopyWith<$Res> {
  _$OrderVersionCopyWithImpl(this._self, this._then);

  final OrderVersion _self;
  final $Res Function(OrderVersion) _then;

/// Create a copy of OrderVersion
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? version = null,}) {
  return _then(OrderVersion(
version: null == version ? _self.version : version // ignore: cast_nullable_to_non_nullable
as int,
  ));
}

}


/// Adds pattern-matching-related methods to [OrderVersion].
extension OrderVersionPatterns on OrderVersion {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _OrderVersion value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _OrderVersion() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _OrderVersion value)  $default,){
final _that = this;
switch (_that) {
case _OrderVersion():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _OrderVersion value)?  $default,){
final _that = this;
switch (_that) {
case _OrderVersion() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( int version)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _OrderVersion() when $default != null:
return $default(_that.version);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( int version)  $default,) {final _that = this;
switch (_that) {
case _OrderVersion():
return $default(_that.version);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( int version)?  $default,) {final _that = this;
switch (_that) {
case _OrderVersion() when $default != null:
return $default(_that.version);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _OrderVersion implements OrderVersion {
  const _OrderVersion({required this.version});
  factory _OrderVersion.fromJson(Map<String, dynamic> json) => _$OrderVersionFromJson(json);

@override final  int version;

/// Create a copy of OrderVersion
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$OrderVersionCopyWith<_OrderVersion> get copyWith => __$OrderVersionCopyWithImpl<_OrderVersion>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$OrderVersionToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _OrderVersion&&(identical(other.version, version) || other.version == version));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,version);
}

@override
String toString() {
    return 'OrderVersion(version: $version)';
}


}

/// @nodoc
abstract mixin class _$OrderVersionCopyWith<$Res> implements $OrderVersionCopyWith<$Res> {
  factory _$OrderVersionCopyWith(_OrderVersion value, $Res Function(_OrderVersion) _then) = __$OrderVersionCopyWithImpl;
@override @useResult
$Res call({
 int version
});




}
/// @nodoc
class __$OrderVersionCopyWithImpl<$Res>
    implements _$OrderVersionCopyWith<$Res> {
  __$OrderVersionCopyWithImpl(this._self, this._then);

  final _OrderVersion _self;
  final $Res Function(_OrderVersion) _then;

/// Create a copy of OrderVersion
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? version = null,}) {
  return _then(_OrderVersion(
version: null == version ? _self.version : version // ignore: cast_nullable_to_non_nullable
as int,
  ));
}


}

// dart format on

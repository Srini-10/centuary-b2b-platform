// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'app_refresh.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$AppRefresh {

 String get refreshToken;
/// Create a copy of AppRefresh
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$AppRefreshCopyWith<AppRefresh> get copyWith => _$AppRefreshCopyWithImpl<AppRefresh>(this as AppRefresh, _$identity);

  /// Serializes this AppRefresh to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as AppRefresh;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is AppRefresh&&(identical(other.refreshToken, _this.refreshToken) || other.refreshToken == _this.refreshToken));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as AppRefresh;
  return Object.hash(runtimeType,_this.refreshToken);
}

@override
String toString() {
  final _this = this as AppRefresh;
  return 'AppRefresh(refreshToken: ${_this.refreshToken})';
}


}

/// @nodoc
abstract mixin class $AppRefreshCopyWith<$Res>  {
  factory $AppRefreshCopyWith(AppRefresh value, $Res Function(AppRefresh) _then) = _$AppRefreshCopyWithImpl;
@useResult
$Res call({
 String refreshToken
});




}
/// @nodoc
class _$AppRefreshCopyWithImpl<$Res>
    implements $AppRefreshCopyWith<$Res> {
  _$AppRefreshCopyWithImpl(this._self, this._then);

  final AppRefresh _self;
  final $Res Function(AppRefresh) _then;

/// Create a copy of AppRefresh
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? refreshToken = null,}) {
  return _then(AppRefresh(
refreshToken: null == refreshToken ? _self.refreshToken : refreshToken // ignore: cast_nullable_to_non_nullable
as String,
  ));
}

}


/// Adds pattern-matching-related methods to [AppRefresh].
extension AppRefreshPatterns on AppRefresh {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _AppRefresh value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _AppRefresh() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _AppRefresh value)  $default,){
final _that = this;
switch (_that) {
case _AppRefresh():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _AppRefresh value)?  $default,){
final _that = this;
switch (_that) {
case _AppRefresh() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String refreshToken)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _AppRefresh() when $default != null:
return $default(_that.refreshToken);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String refreshToken)  $default,) {final _that = this;
switch (_that) {
case _AppRefresh():
return $default(_that.refreshToken);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String refreshToken)?  $default,) {final _that = this;
switch (_that) {
case _AppRefresh() when $default != null:
return $default(_that.refreshToken);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _AppRefresh implements AppRefresh {
  const _AppRefresh({required this.refreshToken});
  factory _AppRefresh.fromJson(Map<String, dynamic> json) => _$AppRefreshFromJson(json);

@override final  String refreshToken;

/// Create a copy of AppRefresh
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$AppRefreshCopyWith<_AppRefresh> get copyWith => __$AppRefreshCopyWithImpl<_AppRefresh>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$AppRefreshToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _AppRefresh&&(identical(other.refreshToken, refreshToken) || other.refreshToken == refreshToken));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,refreshToken);
}

@override
String toString() {
    return 'AppRefresh(refreshToken: $refreshToken)';
}


}

/// @nodoc
abstract mixin class _$AppRefreshCopyWith<$Res> implements $AppRefreshCopyWith<$Res> {
  factory _$AppRefreshCopyWith(_AppRefresh value, $Res Function(_AppRefresh) _then) = __$AppRefreshCopyWithImpl;
@override @useResult
$Res call({
 String refreshToken
});




}
/// @nodoc
class __$AppRefreshCopyWithImpl<$Res>
    implements _$AppRefreshCopyWith<$Res> {
  __$AppRefreshCopyWithImpl(this._self, this._then);

  final _AppRefresh _self;
  final $Res Function(_AppRefresh) _then;

/// Create a copy of AppRefresh
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? refreshToken = null,}) {
  return _then(_AppRefresh(
refreshToken: null == refreshToken ? _self.refreshToken : refreshToken // ignore: cast_nullable_to_non_nullable
as String,
  ));
}


}

// dart format on

// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'app_login.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$AppLogin {

 AppRole get role; String get loginId; String get password;
/// Create a copy of AppLogin
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$AppLoginCopyWith<AppLogin> get copyWith => _$AppLoginCopyWithImpl<AppLogin>(this as AppLogin, _$identity);

  /// Serializes this AppLogin to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as AppLogin;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is AppLogin&&(identical(other.role, _this.role) || other.role == _this.role)&&(identical(other.loginId, _this.loginId) || other.loginId == _this.loginId)&&(identical(other.password, _this.password) || other.password == _this.password));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as AppLogin;
  return Object.hash(runtimeType,_this.role,_this.loginId,_this.password);
}

@override
String toString() {
  final _this = this as AppLogin;
  return 'AppLogin(role: ${_this.role}, loginId: ${_this.loginId}, password: ${_this.password})';
}


}

/// @nodoc
abstract mixin class $AppLoginCopyWith<$Res>  {
  factory $AppLoginCopyWith(AppLogin value, $Res Function(AppLogin) _then) = _$AppLoginCopyWithImpl;
@useResult
$Res call({
 AppRole role, String loginId, String password
});




}
/// @nodoc
class _$AppLoginCopyWithImpl<$Res>
    implements $AppLoginCopyWith<$Res> {
  _$AppLoginCopyWithImpl(this._self, this._then);

  final AppLogin _self;
  final $Res Function(AppLogin) _then;

/// Create a copy of AppLogin
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? role = null,Object? loginId = null,Object? password = null,}) {
  return _then(AppLogin(
role: null == role ? _self.role : role // ignore: cast_nullable_to_non_nullable
as AppRole,loginId: null == loginId ? _self.loginId : loginId // ignore: cast_nullable_to_non_nullable
as String,password: null == password ? _self.password : password // ignore: cast_nullable_to_non_nullable
as String,
  ));
}

}


/// Adds pattern-matching-related methods to [AppLogin].
extension AppLoginPatterns on AppLogin {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _AppLogin value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _AppLogin() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _AppLogin value)  $default,){
final _that = this;
switch (_that) {
case _AppLogin():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _AppLogin value)?  $default,){
final _that = this;
switch (_that) {
case _AppLogin() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( AppRole role,  String loginId,  String password)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _AppLogin() when $default != null:
return $default(_that.role,_that.loginId,_that.password);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( AppRole role,  String loginId,  String password)  $default,) {final _that = this;
switch (_that) {
case _AppLogin():
return $default(_that.role,_that.loginId,_that.password);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( AppRole role,  String loginId,  String password)?  $default,) {final _that = this;
switch (_that) {
case _AppLogin() when $default != null:
return $default(_that.role,_that.loginId,_that.password);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _AppLogin implements AppLogin {
  const _AppLogin({required this.role, required this.loginId, required this.password});
  factory _AppLogin.fromJson(Map<String, dynamic> json) => _$AppLoginFromJson(json);

@override final  AppRole role;
@override final  String loginId;
@override final  String password;

/// Create a copy of AppLogin
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$AppLoginCopyWith<_AppLogin> get copyWith => __$AppLoginCopyWithImpl<_AppLogin>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$AppLoginToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _AppLogin&&(identical(other.role, role) || other.role == role)&&(identical(other.loginId, loginId) || other.loginId == loginId)&&(identical(other.password, password) || other.password == password));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,role,loginId,password);
}

@override
String toString() {
    return 'AppLogin(role: $role, loginId: $loginId, password: $password)';
}


}

/// @nodoc
abstract mixin class _$AppLoginCopyWith<$Res> implements $AppLoginCopyWith<$Res> {
  factory _$AppLoginCopyWith(_AppLogin value, $Res Function(_AppLogin) _then) = __$AppLoginCopyWithImpl;
@override @useResult
$Res call({
 AppRole role, String loginId, String password
});




}
/// @nodoc
class __$AppLoginCopyWithImpl<$Res>
    implements _$AppLoginCopyWith<$Res> {
  __$AppLoginCopyWithImpl(this._self, this._then);

  final _AppLogin _self;
  final $Res Function(_AppLogin) _then;

/// Create a copy of AppLogin
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? role = null,Object? loginId = null,Object? password = null,}) {
  return _then(_AppLogin(
role: null == role ? _self.role : role // ignore: cast_nullable_to_non_nullable
as AppRole,loginId: null == loginId ? _self.loginId : loginId // ignore: cast_nullable_to_non_nullable
as String,password: null == password ? _self.password : password // ignore: cast_nullable_to_non_nullable
as String,
  ));
}


}

// dart format on

// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'session_user.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$SessionUser {

 String get id; UserKind get kind; Role get role; String get roleLabel; String get name; String get loginId; bool get mustChangePassword; List<NavKey> get nav; List<Capability> get can; List<CompanySummary> get companies; String? get defaultCompanyId;
/// Create a copy of SessionUser
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$SessionUserCopyWith<SessionUser> get copyWith => _$SessionUserCopyWithImpl<SessionUser>(this as SessionUser, _$identity);

  /// Serializes this SessionUser to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as SessionUser;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is SessionUser&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.kind, _this.kind) || other.kind == _this.kind)&&(identical(other.role, _this.role) || other.role == _this.role)&&(identical(other.roleLabel, _this.roleLabel) || other.roleLabel == _this.roleLabel)&&(identical(other.name, _this.name) || other.name == _this.name)&&(identical(other.loginId, _this.loginId) || other.loginId == _this.loginId)&&(identical(other.mustChangePassword, _this.mustChangePassword) || other.mustChangePassword == _this.mustChangePassword)&&const DeepCollectionEquality().equals(other.nav, _this.nav)&&const DeepCollectionEquality().equals(other.can, _this.can)&&const DeepCollectionEquality().equals(other.companies, _this.companies)&&(identical(other.defaultCompanyId, _this.defaultCompanyId) || other.defaultCompanyId == _this.defaultCompanyId));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as SessionUser;
  return Object.hash(runtimeType,_this.id,_this.kind,_this.role,_this.roleLabel,_this.name,_this.loginId,_this.mustChangePassword,const DeepCollectionEquality().hash(_this.nav),const DeepCollectionEquality().hash(_this.can),const DeepCollectionEquality().hash(_this.companies),_this.defaultCompanyId);
}

@override
String toString() {
  final _this = this as SessionUser;
  return 'SessionUser(id: ${_this.id}, kind: ${_this.kind}, role: ${_this.role}, roleLabel: ${_this.roleLabel}, name: ${_this.name}, loginId: ${_this.loginId}, mustChangePassword: ${_this.mustChangePassword}, nav: ${_this.nav}, can: ${_this.can}, companies: ${_this.companies}, defaultCompanyId: ${_this.defaultCompanyId})';
}


}

/// @nodoc
abstract mixin class $SessionUserCopyWith<$Res>  {
  factory $SessionUserCopyWith(SessionUser value, $Res Function(SessionUser) _then) = _$SessionUserCopyWithImpl;
@useResult
$Res call({
 String id, UserKind kind, Role role, String roleLabel, String name, String loginId, bool mustChangePassword, List<NavKey> nav, List<Capability> can, List<CompanySummary> companies, String? defaultCompanyId
});




}
/// @nodoc
class _$SessionUserCopyWithImpl<$Res>
    implements $SessionUserCopyWith<$Res> {
  _$SessionUserCopyWithImpl(this._self, this._then);

  final SessionUser _self;
  final $Res Function(SessionUser) _then;

/// Create a copy of SessionUser
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? kind = null,Object? role = null,Object? roleLabel = null,Object? name = null,Object? loginId = null,Object? mustChangePassword = null,Object? nav = null,Object? can = null,Object? companies = null,Object? defaultCompanyId = freezed,}) {
  return _then(SessionUser(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,kind: null == kind ? _self.kind : kind // ignore: cast_nullable_to_non_nullable
as UserKind,role: null == role ? _self.role : role // ignore: cast_nullable_to_non_nullable
as Role,roleLabel: null == roleLabel ? _self.roleLabel : roleLabel // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,loginId: null == loginId ? _self.loginId : loginId // ignore: cast_nullable_to_non_nullable
as String,mustChangePassword: null == mustChangePassword ? _self.mustChangePassword : mustChangePassword // ignore: cast_nullable_to_non_nullable
as bool,nav: null == nav ? _self.nav : nav // ignore: cast_nullable_to_non_nullable
as List<NavKey>,can: null == can ? _self.can : can // ignore: cast_nullable_to_non_nullable
as List<Capability>,companies: null == companies ? _self.companies : companies // ignore: cast_nullable_to_non_nullable
as List<CompanySummary>,defaultCompanyId: freezed == defaultCompanyId ? _self.defaultCompanyId : defaultCompanyId // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}

}


/// Adds pattern-matching-related methods to [SessionUser].
extension SessionUserPatterns on SessionUser {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _SessionUser value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _SessionUser() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _SessionUser value)  $default,){
final _that = this;
switch (_that) {
case _SessionUser():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _SessionUser value)?  $default,){
final _that = this;
switch (_that) {
case _SessionUser() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  UserKind kind,  Role role,  String roleLabel,  String name,  String loginId,  bool mustChangePassword,  List<NavKey> nav,  List<Capability> can,  List<CompanySummary> companies,  String? defaultCompanyId)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _SessionUser() when $default != null:
return $default(_that.id,_that.kind,_that.role,_that.roleLabel,_that.name,_that.loginId,_that.mustChangePassword,_that.nav,_that.can,_that.companies,_that.defaultCompanyId);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  UserKind kind,  Role role,  String roleLabel,  String name,  String loginId,  bool mustChangePassword,  List<NavKey> nav,  List<Capability> can,  List<CompanySummary> companies,  String? defaultCompanyId)  $default,) {final _that = this;
switch (_that) {
case _SessionUser():
return $default(_that.id,_that.kind,_that.role,_that.roleLabel,_that.name,_that.loginId,_that.mustChangePassword,_that.nav,_that.can,_that.companies,_that.defaultCompanyId);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  UserKind kind,  Role role,  String roleLabel,  String name,  String loginId,  bool mustChangePassword,  List<NavKey> nav,  List<Capability> can,  List<CompanySummary> companies,  String? defaultCompanyId)?  $default,) {final _that = this;
switch (_that) {
case _SessionUser() when $default != null:
return $default(_that.id,_that.kind,_that.role,_that.roleLabel,_that.name,_that.loginId,_that.mustChangePassword,_that.nav,_that.can,_that.companies,_that.defaultCompanyId);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _SessionUser implements SessionUser {
  const _SessionUser({required this.id, required this.kind, required this.role, required this.roleLabel, required this.name, required this.loginId, required this.mustChangePassword, required  List<NavKey> nav, required  List<Capability> can, required  List<CompanySummary> companies, required this.defaultCompanyId}): _nav = nav,_can = can,_companies = companies;
  factory _SessionUser.fromJson(Map<String, dynamic> json) => _$SessionUserFromJson(json);

@override final  String id;
@override final  UserKind kind;
@override final  Role role;
@override final  String roleLabel;
@override final  String name;
@override final  String loginId;
@override final  bool mustChangePassword;
 final  List<NavKey> _nav;
@override List<NavKey> get nav {
  if (_nav is EqualUnmodifiableListView) return _nav;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_nav);
}

 final  List<Capability> _can;
@override List<Capability> get can {
  if (_can is EqualUnmodifiableListView) return _can;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_can);
}

 final  List<CompanySummary> _companies;
@override List<CompanySummary> get companies {
  if (_companies is EqualUnmodifiableListView) return _companies;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_companies);
}

@override final  String? defaultCompanyId;

/// Create a copy of SessionUser
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$SessionUserCopyWith<_SessionUser> get copyWith => __$SessionUserCopyWithImpl<_SessionUser>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$SessionUserToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _SessionUser&&(identical(other.id, id) || other.id == id)&&(identical(other.kind, kind) || other.kind == kind)&&(identical(other.role, role) || other.role == role)&&(identical(other.roleLabel, roleLabel) || other.roleLabel == roleLabel)&&(identical(other.name, name) || other.name == name)&&(identical(other.loginId, loginId) || other.loginId == loginId)&&(identical(other.mustChangePassword, mustChangePassword) || other.mustChangePassword == mustChangePassword)&&const DeepCollectionEquality().equals(other.nav, _nav)&&const DeepCollectionEquality().equals(other.can, _can)&&const DeepCollectionEquality().equals(other.companies, _companies)&&(identical(other.defaultCompanyId, defaultCompanyId) || other.defaultCompanyId == defaultCompanyId));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,kind,role,roleLabel,name,loginId,mustChangePassword,const DeepCollectionEquality().hash(_nav),const DeepCollectionEquality().hash(_can),const DeepCollectionEquality().hash(_companies),defaultCompanyId);
}

@override
String toString() {
    return 'SessionUser(id: $id, kind: $kind, role: $role, roleLabel: $roleLabel, name: $name, loginId: $loginId, mustChangePassword: $mustChangePassword, nav: $nav, can: $can, companies: $companies, defaultCompanyId: $defaultCompanyId)';
}


}

/// @nodoc
abstract mixin class _$SessionUserCopyWith<$Res> implements $SessionUserCopyWith<$Res> {
  factory _$SessionUserCopyWith(_SessionUser value, $Res Function(_SessionUser) _then) = __$SessionUserCopyWithImpl;
@override @useResult
$Res call({
 String id, UserKind kind, Role role, String roleLabel, String name, String loginId, bool mustChangePassword, List<NavKey> nav, List<Capability> can, List<CompanySummary> companies, String? defaultCompanyId
});




}
/// @nodoc
class __$SessionUserCopyWithImpl<$Res>
    implements _$SessionUserCopyWith<$Res> {
  __$SessionUserCopyWithImpl(this._self, this._then);

  final _SessionUser _self;
  final $Res Function(_SessionUser) _then;

/// Create a copy of SessionUser
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? kind = null,Object? role = null,Object? roleLabel = null,Object? name = null,Object? loginId = null,Object? mustChangePassword = null,Object? nav = null,Object? can = null,Object? companies = null,Object? defaultCompanyId = freezed,}) {
  return _then(_SessionUser(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,kind: null == kind ? _self.kind : kind // ignore: cast_nullable_to_non_nullable
as UserKind,role: null == role ? _self.role : role // ignore: cast_nullable_to_non_nullable
as Role,roleLabel: null == roleLabel ? _self.roleLabel : roleLabel // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,loginId: null == loginId ? _self.loginId : loginId // ignore: cast_nullable_to_non_nullable
as String,mustChangePassword: null == mustChangePassword ? _self.mustChangePassword : mustChangePassword // ignore: cast_nullable_to_non_nullable
as bool,nav: null == nav ? _self._nav : nav // ignore: cast_nullable_to_non_nullable
as List<NavKey>,can: null == can ? _self._can : can // ignore: cast_nullable_to_non_nullable
as List<Capability>,companies: null == companies ? _self._companies : companies // ignore: cast_nullable_to_non_nullable
as List<CompanySummary>,defaultCompanyId: freezed == defaultCompanyId ? _self.defaultCompanyId : defaultCompanyId // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}


}

// dart format on

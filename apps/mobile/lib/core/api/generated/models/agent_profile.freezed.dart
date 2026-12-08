// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'agent_profile.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$AgentProfile {

 String get loginId; String get name; String get agency; String get gstPan; String get mobile; String get territory; String get address; DateTime get joinedOn;
/// Create a copy of AgentProfile
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$AgentProfileCopyWith<AgentProfile> get copyWith => _$AgentProfileCopyWithImpl<AgentProfile>(this as AgentProfile, _$identity);

  /// Serializes this AgentProfile to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as AgentProfile;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is AgentProfile&&(identical(other.loginId, _this.loginId) || other.loginId == _this.loginId)&&(identical(other.name, _this.name) || other.name == _this.name)&&(identical(other.agency, _this.agency) || other.agency == _this.agency)&&(identical(other.gstPan, _this.gstPan) || other.gstPan == _this.gstPan)&&(identical(other.mobile, _this.mobile) || other.mobile == _this.mobile)&&(identical(other.territory, _this.territory) || other.territory == _this.territory)&&(identical(other.address, _this.address) || other.address == _this.address)&&(identical(other.joinedOn, _this.joinedOn) || other.joinedOn == _this.joinedOn));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as AgentProfile;
  return Object.hash(runtimeType,_this.loginId,_this.name,_this.agency,_this.gstPan,_this.mobile,_this.territory,_this.address,_this.joinedOn);
}

@override
String toString() {
  final _this = this as AgentProfile;
  return 'AgentProfile(loginId: ${_this.loginId}, name: ${_this.name}, agency: ${_this.agency}, gstPan: ${_this.gstPan}, mobile: ${_this.mobile}, territory: ${_this.territory}, address: ${_this.address}, joinedOn: ${_this.joinedOn})';
}


}

/// @nodoc
abstract mixin class $AgentProfileCopyWith<$Res>  {
  factory $AgentProfileCopyWith(AgentProfile value, $Res Function(AgentProfile) _then) = _$AgentProfileCopyWithImpl;
@useResult
$Res call({
 String loginId, String name, String agency, String gstPan, String mobile, String territory, String address, DateTime joinedOn
});




}
/// @nodoc
class _$AgentProfileCopyWithImpl<$Res>
    implements $AgentProfileCopyWith<$Res> {
  _$AgentProfileCopyWithImpl(this._self, this._then);

  final AgentProfile _self;
  final $Res Function(AgentProfile) _then;

/// Create a copy of AgentProfile
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? loginId = null,Object? name = null,Object? agency = null,Object? gstPan = null,Object? mobile = null,Object? territory = null,Object? address = null,Object? joinedOn = null,}) {
  return _then(AgentProfile(
loginId: null == loginId ? _self.loginId : loginId // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,agency: null == agency ? _self.agency : agency // ignore: cast_nullable_to_non_nullable
as String,gstPan: null == gstPan ? _self.gstPan : gstPan // ignore: cast_nullable_to_non_nullable
as String,mobile: null == mobile ? _self.mobile : mobile // ignore: cast_nullable_to_non_nullable
as String,territory: null == territory ? _self.territory : territory // ignore: cast_nullable_to_non_nullable
as String,address: null == address ? _self.address : address // ignore: cast_nullable_to_non_nullable
as String,joinedOn: null == joinedOn ? _self.joinedOn : joinedOn // ignore: cast_nullable_to_non_nullable
as DateTime,
  ));
}

}


/// Adds pattern-matching-related methods to [AgentProfile].
extension AgentProfilePatterns on AgentProfile {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _AgentProfile value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _AgentProfile() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _AgentProfile value)  $default,){
final _that = this;
switch (_that) {
case _AgentProfile():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _AgentProfile value)?  $default,){
final _that = this;
switch (_that) {
case _AgentProfile() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String loginId,  String name,  String agency,  String gstPan,  String mobile,  String territory,  String address,  DateTime joinedOn)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _AgentProfile() when $default != null:
return $default(_that.loginId,_that.name,_that.agency,_that.gstPan,_that.mobile,_that.territory,_that.address,_that.joinedOn);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String loginId,  String name,  String agency,  String gstPan,  String mobile,  String territory,  String address,  DateTime joinedOn)  $default,) {final _that = this;
switch (_that) {
case _AgentProfile():
return $default(_that.loginId,_that.name,_that.agency,_that.gstPan,_that.mobile,_that.territory,_that.address,_that.joinedOn);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String loginId,  String name,  String agency,  String gstPan,  String mobile,  String territory,  String address,  DateTime joinedOn)?  $default,) {final _that = this;
switch (_that) {
case _AgentProfile() when $default != null:
return $default(_that.loginId,_that.name,_that.agency,_that.gstPan,_that.mobile,_that.territory,_that.address,_that.joinedOn);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _AgentProfile implements AgentProfile {
  const _AgentProfile({required this.loginId, required this.name, required this.agency, required this.gstPan, required this.mobile, required this.territory, required this.address, required this.joinedOn});
  factory _AgentProfile.fromJson(Map<String, dynamic> json) => _$AgentProfileFromJson(json);

@override final  String loginId;
@override final  String name;
@override final  String agency;
@override final  String gstPan;
@override final  String mobile;
@override final  String territory;
@override final  String address;
@override final  DateTime joinedOn;

/// Create a copy of AgentProfile
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$AgentProfileCopyWith<_AgentProfile> get copyWith => __$AgentProfileCopyWithImpl<_AgentProfile>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$AgentProfileToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _AgentProfile&&(identical(other.loginId, loginId) || other.loginId == loginId)&&(identical(other.name, name) || other.name == name)&&(identical(other.agency, agency) || other.agency == agency)&&(identical(other.gstPan, gstPan) || other.gstPan == gstPan)&&(identical(other.mobile, mobile) || other.mobile == mobile)&&(identical(other.territory, territory) || other.territory == territory)&&(identical(other.address, address) || other.address == address)&&(identical(other.joinedOn, joinedOn) || other.joinedOn == joinedOn));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,loginId,name,agency,gstPan,mobile,territory,address,joinedOn);
}

@override
String toString() {
    return 'AgentProfile(loginId: $loginId, name: $name, agency: $agency, gstPan: $gstPan, mobile: $mobile, territory: $territory, address: $address, joinedOn: $joinedOn)';
}


}

/// @nodoc
abstract mixin class _$AgentProfileCopyWith<$Res> implements $AgentProfileCopyWith<$Res> {
  factory _$AgentProfileCopyWith(_AgentProfile value, $Res Function(_AgentProfile) _then) = __$AgentProfileCopyWithImpl;
@override @useResult
$Res call({
 String loginId, String name, String agency, String gstPan, String mobile, String territory, String address, DateTime joinedOn
});




}
/// @nodoc
class __$AgentProfileCopyWithImpl<$Res>
    implements _$AgentProfileCopyWith<$Res> {
  __$AgentProfileCopyWithImpl(this._self, this._then);

  final _AgentProfile _self;
  final $Res Function(_AgentProfile) _then;

/// Create a copy of AgentProfile
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? loginId = null,Object? name = null,Object? agency = null,Object? gstPan = null,Object? mobile = null,Object? territory = null,Object? address = null,Object? joinedOn = null,}) {
  return _then(_AgentProfile(
loginId: null == loginId ? _self.loginId : loginId // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,agency: null == agency ? _self.agency : agency // ignore: cast_nullable_to_non_nullable
as String,gstPan: null == gstPan ? _self.gstPan : gstPan // ignore: cast_nullable_to_non_nullable
as String,mobile: null == mobile ? _self.mobile : mobile // ignore: cast_nullable_to_non_nullable
as String,territory: null == territory ? _self.territory : territory // ignore: cast_nullable_to_non_nullable
as String,address: null == address ? _self.address : address // ignore: cast_nullable_to_non_nullable
as String,joinedOn: null == joinedOn ? _self.joinedOn : joinedOn // ignore: cast_nullable_to_non_nullable
as DateTime,
  ));
}


}

// dart format on

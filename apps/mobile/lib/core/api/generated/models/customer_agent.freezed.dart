// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'customer_agent.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$CustomerAgent {

 String get name; String get agency; String get mobile; String get territory;
/// Create a copy of CustomerAgent
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$CustomerAgentCopyWith<CustomerAgent> get copyWith => _$CustomerAgentCopyWithImpl<CustomerAgent>(this as CustomerAgent, _$identity);

  /// Serializes this CustomerAgent to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as CustomerAgent;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is CustomerAgent&&(identical(other.name, _this.name) || other.name == _this.name)&&(identical(other.agency, _this.agency) || other.agency == _this.agency)&&(identical(other.mobile, _this.mobile) || other.mobile == _this.mobile)&&(identical(other.territory, _this.territory) || other.territory == _this.territory));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as CustomerAgent;
  return Object.hash(runtimeType,_this.name,_this.agency,_this.mobile,_this.territory);
}

@override
String toString() {
  final _this = this as CustomerAgent;
  return 'CustomerAgent(name: ${_this.name}, agency: ${_this.agency}, mobile: ${_this.mobile}, territory: ${_this.territory})';
}


}

/// @nodoc
abstract mixin class $CustomerAgentCopyWith<$Res>  {
  factory $CustomerAgentCopyWith(CustomerAgent value, $Res Function(CustomerAgent) _then) = _$CustomerAgentCopyWithImpl;
@useResult
$Res call({
 String name, String agency, String mobile, String territory
});




}
/// @nodoc
class _$CustomerAgentCopyWithImpl<$Res>
    implements $CustomerAgentCopyWith<$Res> {
  _$CustomerAgentCopyWithImpl(this._self, this._then);

  final CustomerAgent _self;
  final $Res Function(CustomerAgent) _then;

/// Create a copy of CustomerAgent
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? name = null,Object? agency = null,Object? mobile = null,Object? territory = null,}) {
  return _then(CustomerAgent(
name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,agency: null == agency ? _self.agency : agency // ignore: cast_nullable_to_non_nullable
as String,mobile: null == mobile ? _self.mobile : mobile // ignore: cast_nullable_to_non_nullable
as String,territory: null == territory ? _self.territory : territory // ignore: cast_nullable_to_non_nullable
as String,
  ));
}

}


/// Adds pattern-matching-related methods to [CustomerAgent].
extension CustomerAgentPatterns on CustomerAgent {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _CustomerAgent value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _CustomerAgent() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _CustomerAgent value)  $default,){
final _that = this;
switch (_that) {
case _CustomerAgent():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _CustomerAgent value)?  $default,){
final _that = this;
switch (_that) {
case _CustomerAgent() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String name,  String agency,  String mobile,  String territory)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _CustomerAgent() when $default != null:
return $default(_that.name,_that.agency,_that.mobile,_that.territory);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String name,  String agency,  String mobile,  String territory)  $default,) {final _that = this;
switch (_that) {
case _CustomerAgent():
return $default(_that.name,_that.agency,_that.mobile,_that.territory);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String name,  String agency,  String mobile,  String territory)?  $default,) {final _that = this;
switch (_that) {
case _CustomerAgent() when $default != null:
return $default(_that.name,_that.agency,_that.mobile,_that.territory);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _CustomerAgent implements CustomerAgent {
  const _CustomerAgent({required this.name, required this.agency, required this.mobile, required this.territory});
  factory _CustomerAgent.fromJson(Map<String, dynamic> json) => _$CustomerAgentFromJson(json);

@override final  String name;
@override final  String agency;
@override final  String mobile;
@override final  String territory;

/// Create a copy of CustomerAgent
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$CustomerAgentCopyWith<_CustomerAgent> get copyWith => __$CustomerAgentCopyWithImpl<_CustomerAgent>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$CustomerAgentToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _CustomerAgent&&(identical(other.name, name) || other.name == name)&&(identical(other.agency, agency) || other.agency == agency)&&(identical(other.mobile, mobile) || other.mobile == mobile)&&(identical(other.territory, territory) || other.territory == territory));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,name,agency,mobile,territory);
}

@override
String toString() {
    return 'CustomerAgent(name: $name, agency: $agency, mobile: $mobile, territory: $territory)';
}


}

/// @nodoc
abstract mixin class _$CustomerAgentCopyWith<$Res> implements $CustomerAgentCopyWith<$Res> {
  factory _$CustomerAgentCopyWith(_CustomerAgent value, $Res Function(_CustomerAgent) _then) = __$CustomerAgentCopyWithImpl;
@override @useResult
$Res call({
 String name, String agency, String mobile, String territory
});




}
/// @nodoc
class __$CustomerAgentCopyWithImpl<$Res>
    implements _$CustomerAgentCopyWith<$Res> {
  __$CustomerAgentCopyWithImpl(this._self, this._then);

  final _CustomerAgent _self;
  final $Res Function(_CustomerAgent) _then;

/// Create a copy of CustomerAgent
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? name = null,Object? agency = null,Object? mobile = null,Object? territory = null,}) {
  return _then(_CustomerAgent(
name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,agency: null == agency ? _self.agency : agency // ignore: cast_nullable_to_non_nullable
as String,mobile: null == mobile ? _self.mobile : mobile // ignore: cast_nullable_to_non_nullable
as String,territory: null == territory ? _self.territory : territory // ignore: cast_nullable_to_non_nullable
as String,
  ));
}


}

// dart format on

// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'agent_debtor.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$AgentDebtor {

 String get id; String get business; num get amount; bool get latePayer;
/// Create a copy of AgentDebtor
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$AgentDebtorCopyWith<AgentDebtor> get copyWith => _$AgentDebtorCopyWithImpl<AgentDebtor>(this as AgentDebtor, _$identity);

  /// Serializes this AgentDebtor to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as AgentDebtor;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is AgentDebtor&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.business, _this.business) || other.business == _this.business)&&(identical(other.amount, _this.amount) || other.amount == _this.amount)&&(identical(other.latePayer, _this.latePayer) || other.latePayer == _this.latePayer));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as AgentDebtor;
  return Object.hash(runtimeType,_this.id,_this.business,_this.amount,_this.latePayer);
}

@override
String toString() {
  final _this = this as AgentDebtor;
  return 'AgentDebtor(id: ${_this.id}, business: ${_this.business}, amount: ${_this.amount}, latePayer: ${_this.latePayer})';
}


}

/// @nodoc
abstract mixin class $AgentDebtorCopyWith<$Res>  {
  factory $AgentDebtorCopyWith(AgentDebtor value, $Res Function(AgentDebtor) _then) = _$AgentDebtorCopyWithImpl;
@useResult
$Res call({
 String id, String business, num amount, bool latePayer
});




}
/// @nodoc
class _$AgentDebtorCopyWithImpl<$Res>
    implements $AgentDebtorCopyWith<$Res> {
  _$AgentDebtorCopyWithImpl(this._self, this._then);

  final AgentDebtor _self;
  final $Res Function(AgentDebtor) _then;

/// Create a copy of AgentDebtor
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? business = null,Object? amount = null,Object? latePayer = null,}) {
  return _then(AgentDebtor(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,amount: null == amount ? _self.amount : amount // ignore: cast_nullable_to_non_nullable
as num,latePayer: null == latePayer ? _self.latePayer : latePayer // ignore: cast_nullable_to_non_nullable
as bool,
  ));
}

}


/// Adds pattern-matching-related methods to [AgentDebtor].
extension AgentDebtorPatterns on AgentDebtor {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _AgentDebtor value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _AgentDebtor() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _AgentDebtor value)  $default,){
final _that = this;
switch (_that) {
case _AgentDebtor():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _AgentDebtor value)?  $default,){
final _that = this;
switch (_that) {
case _AgentDebtor() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String business,  num amount,  bool latePayer)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _AgentDebtor() when $default != null:
return $default(_that.id,_that.business,_that.amount,_that.latePayer);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String business,  num amount,  bool latePayer)  $default,) {final _that = this;
switch (_that) {
case _AgentDebtor():
return $default(_that.id,_that.business,_that.amount,_that.latePayer);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String business,  num amount,  bool latePayer)?  $default,) {final _that = this;
switch (_that) {
case _AgentDebtor() when $default != null:
return $default(_that.id,_that.business,_that.amount,_that.latePayer);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _AgentDebtor implements AgentDebtor {
  const _AgentDebtor({required this.id, required this.business, required this.amount, required this.latePayer});
  factory _AgentDebtor.fromJson(Map<String, dynamic> json) => _$AgentDebtorFromJson(json);

@override final  String id;
@override final  String business;
@override final  num amount;
@override final  bool latePayer;

/// Create a copy of AgentDebtor
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$AgentDebtorCopyWith<_AgentDebtor> get copyWith => __$AgentDebtorCopyWithImpl<_AgentDebtor>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$AgentDebtorToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _AgentDebtor&&(identical(other.id, id) || other.id == id)&&(identical(other.business, business) || other.business == business)&&(identical(other.amount, amount) || other.amount == amount)&&(identical(other.latePayer, latePayer) || other.latePayer == latePayer));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,business,amount,latePayer);
}

@override
String toString() {
    return 'AgentDebtor(id: $id, business: $business, amount: $amount, latePayer: $latePayer)';
}


}

/// @nodoc
abstract mixin class _$AgentDebtorCopyWith<$Res> implements $AgentDebtorCopyWith<$Res> {
  factory _$AgentDebtorCopyWith(_AgentDebtor value, $Res Function(_AgentDebtor) _then) = __$AgentDebtorCopyWithImpl;
@override @useResult
$Res call({
 String id, String business, num amount, bool latePayer
});




}
/// @nodoc
class __$AgentDebtorCopyWithImpl<$Res>
    implements _$AgentDebtorCopyWith<$Res> {
  __$AgentDebtorCopyWithImpl(this._self, this._then);

  final _AgentDebtor _self;
  final $Res Function(_AgentDebtor) _then;

/// Create a copy of AgentDebtor
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? business = null,Object? amount = null,Object? latePayer = null,}) {
  return _then(_AgentDebtor(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,amount: null == amount ? _self.amount : amount // ignore: cast_nullable_to_non_nullable
as num,latePayer: null == latePayer ? _self.latePayer : latePayer // ignore: cast_nullable_to_non_nullable
as bool,
  ));
}


}

// dart format on

// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'agent_outstanding.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$AgentOutstanding {

 num get outstanding; num get receipts; num? get avgDays; int get latePayers; int get creditDays; bool get remindersOn; List<OutstandingCustomer> get customers;
/// Create a copy of AgentOutstanding
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$AgentOutstandingCopyWith<AgentOutstanding> get copyWith => _$AgentOutstandingCopyWithImpl<AgentOutstanding>(this as AgentOutstanding, _$identity);

  /// Serializes this AgentOutstanding to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as AgentOutstanding;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is AgentOutstanding&&(identical(other.outstanding, _this.outstanding) || other.outstanding == _this.outstanding)&&(identical(other.receipts, _this.receipts) || other.receipts == _this.receipts)&&(identical(other.avgDays, _this.avgDays) || other.avgDays == _this.avgDays)&&(identical(other.latePayers, _this.latePayers) || other.latePayers == _this.latePayers)&&(identical(other.creditDays, _this.creditDays) || other.creditDays == _this.creditDays)&&(identical(other.remindersOn, _this.remindersOn) || other.remindersOn == _this.remindersOn)&&const DeepCollectionEquality().equals(other.customers, _this.customers));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as AgentOutstanding;
  return Object.hash(runtimeType,_this.outstanding,_this.receipts,_this.avgDays,_this.latePayers,_this.creditDays,_this.remindersOn,const DeepCollectionEquality().hash(_this.customers));
}

@override
String toString() {
  final _this = this as AgentOutstanding;
  return 'AgentOutstanding(outstanding: ${_this.outstanding}, receipts: ${_this.receipts}, avgDays: ${_this.avgDays}, latePayers: ${_this.latePayers}, creditDays: ${_this.creditDays}, remindersOn: ${_this.remindersOn}, customers: ${_this.customers})';
}


}

/// @nodoc
abstract mixin class $AgentOutstandingCopyWith<$Res>  {
  factory $AgentOutstandingCopyWith(AgentOutstanding value, $Res Function(AgentOutstanding) _then) = _$AgentOutstandingCopyWithImpl;
@useResult
$Res call({
 num outstanding, num receipts, num? avgDays, int latePayers, int creditDays, bool remindersOn, List<OutstandingCustomer> customers
});




}
/// @nodoc
class _$AgentOutstandingCopyWithImpl<$Res>
    implements $AgentOutstandingCopyWith<$Res> {
  _$AgentOutstandingCopyWithImpl(this._self, this._then);

  final AgentOutstanding _self;
  final $Res Function(AgentOutstanding) _then;

/// Create a copy of AgentOutstanding
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? outstanding = null,Object? receipts = null,Object? avgDays = freezed,Object? latePayers = null,Object? creditDays = null,Object? remindersOn = null,Object? customers = null,}) {
  return _then(AgentOutstanding(
outstanding: null == outstanding ? _self.outstanding : outstanding // ignore: cast_nullable_to_non_nullable
as num,receipts: null == receipts ? _self.receipts : receipts // ignore: cast_nullable_to_non_nullable
as num,avgDays: freezed == avgDays ? _self.avgDays : avgDays // ignore: cast_nullable_to_non_nullable
as num?,latePayers: null == latePayers ? _self.latePayers : latePayers // ignore: cast_nullable_to_non_nullable
as int,creditDays: null == creditDays ? _self.creditDays : creditDays // ignore: cast_nullable_to_non_nullable
as int,remindersOn: null == remindersOn ? _self.remindersOn : remindersOn // ignore: cast_nullable_to_non_nullable
as bool,customers: null == customers ? _self.customers : customers // ignore: cast_nullable_to_non_nullable
as List<OutstandingCustomer>,
  ));
}

}


/// Adds pattern-matching-related methods to [AgentOutstanding].
extension AgentOutstandingPatterns on AgentOutstanding {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _AgentOutstanding value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _AgentOutstanding() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _AgentOutstanding value)  $default,){
final _that = this;
switch (_that) {
case _AgentOutstanding():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _AgentOutstanding value)?  $default,){
final _that = this;
switch (_that) {
case _AgentOutstanding() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( num outstanding,  num receipts,  num? avgDays,  int latePayers,  int creditDays,  bool remindersOn,  List<OutstandingCustomer> customers)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _AgentOutstanding() when $default != null:
return $default(_that.outstanding,_that.receipts,_that.avgDays,_that.latePayers,_that.creditDays,_that.remindersOn,_that.customers);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( num outstanding,  num receipts,  num? avgDays,  int latePayers,  int creditDays,  bool remindersOn,  List<OutstandingCustomer> customers)  $default,) {final _that = this;
switch (_that) {
case _AgentOutstanding():
return $default(_that.outstanding,_that.receipts,_that.avgDays,_that.latePayers,_that.creditDays,_that.remindersOn,_that.customers);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( num outstanding,  num receipts,  num? avgDays,  int latePayers,  int creditDays,  bool remindersOn,  List<OutstandingCustomer> customers)?  $default,) {final _that = this;
switch (_that) {
case _AgentOutstanding() when $default != null:
return $default(_that.outstanding,_that.receipts,_that.avgDays,_that.latePayers,_that.creditDays,_that.remindersOn,_that.customers);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _AgentOutstanding implements AgentOutstanding {
  const _AgentOutstanding({required this.outstanding, required this.receipts, required this.avgDays, required this.latePayers, required this.creditDays, required this.remindersOn, required  List<OutstandingCustomer> customers}): _customers = customers;
  factory _AgentOutstanding.fromJson(Map<String, dynamic> json) => _$AgentOutstandingFromJson(json);

@override final  num outstanding;
@override final  num receipts;
@override final  num? avgDays;
@override final  int latePayers;
@override final  int creditDays;
@override final  bool remindersOn;
 final  List<OutstandingCustomer> _customers;
@override List<OutstandingCustomer> get customers {
  if (_customers is EqualUnmodifiableListView) return _customers;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_customers);
}


/// Create a copy of AgentOutstanding
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$AgentOutstandingCopyWith<_AgentOutstanding> get copyWith => __$AgentOutstandingCopyWithImpl<_AgentOutstanding>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$AgentOutstandingToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _AgentOutstanding&&(identical(other.outstanding, outstanding) || other.outstanding == outstanding)&&(identical(other.receipts, receipts) || other.receipts == receipts)&&(identical(other.avgDays, avgDays) || other.avgDays == avgDays)&&(identical(other.latePayers, latePayers) || other.latePayers == latePayers)&&(identical(other.creditDays, creditDays) || other.creditDays == creditDays)&&(identical(other.remindersOn, remindersOn) || other.remindersOn == remindersOn)&&const DeepCollectionEquality().equals(other.customers, _customers));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,outstanding,receipts,avgDays,latePayers,creditDays,remindersOn,const DeepCollectionEquality().hash(_customers));
}

@override
String toString() {
    return 'AgentOutstanding(outstanding: $outstanding, receipts: $receipts, avgDays: $avgDays, latePayers: $latePayers, creditDays: $creditDays, remindersOn: $remindersOn, customers: $customers)';
}


}

/// @nodoc
abstract mixin class _$AgentOutstandingCopyWith<$Res> implements $AgentOutstandingCopyWith<$Res> {
  factory _$AgentOutstandingCopyWith(_AgentOutstanding value, $Res Function(_AgentOutstanding) _then) = __$AgentOutstandingCopyWithImpl;
@override @useResult
$Res call({
 num outstanding, num receipts, num? avgDays, int latePayers, int creditDays, bool remindersOn, List<OutstandingCustomer> customers
});




}
/// @nodoc
class __$AgentOutstandingCopyWithImpl<$Res>
    implements _$AgentOutstandingCopyWith<$Res> {
  __$AgentOutstandingCopyWithImpl(this._self, this._then);

  final _AgentOutstanding _self;
  final $Res Function(_AgentOutstanding) _then;

/// Create a copy of AgentOutstanding
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? outstanding = null,Object? receipts = null,Object? avgDays = freezed,Object? latePayers = null,Object? creditDays = null,Object? remindersOn = null,Object? customers = null,}) {
  return _then(_AgentOutstanding(
outstanding: null == outstanding ? _self.outstanding : outstanding // ignore: cast_nullable_to_non_nullable
as num,receipts: null == receipts ? _self.receipts : receipts // ignore: cast_nullable_to_non_nullable
as num,avgDays: freezed == avgDays ? _self.avgDays : avgDays // ignore: cast_nullable_to_non_nullable
as num?,latePayers: null == latePayers ? _self.latePayers : latePayers // ignore: cast_nullable_to_non_nullable
as int,creditDays: null == creditDays ? _self.creditDays : creditDays // ignore: cast_nullable_to_non_nullable
as int,remindersOn: null == remindersOn ? _self.remindersOn : remindersOn // ignore: cast_nullable_to_non_nullable
as bool,customers: null == customers ? _self._customers : customers // ignore: cast_nullable_to_non_nullable
as List<OutstandingCustomer>,
  ));
}


}

// dart format on

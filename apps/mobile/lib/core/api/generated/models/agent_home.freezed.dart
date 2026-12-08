// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'agent_home.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$AgentHome {

 int get customers; int get activeCustomers; int get ordersThisMonth; num get monthlySales; num get billed; num get received; num get pending; int get parties; List<AgentDebtor> get debtors; List<AgentTopCustomer> get topCustomers; List<TrendPoint> get trend;
/// Create a copy of AgentHome
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$AgentHomeCopyWith<AgentHome> get copyWith => _$AgentHomeCopyWithImpl<AgentHome>(this as AgentHome, _$identity);

  /// Serializes this AgentHome to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as AgentHome;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is AgentHome&&(identical(other.customers, _this.customers) || other.customers == _this.customers)&&(identical(other.activeCustomers, _this.activeCustomers) || other.activeCustomers == _this.activeCustomers)&&(identical(other.ordersThisMonth, _this.ordersThisMonth) || other.ordersThisMonth == _this.ordersThisMonth)&&(identical(other.monthlySales, _this.monthlySales) || other.monthlySales == _this.monthlySales)&&(identical(other.billed, _this.billed) || other.billed == _this.billed)&&(identical(other.received, _this.received) || other.received == _this.received)&&(identical(other.pending, _this.pending) || other.pending == _this.pending)&&(identical(other.parties, _this.parties) || other.parties == _this.parties)&&const DeepCollectionEquality().equals(other.debtors, _this.debtors)&&const DeepCollectionEquality().equals(other.topCustomers, _this.topCustomers)&&const DeepCollectionEquality().equals(other.trend, _this.trend));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as AgentHome;
  return Object.hash(runtimeType,_this.customers,_this.activeCustomers,_this.ordersThisMonth,_this.monthlySales,_this.billed,_this.received,_this.pending,_this.parties,const DeepCollectionEquality().hash(_this.debtors),const DeepCollectionEquality().hash(_this.topCustomers),const DeepCollectionEquality().hash(_this.trend));
}

@override
String toString() {
  final _this = this as AgentHome;
  return 'AgentHome(customers: ${_this.customers}, activeCustomers: ${_this.activeCustomers}, ordersThisMonth: ${_this.ordersThisMonth}, monthlySales: ${_this.monthlySales}, billed: ${_this.billed}, received: ${_this.received}, pending: ${_this.pending}, parties: ${_this.parties}, debtors: ${_this.debtors}, topCustomers: ${_this.topCustomers}, trend: ${_this.trend})';
}


}

/// @nodoc
abstract mixin class $AgentHomeCopyWith<$Res>  {
  factory $AgentHomeCopyWith(AgentHome value, $Res Function(AgentHome) _then) = _$AgentHomeCopyWithImpl;
@useResult
$Res call({
 int customers, int activeCustomers, int ordersThisMonth, num monthlySales, num billed, num received, num pending, int parties, List<AgentDebtor> debtors, List<AgentTopCustomer> topCustomers, List<TrendPoint> trend
});




}
/// @nodoc
class _$AgentHomeCopyWithImpl<$Res>
    implements $AgentHomeCopyWith<$Res> {
  _$AgentHomeCopyWithImpl(this._self, this._then);

  final AgentHome _self;
  final $Res Function(AgentHome) _then;

/// Create a copy of AgentHome
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? customers = null,Object? activeCustomers = null,Object? ordersThisMonth = null,Object? monthlySales = null,Object? billed = null,Object? received = null,Object? pending = null,Object? parties = null,Object? debtors = null,Object? topCustomers = null,Object? trend = null,}) {
  return _then(AgentHome(
customers: null == customers ? _self.customers : customers // ignore: cast_nullable_to_non_nullable
as int,activeCustomers: null == activeCustomers ? _self.activeCustomers : activeCustomers // ignore: cast_nullable_to_non_nullable
as int,ordersThisMonth: null == ordersThisMonth ? _self.ordersThisMonth : ordersThisMonth // ignore: cast_nullable_to_non_nullable
as int,monthlySales: null == monthlySales ? _self.monthlySales : monthlySales // ignore: cast_nullable_to_non_nullable
as num,billed: null == billed ? _self.billed : billed // ignore: cast_nullable_to_non_nullable
as num,received: null == received ? _self.received : received // ignore: cast_nullable_to_non_nullable
as num,pending: null == pending ? _self.pending : pending // ignore: cast_nullable_to_non_nullable
as num,parties: null == parties ? _self.parties : parties // ignore: cast_nullable_to_non_nullable
as int,debtors: null == debtors ? _self.debtors : debtors // ignore: cast_nullable_to_non_nullable
as List<AgentDebtor>,topCustomers: null == topCustomers ? _self.topCustomers : topCustomers // ignore: cast_nullable_to_non_nullable
as List<AgentTopCustomer>,trend: null == trend ? _self.trend : trend // ignore: cast_nullable_to_non_nullable
as List<TrendPoint>,
  ));
}

}


/// Adds pattern-matching-related methods to [AgentHome].
extension AgentHomePatterns on AgentHome {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _AgentHome value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _AgentHome() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _AgentHome value)  $default,){
final _that = this;
switch (_that) {
case _AgentHome():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _AgentHome value)?  $default,){
final _that = this;
switch (_that) {
case _AgentHome() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( int customers,  int activeCustomers,  int ordersThisMonth,  num monthlySales,  num billed,  num received,  num pending,  int parties,  List<AgentDebtor> debtors,  List<AgentTopCustomer> topCustomers,  List<TrendPoint> trend)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _AgentHome() when $default != null:
return $default(_that.customers,_that.activeCustomers,_that.ordersThisMonth,_that.monthlySales,_that.billed,_that.received,_that.pending,_that.parties,_that.debtors,_that.topCustomers,_that.trend);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( int customers,  int activeCustomers,  int ordersThisMonth,  num monthlySales,  num billed,  num received,  num pending,  int parties,  List<AgentDebtor> debtors,  List<AgentTopCustomer> topCustomers,  List<TrendPoint> trend)  $default,) {final _that = this;
switch (_that) {
case _AgentHome():
return $default(_that.customers,_that.activeCustomers,_that.ordersThisMonth,_that.monthlySales,_that.billed,_that.received,_that.pending,_that.parties,_that.debtors,_that.topCustomers,_that.trend);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( int customers,  int activeCustomers,  int ordersThisMonth,  num monthlySales,  num billed,  num received,  num pending,  int parties,  List<AgentDebtor> debtors,  List<AgentTopCustomer> topCustomers,  List<TrendPoint> trend)?  $default,) {final _that = this;
switch (_that) {
case _AgentHome() when $default != null:
return $default(_that.customers,_that.activeCustomers,_that.ordersThisMonth,_that.monthlySales,_that.billed,_that.received,_that.pending,_that.parties,_that.debtors,_that.topCustomers,_that.trend);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _AgentHome implements AgentHome {
  const _AgentHome({required this.customers, required this.activeCustomers, required this.ordersThisMonth, required this.monthlySales, required this.billed, required this.received, required this.pending, required this.parties, required  List<AgentDebtor> debtors, required  List<AgentTopCustomer> topCustomers, required  List<TrendPoint> trend}): _debtors = debtors,_topCustomers = topCustomers,_trend = trend;
  factory _AgentHome.fromJson(Map<String, dynamic> json) => _$AgentHomeFromJson(json);

@override final  int customers;
@override final  int activeCustomers;
@override final  int ordersThisMonth;
@override final  num monthlySales;
@override final  num billed;
@override final  num received;
@override final  num pending;
@override final  int parties;
 final  List<AgentDebtor> _debtors;
@override List<AgentDebtor> get debtors {
  if (_debtors is EqualUnmodifiableListView) return _debtors;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_debtors);
}

 final  List<AgentTopCustomer> _topCustomers;
@override List<AgentTopCustomer> get topCustomers {
  if (_topCustomers is EqualUnmodifiableListView) return _topCustomers;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_topCustomers);
}

 final  List<TrendPoint> _trend;
@override List<TrendPoint> get trend {
  if (_trend is EqualUnmodifiableListView) return _trend;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_trend);
}


/// Create a copy of AgentHome
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$AgentHomeCopyWith<_AgentHome> get copyWith => __$AgentHomeCopyWithImpl<_AgentHome>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$AgentHomeToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _AgentHome&&(identical(other.customers, customers) || other.customers == customers)&&(identical(other.activeCustomers, activeCustomers) || other.activeCustomers == activeCustomers)&&(identical(other.ordersThisMonth, ordersThisMonth) || other.ordersThisMonth == ordersThisMonth)&&(identical(other.monthlySales, monthlySales) || other.monthlySales == monthlySales)&&(identical(other.billed, billed) || other.billed == billed)&&(identical(other.received, received) || other.received == received)&&(identical(other.pending, pending) || other.pending == pending)&&(identical(other.parties, parties) || other.parties == parties)&&const DeepCollectionEquality().equals(other.debtors, _debtors)&&const DeepCollectionEquality().equals(other.topCustomers, _topCustomers)&&const DeepCollectionEquality().equals(other.trend, _trend));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,customers,activeCustomers,ordersThisMonth,monthlySales,billed,received,pending,parties,const DeepCollectionEquality().hash(_debtors),const DeepCollectionEquality().hash(_topCustomers),const DeepCollectionEquality().hash(_trend));
}

@override
String toString() {
    return 'AgentHome(customers: $customers, activeCustomers: $activeCustomers, ordersThisMonth: $ordersThisMonth, monthlySales: $monthlySales, billed: $billed, received: $received, pending: $pending, parties: $parties, debtors: $debtors, topCustomers: $topCustomers, trend: $trend)';
}


}

/// @nodoc
abstract mixin class _$AgentHomeCopyWith<$Res> implements $AgentHomeCopyWith<$Res> {
  factory _$AgentHomeCopyWith(_AgentHome value, $Res Function(_AgentHome) _then) = __$AgentHomeCopyWithImpl;
@override @useResult
$Res call({
 int customers, int activeCustomers, int ordersThisMonth, num monthlySales, num billed, num received, num pending, int parties, List<AgentDebtor> debtors, List<AgentTopCustomer> topCustomers, List<TrendPoint> trend
});




}
/// @nodoc
class __$AgentHomeCopyWithImpl<$Res>
    implements _$AgentHomeCopyWith<$Res> {
  __$AgentHomeCopyWithImpl(this._self, this._then);

  final _AgentHome _self;
  final $Res Function(_AgentHome) _then;

/// Create a copy of AgentHome
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? customers = null,Object? activeCustomers = null,Object? ordersThisMonth = null,Object? monthlySales = null,Object? billed = null,Object? received = null,Object? pending = null,Object? parties = null,Object? debtors = null,Object? topCustomers = null,Object? trend = null,}) {
  return _then(_AgentHome(
customers: null == customers ? _self.customers : customers // ignore: cast_nullable_to_non_nullable
as int,activeCustomers: null == activeCustomers ? _self.activeCustomers : activeCustomers // ignore: cast_nullable_to_non_nullable
as int,ordersThisMonth: null == ordersThisMonth ? _self.ordersThisMonth : ordersThisMonth // ignore: cast_nullable_to_non_nullable
as int,monthlySales: null == monthlySales ? _self.monthlySales : monthlySales // ignore: cast_nullable_to_non_nullable
as num,billed: null == billed ? _self.billed : billed // ignore: cast_nullable_to_non_nullable
as num,received: null == received ? _self.received : received // ignore: cast_nullable_to_non_nullable
as num,pending: null == pending ? _self.pending : pending // ignore: cast_nullable_to_non_nullable
as num,parties: null == parties ? _self.parties : parties // ignore: cast_nullable_to_non_nullable
as int,debtors: null == debtors ? _self._debtors : debtors // ignore: cast_nullable_to_non_nullable
as List<AgentDebtor>,topCustomers: null == topCustomers ? _self._topCustomers : topCustomers // ignore: cast_nullable_to_non_nullable
as List<AgentTopCustomer>,trend: null == trend ? _self._trend : trend // ignore: cast_nullable_to_non_nullable
as List<TrendPoint>,
  ));
}


}

// dart format on

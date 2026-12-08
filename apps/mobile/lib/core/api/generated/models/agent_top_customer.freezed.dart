// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'agent_top_customer.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$AgentTopCustomer {

 String get id; String get business; String get city; int get orders; num get value;
/// Create a copy of AgentTopCustomer
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$AgentTopCustomerCopyWith<AgentTopCustomer> get copyWith => _$AgentTopCustomerCopyWithImpl<AgentTopCustomer>(this as AgentTopCustomer, _$identity);

  /// Serializes this AgentTopCustomer to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as AgentTopCustomer;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is AgentTopCustomer&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.business, _this.business) || other.business == _this.business)&&(identical(other.city, _this.city) || other.city == _this.city)&&(identical(other.orders, _this.orders) || other.orders == _this.orders)&&(identical(other.value, _this.value) || other.value == _this.value));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as AgentTopCustomer;
  return Object.hash(runtimeType,_this.id,_this.business,_this.city,_this.orders,_this.value);
}

@override
String toString() {
  final _this = this as AgentTopCustomer;
  return 'AgentTopCustomer(id: ${_this.id}, business: ${_this.business}, city: ${_this.city}, orders: ${_this.orders}, value: ${_this.value})';
}


}

/// @nodoc
abstract mixin class $AgentTopCustomerCopyWith<$Res>  {
  factory $AgentTopCustomerCopyWith(AgentTopCustomer value, $Res Function(AgentTopCustomer) _then) = _$AgentTopCustomerCopyWithImpl;
@useResult
$Res call({
 String id, String business, String city, int orders, num value
});




}
/// @nodoc
class _$AgentTopCustomerCopyWithImpl<$Res>
    implements $AgentTopCustomerCopyWith<$Res> {
  _$AgentTopCustomerCopyWithImpl(this._self, this._then);

  final AgentTopCustomer _self;
  final $Res Function(AgentTopCustomer) _then;

/// Create a copy of AgentTopCustomer
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? business = null,Object? city = null,Object? orders = null,Object? value = null,}) {
  return _then(AgentTopCustomer(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,city: null == city ? _self.city : city // ignore: cast_nullable_to_non_nullable
as String,orders: null == orders ? _self.orders : orders // ignore: cast_nullable_to_non_nullable
as int,value: null == value ? _self.value : value // ignore: cast_nullable_to_non_nullable
as num,
  ));
}

}


/// Adds pattern-matching-related methods to [AgentTopCustomer].
extension AgentTopCustomerPatterns on AgentTopCustomer {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _AgentTopCustomer value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _AgentTopCustomer() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _AgentTopCustomer value)  $default,){
final _that = this;
switch (_that) {
case _AgentTopCustomer():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _AgentTopCustomer value)?  $default,){
final _that = this;
switch (_that) {
case _AgentTopCustomer() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String business,  String city,  int orders,  num value)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _AgentTopCustomer() when $default != null:
return $default(_that.id,_that.business,_that.city,_that.orders,_that.value);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String business,  String city,  int orders,  num value)  $default,) {final _that = this;
switch (_that) {
case _AgentTopCustomer():
return $default(_that.id,_that.business,_that.city,_that.orders,_that.value);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String business,  String city,  int orders,  num value)?  $default,) {final _that = this;
switch (_that) {
case _AgentTopCustomer() when $default != null:
return $default(_that.id,_that.business,_that.city,_that.orders,_that.value);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _AgentTopCustomer implements AgentTopCustomer {
  const _AgentTopCustomer({required this.id, required this.business, required this.city, required this.orders, required this.value});
  factory _AgentTopCustomer.fromJson(Map<String, dynamic> json) => _$AgentTopCustomerFromJson(json);

@override final  String id;
@override final  String business;
@override final  String city;
@override final  int orders;
@override final  num value;

/// Create a copy of AgentTopCustomer
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$AgentTopCustomerCopyWith<_AgentTopCustomer> get copyWith => __$AgentTopCustomerCopyWithImpl<_AgentTopCustomer>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$AgentTopCustomerToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _AgentTopCustomer&&(identical(other.id, id) || other.id == id)&&(identical(other.business, business) || other.business == business)&&(identical(other.city, city) || other.city == city)&&(identical(other.orders, orders) || other.orders == orders)&&(identical(other.value, value) || other.value == value));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,business,city,orders,value);
}

@override
String toString() {
    return 'AgentTopCustomer(id: $id, business: $business, city: $city, orders: $orders, value: $value)';
}


}

/// @nodoc
abstract mixin class _$AgentTopCustomerCopyWith<$Res> implements $AgentTopCustomerCopyWith<$Res> {
  factory _$AgentTopCustomerCopyWith(_AgentTopCustomer value, $Res Function(_AgentTopCustomer) _then) = __$AgentTopCustomerCopyWithImpl;
@override @useResult
$Res call({
 String id, String business, String city, int orders, num value
});




}
/// @nodoc
class __$AgentTopCustomerCopyWithImpl<$Res>
    implements _$AgentTopCustomerCopyWith<$Res> {
  __$AgentTopCustomerCopyWithImpl(this._self, this._then);

  final _AgentTopCustomer _self;
  final $Res Function(_AgentTopCustomer) _then;

/// Create a copy of AgentTopCustomer
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? business = null,Object? city = null,Object? orders = null,Object? value = null,}) {
  return _then(_AgentTopCustomer(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,city: null == city ? _self.city : city // ignore: cast_nullable_to_non_nullable
as String,orders: null == orders ? _self.orders : orders // ignore: cast_nullable_to_non_nullable
as int,value: null == value ? _self.value : value // ignore: cast_nullable_to_non_nullable
as num,
  ));
}


}

// dart format on

// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'customer_home.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$CustomerHome {

 int get activeOrders; num get outstanding; List<MyOrder> get recentOrders;
/// Create a copy of CustomerHome
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$CustomerHomeCopyWith<CustomerHome> get copyWith => _$CustomerHomeCopyWithImpl<CustomerHome>(this as CustomerHome, _$identity);

  /// Serializes this CustomerHome to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as CustomerHome;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is CustomerHome&&(identical(other.activeOrders, _this.activeOrders) || other.activeOrders == _this.activeOrders)&&(identical(other.outstanding, _this.outstanding) || other.outstanding == _this.outstanding)&&const DeepCollectionEquality().equals(other.recentOrders, _this.recentOrders));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as CustomerHome;
  return Object.hash(runtimeType,_this.activeOrders,_this.outstanding,const DeepCollectionEquality().hash(_this.recentOrders));
}

@override
String toString() {
  final _this = this as CustomerHome;
  return 'CustomerHome(activeOrders: ${_this.activeOrders}, outstanding: ${_this.outstanding}, recentOrders: ${_this.recentOrders})';
}


}

/// @nodoc
abstract mixin class $CustomerHomeCopyWith<$Res>  {
  factory $CustomerHomeCopyWith(CustomerHome value, $Res Function(CustomerHome) _then) = _$CustomerHomeCopyWithImpl;
@useResult
$Res call({
 int activeOrders, num outstanding, List<MyOrder> recentOrders
});




}
/// @nodoc
class _$CustomerHomeCopyWithImpl<$Res>
    implements $CustomerHomeCopyWith<$Res> {
  _$CustomerHomeCopyWithImpl(this._self, this._then);

  final CustomerHome _self;
  final $Res Function(CustomerHome) _then;

/// Create a copy of CustomerHome
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? activeOrders = null,Object? outstanding = null,Object? recentOrders = null,}) {
  return _then(CustomerHome(
activeOrders: null == activeOrders ? _self.activeOrders : activeOrders // ignore: cast_nullable_to_non_nullable
as int,outstanding: null == outstanding ? _self.outstanding : outstanding // ignore: cast_nullable_to_non_nullable
as num,recentOrders: null == recentOrders ? _self.recentOrders : recentOrders // ignore: cast_nullable_to_non_nullable
as List<MyOrder>,
  ));
}

}


/// Adds pattern-matching-related methods to [CustomerHome].
extension CustomerHomePatterns on CustomerHome {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _CustomerHome value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _CustomerHome() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _CustomerHome value)  $default,){
final _that = this;
switch (_that) {
case _CustomerHome():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _CustomerHome value)?  $default,){
final _that = this;
switch (_that) {
case _CustomerHome() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( int activeOrders,  num outstanding,  List<MyOrder> recentOrders)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _CustomerHome() when $default != null:
return $default(_that.activeOrders,_that.outstanding,_that.recentOrders);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( int activeOrders,  num outstanding,  List<MyOrder> recentOrders)  $default,) {final _that = this;
switch (_that) {
case _CustomerHome():
return $default(_that.activeOrders,_that.outstanding,_that.recentOrders);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( int activeOrders,  num outstanding,  List<MyOrder> recentOrders)?  $default,) {final _that = this;
switch (_that) {
case _CustomerHome() when $default != null:
return $default(_that.activeOrders,_that.outstanding,_that.recentOrders);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _CustomerHome implements CustomerHome {
  const _CustomerHome({required this.activeOrders, required this.outstanding, required  List<MyOrder> recentOrders}): _recentOrders = recentOrders;
  factory _CustomerHome.fromJson(Map<String, dynamic> json) => _$CustomerHomeFromJson(json);

@override final  int activeOrders;
@override final  num outstanding;
 final  List<MyOrder> _recentOrders;
@override List<MyOrder> get recentOrders {
  if (_recentOrders is EqualUnmodifiableListView) return _recentOrders;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_recentOrders);
}


/// Create a copy of CustomerHome
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$CustomerHomeCopyWith<_CustomerHome> get copyWith => __$CustomerHomeCopyWithImpl<_CustomerHome>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$CustomerHomeToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _CustomerHome&&(identical(other.activeOrders, activeOrders) || other.activeOrders == activeOrders)&&(identical(other.outstanding, outstanding) || other.outstanding == outstanding)&&const DeepCollectionEquality().equals(other.recentOrders, _recentOrders));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,activeOrders,outstanding,const DeepCollectionEquality().hash(_recentOrders));
}

@override
String toString() {
    return 'CustomerHome(activeOrders: $activeOrders, outstanding: $outstanding, recentOrders: $recentOrders)';
}


}

/// @nodoc
abstract mixin class _$CustomerHomeCopyWith<$Res> implements $CustomerHomeCopyWith<$Res> {
  factory _$CustomerHomeCopyWith(_CustomerHome value, $Res Function(_CustomerHome) _then) = __$CustomerHomeCopyWithImpl;
@override @useResult
$Res call({
 int activeOrders, num outstanding, List<MyOrder> recentOrders
});




}
/// @nodoc
class __$CustomerHomeCopyWithImpl<$Res>
    implements _$CustomerHomeCopyWith<$Res> {
  __$CustomerHomeCopyWithImpl(this._self, this._then);

  final _CustomerHome _self;
  final $Res Function(_CustomerHome) _then;

/// Create a copy of CustomerHome
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? activeOrders = null,Object? outstanding = null,Object? recentOrders = null,}) {
  return _then(_CustomerHome(
activeOrders: null == activeOrders ? _self.activeOrders : activeOrders // ignore: cast_nullable_to_non_nullable
as int,outstanding: null == outstanding ? _self.outstanding : outstanding // ignore: cast_nullable_to_non_nullable
as num,recentOrders: null == recentOrders ? _self._recentOrders : recentOrders // ignore: cast_nullable_to_non_nullable
as List<MyOrder>,
  ));
}


}

// dart format on

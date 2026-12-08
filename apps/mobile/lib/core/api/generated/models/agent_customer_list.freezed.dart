// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'agent_customer_list.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$AgentCustomerList {

 List<AgentCustomer> get items;
/// Create a copy of AgentCustomerList
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$AgentCustomerListCopyWith<AgentCustomerList> get copyWith => _$AgentCustomerListCopyWithImpl<AgentCustomerList>(this as AgentCustomerList, _$identity);

  /// Serializes this AgentCustomerList to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as AgentCustomerList;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is AgentCustomerList&&const DeepCollectionEquality().equals(other.items, _this.items));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as AgentCustomerList;
  return Object.hash(runtimeType,const DeepCollectionEquality().hash(_this.items));
}

@override
String toString() {
  final _this = this as AgentCustomerList;
  return 'AgentCustomerList(items: ${_this.items})';
}


}

/// @nodoc
abstract mixin class $AgentCustomerListCopyWith<$Res>  {
  factory $AgentCustomerListCopyWith(AgentCustomerList value, $Res Function(AgentCustomerList) _then) = _$AgentCustomerListCopyWithImpl;
@useResult
$Res call({
 List<AgentCustomer> items
});




}
/// @nodoc
class _$AgentCustomerListCopyWithImpl<$Res>
    implements $AgentCustomerListCopyWith<$Res> {
  _$AgentCustomerListCopyWithImpl(this._self, this._then);

  final AgentCustomerList _self;
  final $Res Function(AgentCustomerList) _then;

/// Create a copy of AgentCustomerList
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? items = null,}) {
  return _then(AgentCustomerList(
items: null == items ? _self.items : items // ignore: cast_nullable_to_non_nullable
as List<AgentCustomer>,
  ));
}

}


/// Adds pattern-matching-related methods to [AgentCustomerList].
extension AgentCustomerListPatterns on AgentCustomerList {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _AgentCustomerList value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _AgentCustomerList() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _AgentCustomerList value)  $default,){
final _that = this;
switch (_that) {
case _AgentCustomerList():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _AgentCustomerList value)?  $default,){
final _that = this;
switch (_that) {
case _AgentCustomerList() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( List<AgentCustomer> items)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _AgentCustomerList() when $default != null:
return $default(_that.items);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( List<AgentCustomer> items)  $default,) {final _that = this;
switch (_that) {
case _AgentCustomerList():
return $default(_that.items);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( List<AgentCustomer> items)?  $default,) {final _that = this;
switch (_that) {
case _AgentCustomerList() when $default != null:
return $default(_that.items);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _AgentCustomerList implements AgentCustomerList {
  const _AgentCustomerList({required  List<AgentCustomer> items}): _items = items;
  factory _AgentCustomerList.fromJson(Map<String, dynamic> json) => _$AgentCustomerListFromJson(json);

 final  List<AgentCustomer> _items;
@override List<AgentCustomer> get items {
  if (_items is EqualUnmodifiableListView) return _items;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_items);
}


/// Create a copy of AgentCustomerList
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$AgentCustomerListCopyWith<_AgentCustomerList> get copyWith => __$AgentCustomerListCopyWithImpl<_AgentCustomerList>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$AgentCustomerListToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _AgentCustomerList&&const DeepCollectionEquality().equals(other.items, _items));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,const DeepCollectionEquality().hash(_items));
}

@override
String toString() {
    return 'AgentCustomerList(items: $items)';
}


}

/// @nodoc
abstract mixin class _$AgentCustomerListCopyWith<$Res> implements $AgentCustomerListCopyWith<$Res> {
  factory _$AgentCustomerListCopyWith(_AgentCustomerList value, $Res Function(_AgentCustomerList) _then) = __$AgentCustomerListCopyWithImpl;
@override @useResult
$Res call({
 List<AgentCustomer> items
});




}
/// @nodoc
class __$AgentCustomerListCopyWithImpl<$Res>
    implements _$AgentCustomerListCopyWith<$Res> {
  __$AgentCustomerListCopyWithImpl(this._self, this._then);

  final _AgentCustomerList _self;
  final $Res Function(_AgentCustomerList) _then;

/// Create a copy of AgentCustomerList
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? items = null,}) {
  return _then(_AgentCustomerList(
items: null == items ? _self._items : items // ignore: cast_nullable_to_non_nullable
as List<AgentCustomer>,
  ));
}


}

// dart format on

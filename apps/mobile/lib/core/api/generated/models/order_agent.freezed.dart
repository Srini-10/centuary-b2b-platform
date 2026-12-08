// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'order_agent.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$OrderAgent {

 String get id; String get name; String get territory;
/// Create a copy of OrderAgent
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$OrderAgentCopyWith<OrderAgent> get copyWith => _$OrderAgentCopyWithImpl<OrderAgent>(this as OrderAgent, _$identity);

  /// Serializes this OrderAgent to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as OrderAgent;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is OrderAgent&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.name, _this.name) || other.name == _this.name)&&(identical(other.territory, _this.territory) || other.territory == _this.territory));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as OrderAgent;
  return Object.hash(runtimeType,_this.id,_this.name,_this.territory);
}

@override
String toString() {
  final _this = this as OrderAgent;
  return 'OrderAgent(id: ${_this.id}, name: ${_this.name}, territory: ${_this.territory})';
}


}

/// @nodoc
abstract mixin class $OrderAgentCopyWith<$Res>  {
  factory $OrderAgentCopyWith(OrderAgent value, $Res Function(OrderAgent) _then) = _$OrderAgentCopyWithImpl;
@useResult
$Res call({
 String id, String name, String territory
});




}
/// @nodoc
class _$OrderAgentCopyWithImpl<$Res>
    implements $OrderAgentCopyWith<$Res> {
  _$OrderAgentCopyWithImpl(this._self, this._then);

  final OrderAgent _self;
  final $Res Function(OrderAgent) _then;

/// Create a copy of OrderAgent
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? name = null,Object? territory = null,}) {
  return _then(OrderAgent(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,territory: null == territory ? _self.territory : territory // ignore: cast_nullable_to_non_nullable
as String,
  ));
}

}


/// Adds pattern-matching-related methods to [OrderAgent].
extension OrderAgentPatterns on OrderAgent {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _OrderAgent value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _OrderAgent() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _OrderAgent value)  $default,){
final _that = this;
switch (_that) {
case _OrderAgent():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _OrderAgent value)?  $default,){
final _that = this;
switch (_that) {
case _OrderAgent() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String name,  String territory)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _OrderAgent() when $default != null:
return $default(_that.id,_that.name,_that.territory);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String name,  String territory)  $default,) {final _that = this;
switch (_that) {
case _OrderAgent():
return $default(_that.id,_that.name,_that.territory);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String name,  String territory)?  $default,) {final _that = this;
switch (_that) {
case _OrderAgent() when $default != null:
return $default(_that.id,_that.name,_that.territory);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _OrderAgent implements OrderAgent {
  const _OrderAgent({required this.id, required this.name, required this.territory});
  factory _OrderAgent.fromJson(Map<String, dynamic> json) => _$OrderAgentFromJson(json);

@override final  String id;
@override final  String name;
@override final  String territory;

/// Create a copy of OrderAgent
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$OrderAgentCopyWith<_OrderAgent> get copyWith => __$OrderAgentCopyWithImpl<_OrderAgent>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$OrderAgentToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _OrderAgent&&(identical(other.id, id) || other.id == id)&&(identical(other.name, name) || other.name == name)&&(identical(other.territory, territory) || other.territory == territory));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,name,territory);
}

@override
String toString() {
    return 'OrderAgent(id: $id, name: $name, territory: $territory)';
}


}

/// @nodoc
abstract mixin class _$OrderAgentCopyWith<$Res> implements $OrderAgentCopyWith<$Res> {
  factory _$OrderAgentCopyWith(_OrderAgent value, $Res Function(_OrderAgent) _then) = __$OrderAgentCopyWithImpl;
@override @useResult
$Res call({
 String id, String name, String territory
});




}
/// @nodoc
class __$OrderAgentCopyWithImpl<$Res>
    implements _$OrderAgentCopyWith<$Res> {
  __$OrderAgentCopyWithImpl(this._self, this._then);

  final _OrderAgent _self;
  final $Res Function(_OrderAgent) _then;

/// Create a copy of OrderAgent
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? name = null,Object? territory = null,}) {
  return _then(_OrderAgent(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,territory: null == territory ? _self.territory : territory // ignore: cast_nullable_to_non_nullable
as String,
  ));
}


}

// dart format on

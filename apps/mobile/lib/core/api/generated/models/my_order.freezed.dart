// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'my_order.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$MyOrder {

 String get id; String get ref; DateTime get placedAt; DateTime? get orderedAt; String get business; int get itemCount; num get value; OrderStatus get status; num get orderedMetres; num get packedMetres;
/// Create a copy of MyOrder
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$MyOrderCopyWith<MyOrder> get copyWith => _$MyOrderCopyWithImpl<MyOrder>(this as MyOrder, _$identity);

  /// Serializes this MyOrder to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as MyOrder;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is MyOrder&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.ref, _this.ref) || other.ref == _this.ref)&&(identical(other.placedAt, _this.placedAt) || other.placedAt == _this.placedAt)&&(identical(other.orderedAt, _this.orderedAt) || other.orderedAt == _this.orderedAt)&&(identical(other.business, _this.business) || other.business == _this.business)&&(identical(other.itemCount, _this.itemCount) || other.itemCount == _this.itemCount)&&(identical(other.value, _this.value) || other.value == _this.value)&&(identical(other.status, _this.status) || other.status == _this.status)&&(identical(other.orderedMetres, _this.orderedMetres) || other.orderedMetres == _this.orderedMetres)&&(identical(other.packedMetres, _this.packedMetres) || other.packedMetres == _this.packedMetres));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as MyOrder;
  return Object.hash(runtimeType,_this.id,_this.ref,_this.placedAt,_this.orderedAt,_this.business,_this.itemCount,_this.value,_this.status,_this.orderedMetres,_this.packedMetres);
}

@override
String toString() {
  final _this = this as MyOrder;
  return 'MyOrder(id: ${_this.id}, ref: ${_this.ref}, placedAt: ${_this.placedAt}, orderedAt: ${_this.orderedAt}, business: ${_this.business}, itemCount: ${_this.itemCount}, value: ${_this.value}, status: ${_this.status}, orderedMetres: ${_this.orderedMetres}, packedMetres: ${_this.packedMetres})';
}


}

/// @nodoc
abstract mixin class $MyOrderCopyWith<$Res>  {
  factory $MyOrderCopyWith(MyOrder value, $Res Function(MyOrder) _then) = _$MyOrderCopyWithImpl;
@useResult
$Res call({
 String id, String ref, DateTime placedAt, DateTime? orderedAt, String business, int itemCount, num value, OrderStatus status, num orderedMetres, num packedMetres
});




}
/// @nodoc
class _$MyOrderCopyWithImpl<$Res>
    implements $MyOrderCopyWith<$Res> {
  _$MyOrderCopyWithImpl(this._self, this._then);

  final MyOrder _self;
  final $Res Function(MyOrder) _then;

/// Create a copy of MyOrder
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? ref = null,Object? placedAt = null,Object? orderedAt = freezed,Object? business = null,Object? itemCount = null,Object? value = null,Object? status = null,Object? orderedMetres = null,Object? packedMetres = null,}) {
  return _then(MyOrder(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,placedAt: null == placedAt ? _self.placedAt : placedAt // ignore: cast_nullable_to_non_nullable
as DateTime,orderedAt: freezed == orderedAt ? _self.orderedAt : orderedAt // ignore: cast_nullable_to_non_nullable
as DateTime?,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,itemCount: null == itemCount ? _self.itemCount : itemCount // ignore: cast_nullable_to_non_nullable
as int,value: null == value ? _self.value : value // ignore: cast_nullable_to_non_nullable
as num,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as OrderStatus,orderedMetres: null == orderedMetres ? _self.orderedMetres : orderedMetres // ignore: cast_nullable_to_non_nullable
as num,packedMetres: null == packedMetres ? _self.packedMetres : packedMetres // ignore: cast_nullable_to_non_nullable
as num,
  ));
}

}


/// Adds pattern-matching-related methods to [MyOrder].
extension MyOrderPatterns on MyOrder {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _MyOrder value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _MyOrder() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _MyOrder value)  $default,){
final _that = this;
switch (_that) {
case _MyOrder():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _MyOrder value)?  $default,){
final _that = this;
switch (_that) {
case _MyOrder() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String ref,  DateTime placedAt,  DateTime? orderedAt,  String business,  int itemCount,  num value,  OrderStatus status,  num orderedMetres,  num packedMetres)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _MyOrder() when $default != null:
return $default(_that.id,_that.ref,_that.placedAt,_that.orderedAt,_that.business,_that.itemCount,_that.value,_that.status,_that.orderedMetres,_that.packedMetres);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String ref,  DateTime placedAt,  DateTime? orderedAt,  String business,  int itemCount,  num value,  OrderStatus status,  num orderedMetres,  num packedMetres)  $default,) {final _that = this;
switch (_that) {
case _MyOrder():
return $default(_that.id,_that.ref,_that.placedAt,_that.orderedAt,_that.business,_that.itemCount,_that.value,_that.status,_that.orderedMetres,_that.packedMetres);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String ref,  DateTime placedAt,  DateTime? orderedAt,  String business,  int itemCount,  num value,  OrderStatus status,  num orderedMetres,  num packedMetres)?  $default,) {final _that = this;
switch (_that) {
case _MyOrder() when $default != null:
return $default(_that.id,_that.ref,_that.placedAt,_that.orderedAt,_that.business,_that.itemCount,_that.value,_that.status,_that.orderedMetres,_that.packedMetres);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _MyOrder implements MyOrder {
  const _MyOrder({required this.id, required this.ref, required this.placedAt, required this.orderedAt, required this.business, required this.itemCount, required this.value, required this.status, this.orderedMetres = 0, this.packedMetres = 0});
  factory _MyOrder.fromJson(Map<String, dynamic> json) => _$MyOrderFromJson(json);

@override final  String id;
@override final  String ref;
@override final  DateTime placedAt;
@override final  DateTime? orderedAt;
@override final  String business;
@override final  int itemCount;
@override final  num value;
@override final  OrderStatus status;
@override@JsonKey() final  num orderedMetres;
@override@JsonKey() final  num packedMetres;

/// Create a copy of MyOrder
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$MyOrderCopyWith<_MyOrder> get copyWith => __$MyOrderCopyWithImpl<_MyOrder>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$MyOrderToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _MyOrder&&(identical(other.id, id) || other.id == id)&&(identical(other.ref, ref) || other.ref == ref)&&(identical(other.placedAt, placedAt) || other.placedAt == placedAt)&&(identical(other.orderedAt, orderedAt) || other.orderedAt == orderedAt)&&(identical(other.business, business) || other.business == business)&&(identical(other.itemCount, itemCount) || other.itemCount == itemCount)&&(identical(other.value, value) || other.value == value)&&(identical(other.status, status) || other.status == status)&&(identical(other.orderedMetres, orderedMetres) || other.orderedMetres == orderedMetres)&&(identical(other.packedMetres, packedMetres) || other.packedMetres == packedMetres));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,ref,placedAt,orderedAt,business,itemCount,value,status,orderedMetres,packedMetres);
}

@override
String toString() {
    return 'MyOrder(id: $id, ref: $ref, placedAt: $placedAt, orderedAt: $orderedAt, business: $business, itemCount: $itemCount, value: $value, status: $status, orderedMetres: $orderedMetres, packedMetres: $packedMetres)';
}


}

/// @nodoc
abstract mixin class _$MyOrderCopyWith<$Res> implements $MyOrderCopyWith<$Res> {
  factory _$MyOrderCopyWith(_MyOrder value, $Res Function(_MyOrder) _then) = __$MyOrderCopyWithImpl;
@override @useResult
$Res call({
 String id, String ref, DateTime placedAt, DateTime? orderedAt, String business, int itemCount, num value, OrderStatus status, num orderedMetres, num packedMetres
});




}
/// @nodoc
class __$MyOrderCopyWithImpl<$Res>
    implements _$MyOrderCopyWith<$Res> {
  __$MyOrderCopyWithImpl(this._self, this._then);

  final _MyOrder _self;
  final $Res Function(_MyOrder) _then;

/// Create a copy of MyOrder
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? ref = null,Object? placedAt = null,Object? orderedAt = freezed,Object? business = null,Object? itemCount = null,Object? value = null,Object? status = null,Object? orderedMetres = null,Object? packedMetres = null,}) {
  return _then(_MyOrder(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,placedAt: null == placedAt ? _self.placedAt : placedAt // ignore: cast_nullable_to_non_nullable
as DateTime,orderedAt: freezed == orderedAt ? _self.orderedAt : orderedAt // ignore: cast_nullable_to_non_nullable
as DateTime?,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,itemCount: null == itemCount ? _self.itemCount : itemCount // ignore: cast_nullable_to_non_nullable
as int,value: null == value ? _self.value : value // ignore: cast_nullable_to_non_nullable
as num,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as OrderStatus,orderedMetres: null == orderedMetres ? _self.orderedMetres : orderedMetres // ignore: cast_nullable_to_non_nullable
as num,packedMetres: null == packedMetres ? _self.packedMetres : packedMetres // ignore: cast_nullable_to_non_nullable
as num,
  ));
}


}

// dart format on

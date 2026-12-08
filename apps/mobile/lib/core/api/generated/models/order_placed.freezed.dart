// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'order_placed.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$OrderPlaced {

 String get id; String get ref; String get requestNo; String get business; num get total; List<PlacedOrderRef> get also;
/// Create a copy of OrderPlaced
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$OrderPlacedCopyWith<OrderPlaced> get copyWith => _$OrderPlacedCopyWithImpl<OrderPlaced>(this as OrderPlaced, _$identity);

  /// Serializes this OrderPlaced to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as OrderPlaced;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is OrderPlaced&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.ref, _this.ref) || other.ref == _this.ref)&&(identical(other.requestNo, _this.requestNo) || other.requestNo == _this.requestNo)&&(identical(other.business, _this.business) || other.business == _this.business)&&(identical(other.total, _this.total) || other.total == _this.total)&&const DeepCollectionEquality().equals(other.also, _this.also));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as OrderPlaced;
  return Object.hash(runtimeType,_this.id,_this.ref,_this.requestNo,_this.business,_this.total,const DeepCollectionEquality().hash(_this.also));
}

@override
String toString() {
  final _this = this as OrderPlaced;
  return 'OrderPlaced(id: ${_this.id}, ref: ${_this.ref}, requestNo: ${_this.requestNo}, business: ${_this.business}, total: ${_this.total}, also: ${_this.also})';
}


}

/// @nodoc
abstract mixin class $OrderPlacedCopyWith<$Res>  {
  factory $OrderPlacedCopyWith(OrderPlaced value, $Res Function(OrderPlaced) _then) = _$OrderPlacedCopyWithImpl;
@useResult
$Res call({
 String id, String ref, String requestNo, String business, num total, List<PlacedOrderRef> also
});




}
/// @nodoc
class _$OrderPlacedCopyWithImpl<$Res>
    implements $OrderPlacedCopyWith<$Res> {
  _$OrderPlacedCopyWithImpl(this._self, this._then);

  final OrderPlaced _self;
  final $Res Function(OrderPlaced) _then;

/// Create a copy of OrderPlaced
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? ref = null,Object? requestNo = null,Object? business = null,Object? total = null,Object? also = null,}) {
  return _then(OrderPlaced(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,requestNo: null == requestNo ? _self.requestNo : requestNo // ignore: cast_nullable_to_non_nullable
as String,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as num,also: null == also ? _self.also : also // ignore: cast_nullable_to_non_nullable
as List<PlacedOrderRef>,
  ));
}

}


/// Adds pattern-matching-related methods to [OrderPlaced].
extension OrderPlacedPatterns on OrderPlaced {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _OrderPlaced value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _OrderPlaced() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _OrderPlaced value)  $default,){
final _that = this;
switch (_that) {
case _OrderPlaced():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _OrderPlaced value)?  $default,){
final _that = this;
switch (_that) {
case _OrderPlaced() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String ref,  String requestNo,  String business,  num total,  List<PlacedOrderRef> also)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _OrderPlaced() when $default != null:
return $default(_that.id,_that.ref,_that.requestNo,_that.business,_that.total,_that.also);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String ref,  String requestNo,  String business,  num total,  List<PlacedOrderRef> also)  $default,) {final _that = this;
switch (_that) {
case _OrderPlaced():
return $default(_that.id,_that.ref,_that.requestNo,_that.business,_that.total,_that.also);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String ref,  String requestNo,  String business,  num total,  List<PlacedOrderRef> also)?  $default,) {final _that = this;
switch (_that) {
case _OrderPlaced() when $default != null:
return $default(_that.id,_that.ref,_that.requestNo,_that.business,_that.total,_that.also);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _OrderPlaced implements OrderPlaced {
  const _OrderPlaced({required this.id, required this.ref, required this.requestNo, required this.business, required this.total, required  List<PlacedOrderRef> also}): _also = also;
  factory _OrderPlaced.fromJson(Map<String, dynamic> json) => _$OrderPlacedFromJson(json);

@override final  String id;
@override final  String ref;
@override final  String requestNo;
@override final  String business;
@override final  num total;
 final  List<PlacedOrderRef> _also;
@override List<PlacedOrderRef> get also {
  if (_also is EqualUnmodifiableListView) return _also;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_also);
}


/// Create a copy of OrderPlaced
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$OrderPlacedCopyWith<_OrderPlaced> get copyWith => __$OrderPlacedCopyWithImpl<_OrderPlaced>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$OrderPlacedToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _OrderPlaced&&(identical(other.id, id) || other.id == id)&&(identical(other.ref, ref) || other.ref == ref)&&(identical(other.requestNo, requestNo) || other.requestNo == requestNo)&&(identical(other.business, business) || other.business == business)&&(identical(other.total, total) || other.total == total)&&const DeepCollectionEquality().equals(other.also, _also));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,ref,requestNo,business,total,const DeepCollectionEquality().hash(_also));
}

@override
String toString() {
    return 'OrderPlaced(id: $id, ref: $ref, requestNo: $requestNo, business: $business, total: $total, also: $also)';
}


}

/// @nodoc
abstract mixin class _$OrderPlacedCopyWith<$Res> implements $OrderPlacedCopyWith<$Res> {
  factory _$OrderPlacedCopyWith(_OrderPlaced value, $Res Function(_OrderPlaced) _then) = __$OrderPlacedCopyWithImpl;
@override @useResult
$Res call({
 String id, String ref, String requestNo, String business, num total, List<PlacedOrderRef> also
});




}
/// @nodoc
class __$OrderPlacedCopyWithImpl<$Res>
    implements _$OrderPlacedCopyWith<$Res> {
  __$OrderPlacedCopyWithImpl(this._self, this._then);

  final _OrderPlaced _self;
  final $Res Function(_OrderPlaced) _then;

/// Create a copy of OrderPlaced
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? ref = null,Object? requestNo = null,Object? business = null,Object? total = null,Object? also = null,}) {
  return _then(_OrderPlaced(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,requestNo: null == requestNo ? _self.requestNo : requestNo // ignore: cast_nullable_to_non_nullable
as String,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as num,also: null == also ? _self._also : also // ignore: cast_nullable_to_non_nullable
as List<PlacedOrderRef>,
  ));
}


}

// dart format on

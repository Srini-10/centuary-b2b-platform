// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'placed_order_ref.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$PlacedOrderRef {

 String get id; String get ref; String get requestNo; num get total;
/// Create a copy of PlacedOrderRef
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$PlacedOrderRefCopyWith<PlacedOrderRef> get copyWith => _$PlacedOrderRefCopyWithImpl<PlacedOrderRef>(this as PlacedOrderRef, _$identity);

  /// Serializes this PlacedOrderRef to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as PlacedOrderRef;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is PlacedOrderRef&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.ref, _this.ref) || other.ref == _this.ref)&&(identical(other.requestNo, _this.requestNo) || other.requestNo == _this.requestNo)&&(identical(other.total, _this.total) || other.total == _this.total));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as PlacedOrderRef;
  return Object.hash(runtimeType,_this.id,_this.ref,_this.requestNo,_this.total);
}

@override
String toString() {
  final _this = this as PlacedOrderRef;
  return 'PlacedOrderRef(id: ${_this.id}, ref: ${_this.ref}, requestNo: ${_this.requestNo}, total: ${_this.total})';
}


}

/// @nodoc
abstract mixin class $PlacedOrderRefCopyWith<$Res>  {
  factory $PlacedOrderRefCopyWith(PlacedOrderRef value, $Res Function(PlacedOrderRef) _then) = _$PlacedOrderRefCopyWithImpl;
@useResult
$Res call({
 String id, String ref, String requestNo, num total
});




}
/// @nodoc
class _$PlacedOrderRefCopyWithImpl<$Res>
    implements $PlacedOrderRefCopyWith<$Res> {
  _$PlacedOrderRefCopyWithImpl(this._self, this._then);

  final PlacedOrderRef _self;
  final $Res Function(PlacedOrderRef) _then;

/// Create a copy of PlacedOrderRef
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? ref = null,Object? requestNo = null,Object? total = null,}) {
  return _then(PlacedOrderRef(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,requestNo: null == requestNo ? _self.requestNo : requestNo // ignore: cast_nullable_to_non_nullable
as String,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as num,
  ));
}

}


/// Adds pattern-matching-related methods to [PlacedOrderRef].
extension PlacedOrderRefPatterns on PlacedOrderRef {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _PlacedOrderRef value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _PlacedOrderRef() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _PlacedOrderRef value)  $default,){
final _that = this;
switch (_that) {
case _PlacedOrderRef():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _PlacedOrderRef value)?  $default,){
final _that = this;
switch (_that) {
case _PlacedOrderRef() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String ref,  String requestNo,  num total)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _PlacedOrderRef() when $default != null:
return $default(_that.id,_that.ref,_that.requestNo,_that.total);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String ref,  String requestNo,  num total)  $default,) {final _that = this;
switch (_that) {
case _PlacedOrderRef():
return $default(_that.id,_that.ref,_that.requestNo,_that.total);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String ref,  String requestNo,  num total)?  $default,) {final _that = this;
switch (_that) {
case _PlacedOrderRef() when $default != null:
return $default(_that.id,_that.ref,_that.requestNo,_that.total);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _PlacedOrderRef implements PlacedOrderRef {
  const _PlacedOrderRef({required this.id, required this.ref, required this.requestNo, required this.total});
  factory _PlacedOrderRef.fromJson(Map<String, dynamic> json) => _$PlacedOrderRefFromJson(json);

@override final  String id;
@override final  String ref;
@override final  String requestNo;
@override final  num total;

/// Create a copy of PlacedOrderRef
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$PlacedOrderRefCopyWith<_PlacedOrderRef> get copyWith => __$PlacedOrderRefCopyWithImpl<_PlacedOrderRef>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$PlacedOrderRefToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _PlacedOrderRef&&(identical(other.id, id) || other.id == id)&&(identical(other.ref, ref) || other.ref == ref)&&(identical(other.requestNo, requestNo) || other.requestNo == requestNo)&&(identical(other.total, total) || other.total == total));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,ref,requestNo,total);
}

@override
String toString() {
    return 'PlacedOrderRef(id: $id, ref: $ref, requestNo: $requestNo, total: $total)';
}


}

/// @nodoc
abstract mixin class _$PlacedOrderRefCopyWith<$Res> implements $PlacedOrderRefCopyWith<$Res> {
  factory _$PlacedOrderRefCopyWith(_PlacedOrderRef value, $Res Function(_PlacedOrderRef) _then) = __$PlacedOrderRefCopyWithImpl;
@override @useResult
$Res call({
 String id, String ref, String requestNo, num total
});




}
/// @nodoc
class __$PlacedOrderRefCopyWithImpl<$Res>
    implements _$PlacedOrderRefCopyWith<$Res> {
  __$PlacedOrderRefCopyWithImpl(this._self, this._then);

  final _PlacedOrderRef _self;
  final $Res Function(_PlacedOrderRef) _then;

/// Create a copy of PlacedOrderRef
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? ref = null,Object? requestNo = null,Object? total = null,}) {
  return _then(_PlacedOrderRef(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,requestNo: null == requestNo ? _self.requestNo : requestNo // ignore: cast_nullable_to_non_nullable
as String,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as num,
  ));
}


}

// dart format on

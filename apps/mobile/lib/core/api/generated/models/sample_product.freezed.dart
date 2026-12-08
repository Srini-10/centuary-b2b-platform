// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'sample_product.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$SampleProduct {

 String get id; String get name; num? get price; String? get unit; String? get shortNo;
/// Create a copy of SampleProduct
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$SampleProductCopyWith<SampleProduct> get copyWith => _$SampleProductCopyWithImpl<SampleProduct>(this as SampleProduct, _$identity);

  /// Serializes this SampleProduct to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as SampleProduct;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is SampleProduct&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.name, _this.name) || other.name == _this.name)&&(identical(other.price, _this.price) || other.price == _this.price)&&(identical(other.unit, _this.unit) || other.unit == _this.unit)&&(identical(other.shortNo, _this.shortNo) || other.shortNo == _this.shortNo));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as SampleProduct;
  return Object.hash(runtimeType,_this.id,_this.name,_this.price,_this.unit,_this.shortNo);
}

@override
String toString() {
  final _this = this as SampleProduct;
  return 'SampleProduct(id: ${_this.id}, name: ${_this.name}, price: ${_this.price}, unit: ${_this.unit}, shortNo: ${_this.shortNo})';
}


}

/// @nodoc
abstract mixin class $SampleProductCopyWith<$Res>  {
  factory $SampleProductCopyWith(SampleProduct value, $Res Function(SampleProduct) _then) = _$SampleProductCopyWithImpl;
@useResult
$Res call({
 String id, String name, num? price, String? unit, String? shortNo
});




}
/// @nodoc
class _$SampleProductCopyWithImpl<$Res>
    implements $SampleProductCopyWith<$Res> {
  _$SampleProductCopyWithImpl(this._self, this._then);

  final SampleProduct _self;
  final $Res Function(SampleProduct) _then;

/// Create a copy of SampleProduct
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? name = null,Object? price = freezed,Object? unit = freezed,Object? shortNo = freezed,}) {
  return _then(SampleProduct(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,price: freezed == price ? _self.price : price // ignore: cast_nullable_to_non_nullable
as num?,unit: freezed == unit ? _self.unit : unit // ignore: cast_nullable_to_non_nullable
as String?,shortNo: freezed == shortNo ? _self.shortNo : shortNo // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}

}


/// Adds pattern-matching-related methods to [SampleProduct].
extension SampleProductPatterns on SampleProduct {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _SampleProduct value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _SampleProduct() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _SampleProduct value)  $default,){
final _that = this;
switch (_that) {
case _SampleProduct():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _SampleProduct value)?  $default,){
final _that = this;
switch (_that) {
case _SampleProduct() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String name,  num? price,  String? unit,  String? shortNo)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _SampleProduct() when $default != null:
return $default(_that.id,_that.name,_that.price,_that.unit,_that.shortNo);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String name,  num? price,  String? unit,  String? shortNo)  $default,) {final _that = this;
switch (_that) {
case _SampleProduct():
return $default(_that.id,_that.name,_that.price,_that.unit,_that.shortNo);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String name,  num? price,  String? unit,  String? shortNo)?  $default,) {final _that = this;
switch (_that) {
case _SampleProduct() when $default != null:
return $default(_that.id,_that.name,_that.price,_that.unit,_that.shortNo);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _SampleProduct implements SampleProduct {
  const _SampleProduct({required this.id, required this.name, this.price, this.unit, this.shortNo});
  factory _SampleProduct.fromJson(Map<String, dynamic> json) => _$SampleProductFromJson(json);

@override final  String id;
@override final  String name;
@override final  num? price;
@override final  String? unit;
@override final  String? shortNo;

/// Create a copy of SampleProduct
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$SampleProductCopyWith<_SampleProduct> get copyWith => __$SampleProductCopyWithImpl<_SampleProduct>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$SampleProductToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _SampleProduct&&(identical(other.id, id) || other.id == id)&&(identical(other.name, name) || other.name == name)&&(identical(other.price, price) || other.price == price)&&(identical(other.unit, unit) || other.unit == unit)&&(identical(other.shortNo, shortNo) || other.shortNo == shortNo));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,name,price,unit,shortNo);
}

@override
String toString() {
    return 'SampleProduct(id: $id, name: $name, price: $price, unit: $unit, shortNo: $shortNo)';
}


}

/// @nodoc
abstract mixin class _$SampleProductCopyWith<$Res> implements $SampleProductCopyWith<$Res> {
  factory _$SampleProductCopyWith(_SampleProduct value, $Res Function(_SampleProduct) _then) = __$SampleProductCopyWithImpl;
@override @useResult
$Res call({
 String id, String name, num? price, String? unit, String? shortNo
});




}
/// @nodoc
class __$SampleProductCopyWithImpl<$Res>
    implements _$SampleProductCopyWith<$Res> {
  __$SampleProductCopyWithImpl(this._self, this._then);

  final _SampleProduct _self;
  final $Res Function(_SampleProduct) _then;

/// Create a copy of SampleProduct
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? name = null,Object? price = freezed,Object? unit = freezed,Object? shortNo = freezed,}) {
  return _then(_SampleProduct(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,price: freezed == price ? _self.price : price // ignore: cast_nullable_to_non_nullable
as num?,unit: freezed == unit ? _self.unit : unit // ignore: cast_nullable_to_non_nullable
as String?,shortNo: freezed == shortNo ? _self.shortNo : shortNo // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}


}

// dart format on

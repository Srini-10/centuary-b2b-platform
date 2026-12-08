// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'sent_pricelist_product.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$SentPricelistProduct {

 String get shortNo; String get name; num get price; String get unit; num? get gstRate; num? get wth;
/// Create a copy of SentPricelistProduct
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$SentPricelistProductCopyWith<SentPricelistProduct> get copyWith => _$SentPricelistProductCopyWithImpl<SentPricelistProduct>(this as SentPricelistProduct, _$identity);

  /// Serializes this SentPricelistProduct to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as SentPricelistProduct;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is SentPricelistProduct&&(identical(other.shortNo, _this.shortNo) || other.shortNo == _this.shortNo)&&(identical(other.name, _this.name) || other.name == _this.name)&&(identical(other.price, _this.price) || other.price == _this.price)&&(identical(other.unit, _this.unit) || other.unit == _this.unit)&&(identical(other.gstRate, _this.gstRate) || other.gstRate == _this.gstRate)&&(identical(other.wth, _this.wth) || other.wth == _this.wth));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as SentPricelistProduct;
  return Object.hash(runtimeType,_this.shortNo,_this.name,_this.price,_this.unit,_this.gstRate,_this.wth);
}

@override
String toString() {
  final _this = this as SentPricelistProduct;
  return 'SentPricelistProduct(shortNo: ${_this.shortNo}, name: ${_this.name}, price: ${_this.price}, unit: ${_this.unit}, gstRate: ${_this.gstRate}, wth: ${_this.wth})';
}


}

/// @nodoc
abstract mixin class $SentPricelistProductCopyWith<$Res>  {
  factory $SentPricelistProductCopyWith(SentPricelistProduct value, $Res Function(SentPricelistProduct) _then) = _$SentPricelistProductCopyWithImpl;
@useResult
$Res call({
 String shortNo, String name, num price, String unit, num? gstRate, num? wth
});




}
/// @nodoc
class _$SentPricelistProductCopyWithImpl<$Res>
    implements $SentPricelistProductCopyWith<$Res> {
  _$SentPricelistProductCopyWithImpl(this._self, this._then);

  final SentPricelistProduct _self;
  final $Res Function(SentPricelistProduct) _then;

/// Create a copy of SentPricelistProduct
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? shortNo = null,Object? name = null,Object? price = null,Object? unit = null,Object? gstRate = freezed,Object? wth = freezed,}) {
  return _then(SentPricelistProduct(
shortNo: null == shortNo ? _self.shortNo : shortNo // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,price: null == price ? _self.price : price // ignore: cast_nullable_to_non_nullable
as num,unit: null == unit ? _self.unit : unit // ignore: cast_nullable_to_non_nullable
as String,gstRate: freezed == gstRate ? _self.gstRate : gstRate // ignore: cast_nullable_to_non_nullable
as num?,wth: freezed == wth ? _self.wth : wth // ignore: cast_nullable_to_non_nullable
as num?,
  ));
}

}


/// Adds pattern-matching-related methods to [SentPricelistProduct].
extension SentPricelistProductPatterns on SentPricelistProduct {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _SentPricelistProduct value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _SentPricelistProduct() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _SentPricelistProduct value)  $default,){
final _that = this;
switch (_that) {
case _SentPricelistProduct():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _SentPricelistProduct value)?  $default,){
final _that = this;
switch (_that) {
case _SentPricelistProduct() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String shortNo,  String name,  num price,  String unit,  num? gstRate,  num? wth)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _SentPricelistProduct() when $default != null:
return $default(_that.shortNo,_that.name,_that.price,_that.unit,_that.gstRate,_that.wth);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String shortNo,  String name,  num price,  String unit,  num? gstRate,  num? wth)  $default,) {final _that = this;
switch (_that) {
case _SentPricelistProduct():
return $default(_that.shortNo,_that.name,_that.price,_that.unit,_that.gstRate,_that.wth);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String shortNo,  String name,  num price,  String unit,  num? gstRate,  num? wth)?  $default,) {final _that = this;
switch (_that) {
case _SentPricelistProduct() when $default != null:
return $default(_that.shortNo,_that.name,_that.price,_that.unit,_that.gstRate,_that.wth);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _SentPricelistProduct implements SentPricelistProduct {
  const _SentPricelistProduct({required this.shortNo, required this.name, required this.price, required this.unit, this.gstRate, this.wth});
  factory _SentPricelistProduct.fromJson(Map<String, dynamic> json) => _$SentPricelistProductFromJson(json);

@override final  String shortNo;
@override final  String name;
@override final  num price;
@override final  String unit;
@override final  num? gstRate;
@override final  num? wth;

/// Create a copy of SentPricelistProduct
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$SentPricelistProductCopyWith<_SentPricelistProduct> get copyWith => __$SentPricelistProductCopyWithImpl<_SentPricelistProduct>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$SentPricelistProductToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _SentPricelistProduct&&(identical(other.shortNo, shortNo) || other.shortNo == shortNo)&&(identical(other.name, name) || other.name == name)&&(identical(other.price, price) || other.price == price)&&(identical(other.unit, unit) || other.unit == unit)&&(identical(other.gstRate, gstRate) || other.gstRate == gstRate)&&(identical(other.wth, wth) || other.wth == wth));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,shortNo,name,price,unit,gstRate,wth);
}

@override
String toString() {
    return 'SentPricelistProduct(shortNo: $shortNo, name: $name, price: $price, unit: $unit, gstRate: $gstRate, wth: $wth)';
}


}

/// @nodoc
abstract mixin class _$SentPricelistProductCopyWith<$Res> implements $SentPricelistProductCopyWith<$Res> {
  factory _$SentPricelistProductCopyWith(_SentPricelistProduct value, $Res Function(_SentPricelistProduct) _then) = __$SentPricelistProductCopyWithImpl;
@override @useResult
$Res call({
 String shortNo, String name, num price, String unit, num? gstRate, num? wth
});




}
/// @nodoc
class __$SentPricelistProductCopyWithImpl<$Res>
    implements _$SentPricelistProductCopyWith<$Res> {
  __$SentPricelistProductCopyWithImpl(this._self, this._then);

  final _SentPricelistProduct _self;
  final $Res Function(_SentPricelistProduct) _then;

/// Create a copy of SentPricelistProduct
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? shortNo = null,Object? name = null,Object? price = null,Object? unit = null,Object? gstRate = freezed,Object? wth = freezed,}) {
  return _then(_SentPricelistProduct(
shortNo: null == shortNo ? _self.shortNo : shortNo // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,price: null == price ? _self.price : price // ignore: cast_nullable_to_non_nullable
as num,unit: null == unit ? _self.unit : unit // ignore: cast_nullable_to_non_nullable
as String,gstRate: freezed == gstRate ? _self.gstRate : gstRate // ignore: cast_nullable_to_non_nullable
as num?,wth: freezed == wth ? _self.wth : wth // ignore: cast_nullable_to_non_nullable
as num?,
  ));
}


}

// dart format on

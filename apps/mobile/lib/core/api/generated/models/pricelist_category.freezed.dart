// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'pricelist_category.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$PricelistCategory {

 String get id; String get name; num? get productCount; String? get priceRange;
/// Create a copy of PricelistCategory
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$PricelistCategoryCopyWith<PricelistCategory> get copyWith => _$PricelistCategoryCopyWithImpl<PricelistCategory>(this as PricelistCategory, _$identity);

  /// Serializes this PricelistCategory to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as PricelistCategory;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is PricelistCategory&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.name, _this.name) || other.name == _this.name)&&(identical(other.productCount, _this.productCount) || other.productCount == _this.productCount)&&(identical(other.priceRange, _this.priceRange) || other.priceRange == _this.priceRange));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as PricelistCategory;
  return Object.hash(runtimeType,_this.id,_this.name,_this.productCount,_this.priceRange);
}

@override
String toString() {
  final _this = this as PricelistCategory;
  return 'PricelistCategory(id: ${_this.id}, name: ${_this.name}, productCount: ${_this.productCount}, priceRange: ${_this.priceRange})';
}


}

/// @nodoc
abstract mixin class $PricelistCategoryCopyWith<$Res>  {
  factory $PricelistCategoryCopyWith(PricelistCategory value, $Res Function(PricelistCategory) _then) = _$PricelistCategoryCopyWithImpl;
@useResult
$Res call({
 String id, String name, num? productCount, String? priceRange
});




}
/// @nodoc
class _$PricelistCategoryCopyWithImpl<$Res>
    implements $PricelistCategoryCopyWith<$Res> {
  _$PricelistCategoryCopyWithImpl(this._self, this._then);

  final PricelistCategory _self;
  final $Res Function(PricelistCategory) _then;

/// Create a copy of PricelistCategory
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? name = null,Object? productCount = freezed,Object? priceRange = freezed,}) {
  return _then(PricelistCategory(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,productCount: freezed == productCount ? _self.productCount : productCount // ignore: cast_nullable_to_non_nullable
as num?,priceRange: freezed == priceRange ? _self.priceRange : priceRange // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}

}


/// Adds pattern-matching-related methods to [PricelistCategory].
extension PricelistCategoryPatterns on PricelistCategory {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _PricelistCategory value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _PricelistCategory() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _PricelistCategory value)  $default,){
final _that = this;
switch (_that) {
case _PricelistCategory():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _PricelistCategory value)?  $default,){
final _that = this;
switch (_that) {
case _PricelistCategory() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String name,  num? productCount,  String? priceRange)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _PricelistCategory() when $default != null:
return $default(_that.id,_that.name,_that.productCount,_that.priceRange);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String name,  num? productCount,  String? priceRange)  $default,) {final _that = this;
switch (_that) {
case _PricelistCategory():
return $default(_that.id,_that.name,_that.productCount,_that.priceRange);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String name,  num? productCount,  String? priceRange)?  $default,) {final _that = this;
switch (_that) {
case _PricelistCategory() when $default != null:
return $default(_that.id,_that.name,_that.productCount,_that.priceRange);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _PricelistCategory implements PricelistCategory {
  const _PricelistCategory({required this.id, required this.name, this.productCount, this.priceRange});
  factory _PricelistCategory.fromJson(Map<String, dynamic> json) => _$PricelistCategoryFromJson(json);

@override final  String id;
@override final  String name;
@override final  num? productCount;
@override final  String? priceRange;

/// Create a copy of PricelistCategory
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$PricelistCategoryCopyWith<_PricelistCategory> get copyWith => __$PricelistCategoryCopyWithImpl<_PricelistCategory>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$PricelistCategoryToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _PricelistCategory&&(identical(other.id, id) || other.id == id)&&(identical(other.name, name) || other.name == name)&&(identical(other.productCount, productCount) || other.productCount == productCount)&&(identical(other.priceRange, priceRange) || other.priceRange == priceRange));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,name,productCount,priceRange);
}

@override
String toString() {
    return 'PricelistCategory(id: $id, name: $name, productCount: $productCount, priceRange: $priceRange)';
}


}

/// @nodoc
abstract mixin class _$PricelistCategoryCopyWith<$Res> implements $PricelistCategoryCopyWith<$Res> {
  factory _$PricelistCategoryCopyWith(_PricelistCategory value, $Res Function(_PricelistCategory) _then) = __$PricelistCategoryCopyWithImpl;
@override @useResult
$Res call({
 String id, String name, num? productCount, String? priceRange
});




}
/// @nodoc
class __$PricelistCategoryCopyWithImpl<$Res>
    implements _$PricelistCategoryCopyWith<$Res> {
  __$PricelistCategoryCopyWithImpl(this._self, this._then);

  final _PricelistCategory _self;
  final $Res Function(_PricelistCategory) _then;

/// Create a copy of PricelistCategory
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? name = null,Object? productCount = freezed,Object? priceRange = freezed,}) {
  return _then(_PricelistCategory(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,productCount: freezed == productCount ? _self.productCount : productCount // ignore: cast_nullable_to_non_nullable
as num?,priceRange: freezed == priceRange ? _self.priceRange : priceRange // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}


}

// dart format on

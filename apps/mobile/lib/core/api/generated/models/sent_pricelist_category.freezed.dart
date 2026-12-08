// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'sent_pricelist_category.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$SentPricelistCategory {

 String get name; List<SentPricelistProduct> get products;
/// Create a copy of SentPricelistCategory
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$SentPricelistCategoryCopyWith<SentPricelistCategory> get copyWith => _$SentPricelistCategoryCopyWithImpl<SentPricelistCategory>(this as SentPricelistCategory, _$identity);

  /// Serializes this SentPricelistCategory to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as SentPricelistCategory;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is SentPricelistCategory&&(identical(other.name, _this.name) || other.name == _this.name)&&const DeepCollectionEquality().equals(other.products, _this.products));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as SentPricelistCategory;
  return Object.hash(runtimeType,_this.name,const DeepCollectionEquality().hash(_this.products));
}

@override
String toString() {
  final _this = this as SentPricelistCategory;
  return 'SentPricelistCategory(name: ${_this.name}, products: ${_this.products})';
}


}

/// @nodoc
abstract mixin class $SentPricelistCategoryCopyWith<$Res>  {
  factory $SentPricelistCategoryCopyWith(SentPricelistCategory value, $Res Function(SentPricelistCategory) _then) = _$SentPricelistCategoryCopyWithImpl;
@useResult
$Res call({
 String name, List<SentPricelistProduct> products
});




}
/// @nodoc
class _$SentPricelistCategoryCopyWithImpl<$Res>
    implements $SentPricelistCategoryCopyWith<$Res> {
  _$SentPricelistCategoryCopyWithImpl(this._self, this._then);

  final SentPricelistCategory _self;
  final $Res Function(SentPricelistCategory) _then;

/// Create a copy of SentPricelistCategory
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? name = null,Object? products = null,}) {
  return _then(SentPricelistCategory(
name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,products: null == products ? _self.products : products // ignore: cast_nullable_to_non_nullable
as List<SentPricelistProduct>,
  ));
}

}


/// Adds pattern-matching-related methods to [SentPricelistCategory].
extension SentPricelistCategoryPatterns on SentPricelistCategory {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _SentPricelistCategory value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _SentPricelistCategory() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _SentPricelistCategory value)  $default,){
final _that = this;
switch (_that) {
case _SentPricelistCategory():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _SentPricelistCategory value)?  $default,){
final _that = this;
switch (_that) {
case _SentPricelistCategory() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String name,  List<SentPricelistProduct> products)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _SentPricelistCategory() when $default != null:
return $default(_that.name,_that.products);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String name,  List<SentPricelistProduct> products)  $default,) {final _that = this;
switch (_that) {
case _SentPricelistCategory():
return $default(_that.name,_that.products);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String name,  List<SentPricelistProduct> products)?  $default,) {final _that = this;
switch (_that) {
case _SentPricelistCategory() when $default != null:
return $default(_that.name,_that.products);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _SentPricelistCategory implements SentPricelistCategory {
  const _SentPricelistCategory({required this.name, required  List<SentPricelistProduct> products}): _products = products;
  factory _SentPricelistCategory.fromJson(Map<String, dynamic> json) => _$SentPricelistCategoryFromJson(json);

@override final  String name;
 final  List<SentPricelistProduct> _products;
@override List<SentPricelistProduct> get products {
  if (_products is EqualUnmodifiableListView) return _products;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_products);
}


/// Create a copy of SentPricelistCategory
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$SentPricelistCategoryCopyWith<_SentPricelistCategory> get copyWith => __$SentPricelistCategoryCopyWithImpl<_SentPricelistCategory>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$SentPricelistCategoryToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _SentPricelistCategory&&(identical(other.name, name) || other.name == name)&&const DeepCollectionEquality().equals(other.products, _products));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,name,const DeepCollectionEquality().hash(_products));
}

@override
String toString() {
    return 'SentPricelistCategory(name: $name, products: $products)';
}


}

/// @nodoc
abstract mixin class _$SentPricelistCategoryCopyWith<$Res> implements $SentPricelistCategoryCopyWith<$Res> {
  factory _$SentPricelistCategoryCopyWith(_SentPricelistCategory value, $Res Function(_SentPricelistCategory) _then) = __$SentPricelistCategoryCopyWithImpl;
@override @useResult
$Res call({
 String name, List<SentPricelistProduct> products
});




}
/// @nodoc
class __$SentPricelistCategoryCopyWithImpl<$Res>
    implements _$SentPricelistCategoryCopyWith<$Res> {
  __$SentPricelistCategoryCopyWithImpl(this._self, this._then);

  final _SentPricelistCategory _self;
  final $Res Function(_SentPricelistCategory) _then;

/// Create a copy of SentPricelistCategory
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? name = null,Object? products = null,}) {
  return _then(_SentPricelistCategory(
name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,products: null == products ? _self._products : products // ignore: cast_nullable_to_non_nullable
as List<SentPricelistProduct>,
  ));
}


}

// dart format on

// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'catalog_product.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$CatalogProduct {

 String get id; String get shortNo; String get name; String? get categoryId; num get wth; Unit get unit; num get price; num get gstRate; bool get batchEnabled; String get batch; List<String> get colors; List<String> get sizes; List<int> get gsm; String get description; String? get imageUrl; num? get stockQty;
/// Create a copy of CatalogProduct
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$CatalogProductCopyWith<CatalogProduct> get copyWith => _$CatalogProductCopyWithImpl<CatalogProduct>(this as CatalogProduct, _$identity);

  /// Serializes this CatalogProduct to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as CatalogProduct;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is CatalogProduct&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.shortNo, _this.shortNo) || other.shortNo == _this.shortNo)&&(identical(other.name, _this.name) || other.name == _this.name)&&(identical(other.categoryId, _this.categoryId) || other.categoryId == _this.categoryId)&&(identical(other.wth, _this.wth) || other.wth == _this.wth)&&(identical(other.unit, _this.unit) || other.unit == _this.unit)&&(identical(other.price, _this.price) || other.price == _this.price)&&(identical(other.gstRate, _this.gstRate) || other.gstRate == _this.gstRate)&&(identical(other.batchEnabled, _this.batchEnabled) || other.batchEnabled == _this.batchEnabled)&&(identical(other.batch, _this.batch) || other.batch == _this.batch)&&const DeepCollectionEquality().equals(other.colors, _this.colors)&&const DeepCollectionEquality().equals(other.sizes, _this.sizes)&&const DeepCollectionEquality().equals(other.gsm, _this.gsm)&&(identical(other.description, _this.description) || other.description == _this.description)&&(identical(other.imageUrl, _this.imageUrl) || other.imageUrl == _this.imageUrl)&&(identical(other.stockQty, _this.stockQty) || other.stockQty == _this.stockQty));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as CatalogProduct;
  return Object.hash(runtimeType,_this.id,_this.shortNo,_this.name,_this.categoryId,_this.wth,_this.unit,_this.price,_this.gstRate,_this.batchEnabled,_this.batch,const DeepCollectionEquality().hash(_this.colors),const DeepCollectionEquality().hash(_this.sizes),const DeepCollectionEquality().hash(_this.gsm),_this.description,_this.imageUrl,_this.stockQty);
}

@override
String toString() {
  final _this = this as CatalogProduct;
  return 'CatalogProduct(id: ${_this.id}, shortNo: ${_this.shortNo}, name: ${_this.name}, categoryId: ${_this.categoryId}, wth: ${_this.wth}, unit: ${_this.unit}, price: ${_this.price}, gstRate: ${_this.gstRate}, batchEnabled: ${_this.batchEnabled}, batch: ${_this.batch}, colors: ${_this.colors}, sizes: ${_this.sizes}, gsm: ${_this.gsm}, description: ${_this.description}, imageUrl: ${_this.imageUrl}, stockQty: ${_this.stockQty})';
}


}

/// @nodoc
abstract mixin class $CatalogProductCopyWith<$Res>  {
  factory $CatalogProductCopyWith(CatalogProduct value, $Res Function(CatalogProduct) _then) = _$CatalogProductCopyWithImpl;
@useResult
$Res call({
 String id, String shortNo, String name, String? categoryId, num wth, Unit unit, num price, num gstRate, bool batchEnabled, String batch, List<String> colors, List<String> sizes, List<int> gsm, String description, String? imageUrl, num? stockQty
});




}
/// @nodoc
class _$CatalogProductCopyWithImpl<$Res>
    implements $CatalogProductCopyWith<$Res> {
  _$CatalogProductCopyWithImpl(this._self, this._then);

  final CatalogProduct _self;
  final $Res Function(CatalogProduct) _then;

/// Create a copy of CatalogProduct
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? shortNo = null,Object? name = null,Object? categoryId = freezed,Object? wth = null,Object? unit = null,Object? price = null,Object? gstRate = null,Object? batchEnabled = null,Object? batch = null,Object? colors = null,Object? sizes = null,Object? gsm = null,Object? description = null,Object? imageUrl = freezed,Object? stockQty = freezed,}) {
  return _then(CatalogProduct(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,shortNo: null == shortNo ? _self.shortNo : shortNo // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,categoryId: freezed == categoryId ? _self.categoryId : categoryId // ignore: cast_nullable_to_non_nullable
as String?,wth: null == wth ? _self.wth : wth // ignore: cast_nullable_to_non_nullable
as num,unit: null == unit ? _self.unit : unit // ignore: cast_nullable_to_non_nullable
as Unit,price: null == price ? _self.price : price // ignore: cast_nullable_to_non_nullable
as num,gstRate: null == gstRate ? _self.gstRate : gstRate // ignore: cast_nullable_to_non_nullable
as num,batchEnabled: null == batchEnabled ? _self.batchEnabled : batchEnabled // ignore: cast_nullable_to_non_nullable
as bool,batch: null == batch ? _self.batch : batch // ignore: cast_nullable_to_non_nullable
as String,colors: null == colors ? _self.colors : colors // ignore: cast_nullable_to_non_nullable
as List<String>,sizes: null == sizes ? _self.sizes : sizes // ignore: cast_nullable_to_non_nullable
as List<String>,gsm: null == gsm ? _self.gsm : gsm // ignore: cast_nullable_to_non_nullable
as List<int>,description: null == description ? _self.description : description // ignore: cast_nullable_to_non_nullable
as String,imageUrl: freezed == imageUrl ? _self.imageUrl : imageUrl // ignore: cast_nullable_to_non_nullable
as String?,stockQty: freezed == stockQty ? _self.stockQty : stockQty // ignore: cast_nullable_to_non_nullable
as num?,
  ));
}

}


/// Adds pattern-matching-related methods to [CatalogProduct].
extension CatalogProductPatterns on CatalogProduct {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _CatalogProduct value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _CatalogProduct() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _CatalogProduct value)  $default,){
final _that = this;
switch (_that) {
case _CatalogProduct():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _CatalogProduct value)?  $default,){
final _that = this;
switch (_that) {
case _CatalogProduct() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String shortNo,  String name,  String? categoryId,  num wth,  Unit unit,  num price,  num gstRate,  bool batchEnabled,  String batch,  List<String> colors,  List<String> sizes,  List<int> gsm,  String description,  String? imageUrl,  num? stockQty)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _CatalogProduct() when $default != null:
return $default(_that.id,_that.shortNo,_that.name,_that.categoryId,_that.wth,_that.unit,_that.price,_that.gstRate,_that.batchEnabled,_that.batch,_that.colors,_that.sizes,_that.gsm,_that.description,_that.imageUrl,_that.stockQty);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String shortNo,  String name,  String? categoryId,  num wth,  Unit unit,  num price,  num gstRate,  bool batchEnabled,  String batch,  List<String> colors,  List<String> sizes,  List<int> gsm,  String description,  String? imageUrl,  num? stockQty)  $default,) {final _that = this;
switch (_that) {
case _CatalogProduct():
return $default(_that.id,_that.shortNo,_that.name,_that.categoryId,_that.wth,_that.unit,_that.price,_that.gstRate,_that.batchEnabled,_that.batch,_that.colors,_that.sizes,_that.gsm,_that.description,_that.imageUrl,_that.stockQty);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String shortNo,  String name,  String? categoryId,  num wth,  Unit unit,  num price,  num gstRate,  bool batchEnabled,  String batch,  List<String> colors,  List<String> sizes,  List<int> gsm,  String description,  String? imageUrl,  num? stockQty)?  $default,) {final _that = this;
switch (_that) {
case _CatalogProduct() when $default != null:
return $default(_that.id,_that.shortNo,_that.name,_that.categoryId,_that.wth,_that.unit,_that.price,_that.gstRate,_that.batchEnabled,_that.batch,_that.colors,_that.sizes,_that.gsm,_that.description,_that.imageUrl,_that.stockQty);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _CatalogProduct implements CatalogProduct {
  const _CatalogProduct({required this.id, required this.shortNo, required this.name, required this.categoryId, required this.wth, required this.unit, required this.price, required this.gstRate, required this.batchEnabled, required this.batch, required  List<String> colors, required  List<String> sizes, required  List<int> gsm, required this.description, required this.imageUrl, this.stockQty}): _colors = colors,_sizes = sizes,_gsm = gsm;
  factory _CatalogProduct.fromJson(Map<String, dynamic> json) => _$CatalogProductFromJson(json);

@override final  String id;
@override final  String shortNo;
@override final  String name;
@override final  String? categoryId;
@override final  num wth;
@override final  Unit unit;
@override final  num price;
@override final  num gstRate;
@override final  bool batchEnabled;
@override final  String batch;
 final  List<String> _colors;
@override List<String> get colors {
  if (_colors is EqualUnmodifiableListView) return _colors;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_colors);
}

 final  List<String> _sizes;
@override List<String> get sizes {
  if (_sizes is EqualUnmodifiableListView) return _sizes;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_sizes);
}

 final  List<int> _gsm;
@override List<int> get gsm {
  if (_gsm is EqualUnmodifiableListView) return _gsm;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_gsm);
}

@override final  String description;
@override final  String? imageUrl;
@override final  num? stockQty;

/// Create a copy of CatalogProduct
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$CatalogProductCopyWith<_CatalogProduct> get copyWith => __$CatalogProductCopyWithImpl<_CatalogProduct>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$CatalogProductToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _CatalogProduct&&(identical(other.id, id) || other.id == id)&&(identical(other.shortNo, shortNo) || other.shortNo == shortNo)&&(identical(other.name, name) || other.name == name)&&(identical(other.categoryId, categoryId) || other.categoryId == categoryId)&&(identical(other.wth, wth) || other.wth == wth)&&(identical(other.unit, unit) || other.unit == unit)&&(identical(other.price, price) || other.price == price)&&(identical(other.gstRate, gstRate) || other.gstRate == gstRate)&&(identical(other.batchEnabled, batchEnabled) || other.batchEnabled == batchEnabled)&&(identical(other.batch, batch) || other.batch == batch)&&const DeepCollectionEquality().equals(other.colors, _colors)&&const DeepCollectionEquality().equals(other.sizes, _sizes)&&const DeepCollectionEquality().equals(other.gsm, _gsm)&&(identical(other.description, description) || other.description == description)&&(identical(other.imageUrl, imageUrl) || other.imageUrl == imageUrl)&&(identical(other.stockQty, stockQty) || other.stockQty == stockQty));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,shortNo,name,categoryId,wth,unit,price,gstRate,batchEnabled,batch,const DeepCollectionEquality().hash(_colors),const DeepCollectionEquality().hash(_sizes),const DeepCollectionEquality().hash(_gsm),description,imageUrl,stockQty);
}

@override
String toString() {
    return 'CatalogProduct(id: $id, shortNo: $shortNo, name: $name, categoryId: $categoryId, wth: $wth, unit: $unit, price: $price, gstRate: $gstRate, batchEnabled: $batchEnabled, batch: $batch, colors: $colors, sizes: $sizes, gsm: $gsm, description: $description, imageUrl: $imageUrl, stockQty: $stockQty)';
}


}

/// @nodoc
abstract mixin class _$CatalogProductCopyWith<$Res> implements $CatalogProductCopyWith<$Res> {
  factory _$CatalogProductCopyWith(_CatalogProduct value, $Res Function(_CatalogProduct) _then) = __$CatalogProductCopyWithImpl;
@override @useResult
$Res call({
 String id, String shortNo, String name, String? categoryId, num wth, Unit unit, num price, num gstRate, bool batchEnabled, String batch, List<String> colors, List<String> sizes, List<int> gsm, String description, String? imageUrl, num? stockQty
});




}
/// @nodoc
class __$CatalogProductCopyWithImpl<$Res>
    implements _$CatalogProductCopyWith<$Res> {
  __$CatalogProductCopyWithImpl(this._self, this._then);

  final _CatalogProduct _self;
  final $Res Function(_CatalogProduct) _then;

/// Create a copy of CatalogProduct
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? shortNo = null,Object? name = null,Object? categoryId = freezed,Object? wth = null,Object? unit = null,Object? price = null,Object? gstRate = null,Object? batchEnabled = null,Object? batch = null,Object? colors = null,Object? sizes = null,Object? gsm = null,Object? description = null,Object? imageUrl = freezed,Object? stockQty = freezed,}) {
  return _then(_CatalogProduct(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,shortNo: null == shortNo ? _self.shortNo : shortNo // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,categoryId: freezed == categoryId ? _self.categoryId : categoryId // ignore: cast_nullable_to_non_nullable
as String?,wth: null == wth ? _self.wth : wth // ignore: cast_nullable_to_non_nullable
as num,unit: null == unit ? _self.unit : unit // ignore: cast_nullable_to_non_nullable
as Unit,price: null == price ? _self.price : price // ignore: cast_nullable_to_non_nullable
as num,gstRate: null == gstRate ? _self.gstRate : gstRate // ignore: cast_nullable_to_non_nullable
as num,batchEnabled: null == batchEnabled ? _self.batchEnabled : batchEnabled // ignore: cast_nullable_to_non_nullable
as bool,batch: null == batch ? _self.batch : batch // ignore: cast_nullable_to_non_nullable
as String,colors: null == colors ? _self._colors : colors // ignore: cast_nullable_to_non_nullable
as List<String>,sizes: null == sizes ? _self._sizes : sizes // ignore: cast_nullable_to_non_nullable
as List<String>,gsm: null == gsm ? _self._gsm : gsm // ignore: cast_nullable_to_non_nullable
as List<int>,description: null == description ? _self.description : description // ignore: cast_nullable_to_non_nullable
as String,imageUrl: freezed == imageUrl ? _self.imageUrl : imageUrl // ignore: cast_nullable_to_non_nullable
as String?,stockQty: freezed == stockQty ? _self.stockQty : stockQty // ignore: cast_nullable_to_non_nullable
as num?,
  ));
}


}

// dart format on

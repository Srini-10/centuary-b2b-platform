// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'cart_line.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$CartLine {

 String get id; String get productId; String get name; String get shortNo; Unit get unit; num get price; num get gstRate; String? get imageUrl; String? get color; String? get size; int? get gsm; num get qty; num? get tan; num? get cutPiece; num? get cutLen;
/// Create a copy of CartLine
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$CartLineCopyWith<CartLine> get copyWith => _$CartLineCopyWithImpl<CartLine>(this as CartLine, _$identity);

  /// Serializes this CartLine to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as CartLine;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is CartLine&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.productId, _this.productId) || other.productId == _this.productId)&&(identical(other.name, _this.name) || other.name == _this.name)&&(identical(other.shortNo, _this.shortNo) || other.shortNo == _this.shortNo)&&(identical(other.unit, _this.unit) || other.unit == _this.unit)&&(identical(other.price, _this.price) || other.price == _this.price)&&(identical(other.gstRate, _this.gstRate) || other.gstRate == _this.gstRate)&&(identical(other.imageUrl, _this.imageUrl) || other.imageUrl == _this.imageUrl)&&(identical(other.color, _this.color) || other.color == _this.color)&&(identical(other.size, _this.size) || other.size == _this.size)&&(identical(other.gsm, _this.gsm) || other.gsm == _this.gsm)&&(identical(other.qty, _this.qty) || other.qty == _this.qty)&&(identical(other.tan, _this.tan) || other.tan == _this.tan)&&(identical(other.cutPiece, _this.cutPiece) || other.cutPiece == _this.cutPiece)&&(identical(other.cutLen, _this.cutLen) || other.cutLen == _this.cutLen));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as CartLine;
  return Object.hash(runtimeType,_this.id,_this.productId,_this.name,_this.shortNo,_this.unit,_this.price,_this.gstRate,_this.imageUrl,_this.color,_this.size,_this.gsm,_this.qty,_this.tan,_this.cutPiece,_this.cutLen);
}

@override
String toString() {
  final _this = this as CartLine;
  return 'CartLine(id: ${_this.id}, productId: ${_this.productId}, name: ${_this.name}, shortNo: ${_this.shortNo}, unit: ${_this.unit}, price: ${_this.price}, gstRate: ${_this.gstRate}, imageUrl: ${_this.imageUrl}, color: ${_this.color}, size: ${_this.size}, gsm: ${_this.gsm}, qty: ${_this.qty}, tan: ${_this.tan}, cutPiece: ${_this.cutPiece}, cutLen: ${_this.cutLen})';
}


}

/// @nodoc
abstract mixin class $CartLineCopyWith<$Res>  {
  factory $CartLineCopyWith(CartLine value, $Res Function(CartLine) _then) = _$CartLineCopyWithImpl;
@useResult
$Res call({
 String id, String productId, String name, String shortNo, Unit unit, num price, num gstRate, String? imageUrl, String? color, String? size, int? gsm, num qty, num? tan, num? cutPiece, num? cutLen
});




}
/// @nodoc
class _$CartLineCopyWithImpl<$Res>
    implements $CartLineCopyWith<$Res> {
  _$CartLineCopyWithImpl(this._self, this._then);

  final CartLine _self;
  final $Res Function(CartLine) _then;

/// Create a copy of CartLine
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? productId = null,Object? name = null,Object? shortNo = null,Object? unit = null,Object? price = null,Object? gstRate = null,Object? imageUrl = freezed,Object? color = freezed,Object? size = freezed,Object? gsm = freezed,Object? qty = null,Object? tan = freezed,Object? cutPiece = freezed,Object? cutLen = freezed,}) {
  return _then(CartLine(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,productId: null == productId ? _self.productId : productId // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,shortNo: null == shortNo ? _self.shortNo : shortNo // ignore: cast_nullable_to_non_nullable
as String,unit: null == unit ? _self.unit : unit // ignore: cast_nullable_to_non_nullable
as Unit,price: null == price ? _self.price : price // ignore: cast_nullable_to_non_nullable
as num,gstRate: null == gstRate ? _self.gstRate : gstRate // ignore: cast_nullable_to_non_nullable
as num,imageUrl: freezed == imageUrl ? _self.imageUrl : imageUrl // ignore: cast_nullable_to_non_nullable
as String?,color: freezed == color ? _self.color : color // ignore: cast_nullable_to_non_nullable
as String?,size: freezed == size ? _self.size : size // ignore: cast_nullable_to_non_nullable
as String?,gsm: freezed == gsm ? _self.gsm : gsm // ignore: cast_nullable_to_non_nullable
as int?,qty: null == qty ? _self.qty : qty // ignore: cast_nullable_to_non_nullable
as num,tan: freezed == tan ? _self.tan : tan // ignore: cast_nullable_to_non_nullable
as num?,cutPiece: freezed == cutPiece ? _self.cutPiece : cutPiece // ignore: cast_nullable_to_non_nullable
as num?,cutLen: freezed == cutLen ? _self.cutLen : cutLen // ignore: cast_nullable_to_non_nullable
as num?,
  ));
}

}


/// Adds pattern-matching-related methods to [CartLine].
extension CartLinePatterns on CartLine {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _CartLine value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _CartLine() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _CartLine value)  $default,){
final _that = this;
switch (_that) {
case _CartLine():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _CartLine value)?  $default,){
final _that = this;
switch (_that) {
case _CartLine() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String productId,  String name,  String shortNo,  Unit unit,  num price,  num gstRate,  String? imageUrl,  String? color,  String? size,  int? gsm,  num qty,  num? tan,  num? cutPiece,  num? cutLen)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _CartLine() when $default != null:
return $default(_that.id,_that.productId,_that.name,_that.shortNo,_that.unit,_that.price,_that.gstRate,_that.imageUrl,_that.color,_that.size,_that.gsm,_that.qty,_that.tan,_that.cutPiece,_that.cutLen);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String productId,  String name,  String shortNo,  Unit unit,  num price,  num gstRate,  String? imageUrl,  String? color,  String? size,  int? gsm,  num qty,  num? tan,  num? cutPiece,  num? cutLen)  $default,) {final _that = this;
switch (_that) {
case _CartLine():
return $default(_that.id,_that.productId,_that.name,_that.shortNo,_that.unit,_that.price,_that.gstRate,_that.imageUrl,_that.color,_that.size,_that.gsm,_that.qty,_that.tan,_that.cutPiece,_that.cutLen);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String productId,  String name,  String shortNo,  Unit unit,  num price,  num gstRate,  String? imageUrl,  String? color,  String? size,  int? gsm,  num qty,  num? tan,  num? cutPiece,  num? cutLen)?  $default,) {final _that = this;
switch (_that) {
case _CartLine() when $default != null:
return $default(_that.id,_that.productId,_that.name,_that.shortNo,_that.unit,_that.price,_that.gstRate,_that.imageUrl,_that.color,_that.size,_that.gsm,_that.qty,_that.tan,_that.cutPiece,_that.cutLen);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _CartLine implements CartLine {
  const _CartLine({required this.id, required this.productId, required this.name, required this.shortNo, required this.unit, required this.price, required this.gstRate, required this.imageUrl, required this.color, required this.size, required this.gsm, required this.qty, required this.tan, required this.cutPiece, required this.cutLen});
  factory _CartLine.fromJson(Map<String, dynamic> json) => _$CartLineFromJson(json);

@override final  String id;
@override final  String productId;
@override final  String name;
@override final  String shortNo;
@override final  Unit unit;
@override final  num price;
@override final  num gstRate;
@override final  String? imageUrl;
@override final  String? color;
@override final  String? size;
@override final  int? gsm;
@override final  num qty;
@override final  num? tan;
@override final  num? cutPiece;
@override final  num? cutLen;

/// Create a copy of CartLine
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$CartLineCopyWith<_CartLine> get copyWith => __$CartLineCopyWithImpl<_CartLine>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$CartLineToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _CartLine&&(identical(other.id, id) || other.id == id)&&(identical(other.productId, productId) || other.productId == productId)&&(identical(other.name, name) || other.name == name)&&(identical(other.shortNo, shortNo) || other.shortNo == shortNo)&&(identical(other.unit, unit) || other.unit == unit)&&(identical(other.price, price) || other.price == price)&&(identical(other.gstRate, gstRate) || other.gstRate == gstRate)&&(identical(other.imageUrl, imageUrl) || other.imageUrl == imageUrl)&&(identical(other.color, color) || other.color == color)&&(identical(other.size, size) || other.size == size)&&(identical(other.gsm, gsm) || other.gsm == gsm)&&(identical(other.qty, qty) || other.qty == qty)&&(identical(other.tan, tan) || other.tan == tan)&&(identical(other.cutPiece, cutPiece) || other.cutPiece == cutPiece)&&(identical(other.cutLen, cutLen) || other.cutLen == cutLen));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,productId,name,shortNo,unit,price,gstRate,imageUrl,color,size,gsm,qty,tan,cutPiece,cutLen);
}

@override
String toString() {
    return 'CartLine(id: $id, productId: $productId, name: $name, shortNo: $shortNo, unit: $unit, price: $price, gstRate: $gstRate, imageUrl: $imageUrl, color: $color, size: $size, gsm: $gsm, qty: $qty, tan: $tan, cutPiece: $cutPiece, cutLen: $cutLen)';
}


}

/// @nodoc
abstract mixin class _$CartLineCopyWith<$Res> implements $CartLineCopyWith<$Res> {
  factory _$CartLineCopyWith(_CartLine value, $Res Function(_CartLine) _then) = __$CartLineCopyWithImpl;
@override @useResult
$Res call({
 String id, String productId, String name, String shortNo, Unit unit, num price, num gstRate, String? imageUrl, String? color, String? size, int? gsm, num qty, num? tan, num? cutPiece, num? cutLen
});




}
/// @nodoc
class __$CartLineCopyWithImpl<$Res>
    implements _$CartLineCopyWith<$Res> {
  __$CartLineCopyWithImpl(this._self, this._then);

  final _CartLine _self;
  final $Res Function(_CartLine) _then;

/// Create a copy of CartLine
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? productId = null,Object? name = null,Object? shortNo = null,Object? unit = null,Object? price = null,Object? gstRate = null,Object? imageUrl = freezed,Object? color = freezed,Object? size = freezed,Object? gsm = freezed,Object? qty = null,Object? tan = freezed,Object? cutPiece = freezed,Object? cutLen = freezed,}) {
  return _then(_CartLine(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,productId: null == productId ? _self.productId : productId // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,shortNo: null == shortNo ? _self.shortNo : shortNo // ignore: cast_nullable_to_non_nullable
as String,unit: null == unit ? _self.unit : unit // ignore: cast_nullable_to_non_nullable
as Unit,price: null == price ? _self.price : price // ignore: cast_nullable_to_non_nullable
as num,gstRate: null == gstRate ? _self.gstRate : gstRate // ignore: cast_nullable_to_non_nullable
as num,imageUrl: freezed == imageUrl ? _self.imageUrl : imageUrl // ignore: cast_nullable_to_non_nullable
as String?,color: freezed == color ? _self.color : color // ignore: cast_nullable_to_non_nullable
as String?,size: freezed == size ? _self.size : size // ignore: cast_nullable_to_non_nullable
as String?,gsm: freezed == gsm ? _self.gsm : gsm // ignore: cast_nullable_to_non_nullable
as int?,qty: null == qty ? _self.qty : qty // ignore: cast_nullable_to_non_nullable
as num,tan: freezed == tan ? _self.tan : tan // ignore: cast_nullable_to_non_nullable
as num?,cutPiece: freezed == cutPiece ? _self.cutPiece : cutPiece // ignore: cast_nullable_to_non_nullable
as num?,cutLen: freezed == cutLen ? _self.cutLen : cutLen // ignore: cast_nullable_to_non_nullable
as num?,
  ));
}


}

// dart format on

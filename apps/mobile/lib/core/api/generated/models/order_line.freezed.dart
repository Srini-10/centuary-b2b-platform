// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'order_line.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$OrderLine {

 String get id; String get productId; String get name; String get shortNo; Unit get unit; String? get color; String? get size; int? get gsm; num get qty; num get price; num? get tan; num? get cutPiece; num? get cutLen; LineStatus get lineStatus; String get rejectReason;
/// Create a copy of OrderLine
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$OrderLineCopyWith<OrderLine> get copyWith => _$OrderLineCopyWithImpl<OrderLine>(this as OrderLine, _$identity);

  /// Serializes this OrderLine to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as OrderLine;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is OrderLine&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.productId, _this.productId) || other.productId == _this.productId)&&(identical(other.name, _this.name) || other.name == _this.name)&&(identical(other.shortNo, _this.shortNo) || other.shortNo == _this.shortNo)&&(identical(other.unit, _this.unit) || other.unit == _this.unit)&&(identical(other.color, _this.color) || other.color == _this.color)&&(identical(other.size, _this.size) || other.size == _this.size)&&(identical(other.gsm, _this.gsm) || other.gsm == _this.gsm)&&(identical(other.qty, _this.qty) || other.qty == _this.qty)&&(identical(other.price, _this.price) || other.price == _this.price)&&(identical(other.tan, _this.tan) || other.tan == _this.tan)&&(identical(other.cutPiece, _this.cutPiece) || other.cutPiece == _this.cutPiece)&&(identical(other.cutLen, _this.cutLen) || other.cutLen == _this.cutLen)&&(identical(other.lineStatus, _this.lineStatus) || other.lineStatus == _this.lineStatus)&&(identical(other.rejectReason, _this.rejectReason) || other.rejectReason == _this.rejectReason));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as OrderLine;
  return Object.hash(runtimeType,_this.id,_this.productId,_this.name,_this.shortNo,_this.unit,_this.color,_this.size,_this.gsm,_this.qty,_this.price,_this.tan,_this.cutPiece,_this.cutLen,_this.lineStatus,_this.rejectReason);
}

@override
String toString() {
  final _this = this as OrderLine;
  return 'OrderLine(id: ${_this.id}, productId: ${_this.productId}, name: ${_this.name}, shortNo: ${_this.shortNo}, unit: ${_this.unit}, color: ${_this.color}, size: ${_this.size}, gsm: ${_this.gsm}, qty: ${_this.qty}, price: ${_this.price}, tan: ${_this.tan}, cutPiece: ${_this.cutPiece}, cutLen: ${_this.cutLen}, lineStatus: ${_this.lineStatus}, rejectReason: ${_this.rejectReason})';
}


}

/// @nodoc
abstract mixin class $OrderLineCopyWith<$Res>  {
  factory $OrderLineCopyWith(OrderLine value, $Res Function(OrderLine) _then) = _$OrderLineCopyWithImpl;
@useResult
$Res call({
 String id, String productId, String name, String shortNo, Unit unit, String? color, String? size, int? gsm, num qty, num price, num? tan, num? cutPiece, num? cutLen, LineStatus lineStatus, String rejectReason
});




}
/// @nodoc
class _$OrderLineCopyWithImpl<$Res>
    implements $OrderLineCopyWith<$Res> {
  _$OrderLineCopyWithImpl(this._self, this._then);

  final OrderLine _self;
  final $Res Function(OrderLine) _then;

/// Create a copy of OrderLine
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? productId = null,Object? name = null,Object? shortNo = null,Object? unit = null,Object? color = freezed,Object? size = freezed,Object? gsm = freezed,Object? qty = null,Object? price = null,Object? tan = freezed,Object? cutPiece = freezed,Object? cutLen = freezed,Object? lineStatus = null,Object? rejectReason = null,}) {
  return _then(OrderLine(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,productId: null == productId ? _self.productId : productId // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,shortNo: null == shortNo ? _self.shortNo : shortNo // ignore: cast_nullable_to_non_nullable
as String,unit: null == unit ? _self.unit : unit // ignore: cast_nullable_to_non_nullable
as Unit,color: freezed == color ? _self.color : color // ignore: cast_nullable_to_non_nullable
as String?,size: freezed == size ? _self.size : size // ignore: cast_nullable_to_non_nullable
as String?,gsm: freezed == gsm ? _self.gsm : gsm // ignore: cast_nullable_to_non_nullable
as int?,qty: null == qty ? _self.qty : qty // ignore: cast_nullable_to_non_nullable
as num,price: null == price ? _self.price : price // ignore: cast_nullable_to_non_nullable
as num,tan: freezed == tan ? _self.tan : tan // ignore: cast_nullable_to_non_nullable
as num?,cutPiece: freezed == cutPiece ? _self.cutPiece : cutPiece // ignore: cast_nullable_to_non_nullable
as num?,cutLen: freezed == cutLen ? _self.cutLen : cutLen // ignore: cast_nullable_to_non_nullable
as num?,lineStatus: null == lineStatus ? _self.lineStatus : lineStatus // ignore: cast_nullable_to_non_nullable
as LineStatus,rejectReason: null == rejectReason ? _self.rejectReason : rejectReason // ignore: cast_nullable_to_non_nullable
as String,
  ));
}

}


/// Adds pattern-matching-related methods to [OrderLine].
extension OrderLinePatterns on OrderLine {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _OrderLine value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _OrderLine() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _OrderLine value)  $default,){
final _that = this;
switch (_that) {
case _OrderLine():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _OrderLine value)?  $default,){
final _that = this;
switch (_that) {
case _OrderLine() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String productId,  String name,  String shortNo,  Unit unit,  String? color,  String? size,  int? gsm,  num qty,  num price,  num? tan,  num? cutPiece,  num? cutLen,  LineStatus lineStatus,  String rejectReason)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _OrderLine() when $default != null:
return $default(_that.id,_that.productId,_that.name,_that.shortNo,_that.unit,_that.color,_that.size,_that.gsm,_that.qty,_that.price,_that.tan,_that.cutPiece,_that.cutLen,_that.lineStatus,_that.rejectReason);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String productId,  String name,  String shortNo,  Unit unit,  String? color,  String? size,  int? gsm,  num qty,  num price,  num? tan,  num? cutPiece,  num? cutLen,  LineStatus lineStatus,  String rejectReason)  $default,) {final _that = this;
switch (_that) {
case _OrderLine():
return $default(_that.id,_that.productId,_that.name,_that.shortNo,_that.unit,_that.color,_that.size,_that.gsm,_that.qty,_that.price,_that.tan,_that.cutPiece,_that.cutLen,_that.lineStatus,_that.rejectReason);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String productId,  String name,  String shortNo,  Unit unit,  String? color,  String? size,  int? gsm,  num qty,  num price,  num? tan,  num? cutPiece,  num? cutLen,  LineStatus lineStatus,  String rejectReason)?  $default,) {final _that = this;
switch (_that) {
case _OrderLine() when $default != null:
return $default(_that.id,_that.productId,_that.name,_that.shortNo,_that.unit,_that.color,_that.size,_that.gsm,_that.qty,_that.price,_that.tan,_that.cutPiece,_that.cutLen,_that.lineStatus,_that.rejectReason);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _OrderLine implements OrderLine {
  const _OrderLine({required this.id, required this.productId, required this.name, required this.shortNo, required this.unit, required this.color, required this.size, required this.gsm, required this.qty, required this.price, required this.tan, required this.cutPiece, required this.cutLen, required this.lineStatus, required this.rejectReason});
  factory _OrderLine.fromJson(Map<String, dynamic> json) => _$OrderLineFromJson(json);

@override final  String id;
@override final  String productId;
@override final  String name;
@override final  String shortNo;
@override final  Unit unit;
@override final  String? color;
@override final  String? size;
@override final  int? gsm;
@override final  num qty;
@override final  num price;
@override final  num? tan;
@override final  num? cutPiece;
@override final  num? cutLen;
@override final  LineStatus lineStatus;
@override final  String rejectReason;

/// Create a copy of OrderLine
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$OrderLineCopyWith<_OrderLine> get copyWith => __$OrderLineCopyWithImpl<_OrderLine>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$OrderLineToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _OrderLine&&(identical(other.id, id) || other.id == id)&&(identical(other.productId, productId) || other.productId == productId)&&(identical(other.name, name) || other.name == name)&&(identical(other.shortNo, shortNo) || other.shortNo == shortNo)&&(identical(other.unit, unit) || other.unit == unit)&&(identical(other.color, color) || other.color == color)&&(identical(other.size, size) || other.size == size)&&(identical(other.gsm, gsm) || other.gsm == gsm)&&(identical(other.qty, qty) || other.qty == qty)&&(identical(other.price, price) || other.price == price)&&(identical(other.tan, tan) || other.tan == tan)&&(identical(other.cutPiece, cutPiece) || other.cutPiece == cutPiece)&&(identical(other.cutLen, cutLen) || other.cutLen == cutLen)&&(identical(other.lineStatus, lineStatus) || other.lineStatus == lineStatus)&&(identical(other.rejectReason, rejectReason) || other.rejectReason == rejectReason));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,productId,name,shortNo,unit,color,size,gsm,qty,price,tan,cutPiece,cutLen,lineStatus,rejectReason);
}

@override
String toString() {
    return 'OrderLine(id: $id, productId: $productId, name: $name, shortNo: $shortNo, unit: $unit, color: $color, size: $size, gsm: $gsm, qty: $qty, price: $price, tan: $tan, cutPiece: $cutPiece, cutLen: $cutLen, lineStatus: $lineStatus, rejectReason: $rejectReason)';
}


}

/// @nodoc
abstract mixin class _$OrderLineCopyWith<$Res> implements $OrderLineCopyWith<$Res> {
  factory _$OrderLineCopyWith(_OrderLine value, $Res Function(_OrderLine) _then) = __$OrderLineCopyWithImpl;
@override @useResult
$Res call({
 String id, String productId, String name, String shortNo, Unit unit, String? color, String? size, int? gsm, num qty, num price, num? tan, num? cutPiece, num? cutLen, LineStatus lineStatus, String rejectReason
});




}
/// @nodoc
class __$OrderLineCopyWithImpl<$Res>
    implements _$OrderLineCopyWith<$Res> {
  __$OrderLineCopyWithImpl(this._self, this._then);

  final _OrderLine _self;
  final $Res Function(_OrderLine) _then;

/// Create a copy of OrderLine
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? productId = null,Object? name = null,Object? shortNo = null,Object? unit = null,Object? color = freezed,Object? size = freezed,Object? gsm = freezed,Object? qty = null,Object? price = null,Object? tan = freezed,Object? cutPiece = freezed,Object? cutLen = freezed,Object? lineStatus = null,Object? rejectReason = null,}) {
  return _then(_OrderLine(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,productId: null == productId ? _self.productId : productId // ignore: cast_nullable_to_non_nullable
as String,name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,shortNo: null == shortNo ? _self.shortNo : shortNo // ignore: cast_nullable_to_non_nullable
as String,unit: null == unit ? _self.unit : unit // ignore: cast_nullable_to_non_nullable
as Unit,color: freezed == color ? _self.color : color // ignore: cast_nullable_to_non_nullable
as String?,size: freezed == size ? _self.size : size // ignore: cast_nullable_to_non_nullable
as String?,gsm: freezed == gsm ? _self.gsm : gsm // ignore: cast_nullable_to_non_nullable
as int?,qty: null == qty ? _self.qty : qty // ignore: cast_nullable_to_non_nullable
as num,price: null == price ? _self.price : price // ignore: cast_nullable_to_non_nullable
as num,tan: freezed == tan ? _self.tan : tan // ignore: cast_nullable_to_non_nullable
as num?,cutPiece: freezed == cutPiece ? _self.cutPiece : cutPiece // ignore: cast_nullable_to_non_nullable
as num?,cutLen: freezed == cutLen ? _self.cutLen : cutLen // ignore: cast_nullable_to_non_nullable
as num?,lineStatus: null == lineStatus ? _self.lineStatus : lineStatus // ignore: cast_nullable_to_non_nullable
as LineStatus,rejectReason: null == rejectReason ? _self.rejectReason : rejectReason // ignore: cast_nullable_to_non_nullable
as String,
  ));
}


}

// dart format on

// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'invoice_line.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$InvoiceLine {

 String get lNo; String get orderNo; String get desc; String get bale; String get pieces; num get metres; num get rate; num get amount; List<InvoicePart> get parts; num? get gstRate; String? get hsn;
/// Create a copy of InvoiceLine
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$InvoiceLineCopyWith<InvoiceLine> get copyWith => _$InvoiceLineCopyWithImpl<InvoiceLine>(this as InvoiceLine, _$identity);

  /// Serializes this InvoiceLine to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as InvoiceLine;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is InvoiceLine&&(identical(other.lNo, _this.lNo) || other.lNo == _this.lNo)&&(identical(other.orderNo, _this.orderNo) || other.orderNo == _this.orderNo)&&(identical(other.desc, _this.desc) || other.desc == _this.desc)&&(identical(other.bale, _this.bale) || other.bale == _this.bale)&&(identical(other.pieces, _this.pieces) || other.pieces == _this.pieces)&&(identical(other.metres, _this.metres) || other.metres == _this.metres)&&(identical(other.rate, _this.rate) || other.rate == _this.rate)&&(identical(other.amount, _this.amount) || other.amount == _this.amount)&&const DeepCollectionEquality().equals(other.parts, _this.parts)&&(identical(other.gstRate, _this.gstRate) || other.gstRate == _this.gstRate)&&(identical(other.hsn, _this.hsn) || other.hsn == _this.hsn));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as InvoiceLine;
  return Object.hash(runtimeType,_this.lNo,_this.orderNo,_this.desc,_this.bale,_this.pieces,_this.metres,_this.rate,_this.amount,const DeepCollectionEquality().hash(_this.parts),_this.gstRate,_this.hsn);
}

@override
String toString() {
  final _this = this as InvoiceLine;
  return 'InvoiceLine(lNo: ${_this.lNo}, orderNo: ${_this.orderNo}, desc: ${_this.desc}, bale: ${_this.bale}, pieces: ${_this.pieces}, metres: ${_this.metres}, rate: ${_this.rate}, amount: ${_this.amount}, parts: ${_this.parts}, gstRate: ${_this.gstRate}, hsn: ${_this.hsn})';
}


}

/// @nodoc
abstract mixin class $InvoiceLineCopyWith<$Res>  {
  factory $InvoiceLineCopyWith(InvoiceLine value, $Res Function(InvoiceLine) _then) = _$InvoiceLineCopyWithImpl;
@useResult
$Res call({
 String lNo, String orderNo, String desc, String bale, String pieces, num metres, num rate, num amount, List<InvoicePart> parts, num? gstRate, String? hsn
});




}
/// @nodoc
class _$InvoiceLineCopyWithImpl<$Res>
    implements $InvoiceLineCopyWith<$Res> {
  _$InvoiceLineCopyWithImpl(this._self, this._then);

  final InvoiceLine _self;
  final $Res Function(InvoiceLine) _then;

/// Create a copy of InvoiceLine
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? lNo = null,Object? orderNo = null,Object? desc = null,Object? bale = null,Object? pieces = null,Object? metres = null,Object? rate = null,Object? amount = null,Object? parts = null,Object? gstRate = freezed,Object? hsn = freezed,}) {
  return _then(InvoiceLine(
lNo: null == lNo ? _self.lNo : lNo // ignore: cast_nullable_to_non_nullable
as String,orderNo: null == orderNo ? _self.orderNo : orderNo // ignore: cast_nullable_to_non_nullable
as String,desc: null == desc ? _self.desc : desc // ignore: cast_nullable_to_non_nullable
as String,bale: null == bale ? _self.bale : bale // ignore: cast_nullable_to_non_nullable
as String,pieces: null == pieces ? _self.pieces : pieces // ignore: cast_nullable_to_non_nullable
as String,metres: null == metres ? _self.metres : metres // ignore: cast_nullable_to_non_nullable
as num,rate: null == rate ? _self.rate : rate // ignore: cast_nullable_to_non_nullable
as num,amount: null == amount ? _self.amount : amount // ignore: cast_nullable_to_non_nullable
as num,parts: null == parts ? _self.parts : parts // ignore: cast_nullable_to_non_nullable
as List<InvoicePart>,gstRate: freezed == gstRate ? _self.gstRate : gstRate // ignore: cast_nullable_to_non_nullable
as num?,hsn: freezed == hsn ? _self.hsn : hsn // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}

}


/// Adds pattern-matching-related methods to [InvoiceLine].
extension InvoiceLinePatterns on InvoiceLine {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _InvoiceLine value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _InvoiceLine() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _InvoiceLine value)  $default,){
final _that = this;
switch (_that) {
case _InvoiceLine():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _InvoiceLine value)?  $default,){
final _that = this;
switch (_that) {
case _InvoiceLine() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String lNo,  String orderNo,  String desc,  String bale,  String pieces,  num metres,  num rate,  num amount,  List<InvoicePart> parts,  num? gstRate,  String? hsn)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _InvoiceLine() when $default != null:
return $default(_that.lNo,_that.orderNo,_that.desc,_that.bale,_that.pieces,_that.metres,_that.rate,_that.amount,_that.parts,_that.gstRate,_that.hsn);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String lNo,  String orderNo,  String desc,  String bale,  String pieces,  num metres,  num rate,  num amount,  List<InvoicePart> parts,  num? gstRate,  String? hsn)  $default,) {final _that = this;
switch (_that) {
case _InvoiceLine():
return $default(_that.lNo,_that.orderNo,_that.desc,_that.bale,_that.pieces,_that.metres,_that.rate,_that.amount,_that.parts,_that.gstRate,_that.hsn);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String lNo,  String orderNo,  String desc,  String bale,  String pieces,  num metres,  num rate,  num amount,  List<InvoicePart> parts,  num? gstRate,  String? hsn)?  $default,) {final _that = this;
switch (_that) {
case _InvoiceLine() when $default != null:
return $default(_that.lNo,_that.orderNo,_that.desc,_that.bale,_that.pieces,_that.metres,_that.rate,_that.amount,_that.parts,_that.gstRate,_that.hsn);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _InvoiceLine implements InvoiceLine {
  const _InvoiceLine({required this.lNo, required this.orderNo, required this.desc, required this.bale, required this.pieces, required this.metres, required this.rate, required this.amount, required  List<InvoicePart> parts, this.gstRate, this.hsn}): _parts = parts;
  factory _InvoiceLine.fromJson(Map<String, dynamic> json) => _$InvoiceLineFromJson(json);

@override final  String lNo;
@override final  String orderNo;
@override final  String desc;
@override final  String bale;
@override final  String pieces;
@override final  num metres;
@override final  num rate;
@override final  num amount;
 final  List<InvoicePart> _parts;
@override List<InvoicePart> get parts {
  if (_parts is EqualUnmodifiableListView) return _parts;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_parts);
}

@override final  num? gstRate;
@override final  String? hsn;

/// Create a copy of InvoiceLine
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$InvoiceLineCopyWith<_InvoiceLine> get copyWith => __$InvoiceLineCopyWithImpl<_InvoiceLine>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$InvoiceLineToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _InvoiceLine&&(identical(other.lNo, lNo) || other.lNo == lNo)&&(identical(other.orderNo, orderNo) || other.orderNo == orderNo)&&(identical(other.desc, desc) || other.desc == desc)&&(identical(other.bale, bale) || other.bale == bale)&&(identical(other.pieces, pieces) || other.pieces == pieces)&&(identical(other.metres, metres) || other.metres == metres)&&(identical(other.rate, rate) || other.rate == rate)&&(identical(other.amount, amount) || other.amount == amount)&&const DeepCollectionEquality().equals(other.parts, _parts)&&(identical(other.gstRate, gstRate) || other.gstRate == gstRate)&&(identical(other.hsn, hsn) || other.hsn == hsn));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,lNo,orderNo,desc,bale,pieces,metres,rate,amount,const DeepCollectionEquality().hash(_parts),gstRate,hsn);
}

@override
String toString() {
    return 'InvoiceLine(lNo: $lNo, orderNo: $orderNo, desc: $desc, bale: $bale, pieces: $pieces, metres: $metres, rate: $rate, amount: $amount, parts: $parts, gstRate: $gstRate, hsn: $hsn)';
}


}

/// @nodoc
abstract mixin class _$InvoiceLineCopyWith<$Res> implements $InvoiceLineCopyWith<$Res> {
  factory _$InvoiceLineCopyWith(_InvoiceLine value, $Res Function(_InvoiceLine) _then) = __$InvoiceLineCopyWithImpl;
@override @useResult
$Res call({
 String lNo, String orderNo, String desc, String bale, String pieces, num metres, num rate, num amount, List<InvoicePart> parts, num? gstRate, String? hsn
});




}
/// @nodoc
class __$InvoiceLineCopyWithImpl<$Res>
    implements _$InvoiceLineCopyWith<$Res> {
  __$InvoiceLineCopyWithImpl(this._self, this._then);

  final _InvoiceLine _self;
  final $Res Function(_InvoiceLine) _then;

/// Create a copy of InvoiceLine
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? lNo = null,Object? orderNo = null,Object? desc = null,Object? bale = null,Object? pieces = null,Object? metres = null,Object? rate = null,Object? amount = null,Object? parts = null,Object? gstRate = freezed,Object? hsn = freezed,}) {
  return _then(_InvoiceLine(
lNo: null == lNo ? _self.lNo : lNo // ignore: cast_nullable_to_non_nullable
as String,orderNo: null == orderNo ? _self.orderNo : orderNo // ignore: cast_nullable_to_non_nullable
as String,desc: null == desc ? _self.desc : desc // ignore: cast_nullable_to_non_nullable
as String,bale: null == bale ? _self.bale : bale // ignore: cast_nullable_to_non_nullable
as String,pieces: null == pieces ? _self.pieces : pieces // ignore: cast_nullable_to_non_nullable
as String,metres: null == metres ? _self.metres : metres // ignore: cast_nullable_to_non_nullable
as num,rate: null == rate ? _self.rate : rate // ignore: cast_nullable_to_non_nullable
as num,amount: null == amount ? _self.amount : amount // ignore: cast_nullable_to_non_nullable
as num,parts: null == parts ? _self._parts : parts // ignore: cast_nullable_to_non_nullable
as List<InvoicePart>,gstRate: freezed == gstRate ? _self.gstRate : gstRate // ignore: cast_nullable_to_non_nullable
as num?,hsn: freezed == hsn ? _self.hsn : hsn // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}


}

// dart format on

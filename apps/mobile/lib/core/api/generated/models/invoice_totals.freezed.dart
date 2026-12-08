// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'invoice_totals.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$InvoiceTotals {

 num get subtotal; num get discountPct; num get discount; num get proformaPct; num get proformaDiscount; num get taxable; num get cgst; num get sgst; num get total; num? get roundOff; num get igst;
/// Create a copy of InvoiceTotals
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$InvoiceTotalsCopyWith<InvoiceTotals> get copyWith => _$InvoiceTotalsCopyWithImpl<InvoiceTotals>(this as InvoiceTotals, _$identity);

  /// Serializes this InvoiceTotals to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as InvoiceTotals;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is InvoiceTotals&&(identical(other.subtotal, _this.subtotal) || other.subtotal == _this.subtotal)&&(identical(other.discountPct, _this.discountPct) || other.discountPct == _this.discountPct)&&(identical(other.discount, _this.discount) || other.discount == _this.discount)&&(identical(other.proformaPct, _this.proformaPct) || other.proformaPct == _this.proformaPct)&&(identical(other.proformaDiscount, _this.proformaDiscount) || other.proformaDiscount == _this.proformaDiscount)&&(identical(other.taxable, _this.taxable) || other.taxable == _this.taxable)&&(identical(other.cgst, _this.cgst) || other.cgst == _this.cgst)&&(identical(other.sgst, _this.sgst) || other.sgst == _this.sgst)&&(identical(other.total, _this.total) || other.total == _this.total)&&(identical(other.roundOff, _this.roundOff) || other.roundOff == _this.roundOff)&&(identical(other.igst, _this.igst) || other.igst == _this.igst));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as InvoiceTotals;
  return Object.hash(runtimeType,_this.subtotal,_this.discountPct,_this.discount,_this.proformaPct,_this.proformaDiscount,_this.taxable,_this.cgst,_this.sgst,_this.total,_this.roundOff,_this.igst);
}

@override
String toString() {
  final _this = this as InvoiceTotals;
  return 'InvoiceTotals(subtotal: ${_this.subtotal}, discountPct: ${_this.discountPct}, discount: ${_this.discount}, proformaPct: ${_this.proformaPct}, proformaDiscount: ${_this.proformaDiscount}, taxable: ${_this.taxable}, cgst: ${_this.cgst}, sgst: ${_this.sgst}, total: ${_this.total}, roundOff: ${_this.roundOff}, igst: ${_this.igst})';
}


}

/// @nodoc
abstract mixin class $InvoiceTotalsCopyWith<$Res>  {
  factory $InvoiceTotalsCopyWith(InvoiceTotals value, $Res Function(InvoiceTotals) _then) = _$InvoiceTotalsCopyWithImpl;
@useResult
$Res call({
 num subtotal, num discountPct, num discount, num proformaPct, num proformaDiscount, num taxable, num cgst, num sgst, num total, num? roundOff, num igst
});




}
/// @nodoc
class _$InvoiceTotalsCopyWithImpl<$Res>
    implements $InvoiceTotalsCopyWith<$Res> {
  _$InvoiceTotalsCopyWithImpl(this._self, this._then);

  final InvoiceTotals _self;
  final $Res Function(InvoiceTotals) _then;

/// Create a copy of InvoiceTotals
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? subtotal = null,Object? discountPct = null,Object? discount = null,Object? proformaPct = null,Object? proformaDiscount = null,Object? taxable = null,Object? cgst = null,Object? sgst = null,Object? total = null,Object? roundOff = freezed,Object? igst = null,}) {
  return _then(InvoiceTotals(
subtotal: null == subtotal ? _self.subtotal : subtotal // ignore: cast_nullable_to_non_nullable
as num,discountPct: null == discountPct ? _self.discountPct : discountPct // ignore: cast_nullable_to_non_nullable
as num,discount: null == discount ? _self.discount : discount // ignore: cast_nullable_to_non_nullable
as num,proformaPct: null == proformaPct ? _self.proformaPct : proformaPct // ignore: cast_nullable_to_non_nullable
as num,proformaDiscount: null == proformaDiscount ? _self.proformaDiscount : proformaDiscount // ignore: cast_nullable_to_non_nullable
as num,taxable: null == taxable ? _self.taxable : taxable // ignore: cast_nullable_to_non_nullable
as num,cgst: null == cgst ? _self.cgst : cgst // ignore: cast_nullable_to_non_nullable
as num,sgst: null == sgst ? _self.sgst : sgst // ignore: cast_nullable_to_non_nullable
as num,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as num,roundOff: freezed == roundOff ? _self.roundOff : roundOff // ignore: cast_nullable_to_non_nullable
as num?,igst: null == igst ? _self.igst : igst // ignore: cast_nullable_to_non_nullable
as num,
  ));
}

}


/// Adds pattern-matching-related methods to [InvoiceTotals].
extension InvoiceTotalsPatterns on InvoiceTotals {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _InvoiceTotals value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _InvoiceTotals() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _InvoiceTotals value)  $default,){
final _that = this;
switch (_that) {
case _InvoiceTotals():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _InvoiceTotals value)?  $default,){
final _that = this;
switch (_that) {
case _InvoiceTotals() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( num subtotal,  num discountPct,  num discount,  num proformaPct,  num proformaDiscount,  num taxable,  num cgst,  num sgst,  num total,  num? roundOff,  num igst)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _InvoiceTotals() when $default != null:
return $default(_that.subtotal,_that.discountPct,_that.discount,_that.proformaPct,_that.proformaDiscount,_that.taxable,_that.cgst,_that.sgst,_that.total,_that.roundOff,_that.igst);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( num subtotal,  num discountPct,  num discount,  num proformaPct,  num proformaDiscount,  num taxable,  num cgst,  num sgst,  num total,  num? roundOff,  num igst)  $default,) {final _that = this;
switch (_that) {
case _InvoiceTotals():
return $default(_that.subtotal,_that.discountPct,_that.discount,_that.proformaPct,_that.proformaDiscount,_that.taxable,_that.cgst,_that.sgst,_that.total,_that.roundOff,_that.igst);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( num subtotal,  num discountPct,  num discount,  num proformaPct,  num proformaDiscount,  num taxable,  num cgst,  num sgst,  num total,  num? roundOff,  num igst)?  $default,) {final _that = this;
switch (_that) {
case _InvoiceTotals() when $default != null:
return $default(_that.subtotal,_that.discountPct,_that.discount,_that.proformaPct,_that.proformaDiscount,_that.taxable,_that.cgst,_that.sgst,_that.total,_that.roundOff,_that.igst);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _InvoiceTotals implements InvoiceTotals {
  const _InvoiceTotals({required this.subtotal, required this.discountPct, required this.discount, required this.proformaPct, required this.proformaDiscount, required this.taxable, required this.cgst, required this.sgst, required this.total, this.roundOff, this.igst = 0});
  factory _InvoiceTotals.fromJson(Map<String, dynamic> json) => _$InvoiceTotalsFromJson(json);

@override final  num subtotal;
@override final  num discountPct;
@override final  num discount;
@override final  num proformaPct;
@override final  num proformaDiscount;
@override final  num taxable;
@override final  num cgst;
@override final  num sgst;
@override final  num total;
@override final  num? roundOff;
@override@JsonKey() final  num igst;

/// Create a copy of InvoiceTotals
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$InvoiceTotalsCopyWith<_InvoiceTotals> get copyWith => __$InvoiceTotalsCopyWithImpl<_InvoiceTotals>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$InvoiceTotalsToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _InvoiceTotals&&(identical(other.subtotal, subtotal) || other.subtotal == subtotal)&&(identical(other.discountPct, discountPct) || other.discountPct == discountPct)&&(identical(other.discount, discount) || other.discount == discount)&&(identical(other.proformaPct, proformaPct) || other.proformaPct == proformaPct)&&(identical(other.proformaDiscount, proformaDiscount) || other.proformaDiscount == proformaDiscount)&&(identical(other.taxable, taxable) || other.taxable == taxable)&&(identical(other.cgst, cgst) || other.cgst == cgst)&&(identical(other.sgst, sgst) || other.sgst == sgst)&&(identical(other.total, total) || other.total == total)&&(identical(other.roundOff, roundOff) || other.roundOff == roundOff)&&(identical(other.igst, igst) || other.igst == igst));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,subtotal,discountPct,discount,proformaPct,proformaDiscount,taxable,cgst,sgst,total,roundOff,igst);
}

@override
String toString() {
    return 'InvoiceTotals(subtotal: $subtotal, discountPct: $discountPct, discount: $discount, proformaPct: $proformaPct, proformaDiscount: $proformaDiscount, taxable: $taxable, cgst: $cgst, sgst: $sgst, total: $total, roundOff: $roundOff, igst: $igst)';
}


}

/// @nodoc
abstract mixin class _$InvoiceTotalsCopyWith<$Res> implements $InvoiceTotalsCopyWith<$Res> {
  factory _$InvoiceTotalsCopyWith(_InvoiceTotals value, $Res Function(_InvoiceTotals) _then) = __$InvoiceTotalsCopyWithImpl;
@override @useResult
$Res call({
 num subtotal, num discountPct, num discount, num proformaPct, num proformaDiscount, num taxable, num cgst, num sgst, num total, num? roundOff, num igst
});




}
/// @nodoc
class __$InvoiceTotalsCopyWithImpl<$Res>
    implements _$InvoiceTotalsCopyWith<$Res> {
  __$InvoiceTotalsCopyWithImpl(this._self, this._then);

  final _InvoiceTotals _self;
  final $Res Function(_InvoiceTotals) _then;

/// Create a copy of InvoiceTotals
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? subtotal = null,Object? discountPct = null,Object? discount = null,Object? proformaPct = null,Object? proformaDiscount = null,Object? taxable = null,Object? cgst = null,Object? sgst = null,Object? total = null,Object? roundOff = freezed,Object? igst = null,}) {
  return _then(_InvoiceTotals(
subtotal: null == subtotal ? _self.subtotal : subtotal // ignore: cast_nullable_to_non_nullable
as num,discountPct: null == discountPct ? _self.discountPct : discountPct // ignore: cast_nullable_to_non_nullable
as num,discount: null == discount ? _self.discount : discount // ignore: cast_nullable_to_non_nullable
as num,proformaPct: null == proformaPct ? _self.proformaPct : proformaPct // ignore: cast_nullable_to_non_nullable
as num,proformaDiscount: null == proformaDiscount ? _self.proformaDiscount : proformaDiscount // ignore: cast_nullable_to_non_nullable
as num,taxable: null == taxable ? _self.taxable : taxable // ignore: cast_nullable_to_non_nullable
as num,cgst: null == cgst ? _self.cgst : cgst // ignore: cast_nullable_to_non_nullable
as num,sgst: null == sgst ? _self.sgst : sgst // ignore: cast_nullable_to_non_nullable
as num,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as num,roundOff: freezed == roundOff ? _self.roundOff : roundOff // ignore: cast_nullable_to_non_nullable
as num?,igst: null == igst ? _self.igst : igst // ignore: cast_nullable_to_non_nullable
as num,
  ));
}


}

// dart format on

// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'totals.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$Totals {

 num get subtotal; num get discountPct; num get discount; num get taxable; num get cgst; num get sgst; num get igst; num get gst; num get total; num get proformaPct; num get proformaDiscount; List<AppliedOffer>? get offers;
/// Create a copy of Totals
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$TotalsCopyWith<Totals> get copyWith => _$TotalsCopyWithImpl<Totals>(this as Totals, _$identity);

  /// Serializes this Totals to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as Totals;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is Totals&&(identical(other.subtotal, _this.subtotal) || other.subtotal == _this.subtotal)&&(identical(other.discountPct, _this.discountPct) || other.discountPct == _this.discountPct)&&(identical(other.discount, _this.discount) || other.discount == _this.discount)&&(identical(other.taxable, _this.taxable) || other.taxable == _this.taxable)&&(identical(other.cgst, _this.cgst) || other.cgst == _this.cgst)&&(identical(other.sgst, _this.sgst) || other.sgst == _this.sgst)&&(identical(other.igst, _this.igst) || other.igst == _this.igst)&&(identical(other.gst, _this.gst) || other.gst == _this.gst)&&(identical(other.total, _this.total) || other.total == _this.total)&&(identical(other.proformaPct, _this.proformaPct) || other.proformaPct == _this.proformaPct)&&(identical(other.proformaDiscount, _this.proformaDiscount) || other.proformaDiscount == _this.proformaDiscount)&&const DeepCollectionEquality().equals(other.offers, _this.offers));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as Totals;
  return Object.hash(runtimeType,_this.subtotal,_this.discountPct,_this.discount,_this.taxable,_this.cgst,_this.sgst,_this.igst,_this.gst,_this.total,_this.proformaPct,_this.proformaDiscount,const DeepCollectionEquality().hash(_this.offers));
}

@override
String toString() {
  final _this = this as Totals;
  return 'Totals(subtotal: ${_this.subtotal}, discountPct: ${_this.discountPct}, discount: ${_this.discount}, taxable: ${_this.taxable}, cgst: ${_this.cgst}, sgst: ${_this.sgst}, igst: ${_this.igst}, gst: ${_this.gst}, total: ${_this.total}, proformaPct: ${_this.proformaPct}, proformaDiscount: ${_this.proformaDiscount}, offers: ${_this.offers})';
}


}

/// @nodoc
abstract mixin class $TotalsCopyWith<$Res>  {
  factory $TotalsCopyWith(Totals value, $Res Function(Totals) _then) = _$TotalsCopyWithImpl;
@useResult
$Res call({
 num subtotal, num discountPct, num discount, num taxable, num cgst, num sgst, num igst, num gst, num total, num proformaPct, num proformaDiscount, List<AppliedOffer>? offers
});




}
/// @nodoc
class _$TotalsCopyWithImpl<$Res>
    implements $TotalsCopyWith<$Res> {
  _$TotalsCopyWithImpl(this._self, this._then);

  final Totals _self;
  final $Res Function(Totals) _then;

/// Create a copy of Totals
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? subtotal = null,Object? discountPct = null,Object? discount = null,Object? taxable = null,Object? cgst = null,Object? sgst = null,Object? igst = null,Object? gst = null,Object? total = null,Object? proformaPct = null,Object? proformaDiscount = null,Object? offers = freezed,}) {
  return _then(Totals(
subtotal: null == subtotal ? _self.subtotal : subtotal // ignore: cast_nullable_to_non_nullable
as num,discountPct: null == discountPct ? _self.discountPct : discountPct // ignore: cast_nullable_to_non_nullable
as num,discount: null == discount ? _self.discount : discount // ignore: cast_nullable_to_non_nullable
as num,taxable: null == taxable ? _self.taxable : taxable // ignore: cast_nullable_to_non_nullable
as num,cgst: null == cgst ? _self.cgst : cgst // ignore: cast_nullable_to_non_nullable
as num,sgst: null == sgst ? _self.sgst : sgst // ignore: cast_nullable_to_non_nullable
as num,igst: null == igst ? _self.igst : igst // ignore: cast_nullable_to_non_nullable
as num,gst: null == gst ? _self.gst : gst // ignore: cast_nullable_to_non_nullable
as num,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as num,proformaPct: null == proformaPct ? _self.proformaPct : proformaPct // ignore: cast_nullable_to_non_nullable
as num,proformaDiscount: null == proformaDiscount ? _self.proformaDiscount : proformaDiscount // ignore: cast_nullable_to_non_nullable
as num,offers: freezed == offers ? _self.offers : offers // ignore: cast_nullable_to_non_nullable
as List<AppliedOffer>?,
  ));
}

}


/// Adds pattern-matching-related methods to [Totals].
extension TotalsPatterns on Totals {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _Totals value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _Totals() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _Totals value)  $default,){
final _that = this;
switch (_that) {
case _Totals():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _Totals value)?  $default,){
final _that = this;
switch (_that) {
case _Totals() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( num subtotal,  num discountPct,  num discount,  num taxable,  num cgst,  num sgst,  num igst,  num gst,  num total,  num proformaPct,  num proformaDiscount,  List<AppliedOffer>? offers)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _Totals() when $default != null:
return $default(_that.subtotal,_that.discountPct,_that.discount,_that.taxable,_that.cgst,_that.sgst,_that.igst,_that.gst,_that.total,_that.proformaPct,_that.proformaDiscount,_that.offers);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( num subtotal,  num discountPct,  num discount,  num taxable,  num cgst,  num sgst,  num igst,  num gst,  num total,  num proformaPct,  num proformaDiscount,  List<AppliedOffer>? offers)  $default,) {final _that = this;
switch (_that) {
case _Totals():
return $default(_that.subtotal,_that.discountPct,_that.discount,_that.taxable,_that.cgst,_that.sgst,_that.igst,_that.gst,_that.total,_that.proformaPct,_that.proformaDiscount,_that.offers);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( num subtotal,  num discountPct,  num discount,  num taxable,  num cgst,  num sgst,  num igst,  num gst,  num total,  num proformaPct,  num proformaDiscount,  List<AppliedOffer>? offers)?  $default,) {final _that = this;
switch (_that) {
case _Totals() when $default != null:
return $default(_that.subtotal,_that.discountPct,_that.discount,_that.taxable,_that.cgst,_that.sgst,_that.igst,_that.gst,_that.total,_that.proformaPct,_that.proformaDiscount,_that.offers);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _Totals implements Totals {
  const _Totals({required this.subtotal, required this.discountPct, required this.discount, required this.taxable, required this.cgst, required this.sgst, required this.igst, required this.gst, required this.total, required this.proformaPct, required this.proformaDiscount,  List<AppliedOffer>? offers}): _offers = offers;
  factory _Totals.fromJson(Map<String, dynamic> json) => _$TotalsFromJson(json);

@override final  num subtotal;
@override final  num discountPct;
@override final  num discount;
@override final  num taxable;
@override final  num cgst;
@override final  num sgst;
@override final  num igst;
@override final  num gst;
@override final  num total;
@override final  num proformaPct;
@override final  num proformaDiscount;
 final  List<AppliedOffer>? _offers;
@override List<AppliedOffer>? get offers {
  final value = _offers;
  if (value == null) return null;
  if (_offers is EqualUnmodifiableListView) return _offers;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(value);
}


/// Create a copy of Totals
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$TotalsCopyWith<_Totals> get copyWith => __$TotalsCopyWithImpl<_Totals>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$TotalsToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _Totals&&(identical(other.subtotal, subtotal) || other.subtotal == subtotal)&&(identical(other.discountPct, discountPct) || other.discountPct == discountPct)&&(identical(other.discount, discount) || other.discount == discount)&&(identical(other.taxable, taxable) || other.taxable == taxable)&&(identical(other.cgst, cgst) || other.cgst == cgst)&&(identical(other.sgst, sgst) || other.sgst == sgst)&&(identical(other.igst, igst) || other.igst == igst)&&(identical(other.gst, gst) || other.gst == gst)&&(identical(other.total, total) || other.total == total)&&(identical(other.proformaPct, proformaPct) || other.proformaPct == proformaPct)&&(identical(other.proformaDiscount, proformaDiscount) || other.proformaDiscount == proformaDiscount)&&const DeepCollectionEquality().equals(other.offers, _offers));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,subtotal,discountPct,discount,taxable,cgst,sgst,igst,gst,total,proformaPct,proformaDiscount,const DeepCollectionEquality().hash(_offers));
}

@override
String toString() {
    return 'Totals(subtotal: $subtotal, discountPct: $discountPct, discount: $discount, taxable: $taxable, cgst: $cgst, sgst: $sgst, igst: $igst, gst: $gst, total: $total, proformaPct: $proformaPct, proformaDiscount: $proformaDiscount, offers: $offers)';
}


}

/// @nodoc
abstract mixin class _$TotalsCopyWith<$Res> implements $TotalsCopyWith<$Res> {
  factory _$TotalsCopyWith(_Totals value, $Res Function(_Totals) _then) = __$TotalsCopyWithImpl;
@override @useResult
$Res call({
 num subtotal, num discountPct, num discount, num taxable, num cgst, num sgst, num igst, num gst, num total, num proformaPct, num proformaDiscount, List<AppliedOffer>? offers
});




}
/// @nodoc
class __$TotalsCopyWithImpl<$Res>
    implements _$TotalsCopyWith<$Res> {
  __$TotalsCopyWithImpl(this._self, this._then);

  final _Totals _self;
  final $Res Function(_Totals) _then;

/// Create a copy of Totals
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? subtotal = null,Object? discountPct = null,Object? discount = null,Object? taxable = null,Object? cgst = null,Object? sgst = null,Object? igst = null,Object? gst = null,Object? total = null,Object? proformaPct = null,Object? proformaDiscount = null,Object? offers = freezed,}) {
  return _then(_Totals(
subtotal: null == subtotal ? _self.subtotal : subtotal // ignore: cast_nullable_to_non_nullable
as num,discountPct: null == discountPct ? _self.discountPct : discountPct // ignore: cast_nullable_to_non_nullable
as num,discount: null == discount ? _self.discount : discount // ignore: cast_nullable_to_non_nullable
as num,taxable: null == taxable ? _self.taxable : taxable // ignore: cast_nullable_to_non_nullable
as num,cgst: null == cgst ? _self.cgst : cgst // ignore: cast_nullable_to_non_nullable
as num,sgst: null == sgst ? _self.sgst : sgst // ignore: cast_nullable_to_non_nullable
as num,igst: null == igst ? _self.igst : igst // ignore: cast_nullable_to_non_nullable
as num,gst: null == gst ? _self.gst : gst // ignore: cast_nullable_to_non_nullable
as num,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as num,proformaPct: null == proformaPct ? _self.proformaPct : proformaPct // ignore: cast_nullable_to_non_nullable
as num,proformaDiscount: null == proformaDiscount ? _self.proformaDiscount : proformaDiscount // ignore: cast_nullable_to_non_nullable
as num,offers: freezed == offers ? _self._offers : offers // ignore: cast_nullable_to_non_nullable
as List<AppliedOffer>?,
  ));
}


}

// dart format on

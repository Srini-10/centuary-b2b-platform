// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'invoice_figures.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$InvoiceFigures {

 num get goods; num get discountPct; num get discount; num get proformaPct; num get proformaDiscount; num get taxable; num get cgst; num get sgst; num get total; num? get roundOff; List<TallyLedgerRowOutput>? get ledgerRows; List<Offers>? get offers; num get igst;
/// Create a copy of InvoiceFigures
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$InvoiceFiguresCopyWith<InvoiceFigures> get copyWith => _$InvoiceFiguresCopyWithImpl<InvoiceFigures>(this as InvoiceFigures, _$identity);

  /// Serializes this InvoiceFigures to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as InvoiceFigures;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is InvoiceFigures&&(identical(other.goods, _this.goods) || other.goods == _this.goods)&&(identical(other.discountPct, _this.discountPct) || other.discountPct == _this.discountPct)&&(identical(other.discount, _this.discount) || other.discount == _this.discount)&&(identical(other.proformaPct, _this.proformaPct) || other.proformaPct == _this.proformaPct)&&(identical(other.proformaDiscount, _this.proformaDiscount) || other.proformaDiscount == _this.proformaDiscount)&&(identical(other.taxable, _this.taxable) || other.taxable == _this.taxable)&&(identical(other.cgst, _this.cgst) || other.cgst == _this.cgst)&&(identical(other.sgst, _this.sgst) || other.sgst == _this.sgst)&&(identical(other.total, _this.total) || other.total == _this.total)&&(identical(other.roundOff, _this.roundOff) || other.roundOff == _this.roundOff)&&const DeepCollectionEquality().equals(other.ledgerRows, _this.ledgerRows)&&const DeepCollectionEquality().equals(other.offers, _this.offers)&&(identical(other.igst, _this.igst) || other.igst == _this.igst));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as InvoiceFigures;
  return Object.hash(runtimeType,_this.goods,_this.discountPct,_this.discount,_this.proformaPct,_this.proformaDiscount,_this.taxable,_this.cgst,_this.sgst,_this.total,_this.roundOff,const DeepCollectionEquality().hash(_this.ledgerRows),const DeepCollectionEquality().hash(_this.offers),_this.igst);
}

@override
String toString() {
  final _this = this as InvoiceFigures;
  return 'InvoiceFigures(goods: ${_this.goods}, discountPct: ${_this.discountPct}, discount: ${_this.discount}, proformaPct: ${_this.proformaPct}, proformaDiscount: ${_this.proformaDiscount}, taxable: ${_this.taxable}, cgst: ${_this.cgst}, sgst: ${_this.sgst}, total: ${_this.total}, roundOff: ${_this.roundOff}, ledgerRows: ${_this.ledgerRows}, offers: ${_this.offers}, igst: ${_this.igst})';
}


}

/// @nodoc
abstract mixin class $InvoiceFiguresCopyWith<$Res>  {
  factory $InvoiceFiguresCopyWith(InvoiceFigures value, $Res Function(InvoiceFigures) _then) = _$InvoiceFiguresCopyWithImpl;
@useResult
$Res call({
 num goods, num discountPct, num discount, num proformaPct, num proformaDiscount, num taxable, num cgst, num sgst, num total, num? roundOff, List<TallyLedgerRowOutput>? ledgerRows, List<Offers>? offers, num igst
});




}
/// @nodoc
class _$InvoiceFiguresCopyWithImpl<$Res>
    implements $InvoiceFiguresCopyWith<$Res> {
  _$InvoiceFiguresCopyWithImpl(this._self, this._then);

  final InvoiceFigures _self;
  final $Res Function(InvoiceFigures) _then;

/// Create a copy of InvoiceFigures
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? goods = null,Object? discountPct = null,Object? discount = null,Object? proformaPct = null,Object? proformaDiscount = null,Object? taxable = null,Object? cgst = null,Object? sgst = null,Object? total = null,Object? roundOff = freezed,Object? ledgerRows = freezed,Object? offers = freezed,Object? igst = null,}) {
  return _then(InvoiceFigures(
goods: null == goods ? _self.goods : goods // ignore: cast_nullable_to_non_nullable
as num,discountPct: null == discountPct ? _self.discountPct : discountPct // ignore: cast_nullable_to_non_nullable
as num,discount: null == discount ? _self.discount : discount // ignore: cast_nullable_to_non_nullable
as num,proformaPct: null == proformaPct ? _self.proformaPct : proformaPct // ignore: cast_nullable_to_non_nullable
as num,proformaDiscount: null == proformaDiscount ? _self.proformaDiscount : proformaDiscount // ignore: cast_nullable_to_non_nullable
as num,taxable: null == taxable ? _self.taxable : taxable // ignore: cast_nullable_to_non_nullable
as num,cgst: null == cgst ? _self.cgst : cgst // ignore: cast_nullable_to_non_nullable
as num,sgst: null == sgst ? _self.sgst : sgst // ignore: cast_nullable_to_non_nullable
as num,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as num,roundOff: freezed == roundOff ? _self.roundOff : roundOff // ignore: cast_nullable_to_non_nullable
as num?,ledgerRows: freezed == ledgerRows ? _self.ledgerRows : ledgerRows // ignore: cast_nullable_to_non_nullable
as List<TallyLedgerRowOutput>?,offers: freezed == offers ? _self.offers : offers // ignore: cast_nullable_to_non_nullable
as List<Offers>?,igst: null == igst ? _self.igst : igst // ignore: cast_nullable_to_non_nullable
as num,
  ));
}

}


/// Adds pattern-matching-related methods to [InvoiceFigures].
extension InvoiceFiguresPatterns on InvoiceFigures {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _InvoiceFigures value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _InvoiceFigures() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _InvoiceFigures value)  $default,){
final _that = this;
switch (_that) {
case _InvoiceFigures():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _InvoiceFigures value)?  $default,){
final _that = this;
switch (_that) {
case _InvoiceFigures() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( num goods,  num discountPct,  num discount,  num proformaPct,  num proformaDiscount,  num taxable,  num cgst,  num sgst,  num total,  num? roundOff,  List<TallyLedgerRowOutput>? ledgerRows,  List<Offers>? offers,  num igst)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _InvoiceFigures() when $default != null:
return $default(_that.goods,_that.discountPct,_that.discount,_that.proformaPct,_that.proformaDiscount,_that.taxable,_that.cgst,_that.sgst,_that.total,_that.roundOff,_that.ledgerRows,_that.offers,_that.igst);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( num goods,  num discountPct,  num discount,  num proformaPct,  num proformaDiscount,  num taxable,  num cgst,  num sgst,  num total,  num? roundOff,  List<TallyLedgerRowOutput>? ledgerRows,  List<Offers>? offers,  num igst)  $default,) {final _that = this;
switch (_that) {
case _InvoiceFigures():
return $default(_that.goods,_that.discountPct,_that.discount,_that.proformaPct,_that.proformaDiscount,_that.taxable,_that.cgst,_that.sgst,_that.total,_that.roundOff,_that.ledgerRows,_that.offers,_that.igst);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( num goods,  num discountPct,  num discount,  num proformaPct,  num proformaDiscount,  num taxable,  num cgst,  num sgst,  num total,  num? roundOff,  List<TallyLedgerRowOutput>? ledgerRows,  List<Offers>? offers,  num igst)?  $default,) {final _that = this;
switch (_that) {
case _InvoiceFigures() when $default != null:
return $default(_that.goods,_that.discountPct,_that.discount,_that.proformaPct,_that.proformaDiscount,_that.taxable,_that.cgst,_that.sgst,_that.total,_that.roundOff,_that.ledgerRows,_that.offers,_that.igst);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _InvoiceFigures implements InvoiceFigures {
  const _InvoiceFigures({required this.goods, required this.discountPct, required this.discount, required this.proformaPct, required this.proformaDiscount, required this.taxable, required this.cgst, required this.sgst, required this.total, this.roundOff,  List<TallyLedgerRowOutput>? ledgerRows,  List<Offers>? offers, this.igst = 0}): _ledgerRows = ledgerRows,_offers = offers;
  factory _InvoiceFigures.fromJson(Map<String, dynamic> json) => _$InvoiceFiguresFromJson(json);

@override final  num goods;
@override final  num discountPct;
@override final  num discount;
@override final  num proformaPct;
@override final  num proformaDiscount;
@override final  num taxable;
@override final  num cgst;
@override final  num sgst;
@override final  num total;
@override final  num? roundOff;
 final  List<TallyLedgerRowOutput>? _ledgerRows;
@override List<TallyLedgerRowOutput>? get ledgerRows {
  final value = _ledgerRows;
  if (value == null) return null;
  if (_ledgerRows is EqualUnmodifiableListView) return _ledgerRows;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(value);
}

 final  List<Offers>? _offers;
@override List<Offers>? get offers {
  final value = _offers;
  if (value == null) return null;
  if (_offers is EqualUnmodifiableListView) return _offers;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(value);
}

@override@JsonKey() final  num igst;

/// Create a copy of InvoiceFigures
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$InvoiceFiguresCopyWith<_InvoiceFigures> get copyWith => __$InvoiceFiguresCopyWithImpl<_InvoiceFigures>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$InvoiceFiguresToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _InvoiceFigures&&(identical(other.goods, goods) || other.goods == goods)&&(identical(other.discountPct, discountPct) || other.discountPct == discountPct)&&(identical(other.discount, discount) || other.discount == discount)&&(identical(other.proformaPct, proformaPct) || other.proformaPct == proformaPct)&&(identical(other.proformaDiscount, proformaDiscount) || other.proformaDiscount == proformaDiscount)&&(identical(other.taxable, taxable) || other.taxable == taxable)&&(identical(other.cgst, cgst) || other.cgst == cgst)&&(identical(other.sgst, sgst) || other.sgst == sgst)&&(identical(other.total, total) || other.total == total)&&(identical(other.roundOff, roundOff) || other.roundOff == roundOff)&&const DeepCollectionEquality().equals(other.ledgerRows, _ledgerRows)&&const DeepCollectionEquality().equals(other.offers, _offers)&&(identical(other.igst, igst) || other.igst == igst));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,goods,discountPct,discount,proformaPct,proformaDiscount,taxable,cgst,sgst,total,roundOff,const DeepCollectionEquality().hash(_ledgerRows),const DeepCollectionEquality().hash(_offers),igst);
}

@override
String toString() {
    return 'InvoiceFigures(goods: $goods, discountPct: $discountPct, discount: $discount, proformaPct: $proformaPct, proformaDiscount: $proformaDiscount, taxable: $taxable, cgst: $cgst, sgst: $sgst, total: $total, roundOff: $roundOff, ledgerRows: $ledgerRows, offers: $offers, igst: $igst)';
}


}

/// @nodoc
abstract mixin class _$InvoiceFiguresCopyWith<$Res> implements $InvoiceFiguresCopyWith<$Res> {
  factory _$InvoiceFiguresCopyWith(_InvoiceFigures value, $Res Function(_InvoiceFigures) _then) = __$InvoiceFiguresCopyWithImpl;
@override @useResult
$Res call({
 num goods, num discountPct, num discount, num proformaPct, num proformaDiscount, num taxable, num cgst, num sgst, num total, num? roundOff, List<TallyLedgerRowOutput>? ledgerRows, List<Offers>? offers, num igst
});




}
/// @nodoc
class __$InvoiceFiguresCopyWithImpl<$Res>
    implements _$InvoiceFiguresCopyWith<$Res> {
  __$InvoiceFiguresCopyWithImpl(this._self, this._then);

  final _InvoiceFigures _self;
  final $Res Function(_InvoiceFigures) _then;

/// Create a copy of InvoiceFigures
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? goods = null,Object? discountPct = null,Object? discount = null,Object? proformaPct = null,Object? proformaDiscount = null,Object? taxable = null,Object? cgst = null,Object? sgst = null,Object? total = null,Object? roundOff = freezed,Object? ledgerRows = freezed,Object? offers = freezed,Object? igst = null,}) {
  return _then(_InvoiceFigures(
goods: null == goods ? _self.goods : goods // ignore: cast_nullable_to_non_nullable
as num,discountPct: null == discountPct ? _self.discountPct : discountPct // ignore: cast_nullable_to_non_nullable
as num,discount: null == discount ? _self.discount : discount // ignore: cast_nullable_to_non_nullable
as num,proformaPct: null == proformaPct ? _self.proformaPct : proformaPct // ignore: cast_nullable_to_non_nullable
as num,proformaDiscount: null == proformaDiscount ? _self.proformaDiscount : proformaDiscount // ignore: cast_nullable_to_non_nullable
as num,taxable: null == taxable ? _self.taxable : taxable // ignore: cast_nullable_to_non_nullable
as num,cgst: null == cgst ? _self.cgst : cgst // ignore: cast_nullable_to_non_nullable
as num,sgst: null == sgst ? _self.sgst : sgst // ignore: cast_nullable_to_non_nullable
as num,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as num,roundOff: freezed == roundOff ? _self.roundOff : roundOff // ignore: cast_nullable_to_non_nullable
as num?,ledgerRows: freezed == ledgerRows ? _self._ledgerRows : ledgerRows // ignore: cast_nullable_to_non_nullable
as List<TallyLedgerRowOutput>?,offers: freezed == offers ? _self._offers : offers // ignore: cast_nullable_to_non_nullable
as List<Offers>?,igst: null == igst ? _self.igst : igst // ignore: cast_nullable_to_non_nullable
as num,
  ));
}


}

// dart format on

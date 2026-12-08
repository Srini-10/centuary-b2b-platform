// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'cart.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$Cart {

 List<CartLine> get lines; Checkout get checkout; List<ProformaOffer> get offers; CartEditing? get editing;
/// Create a copy of Cart
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$CartCopyWith<Cart> get copyWith => _$CartCopyWithImpl<Cart>(this as Cart, _$identity);

  /// Serializes this Cart to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as Cart;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is Cart&&const DeepCollectionEquality().equals(other.lines, _this.lines)&&(identical(other.checkout, _this.checkout) || other.checkout == _this.checkout)&&const DeepCollectionEquality().equals(other.offers, _this.offers)&&(identical(other.editing, _this.editing) || other.editing == _this.editing));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as Cart;
  return Object.hash(runtimeType,const DeepCollectionEquality().hash(_this.lines),_this.checkout,const DeepCollectionEquality().hash(_this.offers),_this.editing);
}

@override
String toString() {
  final _this = this as Cart;
  return 'Cart(lines: ${_this.lines}, checkout: ${_this.checkout}, offers: ${_this.offers}, editing: ${_this.editing})';
}


}

/// @nodoc
abstract mixin class $CartCopyWith<$Res>  {
  factory $CartCopyWith(Cart value, $Res Function(Cart) _then) = _$CartCopyWithImpl;
@useResult
$Res call({
 List<CartLine> lines, Checkout checkout, List<ProformaOffer> offers, CartEditing? editing
});


$CheckoutCopyWith<$Res> get checkout;$CartEditingCopyWith<$Res>? get editing;

}
/// @nodoc
class _$CartCopyWithImpl<$Res>
    implements $CartCopyWith<$Res> {
  _$CartCopyWithImpl(this._self, this._then);

  final Cart _self;
  final $Res Function(Cart) _then;

/// Create a copy of Cart
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? lines = null,Object? checkout = null,Object? offers = null,Object? editing = freezed,}) {
  return _then(Cart(
lines: null == lines ? _self.lines : lines // ignore: cast_nullable_to_non_nullable
as List<CartLine>,checkout: null == checkout ? _self.checkout : checkout // ignore: cast_nullable_to_non_nullable
as Checkout,offers: null == offers ? _self.offers : offers // ignore: cast_nullable_to_non_nullable
as List<ProformaOffer>,editing: freezed == editing ? _self.editing : editing // ignore: cast_nullable_to_non_nullable
as CartEditing?,
  ));
}
/// Create a copy of Cart
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$CheckoutCopyWith<$Res> get checkout {
  
  return $CheckoutCopyWith<$Res>(_self.checkout, (value) {
    return _then(_self.copyWith(checkout: value));
  });
}/// Create a copy of Cart
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$CartEditingCopyWith<$Res>? get editing {
    if (_self.editing == null) {
    return null;
  }

  return $CartEditingCopyWith<$Res>(_self.editing!, (value) {
    return _then(_self.copyWith(editing: value));
  });
}
}


/// Adds pattern-matching-related methods to [Cart].
extension CartPatterns on Cart {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _Cart value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _Cart() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _Cart value)  $default,){
final _that = this;
switch (_that) {
case _Cart():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _Cart value)?  $default,){
final _that = this;
switch (_that) {
case _Cart() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( List<CartLine> lines,  Checkout checkout,  List<ProformaOffer> offers,  CartEditing? editing)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _Cart() when $default != null:
return $default(_that.lines,_that.checkout,_that.offers,_that.editing);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( List<CartLine> lines,  Checkout checkout,  List<ProformaOffer> offers,  CartEditing? editing)  $default,) {final _that = this;
switch (_that) {
case _Cart():
return $default(_that.lines,_that.checkout,_that.offers,_that.editing);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( List<CartLine> lines,  Checkout checkout,  List<ProformaOffer> offers,  CartEditing? editing)?  $default,) {final _that = this;
switch (_that) {
case _Cart() when $default != null:
return $default(_that.lines,_that.checkout,_that.offers,_that.editing);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _Cart implements Cart {
  const _Cart({required  List<CartLine> lines, required this.checkout, required  List<ProformaOffer> offers, required this.editing}): _lines = lines,_offers = offers;
  factory _Cart.fromJson(Map<String, dynamic> json) => _$CartFromJson(json);

 final  List<CartLine> _lines;
@override List<CartLine> get lines {
  if (_lines is EqualUnmodifiableListView) return _lines;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_lines);
}

@override final  Checkout checkout;
 final  List<ProformaOffer> _offers;
@override List<ProformaOffer> get offers {
  if (_offers is EqualUnmodifiableListView) return _offers;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_offers);
}

@override final  CartEditing? editing;

/// Create a copy of Cart
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$CartCopyWith<_Cart> get copyWith => __$CartCopyWithImpl<_Cart>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$CartToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _Cart&&const DeepCollectionEquality().equals(other.lines, _lines)&&(identical(other.checkout, checkout) || other.checkout == checkout)&&const DeepCollectionEquality().equals(other.offers, _offers)&&(identical(other.editing, editing) || other.editing == editing));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,const DeepCollectionEquality().hash(_lines),checkout,const DeepCollectionEquality().hash(_offers),editing);
}

@override
String toString() {
    return 'Cart(lines: $lines, checkout: $checkout, offers: $offers, editing: $editing)';
}


}

/// @nodoc
abstract mixin class _$CartCopyWith<$Res> implements $CartCopyWith<$Res> {
  factory _$CartCopyWith(_Cart value, $Res Function(_Cart) _then) = __$CartCopyWithImpl;
@override @useResult
$Res call({
 List<CartLine> lines, Checkout checkout, List<ProformaOffer> offers, CartEditing? editing
});


@override $CheckoutCopyWith<$Res> get checkout;@override $CartEditingCopyWith<$Res>? get editing;

}
/// @nodoc
class __$CartCopyWithImpl<$Res>
    implements _$CartCopyWith<$Res> {
  __$CartCopyWithImpl(this._self, this._then);

  final _Cart _self;
  final $Res Function(_Cart) _then;

/// Create a copy of Cart
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? lines = null,Object? checkout = null,Object? offers = null,Object? editing = freezed,}) {
  return _then(_Cart(
lines: null == lines ? _self._lines : lines // ignore: cast_nullable_to_non_nullable
as List<CartLine>,checkout: null == checkout ? _self.checkout : checkout // ignore: cast_nullable_to_non_nullable
as Checkout,offers: null == offers ? _self._offers : offers // ignore: cast_nullable_to_non_nullable
as List<ProformaOffer>,editing: freezed == editing ? _self.editing : editing // ignore: cast_nullable_to_non_nullable
as CartEditing?,
  ));
}

/// Create a copy of Cart
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$CheckoutCopyWith<$Res> get checkout {
  
  return $CheckoutCopyWith<$Res>(_self.checkout, (value) {
    return _then(_self.copyWith(checkout: value));
  });
}/// Create a copy of Cart
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$CartEditingCopyWith<$Res>? get editing {
    if (_self.editing == null) {
    return null;
  }

  return $CartEditingCopyWith<$Res>(_self.editing!, (value) {
    return _then(_self.copyWith(editing: value));
  });
}
}

// dart format on

// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'proforma_offer.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$ProformaOffer {

 String get id; String get label; num get minAmount; num get pct; OfferType get type;
/// Create a copy of ProformaOffer
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$ProformaOfferCopyWith<ProformaOffer> get copyWith => _$ProformaOfferCopyWithImpl<ProformaOffer>(this as ProformaOffer, _$identity);

  /// Serializes this ProformaOffer to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as ProformaOffer;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is ProformaOffer&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.label, _this.label) || other.label == _this.label)&&(identical(other.minAmount, _this.minAmount) || other.minAmount == _this.minAmount)&&(identical(other.pct, _this.pct) || other.pct == _this.pct)&&(identical(other.type, _this.type) || other.type == _this.type));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as ProformaOffer;
  return Object.hash(runtimeType,_this.id,_this.label,_this.minAmount,_this.pct,_this.type);
}

@override
String toString() {
  final _this = this as ProformaOffer;
  return 'ProformaOffer(id: ${_this.id}, label: ${_this.label}, minAmount: ${_this.minAmount}, pct: ${_this.pct}, type: ${_this.type})';
}


}

/// @nodoc
abstract mixin class $ProformaOfferCopyWith<$Res>  {
  factory $ProformaOfferCopyWith(ProformaOffer value, $Res Function(ProformaOffer) _then) = _$ProformaOfferCopyWithImpl;
@useResult
$Res call({
 String id, String label, num minAmount, num pct, OfferType type
});




}
/// @nodoc
class _$ProformaOfferCopyWithImpl<$Res>
    implements $ProformaOfferCopyWith<$Res> {
  _$ProformaOfferCopyWithImpl(this._self, this._then);

  final ProformaOffer _self;
  final $Res Function(ProformaOffer) _then;

/// Create a copy of ProformaOffer
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? label = null,Object? minAmount = null,Object? pct = null,Object? type = null,}) {
  return _then(ProformaOffer(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,label: null == label ? _self.label : label // ignore: cast_nullable_to_non_nullable
as String,minAmount: null == minAmount ? _self.minAmount : minAmount // ignore: cast_nullable_to_non_nullable
as num,pct: null == pct ? _self.pct : pct // ignore: cast_nullable_to_non_nullable
as num,type: null == type ? _self.type : type // ignore: cast_nullable_to_non_nullable
as OfferType,
  ));
}

}


/// Adds pattern-matching-related methods to [ProformaOffer].
extension ProformaOfferPatterns on ProformaOffer {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _ProformaOffer value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _ProformaOffer() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _ProformaOffer value)  $default,){
final _that = this;
switch (_that) {
case _ProformaOffer():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _ProformaOffer value)?  $default,){
final _that = this;
switch (_that) {
case _ProformaOffer() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String label,  num minAmount,  num pct,  OfferType type)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _ProformaOffer() when $default != null:
return $default(_that.id,_that.label,_that.minAmount,_that.pct,_that.type);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String label,  num minAmount,  num pct,  OfferType type)  $default,) {final _that = this;
switch (_that) {
case _ProformaOffer():
return $default(_that.id,_that.label,_that.minAmount,_that.pct,_that.type);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String label,  num minAmount,  num pct,  OfferType type)?  $default,) {final _that = this;
switch (_that) {
case _ProformaOffer() when $default != null:
return $default(_that.id,_that.label,_that.minAmount,_that.pct,_that.type);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _ProformaOffer implements ProformaOffer {
  const _ProformaOffer({required this.id, required this.label, required this.minAmount, required this.pct, this.type = OfferType.proforma});
  factory _ProformaOffer.fromJson(Map<String, dynamic> json) => _$ProformaOfferFromJson(json);

@override final  String id;
@override final  String label;
@override final  num minAmount;
@override final  num pct;
@override@JsonKey() final  OfferType type;

/// Create a copy of ProformaOffer
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$ProformaOfferCopyWith<_ProformaOffer> get copyWith => __$ProformaOfferCopyWithImpl<_ProformaOffer>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$ProformaOfferToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _ProformaOffer&&(identical(other.id, id) || other.id == id)&&(identical(other.label, label) || other.label == label)&&(identical(other.minAmount, minAmount) || other.minAmount == minAmount)&&(identical(other.pct, pct) || other.pct == pct)&&(identical(other.type, type) || other.type == type));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,label,minAmount,pct,type);
}

@override
String toString() {
    return 'ProformaOffer(id: $id, label: $label, minAmount: $minAmount, pct: $pct, type: $type)';
}


}

/// @nodoc
abstract mixin class _$ProformaOfferCopyWith<$Res> implements $ProformaOfferCopyWith<$Res> {
  factory _$ProformaOfferCopyWith(_ProformaOffer value, $Res Function(_ProformaOffer) _then) = __$ProformaOfferCopyWithImpl;
@override @useResult
$Res call({
 String id, String label, num minAmount, num pct, OfferType type
});




}
/// @nodoc
class __$ProformaOfferCopyWithImpl<$Res>
    implements _$ProformaOfferCopyWith<$Res> {
  __$ProformaOfferCopyWithImpl(this._self, this._then);

  final _ProformaOffer _self;
  final $Res Function(_ProformaOffer) _then;

/// Create a copy of ProformaOffer
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? label = null,Object? minAmount = null,Object? pct = null,Object? type = null,}) {
  return _then(_ProformaOffer(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,label: null == label ? _self.label : label // ignore: cast_nullable_to_non_nullable
as String,minAmount: null == minAmount ? _self.minAmount : minAmount // ignore: cast_nullable_to_non_nullable
as num,pct: null == pct ? _self.pct : pct // ignore: cast_nullable_to_non_nullable
as num,type: null == type ? _self.type : type // ignore: cast_nullable_to_non_nullable
as OfferType,
  ));
}


}

// dart format on

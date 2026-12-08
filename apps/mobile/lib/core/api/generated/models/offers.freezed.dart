// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'offers.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$Offers {

 String get label; num get pct; Type get type; String? get id;
/// Create a copy of Offers
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$OffersCopyWith<Offers> get copyWith => _$OffersCopyWithImpl<Offers>(this as Offers, _$identity);

  /// Serializes this Offers to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as Offers;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is Offers&&(identical(other.label, _this.label) || other.label == _this.label)&&(identical(other.pct, _this.pct) || other.pct == _this.pct)&&(identical(other.type, _this.type) || other.type == _this.type)&&(identical(other.id, _this.id) || other.id == _this.id));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as Offers;
  return Object.hash(runtimeType,_this.label,_this.pct,_this.type,_this.id);
}

@override
String toString() {
  final _this = this as Offers;
  return 'Offers(label: ${_this.label}, pct: ${_this.pct}, type: ${_this.type}, id: ${_this.id})';
}


}

/// @nodoc
abstract mixin class $OffersCopyWith<$Res>  {
  factory $OffersCopyWith(Offers value, $Res Function(Offers) _then) = _$OffersCopyWithImpl;
@useResult
$Res call({
 String label, num pct, Type type, String? id
});




}
/// @nodoc
class _$OffersCopyWithImpl<$Res>
    implements $OffersCopyWith<$Res> {
  _$OffersCopyWithImpl(this._self, this._then);

  final Offers _self;
  final $Res Function(Offers) _then;

/// Create a copy of Offers
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? label = null,Object? pct = null,Object? type = null,Object? id = freezed,}) {
  return _then(Offers(
label: null == label ? _self.label : label // ignore: cast_nullable_to_non_nullable
as String,pct: null == pct ? _self.pct : pct // ignore: cast_nullable_to_non_nullable
as num,type: null == type ? _self.type : type // ignore: cast_nullable_to_non_nullable
as Type,id: freezed == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}

}


/// Adds pattern-matching-related methods to [Offers].
extension OffersPatterns on Offers {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _Offers value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _Offers() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _Offers value)  $default,){
final _that = this;
switch (_that) {
case _Offers():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _Offers value)?  $default,){
final _that = this;
switch (_that) {
case _Offers() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String label,  num pct,  Type type,  String? id)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _Offers() when $default != null:
return $default(_that.label,_that.pct,_that.type,_that.id);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String label,  num pct,  Type type,  String? id)  $default,) {final _that = this;
switch (_that) {
case _Offers():
return $default(_that.label,_that.pct,_that.type,_that.id);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String label,  num pct,  Type type,  String? id)?  $default,) {final _that = this;
switch (_that) {
case _Offers() when $default != null:
return $default(_that.label,_that.pct,_that.type,_that.id);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _Offers implements Offers {
  const _Offers({required this.label, required this.pct, required this.type, this.id});
  factory _Offers.fromJson(Map<String, dynamic> json) => _$OffersFromJson(json);

@override final  String label;
@override final  num pct;
@override final  Type type;
@override final  String? id;

/// Create a copy of Offers
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$OffersCopyWith<_Offers> get copyWith => __$OffersCopyWithImpl<_Offers>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$OffersToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _Offers&&(identical(other.label, label) || other.label == label)&&(identical(other.pct, pct) || other.pct == pct)&&(identical(other.type, type) || other.type == type)&&(identical(other.id, id) || other.id == id));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,label,pct,type,id);
}

@override
String toString() {
    return 'Offers(label: $label, pct: $pct, type: $type, id: $id)';
}


}

/// @nodoc
abstract mixin class _$OffersCopyWith<$Res> implements $OffersCopyWith<$Res> {
  factory _$OffersCopyWith(_Offers value, $Res Function(_Offers) _then) = __$OffersCopyWithImpl;
@override @useResult
$Res call({
 String label, num pct, Type type, String? id
});




}
/// @nodoc
class __$OffersCopyWithImpl<$Res>
    implements _$OffersCopyWith<$Res> {
  __$OffersCopyWithImpl(this._self, this._then);

  final _Offers _self;
  final $Res Function(_Offers) _then;

/// Create a copy of Offers
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? label = null,Object? pct = null,Object? type = null,Object? id = freezed,}) {
  return _then(_Offers(
label: null == label ? _self.label : label // ignore: cast_nullable_to_non_nullable
as String,pct: null == pct ? _self.pct : pct // ignore: cast_nullable_to_non_nullable
as num,type: null == type ? _self.type : type // ignore: cast_nullable_to_non_nullable
as Type,id: freezed == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}


}

// dart format on

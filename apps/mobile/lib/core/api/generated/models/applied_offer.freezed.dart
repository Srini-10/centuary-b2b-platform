// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'applied_offer.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$AppliedOffer {

 String get label; num get pct; OfferType get type; String? get id;
/// Create a copy of AppliedOffer
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$AppliedOfferCopyWith<AppliedOffer> get copyWith => _$AppliedOfferCopyWithImpl<AppliedOffer>(this as AppliedOffer, _$identity);

  /// Serializes this AppliedOffer to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as AppliedOffer;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is AppliedOffer&&(identical(other.label, _this.label) || other.label == _this.label)&&(identical(other.pct, _this.pct) || other.pct == _this.pct)&&(identical(other.type, _this.type) || other.type == _this.type)&&(identical(other.id, _this.id) || other.id == _this.id));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as AppliedOffer;
  return Object.hash(runtimeType,_this.label,_this.pct,_this.type,_this.id);
}

@override
String toString() {
  final _this = this as AppliedOffer;
  return 'AppliedOffer(label: ${_this.label}, pct: ${_this.pct}, type: ${_this.type}, id: ${_this.id})';
}


}

/// @nodoc
abstract mixin class $AppliedOfferCopyWith<$Res>  {
  factory $AppliedOfferCopyWith(AppliedOffer value, $Res Function(AppliedOffer) _then) = _$AppliedOfferCopyWithImpl;
@useResult
$Res call({
 String label, num pct, OfferType type, String? id
});




}
/// @nodoc
class _$AppliedOfferCopyWithImpl<$Res>
    implements $AppliedOfferCopyWith<$Res> {
  _$AppliedOfferCopyWithImpl(this._self, this._then);

  final AppliedOffer _self;
  final $Res Function(AppliedOffer) _then;

/// Create a copy of AppliedOffer
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? label = null,Object? pct = null,Object? type = null,Object? id = freezed,}) {
  return _then(AppliedOffer(
label: null == label ? _self.label : label // ignore: cast_nullable_to_non_nullable
as String,pct: null == pct ? _self.pct : pct // ignore: cast_nullable_to_non_nullable
as num,type: null == type ? _self.type : type // ignore: cast_nullable_to_non_nullable
as OfferType,id: freezed == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}

}


/// Adds pattern-matching-related methods to [AppliedOffer].
extension AppliedOfferPatterns on AppliedOffer {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _AppliedOffer value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _AppliedOffer() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _AppliedOffer value)  $default,){
final _that = this;
switch (_that) {
case _AppliedOffer():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _AppliedOffer value)?  $default,){
final _that = this;
switch (_that) {
case _AppliedOffer() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String label,  num pct,  OfferType type,  String? id)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _AppliedOffer() when $default != null:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String label,  num pct,  OfferType type,  String? id)  $default,) {final _that = this;
switch (_that) {
case _AppliedOffer():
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String label,  num pct,  OfferType type,  String? id)?  $default,) {final _that = this;
switch (_that) {
case _AppliedOffer() when $default != null:
return $default(_that.label,_that.pct,_that.type,_that.id);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _AppliedOffer implements AppliedOffer {
  const _AppliedOffer({required this.label, required this.pct, required this.type, this.id});
  factory _AppliedOffer.fromJson(Map<String, dynamic> json) => _$AppliedOfferFromJson(json);

@override final  String label;
@override final  num pct;
@override final  OfferType type;
@override final  String? id;

/// Create a copy of AppliedOffer
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$AppliedOfferCopyWith<_AppliedOffer> get copyWith => __$AppliedOfferCopyWithImpl<_AppliedOffer>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$AppliedOfferToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _AppliedOffer&&(identical(other.label, label) || other.label == label)&&(identical(other.pct, pct) || other.pct == pct)&&(identical(other.type, type) || other.type == type)&&(identical(other.id, id) || other.id == id));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,label,pct,type,id);
}

@override
String toString() {
    return 'AppliedOffer(label: $label, pct: $pct, type: $type, id: $id)';
}


}

/// @nodoc
abstract mixin class _$AppliedOfferCopyWith<$Res> implements $AppliedOfferCopyWith<$Res> {
  factory _$AppliedOfferCopyWith(_AppliedOffer value, $Res Function(_AppliedOffer) _then) = __$AppliedOfferCopyWithImpl;
@override @useResult
$Res call({
 String label, num pct, OfferType type, String? id
});




}
/// @nodoc
class __$AppliedOfferCopyWithImpl<$Res>
    implements _$AppliedOfferCopyWith<$Res> {
  __$AppliedOfferCopyWithImpl(this._self, this._then);

  final _AppliedOffer _self;
  final $Res Function(_AppliedOffer) _then;

/// Create a copy of AppliedOffer
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? label = null,Object? pct = null,Object? type = null,Object? id = freezed,}) {
  return _then(_AppliedOffer(
label: null == label ? _self.label : label // ignore: cast_nullable_to_non_nullable
as String,pct: null == pct ? _self.pct : pct // ignore: cast_nullable_to_non_nullable
as num,type: null == type ? _self.type : type // ignore: cast_nullable_to_non_nullable
as OfferType,id: freezed == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}


}

// dart format on

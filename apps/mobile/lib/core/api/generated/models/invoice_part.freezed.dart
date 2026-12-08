// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'invoice_part.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$InvoicePart {

 String get lNo; String get pieces; num get metres;
/// Create a copy of InvoicePart
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$InvoicePartCopyWith<InvoicePart> get copyWith => _$InvoicePartCopyWithImpl<InvoicePart>(this as InvoicePart, _$identity);

  /// Serializes this InvoicePart to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as InvoicePart;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is InvoicePart&&(identical(other.lNo, _this.lNo) || other.lNo == _this.lNo)&&(identical(other.pieces, _this.pieces) || other.pieces == _this.pieces)&&(identical(other.metres, _this.metres) || other.metres == _this.metres));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as InvoicePart;
  return Object.hash(runtimeType,_this.lNo,_this.pieces,_this.metres);
}

@override
String toString() {
  final _this = this as InvoicePart;
  return 'InvoicePart(lNo: ${_this.lNo}, pieces: ${_this.pieces}, metres: ${_this.metres})';
}


}

/// @nodoc
abstract mixin class $InvoicePartCopyWith<$Res>  {
  factory $InvoicePartCopyWith(InvoicePart value, $Res Function(InvoicePart) _then) = _$InvoicePartCopyWithImpl;
@useResult
$Res call({
 String lNo, String pieces, num metres
});




}
/// @nodoc
class _$InvoicePartCopyWithImpl<$Res>
    implements $InvoicePartCopyWith<$Res> {
  _$InvoicePartCopyWithImpl(this._self, this._then);

  final InvoicePart _self;
  final $Res Function(InvoicePart) _then;

/// Create a copy of InvoicePart
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? lNo = null,Object? pieces = null,Object? metres = null,}) {
  return _then(InvoicePart(
lNo: null == lNo ? _self.lNo : lNo // ignore: cast_nullable_to_non_nullable
as String,pieces: null == pieces ? _self.pieces : pieces // ignore: cast_nullable_to_non_nullable
as String,metres: null == metres ? _self.metres : metres // ignore: cast_nullable_to_non_nullable
as num,
  ));
}

}


/// Adds pattern-matching-related methods to [InvoicePart].
extension InvoicePartPatterns on InvoicePart {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _InvoicePart value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _InvoicePart() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _InvoicePart value)  $default,){
final _that = this;
switch (_that) {
case _InvoicePart():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _InvoicePart value)?  $default,){
final _that = this;
switch (_that) {
case _InvoicePart() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String lNo,  String pieces,  num metres)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _InvoicePart() when $default != null:
return $default(_that.lNo,_that.pieces,_that.metres);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String lNo,  String pieces,  num metres)  $default,) {final _that = this;
switch (_that) {
case _InvoicePart():
return $default(_that.lNo,_that.pieces,_that.metres);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String lNo,  String pieces,  num metres)?  $default,) {final _that = this;
switch (_that) {
case _InvoicePart() when $default != null:
return $default(_that.lNo,_that.pieces,_that.metres);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _InvoicePart implements InvoicePart {
  const _InvoicePart({required this.lNo, required this.pieces, required this.metres});
  factory _InvoicePart.fromJson(Map<String, dynamic> json) => _$InvoicePartFromJson(json);

@override final  String lNo;
@override final  String pieces;
@override final  num metres;

/// Create a copy of InvoicePart
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$InvoicePartCopyWith<_InvoicePart> get copyWith => __$InvoicePartCopyWithImpl<_InvoicePart>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$InvoicePartToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _InvoicePart&&(identical(other.lNo, lNo) || other.lNo == lNo)&&(identical(other.pieces, pieces) || other.pieces == pieces)&&(identical(other.metres, metres) || other.metres == metres));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,lNo,pieces,metres);
}

@override
String toString() {
    return 'InvoicePart(lNo: $lNo, pieces: $pieces, metres: $metres)';
}


}

/// @nodoc
abstract mixin class _$InvoicePartCopyWith<$Res> implements $InvoicePartCopyWith<$Res> {
  factory _$InvoicePartCopyWith(_InvoicePart value, $Res Function(_InvoicePart) _then) = __$InvoicePartCopyWithImpl;
@override @useResult
$Res call({
 String lNo, String pieces, num metres
});




}
/// @nodoc
class __$InvoicePartCopyWithImpl<$Res>
    implements _$InvoicePartCopyWith<$Res> {
  __$InvoicePartCopyWithImpl(this._self, this._then);

  final _InvoicePart _self;
  final $Res Function(_InvoicePart) _then;

/// Create a copy of InvoicePart
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? lNo = null,Object? pieces = null,Object? metres = null,}) {
  return _then(_InvoicePart(
lNo: null == lNo ? _self.lNo : lNo // ignore: cast_nullable_to_non_nullable
as String,pieces: null == pieces ? _self.pieces : pieces // ignore: cast_nullable_to_non_nullable
as String,metres: null == metres ? _self.metres : metres // ignore: cast_nullable_to_non_nullable
as num,
  ));
}


}

// dart format on

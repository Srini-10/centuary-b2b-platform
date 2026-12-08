// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'order_proforma.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$OrderProforma {

 String get label; num get pct;
/// Create a copy of OrderProforma
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$OrderProformaCopyWith<OrderProforma> get copyWith => _$OrderProformaCopyWithImpl<OrderProforma>(this as OrderProforma, _$identity);

  /// Serializes this OrderProforma to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as OrderProforma;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is OrderProforma&&(identical(other.label, _this.label) || other.label == _this.label)&&(identical(other.pct, _this.pct) || other.pct == _this.pct));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as OrderProforma;
  return Object.hash(runtimeType,_this.label,_this.pct);
}

@override
String toString() {
  final _this = this as OrderProforma;
  return 'OrderProforma(label: ${_this.label}, pct: ${_this.pct})';
}


}

/// @nodoc
abstract mixin class $OrderProformaCopyWith<$Res>  {
  factory $OrderProformaCopyWith(OrderProforma value, $Res Function(OrderProforma) _then) = _$OrderProformaCopyWithImpl;
@useResult
$Res call({
 String label, num pct
});




}
/// @nodoc
class _$OrderProformaCopyWithImpl<$Res>
    implements $OrderProformaCopyWith<$Res> {
  _$OrderProformaCopyWithImpl(this._self, this._then);

  final OrderProforma _self;
  final $Res Function(OrderProforma) _then;

/// Create a copy of OrderProforma
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? label = null,Object? pct = null,}) {
  return _then(OrderProforma(
label: null == label ? _self.label : label // ignore: cast_nullable_to_non_nullable
as String,pct: null == pct ? _self.pct : pct // ignore: cast_nullable_to_non_nullable
as num,
  ));
}

}


/// Adds pattern-matching-related methods to [OrderProforma].
extension OrderProformaPatterns on OrderProforma {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _OrderProforma value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _OrderProforma() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _OrderProforma value)  $default,){
final _that = this;
switch (_that) {
case _OrderProforma():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _OrderProforma value)?  $default,){
final _that = this;
switch (_that) {
case _OrderProforma() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String label,  num pct)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _OrderProforma() when $default != null:
return $default(_that.label,_that.pct);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String label,  num pct)  $default,) {final _that = this;
switch (_that) {
case _OrderProforma():
return $default(_that.label,_that.pct);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String label,  num pct)?  $default,) {final _that = this;
switch (_that) {
case _OrderProforma() when $default != null:
return $default(_that.label,_that.pct);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _OrderProforma implements OrderProforma {
  const _OrderProforma({required this.label, required this.pct});
  factory _OrderProforma.fromJson(Map<String, dynamic> json) => _$OrderProformaFromJson(json);

@override final  String label;
@override final  num pct;

/// Create a copy of OrderProforma
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$OrderProformaCopyWith<_OrderProforma> get copyWith => __$OrderProformaCopyWithImpl<_OrderProforma>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$OrderProformaToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _OrderProforma&&(identical(other.label, label) || other.label == label)&&(identical(other.pct, pct) || other.pct == pct));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,label,pct);
}

@override
String toString() {
    return 'OrderProforma(label: $label, pct: $pct)';
}


}

/// @nodoc
abstract mixin class _$OrderProformaCopyWith<$Res> implements $OrderProformaCopyWith<$Res> {
  factory _$OrderProformaCopyWith(_OrderProforma value, $Res Function(_OrderProforma) _then) = __$OrderProformaCopyWithImpl;
@override @useResult
$Res call({
 String label, num pct
});




}
/// @nodoc
class __$OrderProformaCopyWithImpl<$Res>
    implements _$OrderProformaCopyWith<$Res> {
  __$OrderProformaCopyWithImpl(this._self, this._then);

  final _OrderProforma _self;
  final $Res Function(_OrderProforma) _then;

/// Create a copy of OrderProforma
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? label = null,Object? pct = null,}) {
  return _then(_OrderProforma(
label: null == label ? _self.label : label // ignore: cast_nullable_to_non_nullable
as String,pct: null == pct ? _self.pct : pct // ignore: cast_nullable_to_non_nullable
as num,
  ));
}


}

// dart format on

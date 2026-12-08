// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'sample_input.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$SampleInput {

 bool get forSelf; String? get customerId; String get notes; List<String> get productIds; String get colour;
/// Create a copy of SampleInput
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$SampleInputCopyWith<SampleInput> get copyWith => _$SampleInputCopyWithImpl<SampleInput>(this as SampleInput, _$identity);

  /// Serializes this SampleInput to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as SampleInput;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is SampleInput&&(identical(other.forSelf, _this.forSelf) || other.forSelf == _this.forSelf)&&(identical(other.customerId, _this.customerId) || other.customerId == _this.customerId)&&(identical(other.notes, _this.notes) || other.notes == _this.notes)&&const DeepCollectionEquality().equals(other.productIds, _this.productIds)&&(identical(other.colour, _this.colour) || other.colour == _this.colour));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as SampleInput;
  return Object.hash(runtimeType,_this.forSelf,_this.customerId,_this.notes,const DeepCollectionEquality().hash(_this.productIds),_this.colour);
}

@override
String toString() {
  final _this = this as SampleInput;
  return 'SampleInput(forSelf: ${_this.forSelf}, customerId: ${_this.customerId}, notes: ${_this.notes}, productIds: ${_this.productIds}, colour: ${_this.colour})';
}


}

/// @nodoc
abstract mixin class $SampleInputCopyWith<$Res>  {
  factory $SampleInputCopyWith(SampleInput value, $Res Function(SampleInput) _then) = _$SampleInputCopyWithImpl;
@useResult
$Res call({
 bool forSelf, String? customerId, String notes, List<String> productIds, String colour
});




}
/// @nodoc
class _$SampleInputCopyWithImpl<$Res>
    implements $SampleInputCopyWith<$Res> {
  _$SampleInputCopyWithImpl(this._self, this._then);

  final SampleInput _self;
  final $Res Function(SampleInput) _then;

/// Create a copy of SampleInput
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? forSelf = null,Object? customerId = freezed,Object? notes = null,Object? productIds = null,Object? colour = null,}) {
  return _then(SampleInput(
forSelf: null == forSelf ? _self.forSelf : forSelf // ignore: cast_nullable_to_non_nullable
as bool,customerId: freezed == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String?,notes: null == notes ? _self.notes : notes // ignore: cast_nullable_to_non_nullable
as String,productIds: null == productIds ? _self.productIds : productIds // ignore: cast_nullable_to_non_nullable
as List<String>,colour: null == colour ? _self.colour : colour // ignore: cast_nullable_to_non_nullable
as String,
  ));
}

}


/// Adds pattern-matching-related methods to [SampleInput].
extension SampleInputPatterns on SampleInput {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _SampleInput value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _SampleInput() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _SampleInput value)  $default,){
final _that = this;
switch (_that) {
case _SampleInput():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _SampleInput value)?  $default,){
final _that = this;
switch (_that) {
case _SampleInput() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( bool forSelf,  String? customerId,  String notes,  List<String> productIds,  String colour)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _SampleInput() when $default != null:
return $default(_that.forSelf,_that.customerId,_that.notes,_that.productIds,_that.colour);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( bool forSelf,  String? customerId,  String notes,  List<String> productIds,  String colour)  $default,) {final _that = this;
switch (_that) {
case _SampleInput():
return $default(_that.forSelf,_that.customerId,_that.notes,_that.productIds,_that.colour);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( bool forSelf,  String? customerId,  String notes,  List<String> productIds,  String colour)?  $default,) {final _that = this;
switch (_that) {
case _SampleInput() when $default != null:
return $default(_that.forSelf,_that.customerId,_that.notes,_that.productIds,_that.colour);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _SampleInput implements SampleInput {
  const _SampleInput({required this.forSelf, required this.customerId, required this.notes, required  List<String> productIds, this.colour = ''}): _productIds = productIds;
  factory _SampleInput.fromJson(Map<String, dynamic> json) => _$SampleInputFromJson(json);

@override final  bool forSelf;
@override final  String? customerId;
@override final  String notes;
 final  List<String> _productIds;
@override List<String> get productIds {
  if (_productIds is EqualUnmodifiableListView) return _productIds;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_productIds);
}

@override@JsonKey() final  String colour;

/// Create a copy of SampleInput
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$SampleInputCopyWith<_SampleInput> get copyWith => __$SampleInputCopyWithImpl<_SampleInput>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$SampleInputToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _SampleInput&&(identical(other.forSelf, forSelf) || other.forSelf == forSelf)&&(identical(other.customerId, customerId) || other.customerId == customerId)&&(identical(other.notes, notes) || other.notes == notes)&&const DeepCollectionEquality().equals(other.productIds, _productIds)&&(identical(other.colour, colour) || other.colour == colour));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,forSelf,customerId,notes,const DeepCollectionEquality().hash(_productIds),colour);
}

@override
String toString() {
    return 'SampleInput(forSelf: $forSelf, customerId: $customerId, notes: $notes, productIds: $productIds, colour: $colour)';
}


}

/// @nodoc
abstract mixin class _$SampleInputCopyWith<$Res> implements $SampleInputCopyWith<$Res> {
  factory _$SampleInputCopyWith(_SampleInput value, $Res Function(_SampleInput) _then) = __$SampleInputCopyWithImpl;
@override @useResult
$Res call({
 bool forSelf, String? customerId, String notes, List<String> productIds, String colour
});




}
/// @nodoc
class __$SampleInputCopyWithImpl<$Res>
    implements _$SampleInputCopyWith<$Res> {
  __$SampleInputCopyWithImpl(this._self, this._then);

  final _SampleInput _self;
  final $Res Function(_SampleInput) _then;

/// Create a copy of SampleInput
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? forSelf = null,Object? customerId = freezed,Object? notes = null,Object? productIds = null,Object? colour = null,}) {
  return _then(_SampleInput(
forSelf: null == forSelf ? _self.forSelf : forSelf // ignore: cast_nullable_to_non_nullable
as bool,customerId: freezed == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String?,notes: null == notes ? _self.notes : notes // ignore: cast_nullable_to_non_nullable
as String,productIds: null == productIds ? _self._productIds : productIds // ignore: cast_nullable_to_non_nullable
as List<String>,colour: null == colour ? _self.colour : colour // ignore: cast_nullable_to_non_nullable
as String,
  ));
}


}

// dart format on

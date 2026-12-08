// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'pricelist_input.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$PricelistInput {

 bool get forSelf; String? get customerId; String get notes; List<String> get categoryIds;
/// Create a copy of PricelistInput
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$PricelistInputCopyWith<PricelistInput> get copyWith => _$PricelistInputCopyWithImpl<PricelistInput>(this as PricelistInput, _$identity);

  /// Serializes this PricelistInput to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as PricelistInput;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is PricelistInput&&(identical(other.forSelf, _this.forSelf) || other.forSelf == _this.forSelf)&&(identical(other.customerId, _this.customerId) || other.customerId == _this.customerId)&&(identical(other.notes, _this.notes) || other.notes == _this.notes)&&const DeepCollectionEquality().equals(other.categoryIds, _this.categoryIds));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as PricelistInput;
  return Object.hash(runtimeType,_this.forSelf,_this.customerId,_this.notes,const DeepCollectionEquality().hash(_this.categoryIds));
}

@override
String toString() {
  final _this = this as PricelistInput;
  return 'PricelistInput(forSelf: ${_this.forSelf}, customerId: ${_this.customerId}, notes: ${_this.notes}, categoryIds: ${_this.categoryIds})';
}


}

/// @nodoc
abstract mixin class $PricelistInputCopyWith<$Res>  {
  factory $PricelistInputCopyWith(PricelistInput value, $Res Function(PricelistInput) _then) = _$PricelistInputCopyWithImpl;
@useResult
$Res call({
 bool forSelf, String? customerId, String notes, List<String> categoryIds
});




}
/// @nodoc
class _$PricelistInputCopyWithImpl<$Res>
    implements $PricelistInputCopyWith<$Res> {
  _$PricelistInputCopyWithImpl(this._self, this._then);

  final PricelistInput _self;
  final $Res Function(PricelistInput) _then;

/// Create a copy of PricelistInput
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? forSelf = null,Object? customerId = freezed,Object? notes = null,Object? categoryIds = null,}) {
  return _then(PricelistInput(
forSelf: null == forSelf ? _self.forSelf : forSelf // ignore: cast_nullable_to_non_nullable
as bool,customerId: freezed == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String?,notes: null == notes ? _self.notes : notes // ignore: cast_nullable_to_non_nullable
as String,categoryIds: null == categoryIds ? _self.categoryIds : categoryIds // ignore: cast_nullable_to_non_nullable
as List<String>,
  ));
}

}


/// Adds pattern-matching-related methods to [PricelistInput].
extension PricelistInputPatterns on PricelistInput {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _PricelistInput value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _PricelistInput() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _PricelistInput value)  $default,){
final _that = this;
switch (_that) {
case _PricelistInput():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _PricelistInput value)?  $default,){
final _that = this;
switch (_that) {
case _PricelistInput() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( bool forSelf,  String? customerId,  String notes,  List<String> categoryIds)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _PricelistInput() when $default != null:
return $default(_that.forSelf,_that.customerId,_that.notes,_that.categoryIds);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( bool forSelf,  String? customerId,  String notes,  List<String> categoryIds)  $default,) {final _that = this;
switch (_that) {
case _PricelistInput():
return $default(_that.forSelf,_that.customerId,_that.notes,_that.categoryIds);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( bool forSelf,  String? customerId,  String notes,  List<String> categoryIds)?  $default,) {final _that = this;
switch (_that) {
case _PricelistInput() when $default != null:
return $default(_that.forSelf,_that.customerId,_that.notes,_that.categoryIds);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _PricelistInput implements PricelistInput {
  const _PricelistInput({required this.forSelf, required this.customerId, required this.notes, required  List<String> categoryIds}): _categoryIds = categoryIds;
  factory _PricelistInput.fromJson(Map<String, dynamic> json) => _$PricelistInputFromJson(json);

@override final  bool forSelf;
@override final  String? customerId;
@override final  String notes;
 final  List<String> _categoryIds;
@override List<String> get categoryIds {
  if (_categoryIds is EqualUnmodifiableListView) return _categoryIds;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_categoryIds);
}


/// Create a copy of PricelistInput
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$PricelistInputCopyWith<_PricelistInput> get copyWith => __$PricelistInputCopyWithImpl<_PricelistInput>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$PricelistInputToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _PricelistInput&&(identical(other.forSelf, forSelf) || other.forSelf == forSelf)&&(identical(other.customerId, customerId) || other.customerId == customerId)&&(identical(other.notes, notes) || other.notes == notes)&&const DeepCollectionEquality().equals(other.categoryIds, _categoryIds));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,forSelf,customerId,notes,const DeepCollectionEquality().hash(_categoryIds));
}

@override
String toString() {
    return 'PricelistInput(forSelf: $forSelf, customerId: $customerId, notes: $notes, categoryIds: $categoryIds)';
}


}

/// @nodoc
abstract mixin class _$PricelistInputCopyWith<$Res> implements $PricelistInputCopyWith<$Res> {
  factory _$PricelistInputCopyWith(_PricelistInput value, $Res Function(_PricelistInput) _then) = __$PricelistInputCopyWithImpl;
@override @useResult
$Res call({
 bool forSelf, String? customerId, String notes, List<String> categoryIds
});




}
/// @nodoc
class __$PricelistInputCopyWithImpl<$Res>
    implements _$PricelistInputCopyWith<$Res> {
  __$PricelistInputCopyWithImpl(this._self, this._then);

  final _PricelistInput _self;
  final $Res Function(_PricelistInput) _then;

/// Create a copy of PricelistInput
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? forSelf = null,Object? customerId = freezed,Object? notes = null,Object? categoryIds = null,}) {
  return _then(_PricelistInput(
forSelf: null == forSelf ? _self.forSelf : forSelf // ignore: cast_nullable_to_non_nullable
as bool,customerId: freezed == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String?,notes: null == notes ? _self.notes : notes // ignore: cast_nullable_to_non_nullable
as String,categoryIds: null == categoryIds ? _self._categoryIds : categoryIds // ignore: cast_nullable_to_non_nullable
as List<String>,
  ));
}


}

// dart format on

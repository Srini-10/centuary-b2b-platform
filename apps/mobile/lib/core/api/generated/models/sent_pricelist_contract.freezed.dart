// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'sent_pricelist_contract.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$SentPricelistContract {

 List<SentPricelistCategory> get categories;
/// Create a copy of SentPricelistContract
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$SentPricelistContractCopyWith<SentPricelistContract> get copyWith => _$SentPricelistContractCopyWithImpl<SentPricelistContract>(this as SentPricelistContract, _$identity);

  /// Serializes this SentPricelistContract to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as SentPricelistContract;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is SentPricelistContract&&const DeepCollectionEquality().equals(other.categories, _this.categories));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as SentPricelistContract;
  return Object.hash(runtimeType,const DeepCollectionEquality().hash(_this.categories));
}

@override
String toString() {
  final _this = this as SentPricelistContract;
  return 'SentPricelistContract(categories: ${_this.categories})';
}


}

/// @nodoc
abstract mixin class $SentPricelistContractCopyWith<$Res>  {
  factory $SentPricelistContractCopyWith(SentPricelistContract value, $Res Function(SentPricelistContract) _then) = _$SentPricelistContractCopyWithImpl;
@useResult
$Res call({
 List<SentPricelistCategory> categories
});




}
/// @nodoc
class _$SentPricelistContractCopyWithImpl<$Res>
    implements $SentPricelistContractCopyWith<$Res> {
  _$SentPricelistContractCopyWithImpl(this._self, this._then);

  final SentPricelistContract _self;
  final $Res Function(SentPricelistContract) _then;

/// Create a copy of SentPricelistContract
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? categories = null,}) {
  return _then(SentPricelistContract(
categories: null == categories ? _self.categories : categories // ignore: cast_nullable_to_non_nullable
as List<SentPricelistCategory>,
  ));
}

}


/// Adds pattern-matching-related methods to [SentPricelistContract].
extension SentPricelistContractPatterns on SentPricelistContract {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _SentPricelistContract value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _SentPricelistContract() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _SentPricelistContract value)  $default,){
final _that = this;
switch (_that) {
case _SentPricelistContract():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _SentPricelistContract value)?  $default,){
final _that = this;
switch (_that) {
case _SentPricelistContract() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( List<SentPricelistCategory> categories)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _SentPricelistContract() when $default != null:
return $default(_that.categories);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( List<SentPricelistCategory> categories)  $default,) {final _that = this;
switch (_that) {
case _SentPricelistContract():
return $default(_that.categories);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( List<SentPricelistCategory> categories)?  $default,) {final _that = this;
switch (_that) {
case _SentPricelistContract() when $default != null:
return $default(_that.categories);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _SentPricelistContract implements SentPricelistContract {
  const _SentPricelistContract({required  List<SentPricelistCategory> categories}): _categories = categories;
  factory _SentPricelistContract.fromJson(Map<String, dynamic> json) => _$SentPricelistContractFromJson(json);

 final  List<SentPricelistCategory> _categories;
@override List<SentPricelistCategory> get categories {
  if (_categories is EqualUnmodifiableListView) return _categories;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_categories);
}


/// Create a copy of SentPricelistContract
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$SentPricelistContractCopyWith<_SentPricelistContract> get copyWith => __$SentPricelistContractCopyWithImpl<_SentPricelistContract>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$SentPricelistContractToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _SentPricelistContract&&const DeepCollectionEquality().equals(other.categories, _categories));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,const DeepCollectionEquality().hash(_categories));
}

@override
String toString() {
    return 'SentPricelistContract(categories: $categories)';
}


}

/// @nodoc
abstract mixin class _$SentPricelistContractCopyWith<$Res> implements $SentPricelistContractCopyWith<$Res> {
  factory _$SentPricelistContractCopyWith(_SentPricelistContract value, $Res Function(_SentPricelistContract) _then) = __$SentPricelistContractCopyWithImpl;
@override @useResult
$Res call({
 List<SentPricelistCategory> categories
});




}
/// @nodoc
class __$SentPricelistContractCopyWithImpl<$Res>
    implements _$SentPricelistContractCopyWith<$Res> {
  __$SentPricelistContractCopyWithImpl(this._self, this._then);

  final _SentPricelistContract _self;
  final $Res Function(_SentPricelistContract) _then;

/// Create a copy of SentPricelistContract
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? categories = null,}) {
  return _then(_SentPricelistContract(
categories: null == categories ? _self._categories : categories // ignore: cast_nullable_to_non_nullable
as List<SentPricelistCategory>,
  ));
}


}

// dart format on

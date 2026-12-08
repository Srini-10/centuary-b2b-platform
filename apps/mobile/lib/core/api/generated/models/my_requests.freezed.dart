// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'my_requests.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$MyRequests {

 List<SampleRequest> get samples; List<PricelistRequest> get pricelists;
/// Create a copy of MyRequests
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$MyRequestsCopyWith<MyRequests> get copyWith => _$MyRequestsCopyWithImpl<MyRequests>(this as MyRequests, _$identity);

  /// Serializes this MyRequests to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as MyRequests;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is MyRequests&&const DeepCollectionEquality().equals(other.samples, _this.samples)&&const DeepCollectionEquality().equals(other.pricelists, _this.pricelists));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as MyRequests;
  return Object.hash(runtimeType,const DeepCollectionEquality().hash(_this.samples),const DeepCollectionEquality().hash(_this.pricelists));
}

@override
String toString() {
  final _this = this as MyRequests;
  return 'MyRequests(samples: ${_this.samples}, pricelists: ${_this.pricelists})';
}


}

/// @nodoc
abstract mixin class $MyRequestsCopyWith<$Res>  {
  factory $MyRequestsCopyWith(MyRequests value, $Res Function(MyRequests) _then) = _$MyRequestsCopyWithImpl;
@useResult
$Res call({
 List<SampleRequest> samples, List<PricelistRequest> pricelists
});




}
/// @nodoc
class _$MyRequestsCopyWithImpl<$Res>
    implements $MyRequestsCopyWith<$Res> {
  _$MyRequestsCopyWithImpl(this._self, this._then);

  final MyRequests _self;
  final $Res Function(MyRequests) _then;

/// Create a copy of MyRequests
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? samples = null,Object? pricelists = null,}) {
  return _then(MyRequests(
samples: null == samples ? _self.samples : samples // ignore: cast_nullable_to_non_nullable
as List<SampleRequest>,pricelists: null == pricelists ? _self.pricelists : pricelists // ignore: cast_nullable_to_non_nullable
as List<PricelistRequest>,
  ));
}

}


/// Adds pattern-matching-related methods to [MyRequests].
extension MyRequestsPatterns on MyRequests {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _MyRequests value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _MyRequests() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _MyRequests value)  $default,){
final _that = this;
switch (_that) {
case _MyRequests():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _MyRequests value)?  $default,){
final _that = this;
switch (_that) {
case _MyRequests() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( List<SampleRequest> samples,  List<PricelistRequest> pricelists)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _MyRequests() when $default != null:
return $default(_that.samples,_that.pricelists);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( List<SampleRequest> samples,  List<PricelistRequest> pricelists)  $default,) {final _that = this;
switch (_that) {
case _MyRequests():
return $default(_that.samples,_that.pricelists);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( List<SampleRequest> samples,  List<PricelistRequest> pricelists)?  $default,) {final _that = this;
switch (_that) {
case _MyRequests() when $default != null:
return $default(_that.samples,_that.pricelists);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _MyRequests implements MyRequests {
  const _MyRequests({required  List<SampleRequest> samples, required  List<PricelistRequest> pricelists}): _samples = samples,_pricelists = pricelists;
  factory _MyRequests.fromJson(Map<String, dynamic> json) => _$MyRequestsFromJson(json);

 final  List<SampleRequest> _samples;
@override List<SampleRequest> get samples {
  if (_samples is EqualUnmodifiableListView) return _samples;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_samples);
}

 final  List<PricelistRequest> _pricelists;
@override List<PricelistRequest> get pricelists {
  if (_pricelists is EqualUnmodifiableListView) return _pricelists;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_pricelists);
}


/// Create a copy of MyRequests
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$MyRequestsCopyWith<_MyRequests> get copyWith => __$MyRequestsCopyWithImpl<_MyRequests>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$MyRequestsToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _MyRequests&&const DeepCollectionEquality().equals(other.samples, _samples)&&const DeepCollectionEquality().equals(other.pricelists, _pricelists));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,const DeepCollectionEquality().hash(_samples),const DeepCollectionEquality().hash(_pricelists));
}

@override
String toString() {
    return 'MyRequests(samples: $samples, pricelists: $pricelists)';
}


}

/// @nodoc
abstract mixin class _$MyRequestsCopyWith<$Res> implements $MyRequestsCopyWith<$Res> {
  factory _$MyRequestsCopyWith(_MyRequests value, $Res Function(_MyRequests) _then) = __$MyRequestsCopyWithImpl;
@override @useResult
$Res call({
 List<SampleRequest> samples, List<PricelistRequest> pricelists
});




}
/// @nodoc
class __$MyRequestsCopyWithImpl<$Res>
    implements _$MyRequestsCopyWith<$Res> {
  __$MyRequestsCopyWithImpl(this._self, this._then);

  final _MyRequests _self;
  final $Res Function(_MyRequests) _then;

/// Create a copy of MyRequests
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? samples = null,Object? pricelists = null,}) {
  return _then(_MyRequests(
samples: null == samples ? _self._samples : samples // ignore: cast_nullable_to_non_nullable
as List<SampleRequest>,pricelists: null == pricelists ? _self._pricelists : pricelists // ignore: cast_nullable_to_non_nullable
as List<PricelistRequest>,
  ));
}


}

// dart format on

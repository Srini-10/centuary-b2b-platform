// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'note_entries.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$NoteEntries {

 String get text; DateTime? get at;
/// Create a copy of NoteEntries
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$NoteEntriesCopyWith<NoteEntries> get copyWith => _$NoteEntriesCopyWithImpl<NoteEntries>(this as NoteEntries, _$identity);

  /// Serializes this NoteEntries to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as NoteEntries;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is NoteEntries&&(identical(other.text, _this.text) || other.text == _this.text)&&(identical(other.at, _this.at) || other.at == _this.at));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as NoteEntries;
  return Object.hash(runtimeType,_this.text,_this.at);
}

@override
String toString() {
  final _this = this as NoteEntries;
  return 'NoteEntries(text: ${_this.text}, at: ${_this.at})';
}


}

/// @nodoc
abstract mixin class $NoteEntriesCopyWith<$Res>  {
  factory $NoteEntriesCopyWith(NoteEntries value, $Res Function(NoteEntries) _then) = _$NoteEntriesCopyWithImpl;
@useResult
$Res call({
 String text, DateTime? at
});




}
/// @nodoc
class _$NoteEntriesCopyWithImpl<$Res>
    implements $NoteEntriesCopyWith<$Res> {
  _$NoteEntriesCopyWithImpl(this._self, this._then);

  final NoteEntries _self;
  final $Res Function(NoteEntries) _then;

/// Create a copy of NoteEntries
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? text = null,Object? at = freezed,}) {
  return _then(NoteEntries(
text: null == text ? _self.text : text // ignore: cast_nullable_to_non_nullable
as String,at: freezed == at ? _self.at : at // ignore: cast_nullable_to_non_nullable
as DateTime?,
  ));
}

}


/// Adds pattern-matching-related methods to [NoteEntries].
extension NoteEntriesPatterns on NoteEntries {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _NoteEntries value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _NoteEntries() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _NoteEntries value)  $default,){
final _that = this;
switch (_that) {
case _NoteEntries():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _NoteEntries value)?  $default,){
final _that = this;
switch (_that) {
case _NoteEntries() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String text,  DateTime? at)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _NoteEntries() when $default != null:
return $default(_that.text,_that.at);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String text,  DateTime? at)  $default,) {final _that = this;
switch (_that) {
case _NoteEntries():
return $default(_that.text,_that.at);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String text,  DateTime? at)?  $default,) {final _that = this;
switch (_that) {
case _NoteEntries() when $default != null:
return $default(_that.text,_that.at);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _NoteEntries implements NoteEntries {
  const _NoteEntries({required this.text, required this.at});
  factory _NoteEntries.fromJson(Map<String, dynamic> json) => _$NoteEntriesFromJson(json);

@override final  String text;
@override final  DateTime? at;

/// Create a copy of NoteEntries
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$NoteEntriesCopyWith<_NoteEntries> get copyWith => __$NoteEntriesCopyWithImpl<_NoteEntries>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$NoteEntriesToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _NoteEntries&&(identical(other.text, text) || other.text == text)&&(identical(other.at, at) || other.at == at));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,text,at);
}

@override
String toString() {
    return 'NoteEntries(text: $text, at: $at)';
}


}

/// @nodoc
abstract mixin class _$NoteEntriesCopyWith<$Res> implements $NoteEntriesCopyWith<$Res> {
  factory _$NoteEntriesCopyWith(_NoteEntries value, $Res Function(_NoteEntries) _then) = __$NoteEntriesCopyWithImpl;
@override @useResult
$Res call({
 String text, DateTime? at
});




}
/// @nodoc
class __$NoteEntriesCopyWithImpl<$Res>
    implements _$NoteEntriesCopyWith<$Res> {
  __$NoteEntriesCopyWithImpl(this._self, this._then);

  final _NoteEntries _self;
  final $Res Function(_NoteEntries) _then;

/// Create a copy of NoteEntries
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? text = null,Object? at = freezed,}) {
  return _then(_NoteEntries(
text: null == text ? _self.text : text // ignore: cast_nullable_to_non_nullable
as String,at: freezed == at ? _self.at : at // ignore: cast_nullable_to_non_nullable
as DateTime?,
  ));
}


}

// dart format on

// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'timeline_step.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$TimelineStep {

 OrderStatus get state; bool get done; bool get current; DateTime? get at; List<String> get notes; List<NoteEntries>? get noteEntries;
/// Create a copy of TimelineStep
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$TimelineStepCopyWith<TimelineStep> get copyWith => _$TimelineStepCopyWithImpl<TimelineStep>(this as TimelineStep, _$identity);

  /// Serializes this TimelineStep to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as TimelineStep;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is TimelineStep&&(identical(other.state, _this.state) || other.state == _this.state)&&(identical(other.done, _this.done) || other.done == _this.done)&&(identical(other.current, _this.current) || other.current == _this.current)&&(identical(other.at, _this.at) || other.at == _this.at)&&const DeepCollectionEquality().equals(other.notes, _this.notes)&&const DeepCollectionEquality().equals(other.noteEntries, _this.noteEntries));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as TimelineStep;
  return Object.hash(runtimeType,_this.state,_this.done,_this.current,_this.at,const DeepCollectionEquality().hash(_this.notes),const DeepCollectionEquality().hash(_this.noteEntries));
}

@override
String toString() {
  final _this = this as TimelineStep;
  return 'TimelineStep(state: ${_this.state}, done: ${_this.done}, current: ${_this.current}, at: ${_this.at}, notes: ${_this.notes}, noteEntries: ${_this.noteEntries})';
}


}

/// @nodoc
abstract mixin class $TimelineStepCopyWith<$Res>  {
  factory $TimelineStepCopyWith(TimelineStep value, $Res Function(TimelineStep) _then) = _$TimelineStepCopyWithImpl;
@useResult
$Res call({
 OrderStatus state, bool done, bool current, DateTime? at, List<String> notes, List<NoteEntries>? noteEntries
});




}
/// @nodoc
class _$TimelineStepCopyWithImpl<$Res>
    implements $TimelineStepCopyWith<$Res> {
  _$TimelineStepCopyWithImpl(this._self, this._then);

  final TimelineStep _self;
  final $Res Function(TimelineStep) _then;

/// Create a copy of TimelineStep
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? state = null,Object? done = null,Object? current = null,Object? at = freezed,Object? notes = null,Object? noteEntries = freezed,}) {
  return _then(TimelineStep(
state: null == state ? _self.state : state // ignore: cast_nullable_to_non_nullable
as OrderStatus,done: null == done ? _self.done : done // ignore: cast_nullable_to_non_nullable
as bool,current: null == current ? _self.current : current // ignore: cast_nullable_to_non_nullable
as bool,at: freezed == at ? _self.at : at // ignore: cast_nullable_to_non_nullable
as DateTime?,notes: null == notes ? _self.notes : notes // ignore: cast_nullable_to_non_nullable
as List<String>,noteEntries: freezed == noteEntries ? _self.noteEntries : noteEntries // ignore: cast_nullable_to_non_nullable
as List<NoteEntries>?,
  ));
}

}


/// Adds pattern-matching-related methods to [TimelineStep].
extension TimelineStepPatterns on TimelineStep {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _TimelineStep value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _TimelineStep() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _TimelineStep value)  $default,){
final _that = this;
switch (_that) {
case _TimelineStep():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _TimelineStep value)?  $default,){
final _that = this;
switch (_that) {
case _TimelineStep() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( OrderStatus state,  bool done,  bool current,  DateTime? at,  List<String> notes,  List<NoteEntries>? noteEntries)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _TimelineStep() when $default != null:
return $default(_that.state,_that.done,_that.current,_that.at,_that.notes,_that.noteEntries);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( OrderStatus state,  bool done,  bool current,  DateTime? at,  List<String> notes,  List<NoteEntries>? noteEntries)  $default,) {final _that = this;
switch (_that) {
case _TimelineStep():
return $default(_that.state,_that.done,_that.current,_that.at,_that.notes,_that.noteEntries);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( OrderStatus state,  bool done,  bool current,  DateTime? at,  List<String> notes,  List<NoteEntries>? noteEntries)?  $default,) {final _that = this;
switch (_that) {
case _TimelineStep() when $default != null:
return $default(_that.state,_that.done,_that.current,_that.at,_that.notes,_that.noteEntries);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _TimelineStep implements TimelineStep {
  const _TimelineStep({required this.state, required this.done, required this.current, required this.at, required  List<String> notes,  List<NoteEntries>? noteEntries}): _notes = notes,_noteEntries = noteEntries;
  factory _TimelineStep.fromJson(Map<String, dynamic> json) => _$TimelineStepFromJson(json);

@override final  OrderStatus state;
@override final  bool done;
@override final  bool current;
@override final  DateTime? at;
 final  List<String> _notes;
@override List<String> get notes {
  if (_notes is EqualUnmodifiableListView) return _notes;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_notes);
}

 final  List<NoteEntries>? _noteEntries;
@override List<NoteEntries>? get noteEntries {
  final value = _noteEntries;
  if (value == null) return null;
  if (_noteEntries is EqualUnmodifiableListView) return _noteEntries;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(value);
}


/// Create a copy of TimelineStep
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$TimelineStepCopyWith<_TimelineStep> get copyWith => __$TimelineStepCopyWithImpl<_TimelineStep>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$TimelineStepToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _TimelineStep&&(identical(other.state, state) || other.state == state)&&(identical(other.done, done) || other.done == done)&&(identical(other.current, current) || other.current == current)&&(identical(other.at, at) || other.at == at)&&const DeepCollectionEquality().equals(other.notes, _notes)&&const DeepCollectionEquality().equals(other.noteEntries, _noteEntries));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,state,done,current,at,const DeepCollectionEquality().hash(_notes),const DeepCollectionEquality().hash(_noteEntries));
}

@override
String toString() {
    return 'TimelineStep(state: $state, done: $done, current: $current, at: $at, notes: $notes, noteEntries: $noteEntries)';
}


}

/// @nodoc
abstract mixin class _$TimelineStepCopyWith<$Res> implements $TimelineStepCopyWith<$Res> {
  factory _$TimelineStepCopyWith(_TimelineStep value, $Res Function(_TimelineStep) _then) = __$TimelineStepCopyWithImpl;
@override @useResult
$Res call({
 OrderStatus state, bool done, bool current, DateTime? at, List<String> notes, List<NoteEntries>? noteEntries
});




}
/// @nodoc
class __$TimelineStepCopyWithImpl<$Res>
    implements _$TimelineStepCopyWith<$Res> {
  __$TimelineStepCopyWithImpl(this._self, this._then);

  final _TimelineStep _self;
  final $Res Function(_TimelineStep) _then;

/// Create a copy of TimelineStep
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? state = null,Object? done = null,Object? current = null,Object? at = freezed,Object? notes = null,Object? noteEntries = freezed,}) {
  return _then(_TimelineStep(
state: null == state ? _self.state : state // ignore: cast_nullable_to_non_nullable
as OrderStatus,done: null == done ? _self.done : done // ignore: cast_nullable_to_non_nullable
as bool,current: null == current ? _self.current : current // ignore: cast_nullable_to_non_nullable
as bool,at: freezed == at ? _self.at : at // ignore: cast_nullable_to_non_nullable
as DateTime?,notes: null == notes ? _self._notes : notes // ignore: cast_nullable_to_non_nullable
as List<String>,noteEntries: freezed == noteEntries ? _self._noteEntries : noteEntries // ignore: cast_nullable_to_non_nullable
as List<NoteEntries>?,
  ));
}


}

// dart format on

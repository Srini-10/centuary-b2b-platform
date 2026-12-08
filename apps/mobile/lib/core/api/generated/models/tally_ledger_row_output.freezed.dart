// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'tally_ledger_row_output.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$TallyLedgerRowOutput {

 String get label; num get amount; TallyLedgerRowOutputKind get kind; num get pct;
/// Create a copy of TallyLedgerRowOutput
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$TallyLedgerRowOutputCopyWith<TallyLedgerRowOutput> get copyWith => _$TallyLedgerRowOutputCopyWithImpl<TallyLedgerRowOutput>(this as TallyLedgerRowOutput, _$identity);

  /// Serializes this TallyLedgerRowOutput to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as TallyLedgerRowOutput;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is TallyLedgerRowOutput&&(identical(other.label, _this.label) || other.label == _this.label)&&(identical(other.amount, _this.amount) || other.amount == _this.amount)&&(identical(other.kind, _this.kind) || other.kind == _this.kind)&&(identical(other.pct, _this.pct) || other.pct == _this.pct));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as TallyLedgerRowOutput;
  return Object.hash(runtimeType,_this.label,_this.amount,_this.kind,_this.pct);
}

@override
String toString() {
  final _this = this as TallyLedgerRowOutput;
  return 'TallyLedgerRowOutput(label: ${_this.label}, amount: ${_this.amount}, kind: ${_this.kind}, pct: ${_this.pct})';
}


}

/// @nodoc
abstract mixin class $TallyLedgerRowOutputCopyWith<$Res>  {
  factory $TallyLedgerRowOutputCopyWith(TallyLedgerRowOutput value, $Res Function(TallyLedgerRowOutput) _then) = _$TallyLedgerRowOutputCopyWithImpl;
@useResult
$Res call({
 String label, num amount, TallyLedgerRowOutputKind kind, num pct
});




}
/// @nodoc
class _$TallyLedgerRowOutputCopyWithImpl<$Res>
    implements $TallyLedgerRowOutputCopyWith<$Res> {
  _$TallyLedgerRowOutputCopyWithImpl(this._self, this._then);

  final TallyLedgerRowOutput _self;
  final $Res Function(TallyLedgerRowOutput) _then;

/// Create a copy of TallyLedgerRowOutput
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? label = null,Object? amount = null,Object? kind = null,Object? pct = null,}) {
  return _then(TallyLedgerRowOutput(
label: null == label ? _self.label : label // ignore: cast_nullable_to_non_nullable
as String,amount: null == amount ? _self.amount : amount // ignore: cast_nullable_to_non_nullable
as num,kind: null == kind ? _self.kind : kind // ignore: cast_nullable_to_non_nullable
as TallyLedgerRowOutputKind,pct: null == pct ? _self.pct : pct // ignore: cast_nullable_to_non_nullable
as num,
  ));
}

}


/// Adds pattern-matching-related methods to [TallyLedgerRowOutput].
extension TallyLedgerRowOutputPatterns on TallyLedgerRowOutput {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _TallyLedgerRowOutput value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _TallyLedgerRowOutput() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _TallyLedgerRowOutput value)  $default,){
final _that = this;
switch (_that) {
case _TallyLedgerRowOutput():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _TallyLedgerRowOutput value)?  $default,){
final _that = this;
switch (_that) {
case _TallyLedgerRowOutput() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String label,  num amount,  TallyLedgerRowOutputKind kind,  num pct)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _TallyLedgerRowOutput() when $default != null:
return $default(_that.label,_that.amount,_that.kind,_that.pct);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String label,  num amount,  TallyLedgerRowOutputKind kind,  num pct)  $default,) {final _that = this;
switch (_that) {
case _TallyLedgerRowOutput():
return $default(_that.label,_that.amount,_that.kind,_that.pct);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String label,  num amount,  TallyLedgerRowOutputKind kind,  num pct)?  $default,) {final _that = this;
switch (_that) {
case _TallyLedgerRowOutput() when $default != null:
return $default(_that.label,_that.amount,_that.kind,_that.pct);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _TallyLedgerRowOutput implements TallyLedgerRowOutput {
  const _TallyLedgerRowOutput({required this.label, required this.amount, required this.kind, this.pct = 0});
  factory _TallyLedgerRowOutput.fromJson(Map<String, dynamic> json) => _$TallyLedgerRowOutputFromJson(json);

@override final  String label;
@override final  num amount;
@override final  TallyLedgerRowOutputKind kind;
@override@JsonKey() final  num pct;

/// Create a copy of TallyLedgerRowOutput
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$TallyLedgerRowOutputCopyWith<_TallyLedgerRowOutput> get copyWith => __$TallyLedgerRowOutputCopyWithImpl<_TallyLedgerRowOutput>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$TallyLedgerRowOutputToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _TallyLedgerRowOutput&&(identical(other.label, label) || other.label == label)&&(identical(other.amount, amount) || other.amount == amount)&&(identical(other.kind, kind) || other.kind == kind)&&(identical(other.pct, pct) || other.pct == pct));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,label,amount,kind,pct);
}

@override
String toString() {
    return 'TallyLedgerRowOutput(label: $label, amount: $amount, kind: $kind, pct: $pct)';
}


}

/// @nodoc
abstract mixin class _$TallyLedgerRowOutputCopyWith<$Res> implements $TallyLedgerRowOutputCopyWith<$Res> {
  factory _$TallyLedgerRowOutputCopyWith(_TallyLedgerRowOutput value, $Res Function(_TallyLedgerRowOutput) _then) = __$TallyLedgerRowOutputCopyWithImpl;
@override @useResult
$Res call({
 String label, num amount, TallyLedgerRowOutputKind kind, num pct
});




}
/// @nodoc
class __$TallyLedgerRowOutputCopyWithImpl<$Res>
    implements _$TallyLedgerRowOutputCopyWith<$Res> {
  __$TallyLedgerRowOutputCopyWithImpl(this._self, this._then);

  final _TallyLedgerRowOutput _self;
  final $Res Function(_TallyLedgerRowOutput) _then;

/// Create a copy of TallyLedgerRowOutput
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? label = null,Object? amount = null,Object? kind = null,Object? pct = null,}) {
  return _then(_TallyLedgerRowOutput(
label: null == label ? _self.label : label // ignore: cast_nullable_to_non_nullable
as String,amount: null == amount ? _self.amount : amount // ignore: cast_nullable_to_non_nullable
as num,kind: null == kind ? _self.kind : kind // ignore: cast_nullable_to_non_nullable
as TallyLedgerRowOutputKind,pct: null == pct ? _self.pct : pct // ignore: cast_nullable_to_non_nullable
as num,
  ));
}


}

// dart format on

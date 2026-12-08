// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'my_invoices.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$MyInvoices {

 List<MyInvoice> get items; bool get remindersOn;
/// Create a copy of MyInvoices
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$MyInvoicesCopyWith<MyInvoices> get copyWith => _$MyInvoicesCopyWithImpl<MyInvoices>(this as MyInvoices, _$identity);

  /// Serializes this MyInvoices to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as MyInvoices;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is MyInvoices&&const DeepCollectionEquality().equals(other.items, _this.items)&&(identical(other.remindersOn, _this.remindersOn) || other.remindersOn == _this.remindersOn));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as MyInvoices;
  return Object.hash(runtimeType,const DeepCollectionEquality().hash(_this.items),_this.remindersOn);
}

@override
String toString() {
  final _this = this as MyInvoices;
  return 'MyInvoices(items: ${_this.items}, remindersOn: ${_this.remindersOn})';
}


}

/// @nodoc
abstract mixin class $MyInvoicesCopyWith<$Res>  {
  factory $MyInvoicesCopyWith(MyInvoices value, $Res Function(MyInvoices) _then) = _$MyInvoicesCopyWithImpl;
@useResult
$Res call({
 List<MyInvoice> items, bool remindersOn
});




}
/// @nodoc
class _$MyInvoicesCopyWithImpl<$Res>
    implements $MyInvoicesCopyWith<$Res> {
  _$MyInvoicesCopyWithImpl(this._self, this._then);

  final MyInvoices _self;
  final $Res Function(MyInvoices) _then;

/// Create a copy of MyInvoices
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? items = null,Object? remindersOn = null,}) {
  return _then(MyInvoices(
items: null == items ? _self.items : items // ignore: cast_nullable_to_non_nullable
as List<MyInvoice>,remindersOn: null == remindersOn ? _self.remindersOn : remindersOn // ignore: cast_nullable_to_non_nullable
as bool,
  ));
}

}


/// Adds pattern-matching-related methods to [MyInvoices].
extension MyInvoicesPatterns on MyInvoices {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _MyInvoices value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _MyInvoices() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _MyInvoices value)  $default,){
final _that = this;
switch (_that) {
case _MyInvoices():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _MyInvoices value)?  $default,){
final _that = this;
switch (_that) {
case _MyInvoices() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( List<MyInvoice> items,  bool remindersOn)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _MyInvoices() when $default != null:
return $default(_that.items,_that.remindersOn);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( List<MyInvoice> items,  bool remindersOn)  $default,) {final _that = this;
switch (_that) {
case _MyInvoices():
return $default(_that.items,_that.remindersOn);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( List<MyInvoice> items,  bool remindersOn)?  $default,) {final _that = this;
switch (_that) {
case _MyInvoices() when $default != null:
return $default(_that.items,_that.remindersOn);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _MyInvoices implements MyInvoices {
  const _MyInvoices({required  List<MyInvoice> items, required this.remindersOn}): _items = items;
  factory _MyInvoices.fromJson(Map<String, dynamic> json) => _$MyInvoicesFromJson(json);

 final  List<MyInvoice> _items;
@override List<MyInvoice> get items {
  if (_items is EqualUnmodifiableListView) return _items;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_items);
}

@override final  bool remindersOn;

/// Create a copy of MyInvoices
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$MyInvoicesCopyWith<_MyInvoices> get copyWith => __$MyInvoicesCopyWithImpl<_MyInvoices>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$MyInvoicesToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _MyInvoices&&const DeepCollectionEquality().equals(other.items, _items)&&(identical(other.remindersOn, remindersOn) || other.remindersOn == remindersOn));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,const DeepCollectionEquality().hash(_items),remindersOn);
}

@override
String toString() {
    return 'MyInvoices(items: $items, remindersOn: $remindersOn)';
}


}

/// @nodoc
abstract mixin class _$MyInvoicesCopyWith<$Res> implements $MyInvoicesCopyWith<$Res> {
  factory _$MyInvoicesCopyWith(_MyInvoices value, $Res Function(_MyInvoices) _then) = __$MyInvoicesCopyWithImpl;
@override @useResult
$Res call({
 List<MyInvoice> items, bool remindersOn
});




}
/// @nodoc
class __$MyInvoicesCopyWithImpl<$Res>
    implements _$MyInvoicesCopyWith<$Res> {
  __$MyInvoicesCopyWithImpl(this._self, this._then);

  final _MyInvoices _self;
  final $Res Function(_MyInvoices) _then;

/// Create a copy of MyInvoices
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? items = null,Object? remindersOn = null,}) {
  return _then(_MyInvoices(
items: null == items ? _self._items : items // ignore: cast_nullable_to_non_nullable
as List<MyInvoice>,remindersOn: null == remindersOn ? _self.remindersOn : remindersOn // ignore: cast_nullable_to_non_nullable
as bool,
  ));
}


}

// dart format on

// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'proforma_page.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$ProformaPage {

 List<ProformaRow> get items; int get total;
/// Create a copy of ProformaPage
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$ProformaPageCopyWith<ProformaPage> get copyWith => _$ProformaPageCopyWithImpl<ProformaPage>(this as ProformaPage, _$identity);

  /// Serializes this ProformaPage to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as ProformaPage;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is ProformaPage&&const DeepCollectionEquality().equals(other.items, _this.items)&&(identical(other.total, _this.total) || other.total == _this.total));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as ProformaPage;
  return Object.hash(runtimeType,const DeepCollectionEquality().hash(_this.items),_this.total);
}

@override
String toString() {
  final _this = this as ProformaPage;
  return 'ProformaPage(items: ${_this.items}, total: ${_this.total})';
}


}

/// @nodoc
abstract mixin class $ProformaPageCopyWith<$Res>  {
  factory $ProformaPageCopyWith(ProformaPage value, $Res Function(ProformaPage) _then) = _$ProformaPageCopyWithImpl;
@useResult
$Res call({
 List<ProformaRow> items, int total
});




}
/// @nodoc
class _$ProformaPageCopyWithImpl<$Res>
    implements $ProformaPageCopyWith<$Res> {
  _$ProformaPageCopyWithImpl(this._self, this._then);

  final ProformaPage _self;
  final $Res Function(ProformaPage) _then;

/// Create a copy of ProformaPage
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? items = null,Object? total = null,}) {
  return _then(ProformaPage(
items: null == items ? _self.items : items // ignore: cast_nullable_to_non_nullable
as List<ProformaRow>,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as int,
  ));
}

}


/// Adds pattern-matching-related methods to [ProformaPage].
extension ProformaPagePatterns on ProformaPage {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _ProformaPage value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _ProformaPage() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _ProformaPage value)  $default,){
final _that = this;
switch (_that) {
case _ProformaPage():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _ProformaPage value)?  $default,){
final _that = this;
switch (_that) {
case _ProformaPage() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( List<ProformaRow> items,  int total)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _ProformaPage() when $default != null:
return $default(_that.items,_that.total);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( List<ProformaRow> items,  int total)  $default,) {final _that = this;
switch (_that) {
case _ProformaPage():
return $default(_that.items,_that.total);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( List<ProformaRow> items,  int total)?  $default,) {final _that = this;
switch (_that) {
case _ProformaPage() when $default != null:
return $default(_that.items,_that.total);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _ProformaPage implements ProformaPage {
  const _ProformaPage({required  List<ProformaRow> items, required this.total}): _items = items;
  factory _ProformaPage.fromJson(Map<String, dynamic> json) => _$ProformaPageFromJson(json);

 final  List<ProformaRow> _items;
@override List<ProformaRow> get items {
  if (_items is EqualUnmodifiableListView) return _items;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_items);
}

@override final  int total;

/// Create a copy of ProformaPage
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$ProformaPageCopyWith<_ProformaPage> get copyWith => __$ProformaPageCopyWithImpl<_ProformaPage>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$ProformaPageToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _ProformaPage&&const DeepCollectionEquality().equals(other.items, _items)&&(identical(other.total, total) || other.total == total));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,const DeepCollectionEquality().hash(_items),total);
}

@override
String toString() {
    return 'ProformaPage(items: $items, total: $total)';
}


}

/// @nodoc
abstract mixin class _$ProformaPageCopyWith<$Res> implements $ProformaPageCopyWith<$Res> {
  factory _$ProformaPageCopyWith(_ProformaPage value, $Res Function(_ProformaPage) _then) = __$ProformaPageCopyWithImpl;
@override @useResult
$Res call({
 List<ProformaRow> items, int total
});




}
/// @nodoc
class __$ProformaPageCopyWithImpl<$Res>
    implements _$ProformaPageCopyWith<$Res> {
  __$ProformaPageCopyWithImpl(this._self, this._then);

  final _ProformaPage _self;
  final $Res Function(_ProformaPage) _then;

/// Create a copy of ProformaPage
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? items = null,Object? total = null,}) {
  return _then(_ProformaPage(
items: null == items ? _self._items : items // ignore: cast_nullable_to_non_nullable
as List<ProformaRow>,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as int,
  ));
}


}

// dart format on

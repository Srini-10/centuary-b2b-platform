// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'my_order_page.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$MyOrderPage {

 List<MyOrder> get items; int get total;
/// Create a copy of MyOrderPage
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$MyOrderPageCopyWith<MyOrderPage> get copyWith => _$MyOrderPageCopyWithImpl<MyOrderPage>(this as MyOrderPage, _$identity);

  /// Serializes this MyOrderPage to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as MyOrderPage;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is MyOrderPage&&const DeepCollectionEquality().equals(other.items, _this.items)&&(identical(other.total, _this.total) || other.total == _this.total));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as MyOrderPage;
  return Object.hash(runtimeType,const DeepCollectionEquality().hash(_this.items),_this.total);
}

@override
String toString() {
  final _this = this as MyOrderPage;
  return 'MyOrderPage(items: ${_this.items}, total: ${_this.total})';
}


}

/// @nodoc
abstract mixin class $MyOrderPageCopyWith<$Res>  {
  factory $MyOrderPageCopyWith(MyOrderPage value, $Res Function(MyOrderPage) _then) = _$MyOrderPageCopyWithImpl;
@useResult
$Res call({
 List<MyOrder> items, int total
});




}
/// @nodoc
class _$MyOrderPageCopyWithImpl<$Res>
    implements $MyOrderPageCopyWith<$Res> {
  _$MyOrderPageCopyWithImpl(this._self, this._then);

  final MyOrderPage _self;
  final $Res Function(MyOrderPage) _then;

/// Create a copy of MyOrderPage
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? items = null,Object? total = null,}) {
  return _then(MyOrderPage(
items: null == items ? _self.items : items // ignore: cast_nullable_to_non_nullable
as List<MyOrder>,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as int,
  ));
}

}


/// Adds pattern-matching-related methods to [MyOrderPage].
extension MyOrderPagePatterns on MyOrderPage {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _MyOrderPage value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _MyOrderPage() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _MyOrderPage value)  $default,){
final _that = this;
switch (_that) {
case _MyOrderPage():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _MyOrderPage value)?  $default,){
final _that = this;
switch (_that) {
case _MyOrderPage() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( List<MyOrder> items,  int total)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _MyOrderPage() when $default != null:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( List<MyOrder> items,  int total)  $default,) {final _that = this;
switch (_that) {
case _MyOrderPage():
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( List<MyOrder> items,  int total)?  $default,) {final _that = this;
switch (_that) {
case _MyOrderPage() when $default != null:
return $default(_that.items,_that.total);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _MyOrderPage implements MyOrderPage {
  const _MyOrderPage({required  List<MyOrder> items, required this.total}): _items = items;
  factory _MyOrderPage.fromJson(Map<String, dynamic> json) => _$MyOrderPageFromJson(json);

 final  List<MyOrder> _items;
@override List<MyOrder> get items {
  if (_items is EqualUnmodifiableListView) return _items;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_items);
}

@override final  int total;

/// Create a copy of MyOrderPage
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$MyOrderPageCopyWith<_MyOrderPage> get copyWith => __$MyOrderPageCopyWithImpl<_MyOrderPage>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$MyOrderPageToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _MyOrderPage&&const DeepCollectionEquality().equals(other.items, _items)&&(identical(other.total, total) || other.total == total));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,const DeepCollectionEquality().hash(_items),total);
}

@override
String toString() {
    return 'MyOrderPage(items: $items, total: $total)';
}


}

/// @nodoc
abstract mixin class _$MyOrderPageCopyWith<$Res> implements $MyOrderPageCopyWith<$Res> {
  factory _$MyOrderPageCopyWith(_MyOrderPage value, $Res Function(_MyOrderPage) _then) = __$MyOrderPageCopyWithImpl;
@override @useResult
$Res call({
 List<MyOrder> items, int total
});




}
/// @nodoc
class __$MyOrderPageCopyWithImpl<$Res>
    implements _$MyOrderPageCopyWith<$Res> {
  __$MyOrderPageCopyWithImpl(this._self, this._then);

  final _MyOrderPage _self;
  final $Res Function(_MyOrderPage) _then;

/// Create a copy of MyOrderPage
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? items = null,Object? total = null,}) {
  return _then(_MyOrderPage(
items: null == items ? _self._items : items // ignore: cast_nullable_to_non_nullable
as List<MyOrder>,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as int,
  ));
}


}

// dart format on

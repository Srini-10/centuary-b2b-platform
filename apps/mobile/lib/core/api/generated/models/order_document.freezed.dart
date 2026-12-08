// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'order_document.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$OrderDocument {

 String get id; InvoiceSource get source; String get ref; String? get slipId; String? get slipRef;
/// Create a copy of OrderDocument
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$OrderDocumentCopyWith<OrderDocument> get copyWith => _$OrderDocumentCopyWithImpl<OrderDocument>(this as OrderDocument, _$identity);

  /// Serializes this OrderDocument to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as OrderDocument;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is OrderDocument&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.source, _this.source) || other.source == _this.source)&&(identical(other.ref, _this.ref) || other.ref == _this.ref)&&(identical(other.slipId, _this.slipId) || other.slipId == _this.slipId)&&(identical(other.slipRef, _this.slipRef) || other.slipRef == _this.slipRef));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as OrderDocument;
  return Object.hash(runtimeType,_this.id,_this.source,_this.ref,_this.slipId,_this.slipRef);
}

@override
String toString() {
  final _this = this as OrderDocument;
  return 'OrderDocument(id: ${_this.id}, source: ${_this.source}, ref: ${_this.ref}, slipId: ${_this.slipId}, slipRef: ${_this.slipRef})';
}


}

/// @nodoc
abstract mixin class $OrderDocumentCopyWith<$Res>  {
  factory $OrderDocumentCopyWith(OrderDocument value, $Res Function(OrderDocument) _then) = _$OrderDocumentCopyWithImpl;
@useResult
$Res call({
 String id, InvoiceSource source, String ref, String? slipId, String? slipRef
});




}
/// @nodoc
class _$OrderDocumentCopyWithImpl<$Res>
    implements $OrderDocumentCopyWith<$Res> {
  _$OrderDocumentCopyWithImpl(this._self, this._then);

  final OrderDocument _self;
  final $Res Function(OrderDocument) _then;

/// Create a copy of OrderDocument
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? source = null,Object? ref = null,Object? slipId = freezed,Object? slipRef = freezed,}) {
  return _then(OrderDocument(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,source: null == source ? _self.source : source // ignore: cast_nullable_to_non_nullable
as InvoiceSource,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,slipId: freezed == slipId ? _self.slipId : slipId // ignore: cast_nullable_to_non_nullable
as String?,slipRef: freezed == slipRef ? _self.slipRef : slipRef // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}

}


/// Adds pattern-matching-related methods to [OrderDocument].
extension OrderDocumentPatterns on OrderDocument {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _OrderDocument value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _OrderDocument() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _OrderDocument value)  $default,){
final _that = this;
switch (_that) {
case _OrderDocument():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _OrderDocument value)?  $default,){
final _that = this;
switch (_that) {
case _OrderDocument() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  InvoiceSource source,  String ref,  String? slipId,  String? slipRef)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _OrderDocument() when $default != null:
return $default(_that.id,_that.source,_that.ref,_that.slipId,_that.slipRef);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  InvoiceSource source,  String ref,  String? slipId,  String? slipRef)  $default,) {final _that = this;
switch (_that) {
case _OrderDocument():
return $default(_that.id,_that.source,_that.ref,_that.slipId,_that.slipRef);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  InvoiceSource source,  String ref,  String? slipId,  String? slipRef)?  $default,) {final _that = this;
switch (_that) {
case _OrderDocument() when $default != null:
return $default(_that.id,_that.source,_that.ref,_that.slipId,_that.slipRef);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _OrderDocument implements OrderDocument {
  const _OrderDocument({required this.id, required this.source, required this.ref, required this.slipId, required this.slipRef});
  factory _OrderDocument.fromJson(Map<String, dynamic> json) => _$OrderDocumentFromJson(json);

@override final  String id;
@override final  InvoiceSource source;
@override final  String ref;
@override final  String? slipId;
@override final  String? slipRef;

/// Create a copy of OrderDocument
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$OrderDocumentCopyWith<_OrderDocument> get copyWith => __$OrderDocumentCopyWithImpl<_OrderDocument>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$OrderDocumentToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _OrderDocument&&(identical(other.id, id) || other.id == id)&&(identical(other.source, source) || other.source == source)&&(identical(other.ref, ref) || other.ref == ref)&&(identical(other.slipId, slipId) || other.slipId == slipId)&&(identical(other.slipRef, slipRef) || other.slipRef == slipRef));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,source,ref,slipId,slipRef);
}

@override
String toString() {
    return 'OrderDocument(id: $id, source: $source, ref: $ref, slipId: $slipId, slipRef: $slipRef)';
}


}

/// @nodoc
abstract mixin class _$OrderDocumentCopyWith<$Res> implements $OrderDocumentCopyWith<$Res> {
  factory _$OrderDocumentCopyWith(_OrderDocument value, $Res Function(_OrderDocument) _then) = __$OrderDocumentCopyWithImpl;
@override @useResult
$Res call({
 String id, InvoiceSource source, String ref, String? slipId, String? slipRef
});




}
/// @nodoc
class __$OrderDocumentCopyWithImpl<$Res>
    implements _$OrderDocumentCopyWith<$Res> {
  __$OrderDocumentCopyWithImpl(this._self, this._then);

  final _OrderDocument _self;
  final $Res Function(_OrderDocument) _then;

/// Create a copy of OrderDocument
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? source = null,Object? ref = null,Object? slipId = freezed,Object? slipRef = freezed,}) {
  return _then(_OrderDocument(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,source: null == source ? _self.source : source // ignore: cast_nullable_to_non_nullable
as InvoiceSource,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,slipId: freezed == slipId ? _self.slipId : slipId // ignore: cast_nullable_to_non_nullable
as String?,slipRef: freezed == slipRef ? _self.slipRef : slipRef // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}


}

// dart format on

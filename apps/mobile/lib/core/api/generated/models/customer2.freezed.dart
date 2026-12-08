// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'customer2.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$Customer2 {

 String? get id; String get business; String get address; String? get gstNo; String get city; String? get agentName;
/// Create a copy of Customer2
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$Customer2CopyWith<Customer2> get copyWith => _$Customer2CopyWithImpl<Customer2>(this as Customer2, _$identity);

  /// Serializes this Customer2 to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as Customer2;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is Customer2&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.business, _this.business) || other.business == _this.business)&&(identical(other.address, _this.address) || other.address == _this.address)&&(identical(other.gstNo, _this.gstNo) || other.gstNo == _this.gstNo)&&(identical(other.city, _this.city) || other.city == _this.city)&&(identical(other.agentName, _this.agentName) || other.agentName == _this.agentName));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as Customer2;
  return Object.hash(runtimeType,_this.id,_this.business,_this.address,_this.gstNo,_this.city,_this.agentName);
}

@override
String toString() {
  final _this = this as Customer2;
  return 'Customer2(id: ${_this.id}, business: ${_this.business}, address: ${_this.address}, gstNo: ${_this.gstNo}, city: ${_this.city}, agentName: ${_this.agentName})';
}


}

/// @nodoc
abstract mixin class $Customer2CopyWith<$Res>  {
  factory $Customer2CopyWith(Customer2 value, $Res Function(Customer2) _then) = _$Customer2CopyWithImpl;
@useResult
$Res call({
 String? id, String business, String address, String? gstNo, String city, String? agentName
});




}
/// @nodoc
class _$Customer2CopyWithImpl<$Res>
    implements $Customer2CopyWith<$Res> {
  _$Customer2CopyWithImpl(this._self, this._then);

  final Customer2 _self;
  final $Res Function(Customer2) _then;

/// Create a copy of Customer2
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = freezed,Object? business = null,Object? address = null,Object? gstNo = freezed,Object? city = null,Object? agentName = freezed,}) {
  return _then(Customer2(
id: freezed == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String?,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,address: null == address ? _self.address : address // ignore: cast_nullable_to_non_nullable
as String,gstNo: freezed == gstNo ? _self.gstNo : gstNo // ignore: cast_nullable_to_non_nullable
as String?,city: null == city ? _self.city : city // ignore: cast_nullable_to_non_nullable
as String,agentName: freezed == agentName ? _self.agentName : agentName // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}

}


/// Adds pattern-matching-related methods to [Customer2].
extension Customer2Patterns on Customer2 {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _Customer2 value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _Customer2() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _Customer2 value)  $default,){
final _that = this;
switch (_that) {
case _Customer2():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _Customer2 value)?  $default,){
final _that = this;
switch (_that) {
case _Customer2() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String? id,  String business,  String address,  String? gstNo,  String city,  String? agentName)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _Customer2() when $default != null:
return $default(_that.id,_that.business,_that.address,_that.gstNo,_that.city,_that.agentName);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String? id,  String business,  String address,  String? gstNo,  String city,  String? agentName)  $default,) {final _that = this;
switch (_that) {
case _Customer2():
return $default(_that.id,_that.business,_that.address,_that.gstNo,_that.city,_that.agentName);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String? id,  String business,  String address,  String? gstNo,  String city,  String? agentName)?  $default,) {final _that = this;
switch (_that) {
case _Customer2() when $default != null:
return $default(_that.id,_that.business,_that.address,_that.gstNo,_that.city,_that.agentName);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _Customer2 implements Customer2 {
  const _Customer2({required this.id, required this.business, required this.address, required this.gstNo, required this.city, required this.agentName});
  factory _Customer2.fromJson(Map<String, dynamic> json) => _$Customer2FromJson(json);

@override final  String? id;
@override final  String business;
@override final  String address;
@override final  String? gstNo;
@override final  String city;
@override final  String? agentName;

/// Create a copy of Customer2
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$Customer2CopyWith<_Customer2> get copyWith => __$Customer2CopyWithImpl<_Customer2>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$Customer2ToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _Customer2&&(identical(other.id, id) || other.id == id)&&(identical(other.business, business) || other.business == business)&&(identical(other.address, address) || other.address == address)&&(identical(other.gstNo, gstNo) || other.gstNo == gstNo)&&(identical(other.city, city) || other.city == city)&&(identical(other.agentName, agentName) || other.agentName == agentName));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,business,address,gstNo,city,agentName);
}

@override
String toString() {
    return 'Customer2(id: $id, business: $business, address: $address, gstNo: $gstNo, city: $city, agentName: $agentName)';
}


}

/// @nodoc
abstract mixin class _$Customer2CopyWith<$Res> implements $Customer2CopyWith<$Res> {
  factory _$Customer2CopyWith(_Customer2 value, $Res Function(_Customer2) _then) = __$Customer2CopyWithImpl;
@override @useResult
$Res call({
 String? id, String business, String address, String? gstNo, String city, String? agentName
});




}
/// @nodoc
class __$Customer2CopyWithImpl<$Res>
    implements _$Customer2CopyWith<$Res> {
  __$Customer2CopyWithImpl(this._self, this._then);

  final _Customer2 _self;
  final $Res Function(_Customer2) _then;

/// Create a copy of Customer2
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = freezed,Object? business = null,Object? address = null,Object? gstNo = freezed,Object? city = null,Object? agentName = freezed,}) {
  return _then(_Customer2(
id: freezed == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String?,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,address: null == address ? _self.address : address // ignore: cast_nullable_to_non_nullable
as String,gstNo: freezed == gstNo ? _self.gstNo : gstNo // ignore: cast_nullable_to_non_nullable
as String?,city: null == city ? _self.city : city // ignore: cast_nullable_to_non_nullable
as String,agentName: freezed == agentName ? _self.agentName : agentName // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}


}

// dart format on

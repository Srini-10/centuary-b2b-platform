// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'sample_request.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$SampleRequest {

 String get id; String get ref; DateTime get createdAt; bool get forSelf; String? get customerId; String? get business; String? get agentId; String? get agentName; String get notes; String get raisedBy; List<SampleProduct> get products; String get colour; SampleStatus get status; String? get contact; String? get mobile; String? get city; String? get address; DateTime? get dispatchedAt;
/// Create a copy of SampleRequest
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$SampleRequestCopyWith<SampleRequest> get copyWith => _$SampleRequestCopyWithImpl<SampleRequest>(this as SampleRequest, _$identity);

  /// Serializes this SampleRequest to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as SampleRequest;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is SampleRequest&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.ref, _this.ref) || other.ref == _this.ref)&&(identical(other.createdAt, _this.createdAt) || other.createdAt == _this.createdAt)&&(identical(other.forSelf, _this.forSelf) || other.forSelf == _this.forSelf)&&(identical(other.customerId, _this.customerId) || other.customerId == _this.customerId)&&(identical(other.business, _this.business) || other.business == _this.business)&&(identical(other.agentId, _this.agentId) || other.agentId == _this.agentId)&&(identical(other.agentName, _this.agentName) || other.agentName == _this.agentName)&&(identical(other.notes, _this.notes) || other.notes == _this.notes)&&(identical(other.raisedBy, _this.raisedBy) || other.raisedBy == _this.raisedBy)&&const DeepCollectionEquality().equals(other.products, _this.products)&&(identical(other.colour, _this.colour) || other.colour == _this.colour)&&(identical(other.status, _this.status) || other.status == _this.status)&&(identical(other.contact, _this.contact) || other.contact == _this.contact)&&(identical(other.mobile, _this.mobile) || other.mobile == _this.mobile)&&(identical(other.city, _this.city) || other.city == _this.city)&&(identical(other.address, _this.address) || other.address == _this.address)&&(identical(other.dispatchedAt, _this.dispatchedAt) || other.dispatchedAt == _this.dispatchedAt));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as SampleRequest;
  return Object.hash(runtimeType,_this.id,_this.ref,_this.createdAt,_this.forSelf,_this.customerId,_this.business,_this.agentId,_this.agentName,_this.notes,_this.raisedBy,const DeepCollectionEquality().hash(_this.products),_this.colour,_this.status,_this.contact,_this.mobile,_this.city,_this.address,_this.dispatchedAt);
}

@override
String toString() {
  final _this = this as SampleRequest;
  return 'SampleRequest(id: ${_this.id}, ref: ${_this.ref}, createdAt: ${_this.createdAt}, forSelf: ${_this.forSelf}, customerId: ${_this.customerId}, business: ${_this.business}, agentId: ${_this.agentId}, agentName: ${_this.agentName}, notes: ${_this.notes}, raisedBy: ${_this.raisedBy}, products: ${_this.products}, colour: ${_this.colour}, status: ${_this.status}, contact: ${_this.contact}, mobile: ${_this.mobile}, city: ${_this.city}, address: ${_this.address}, dispatchedAt: ${_this.dispatchedAt})';
}


}

/// @nodoc
abstract mixin class $SampleRequestCopyWith<$Res>  {
  factory $SampleRequestCopyWith(SampleRequest value, $Res Function(SampleRequest) _then) = _$SampleRequestCopyWithImpl;
@useResult
$Res call({
 String id, String ref, DateTime createdAt, bool forSelf, String? customerId, String? business, String? agentId, String? agentName, String notes, String raisedBy, List<SampleProduct> products, String colour, SampleStatus status, String? contact, String? mobile, String? city, String? address, DateTime? dispatchedAt
});




}
/// @nodoc
class _$SampleRequestCopyWithImpl<$Res>
    implements $SampleRequestCopyWith<$Res> {
  _$SampleRequestCopyWithImpl(this._self, this._then);

  final SampleRequest _self;
  final $Res Function(SampleRequest) _then;

/// Create a copy of SampleRequest
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? ref = null,Object? createdAt = null,Object? forSelf = null,Object? customerId = freezed,Object? business = freezed,Object? agentId = freezed,Object? agentName = freezed,Object? notes = null,Object? raisedBy = null,Object? products = null,Object? colour = null,Object? status = null,Object? contact = freezed,Object? mobile = freezed,Object? city = freezed,Object? address = freezed,Object? dispatchedAt = freezed,}) {
  return _then(SampleRequest(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,createdAt: null == createdAt ? _self.createdAt : createdAt // ignore: cast_nullable_to_non_nullable
as DateTime,forSelf: null == forSelf ? _self.forSelf : forSelf // ignore: cast_nullable_to_non_nullable
as bool,customerId: freezed == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String?,business: freezed == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String?,agentId: freezed == agentId ? _self.agentId : agentId // ignore: cast_nullable_to_non_nullable
as String?,agentName: freezed == agentName ? _self.agentName : agentName // ignore: cast_nullable_to_non_nullable
as String?,notes: null == notes ? _self.notes : notes // ignore: cast_nullable_to_non_nullable
as String,raisedBy: null == raisedBy ? _self.raisedBy : raisedBy // ignore: cast_nullable_to_non_nullable
as String,products: null == products ? _self.products : products // ignore: cast_nullable_to_non_nullable
as List<SampleProduct>,colour: null == colour ? _self.colour : colour // ignore: cast_nullable_to_non_nullable
as String,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as SampleStatus,contact: freezed == contact ? _self.contact : contact // ignore: cast_nullable_to_non_nullable
as String?,mobile: freezed == mobile ? _self.mobile : mobile // ignore: cast_nullable_to_non_nullable
as String?,city: freezed == city ? _self.city : city // ignore: cast_nullable_to_non_nullable
as String?,address: freezed == address ? _self.address : address // ignore: cast_nullable_to_non_nullable
as String?,dispatchedAt: freezed == dispatchedAt ? _self.dispatchedAt : dispatchedAt // ignore: cast_nullable_to_non_nullable
as DateTime?,
  ));
}

}


/// Adds pattern-matching-related methods to [SampleRequest].
extension SampleRequestPatterns on SampleRequest {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _SampleRequest value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _SampleRequest() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _SampleRequest value)  $default,){
final _that = this;
switch (_that) {
case _SampleRequest():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _SampleRequest value)?  $default,){
final _that = this;
switch (_that) {
case _SampleRequest() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String ref,  DateTime createdAt,  bool forSelf,  String? customerId,  String? business,  String? agentId,  String? agentName,  String notes,  String raisedBy,  List<SampleProduct> products,  String colour,  SampleStatus status,  String? contact,  String? mobile,  String? city,  String? address,  DateTime? dispatchedAt)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _SampleRequest() when $default != null:
return $default(_that.id,_that.ref,_that.createdAt,_that.forSelf,_that.customerId,_that.business,_that.agentId,_that.agentName,_that.notes,_that.raisedBy,_that.products,_that.colour,_that.status,_that.contact,_that.mobile,_that.city,_that.address,_that.dispatchedAt);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String ref,  DateTime createdAt,  bool forSelf,  String? customerId,  String? business,  String? agentId,  String? agentName,  String notes,  String raisedBy,  List<SampleProduct> products,  String colour,  SampleStatus status,  String? contact,  String? mobile,  String? city,  String? address,  DateTime? dispatchedAt)  $default,) {final _that = this;
switch (_that) {
case _SampleRequest():
return $default(_that.id,_that.ref,_that.createdAt,_that.forSelf,_that.customerId,_that.business,_that.agentId,_that.agentName,_that.notes,_that.raisedBy,_that.products,_that.colour,_that.status,_that.contact,_that.mobile,_that.city,_that.address,_that.dispatchedAt);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String ref,  DateTime createdAt,  bool forSelf,  String? customerId,  String? business,  String? agentId,  String? agentName,  String notes,  String raisedBy,  List<SampleProduct> products,  String colour,  SampleStatus status,  String? contact,  String? mobile,  String? city,  String? address,  DateTime? dispatchedAt)?  $default,) {final _that = this;
switch (_that) {
case _SampleRequest() when $default != null:
return $default(_that.id,_that.ref,_that.createdAt,_that.forSelf,_that.customerId,_that.business,_that.agentId,_that.agentName,_that.notes,_that.raisedBy,_that.products,_that.colour,_that.status,_that.contact,_that.mobile,_that.city,_that.address,_that.dispatchedAt);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _SampleRequest implements SampleRequest {
  const _SampleRequest({required this.id, required this.ref, required this.createdAt, required this.forSelf, required this.customerId, required this.business, required this.agentId, required this.agentName, required this.notes, required this.raisedBy, required  List<SampleProduct> products, required this.colour, required this.status, this.contact, this.mobile, this.city, this.address, this.dispatchedAt}): _products = products;
  factory _SampleRequest.fromJson(Map<String, dynamic> json) => _$SampleRequestFromJson(json);

@override final  String id;
@override final  String ref;
@override final  DateTime createdAt;
@override final  bool forSelf;
@override final  String? customerId;
@override final  String? business;
@override final  String? agentId;
@override final  String? agentName;
@override final  String notes;
@override final  String raisedBy;
 final  List<SampleProduct> _products;
@override List<SampleProduct> get products {
  if (_products is EqualUnmodifiableListView) return _products;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_products);
}

@override final  String colour;
@override final  SampleStatus status;
@override final  String? contact;
@override final  String? mobile;
@override final  String? city;
@override final  String? address;
@override final  DateTime? dispatchedAt;

/// Create a copy of SampleRequest
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$SampleRequestCopyWith<_SampleRequest> get copyWith => __$SampleRequestCopyWithImpl<_SampleRequest>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$SampleRequestToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _SampleRequest&&(identical(other.id, id) || other.id == id)&&(identical(other.ref, ref) || other.ref == ref)&&(identical(other.createdAt, createdAt) || other.createdAt == createdAt)&&(identical(other.forSelf, forSelf) || other.forSelf == forSelf)&&(identical(other.customerId, customerId) || other.customerId == customerId)&&(identical(other.business, business) || other.business == business)&&(identical(other.agentId, agentId) || other.agentId == agentId)&&(identical(other.agentName, agentName) || other.agentName == agentName)&&(identical(other.notes, notes) || other.notes == notes)&&(identical(other.raisedBy, raisedBy) || other.raisedBy == raisedBy)&&const DeepCollectionEquality().equals(other.products, _products)&&(identical(other.colour, colour) || other.colour == colour)&&(identical(other.status, status) || other.status == status)&&(identical(other.contact, contact) || other.contact == contact)&&(identical(other.mobile, mobile) || other.mobile == mobile)&&(identical(other.city, city) || other.city == city)&&(identical(other.address, address) || other.address == address)&&(identical(other.dispatchedAt, dispatchedAt) || other.dispatchedAt == dispatchedAt));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,ref,createdAt,forSelf,customerId,business,agentId,agentName,notes,raisedBy,const DeepCollectionEquality().hash(_products),colour,status,contact,mobile,city,address,dispatchedAt);
}

@override
String toString() {
    return 'SampleRequest(id: $id, ref: $ref, createdAt: $createdAt, forSelf: $forSelf, customerId: $customerId, business: $business, agentId: $agentId, agentName: $agentName, notes: $notes, raisedBy: $raisedBy, products: $products, colour: $colour, status: $status, contact: $contact, mobile: $mobile, city: $city, address: $address, dispatchedAt: $dispatchedAt)';
}


}

/// @nodoc
abstract mixin class _$SampleRequestCopyWith<$Res> implements $SampleRequestCopyWith<$Res> {
  factory _$SampleRequestCopyWith(_SampleRequest value, $Res Function(_SampleRequest) _then) = __$SampleRequestCopyWithImpl;
@override @useResult
$Res call({
 String id, String ref, DateTime createdAt, bool forSelf, String? customerId, String? business, String? agentId, String? agentName, String notes, String raisedBy, List<SampleProduct> products, String colour, SampleStatus status, String? contact, String? mobile, String? city, String? address, DateTime? dispatchedAt
});




}
/// @nodoc
class __$SampleRequestCopyWithImpl<$Res>
    implements _$SampleRequestCopyWith<$Res> {
  __$SampleRequestCopyWithImpl(this._self, this._then);

  final _SampleRequest _self;
  final $Res Function(_SampleRequest) _then;

/// Create a copy of SampleRequest
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? ref = null,Object? createdAt = null,Object? forSelf = null,Object? customerId = freezed,Object? business = freezed,Object? agentId = freezed,Object? agentName = freezed,Object? notes = null,Object? raisedBy = null,Object? products = null,Object? colour = null,Object? status = null,Object? contact = freezed,Object? mobile = freezed,Object? city = freezed,Object? address = freezed,Object? dispatchedAt = freezed,}) {
  return _then(_SampleRequest(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,createdAt: null == createdAt ? _self.createdAt : createdAt // ignore: cast_nullable_to_non_nullable
as DateTime,forSelf: null == forSelf ? _self.forSelf : forSelf // ignore: cast_nullable_to_non_nullable
as bool,customerId: freezed == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String?,business: freezed == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String?,agentId: freezed == agentId ? _self.agentId : agentId // ignore: cast_nullable_to_non_nullable
as String?,agentName: freezed == agentName ? _self.agentName : agentName // ignore: cast_nullable_to_non_nullable
as String?,notes: null == notes ? _self.notes : notes // ignore: cast_nullable_to_non_nullable
as String,raisedBy: null == raisedBy ? _self.raisedBy : raisedBy // ignore: cast_nullable_to_non_nullable
as String,products: null == products ? _self._products : products // ignore: cast_nullable_to_non_nullable
as List<SampleProduct>,colour: null == colour ? _self.colour : colour // ignore: cast_nullable_to_non_nullable
as String,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as SampleStatus,contact: freezed == contact ? _self.contact : contact // ignore: cast_nullable_to_non_nullable
as String?,mobile: freezed == mobile ? _self.mobile : mobile // ignore: cast_nullable_to_non_nullable
as String?,city: freezed == city ? _self.city : city // ignore: cast_nullable_to_non_nullable
as String?,address: freezed == address ? _self.address : address // ignore: cast_nullable_to_non_nullable
as String?,dispatchedAt: freezed == dispatchedAt ? _self.dispatchedAt : dispatchedAt // ignore: cast_nullable_to_non_nullable
as DateTime?,
  ));
}


}

// dart format on

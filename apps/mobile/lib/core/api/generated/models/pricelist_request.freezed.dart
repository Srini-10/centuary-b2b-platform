// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'pricelist_request.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$PricelistRequest {

 String get id; String get ref; DateTime get createdAt; bool get forSelf; String? get customerId; String? get business; String? get agentId; String? get agentName; String get notes; String get raisedBy; List<PricelistCategory> get categories; PricelistStatus get status; DateTime? get sentAt; String? get contact; String? get mobile; String? get city; String? get address; SentPricelistContract? get sentList;
/// Create a copy of PricelistRequest
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$PricelistRequestCopyWith<PricelistRequest> get copyWith => _$PricelistRequestCopyWithImpl<PricelistRequest>(this as PricelistRequest, _$identity);

  /// Serializes this PricelistRequest to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as PricelistRequest;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is PricelistRequest&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.ref, _this.ref) || other.ref == _this.ref)&&(identical(other.createdAt, _this.createdAt) || other.createdAt == _this.createdAt)&&(identical(other.forSelf, _this.forSelf) || other.forSelf == _this.forSelf)&&(identical(other.customerId, _this.customerId) || other.customerId == _this.customerId)&&(identical(other.business, _this.business) || other.business == _this.business)&&(identical(other.agentId, _this.agentId) || other.agentId == _this.agentId)&&(identical(other.agentName, _this.agentName) || other.agentName == _this.agentName)&&(identical(other.notes, _this.notes) || other.notes == _this.notes)&&(identical(other.raisedBy, _this.raisedBy) || other.raisedBy == _this.raisedBy)&&const DeepCollectionEquality().equals(other.categories, _this.categories)&&(identical(other.status, _this.status) || other.status == _this.status)&&(identical(other.sentAt, _this.sentAt) || other.sentAt == _this.sentAt)&&(identical(other.contact, _this.contact) || other.contact == _this.contact)&&(identical(other.mobile, _this.mobile) || other.mobile == _this.mobile)&&(identical(other.city, _this.city) || other.city == _this.city)&&(identical(other.address, _this.address) || other.address == _this.address)&&(identical(other.sentList, _this.sentList) || other.sentList == _this.sentList));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as PricelistRequest;
  return Object.hash(runtimeType,_this.id,_this.ref,_this.createdAt,_this.forSelf,_this.customerId,_this.business,_this.agentId,_this.agentName,_this.notes,_this.raisedBy,const DeepCollectionEquality().hash(_this.categories),_this.status,_this.sentAt,_this.contact,_this.mobile,_this.city,_this.address,_this.sentList);
}

@override
String toString() {
  final _this = this as PricelistRequest;
  return 'PricelistRequest(id: ${_this.id}, ref: ${_this.ref}, createdAt: ${_this.createdAt}, forSelf: ${_this.forSelf}, customerId: ${_this.customerId}, business: ${_this.business}, agentId: ${_this.agentId}, agentName: ${_this.agentName}, notes: ${_this.notes}, raisedBy: ${_this.raisedBy}, categories: ${_this.categories}, status: ${_this.status}, sentAt: ${_this.sentAt}, contact: ${_this.contact}, mobile: ${_this.mobile}, city: ${_this.city}, address: ${_this.address}, sentList: ${_this.sentList})';
}


}

/// @nodoc
abstract mixin class $PricelistRequestCopyWith<$Res>  {
  factory $PricelistRequestCopyWith(PricelistRequest value, $Res Function(PricelistRequest) _then) = _$PricelistRequestCopyWithImpl;
@useResult
$Res call({
 String id, String ref, DateTime createdAt, bool forSelf, String? customerId, String? business, String? agentId, String? agentName, String notes, String raisedBy, List<PricelistCategory> categories, PricelistStatus status, DateTime? sentAt, String? contact, String? mobile, String? city, String? address, SentPricelistContract? sentList
});


$SentPricelistContractCopyWith<$Res>? get sentList;

}
/// @nodoc
class _$PricelistRequestCopyWithImpl<$Res>
    implements $PricelistRequestCopyWith<$Res> {
  _$PricelistRequestCopyWithImpl(this._self, this._then);

  final PricelistRequest _self;
  final $Res Function(PricelistRequest) _then;

/// Create a copy of PricelistRequest
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? ref = null,Object? createdAt = null,Object? forSelf = null,Object? customerId = freezed,Object? business = freezed,Object? agentId = freezed,Object? agentName = freezed,Object? notes = null,Object? raisedBy = null,Object? categories = null,Object? status = null,Object? sentAt = freezed,Object? contact = freezed,Object? mobile = freezed,Object? city = freezed,Object? address = freezed,Object? sentList = freezed,}) {
  return _then(PricelistRequest(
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
as String,categories: null == categories ? _self.categories : categories // ignore: cast_nullable_to_non_nullable
as List<PricelistCategory>,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as PricelistStatus,sentAt: freezed == sentAt ? _self.sentAt : sentAt // ignore: cast_nullable_to_non_nullable
as DateTime?,contact: freezed == contact ? _self.contact : contact // ignore: cast_nullable_to_non_nullable
as String?,mobile: freezed == mobile ? _self.mobile : mobile // ignore: cast_nullable_to_non_nullable
as String?,city: freezed == city ? _self.city : city // ignore: cast_nullable_to_non_nullable
as String?,address: freezed == address ? _self.address : address // ignore: cast_nullable_to_non_nullable
as String?,sentList: freezed == sentList ? _self.sentList : sentList // ignore: cast_nullable_to_non_nullable
as SentPricelistContract?,
  ));
}
/// Create a copy of PricelistRequest
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$SentPricelistContractCopyWith<$Res>? get sentList {
    if (_self.sentList == null) {
    return null;
  }

  return $SentPricelistContractCopyWith<$Res>(_self.sentList!, (value) {
    return _then(_self.copyWith(sentList: value));
  });
}
}


/// Adds pattern-matching-related methods to [PricelistRequest].
extension PricelistRequestPatterns on PricelistRequest {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _PricelistRequest value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _PricelistRequest() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _PricelistRequest value)  $default,){
final _that = this;
switch (_that) {
case _PricelistRequest():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _PricelistRequest value)?  $default,){
final _that = this;
switch (_that) {
case _PricelistRequest() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String ref,  DateTime createdAt,  bool forSelf,  String? customerId,  String? business,  String? agentId,  String? agentName,  String notes,  String raisedBy,  List<PricelistCategory> categories,  PricelistStatus status,  DateTime? sentAt,  String? contact,  String? mobile,  String? city,  String? address,  SentPricelistContract? sentList)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _PricelistRequest() when $default != null:
return $default(_that.id,_that.ref,_that.createdAt,_that.forSelf,_that.customerId,_that.business,_that.agentId,_that.agentName,_that.notes,_that.raisedBy,_that.categories,_that.status,_that.sentAt,_that.contact,_that.mobile,_that.city,_that.address,_that.sentList);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String ref,  DateTime createdAt,  bool forSelf,  String? customerId,  String? business,  String? agentId,  String? agentName,  String notes,  String raisedBy,  List<PricelistCategory> categories,  PricelistStatus status,  DateTime? sentAt,  String? contact,  String? mobile,  String? city,  String? address,  SentPricelistContract? sentList)  $default,) {final _that = this;
switch (_that) {
case _PricelistRequest():
return $default(_that.id,_that.ref,_that.createdAt,_that.forSelf,_that.customerId,_that.business,_that.agentId,_that.agentName,_that.notes,_that.raisedBy,_that.categories,_that.status,_that.sentAt,_that.contact,_that.mobile,_that.city,_that.address,_that.sentList);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String ref,  DateTime createdAt,  bool forSelf,  String? customerId,  String? business,  String? agentId,  String? agentName,  String notes,  String raisedBy,  List<PricelistCategory> categories,  PricelistStatus status,  DateTime? sentAt,  String? contact,  String? mobile,  String? city,  String? address,  SentPricelistContract? sentList)?  $default,) {final _that = this;
switch (_that) {
case _PricelistRequest() when $default != null:
return $default(_that.id,_that.ref,_that.createdAt,_that.forSelf,_that.customerId,_that.business,_that.agentId,_that.agentName,_that.notes,_that.raisedBy,_that.categories,_that.status,_that.sentAt,_that.contact,_that.mobile,_that.city,_that.address,_that.sentList);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _PricelistRequest implements PricelistRequest {
  const _PricelistRequest({required this.id, required this.ref, required this.createdAt, required this.forSelf, required this.customerId, required this.business, required this.agentId, required this.agentName, required this.notes, required this.raisedBy, required  List<PricelistCategory> categories, required this.status, required this.sentAt, this.contact, this.mobile, this.city, this.address, this.sentList}): _categories = categories;
  factory _PricelistRequest.fromJson(Map<String, dynamic> json) => _$PricelistRequestFromJson(json);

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
 final  List<PricelistCategory> _categories;
@override List<PricelistCategory> get categories {
  if (_categories is EqualUnmodifiableListView) return _categories;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_categories);
}

@override final  PricelistStatus status;
@override final  DateTime? sentAt;
@override final  String? contact;
@override final  String? mobile;
@override final  String? city;
@override final  String? address;
@override final  SentPricelistContract? sentList;

/// Create a copy of PricelistRequest
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$PricelistRequestCopyWith<_PricelistRequest> get copyWith => __$PricelistRequestCopyWithImpl<_PricelistRequest>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$PricelistRequestToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _PricelistRequest&&(identical(other.id, id) || other.id == id)&&(identical(other.ref, ref) || other.ref == ref)&&(identical(other.createdAt, createdAt) || other.createdAt == createdAt)&&(identical(other.forSelf, forSelf) || other.forSelf == forSelf)&&(identical(other.customerId, customerId) || other.customerId == customerId)&&(identical(other.business, business) || other.business == business)&&(identical(other.agentId, agentId) || other.agentId == agentId)&&(identical(other.agentName, agentName) || other.agentName == agentName)&&(identical(other.notes, notes) || other.notes == notes)&&(identical(other.raisedBy, raisedBy) || other.raisedBy == raisedBy)&&const DeepCollectionEquality().equals(other.categories, _categories)&&(identical(other.status, status) || other.status == status)&&(identical(other.sentAt, sentAt) || other.sentAt == sentAt)&&(identical(other.contact, contact) || other.contact == contact)&&(identical(other.mobile, mobile) || other.mobile == mobile)&&(identical(other.city, city) || other.city == city)&&(identical(other.address, address) || other.address == address)&&(identical(other.sentList, sentList) || other.sentList == sentList));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,ref,createdAt,forSelf,customerId,business,agentId,agentName,notes,raisedBy,const DeepCollectionEquality().hash(_categories),status,sentAt,contact,mobile,city,address,sentList);
}

@override
String toString() {
    return 'PricelistRequest(id: $id, ref: $ref, createdAt: $createdAt, forSelf: $forSelf, customerId: $customerId, business: $business, agentId: $agentId, agentName: $agentName, notes: $notes, raisedBy: $raisedBy, categories: $categories, status: $status, sentAt: $sentAt, contact: $contact, mobile: $mobile, city: $city, address: $address, sentList: $sentList)';
}


}

/// @nodoc
abstract mixin class _$PricelistRequestCopyWith<$Res> implements $PricelistRequestCopyWith<$Res> {
  factory _$PricelistRequestCopyWith(_PricelistRequest value, $Res Function(_PricelistRequest) _then) = __$PricelistRequestCopyWithImpl;
@override @useResult
$Res call({
 String id, String ref, DateTime createdAt, bool forSelf, String? customerId, String? business, String? agentId, String? agentName, String notes, String raisedBy, List<PricelistCategory> categories, PricelistStatus status, DateTime? sentAt, String? contact, String? mobile, String? city, String? address, SentPricelistContract? sentList
});


@override $SentPricelistContractCopyWith<$Res>? get sentList;

}
/// @nodoc
class __$PricelistRequestCopyWithImpl<$Res>
    implements _$PricelistRequestCopyWith<$Res> {
  __$PricelistRequestCopyWithImpl(this._self, this._then);

  final _PricelistRequest _self;
  final $Res Function(_PricelistRequest) _then;

/// Create a copy of PricelistRequest
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? ref = null,Object? createdAt = null,Object? forSelf = null,Object? customerId = freezed,Object? business = freezed,Object? agentId = freezed,Object? agentName = freezed,Object? notes = null,Object? raisedBy = null,Object? categories = null,Object? status = null,Object? sentAt = freezed,Object? contact = freezed,Object? mobile = freezed,Object? city = freezed,Object? address = freezed,Object? sentList = freezed,}) {
  return _then(_PricelistRequest(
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
as String,categories: null == categories ? _self._categories : categories // ignore: cast_nullable_to_non_nullable
as List<PricelistCategory>,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as PricelistStatus,sentAt: freezed == sentAt ? _self.sentAt : sentAt // ignore: cast_nullable_to_non_nullable
as DateTime?,contact: freezed == contact ? _self.contact : contact // ignore: cast_nullable_to_non_nullable
as String?,mobile: freezed == mobile ? _self.mobile : mobile // ignore: cast_nullable_to_non_nullable
as String?,city: freezed == city ? _self.city : city // ignore: cast_nullable_to_non_nullable
as String?,address: freezed == address ? _self.address : address // ignore: cast_nullable_to_non_nullable
as String?,sentList: freezed == sentList ? _self.sentList : sentList // ignore: cast_nullable_to_non_nullable
as SentPricelistContract?,
  ));
}

/// Create a copy of PricelistRequest
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$SentPricelistContractCopyWith<$Res>? get sentList {
    if (_self.sentList == null) {
    return null;
  }

  return $SentPricelistContractCopyWith<$Res>(_self.sentList!, (value) {
    return _then(_self.copyWith(sentList: value));
  });
}
}

// dart format on

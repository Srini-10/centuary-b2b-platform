// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'seller.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$Seller {

 String get name; String get office; String get addr; String get gstin; String get phone; String get mobile; String get offMobile; String get email; String get jurisdiction; String? get cin; String? get udyam; Bank? get bank;
/// Create a copy of Seller
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$SellerCopyWith<Seller> get copyWith => _$SellerCopyWithImpl<Seller>(this as Seller, _$identity);

  /// Serializes this Seller to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as Seller;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is Seller&&(identical(other.name, _this.name) || other.name == _this.name)&&(identical(other.office, _this.office) || other.office == _this.office)&&(identical(other.addr, _this.addr) || other.addr == _this.addr)&&(identical(other.gstin, _this.gstin) || other.gstin == _this.gstin)&&(identical(other.phone, _this.phone) || other.phone == _this.phone)&&(identical(other.mobile, _this.mobile) || other.mobile == _this.mobile)&&(identical(other.offMobile, _this.offMobile) || other.offMobile == _this.offMobile)&&(identical(other.email, _this.email) || other.email == _this.email)&&(identical(other.jurisdiction, _this.jurisdiction) || other.jurisdiction == _this.jurisdiction)&&(identical(other.cin, _this.cin) || other.cin == _this.cin)&&(identical(other.udyam, _this.udyam) || other.udyam == _this.udyam)&&(identical(other.bank, _this.bank) || other.bank == _this.bank));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as Seller;
  return Object.hash(runtimeType,_this.name,_this.office,_this.addr,_this.gstin,_this.phone,_this.mobile,_this.offMobile,_this.email,_this.jurisdiction,_this.cin,_this.udyam,_this.bank);
}

@override
String toString() {
  final _this = this as Seller;
  return 'Seller(name: ${_this.name}, office: ${_this.office}, addr: ${_this.addr}, gstin: ${_this.gstin}, phone: ${_this.phone}, mobile: ${_this.mobile}, offMobile: ${_this.offMobile}, email: ${_this.email}, jurisdiction: ${_this.jurisdiction}, cin: ${_this.cin}, udyam: ${_this.udyam}, bank: ${_this.bank})';
}


}

/// @nodoc
abstract mixin class $SellerCopyWith<$Res>  {
  factory $SellerCopyWith(Seller value, $Res Function(Seller) _then) = _$SellerCopyWithImpl;
@useResult
$Res call({
 String name, String office, String addr, String gstin, String phone, String mobile, String offMobile, String email, String jurisdiction, String? cin, String? udyam, Bank? bank
});


$BankCopyWith<$Res>? get bank;

}
/// @nodoc
class _$SellerCopyWithImpl<$Res>
    implements $SellerCopyWith<$Res> {
  _$SellerCopyWithImpl(this._self, this._then);

  final Seller _self;
  final $Res Function(Seller) _then;

/// Create a copy of Seller
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? name = null,Object? office = null,Object? addr = null,Object? gstin = null,Object? phone = null,Object? mobile = null,Object? offMobile = null,Object? email = null,Object? jurisdiction = null,Object? cin = freezed,Object? udyam = freezed,Object? bank = freezed,}) {
  return _then(Seller(
name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,office: null == office ? _self.office : office // ignore: cast_nullable_to_non_nullable
as String,addr: null == addr ? _self.addr : addr // ignore: cast_nullable_to_non_nullable
as String,gstin: null == gstin ? _self.gstin : gstin // ignore: cast_nullable_to_non_nullable
as String,phone: null == phone ? _self.phone : phone // ignore: cast_nullable_to_non_nullable
as String,mobile: null == mobile ? _self.mobile : mobile // ignore: cast_nullable_to_non_nullable
as String,offMobile: null == offMobile ? _self.offMobile : offMobile // ignore: cast_nullable_to_non_nullable
as String,email: null == email ? _self.email : email // ignore: cast_nullable_to_non_nullable
as String,jurisdiction: null == jurisdiction ? _self.jurisdiction : jurisdiction // ignore: cast_nullable_to_non_nullable
as String,cin: freezed == cin ? _self.cin : cin // ignore: cast_nullable_to_non_nullable
as String?,udyam: freezed == udyam ? _self.udyam : udyam // ignore: cast_nullable_to_non_nullable
as String?,bank: freezed == bank ? _self.bank : bank // ignore: cast_nullable_to_non_nullable
as Bank?,
  ));
}
/// Create a copy of Seller
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$BankCopyWith<$Res>? get bank {
    if (_self.bank == null) {
    return null;
  }

  return $BankCopyWith<$Res>(_self.bank!, (value) {
    return _then(_self.copyWith(bank: value));
  });
}
}


/// Adds pattern-matching-related methods to [Seller].
extension SellerPatterns on Seller {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _Seller value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _Seller() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _Seller value)  $default,){
final _that = this;
switch (_that) {
case _Seller():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _Seller value)?  $default,){
final _that = this;
switch (_that) {
case _Seller() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String name,  String office,  String addr,  String gstin,  String phone,  String mobile,  String offMobile,  String email,  String jurisdiction,  String? cin,  String? udyam,  Bank? bank)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _Seller() when $default != null:
return $default(_that.name,_that.office,_that.addr,_that.gstin,_that.phone,_that.mobile,_that.offMobile,_that.email,_that.jurisdiction,_that.cin,_that.udyam,_that.bank);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String name,  String office,  String addr,  String gstin,  String phone,  String mobile,  String offMobile,  String email,  String jurisdiction,  String? cin,  String? udyam,  Bank? bank)  $default,) {final _that = this;
switch (_that) {
case _Seller():
return $default(_that.name,_that.office,_that.addr,_that.gstin,_that.phone,_that.mobile,_that.offMobile,_that.email,_that.jurisdiction,_that.cin,_that.udyam,_that.bank);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String name,  String office,  String addr,  String gstin,  String phone,  String mobile,  String offMobile,  String email,  String jurisdiction,  String? cin,  String? udyam,  Bank? bank)?  $default,) {final _that = this;
switch (_that) {
case _Seller() when $default != null:
return $default(_that.name,_that.office,_that.addr,_that.gstin,_that.phone,_that.mobile,_that.offMobile,_that.email,_that.jurisdiction,_that.cin,_that.udyam,_that.bank);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _Seller implements Seller {
  const _Seller({required this.name, required this.office, required this.addr, required this.gstin, required this.phone, required this.mobile, required this.offMobile, required this.email, required this.jurisdiction, this.cin, this.udyam, this.bank});
  factory _Seller.fromJson(Map<String, dynamic> json) => _$SellerFromJson(json);

@override final  String name;
@override final  String office;
@override final  String addr;
@override final  String gstin;
@override final  String phone;
@override final  String mobile;
@override final  String offMobile;
@override final  String email;
@override final  String jurisdiction;
@override final  String? cin;
@override final  String? udyam;
@override final  Bank? bank;

/// Create a copy of Seller
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$SellerCopyWith<_Seller> get copyWith => __$SellerCopyWithImpl<_Seller>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$SellerToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _Seller&&(identical(other.name, name) || other.name == name)&&(identical(other.office, office) || other.office == office)&&(identical(other.addr, addr) || other.addr == addr)&&(identical(other.gstin, gstin) || other.gstin == gstin)&&(identical(other.phone, phone) || other.phone == phone)&&(identical(other.mobile, mobile) || other.mobile == mobile)&&(identical(other.offMobile, offMobile) || other.offMobile == offMobile)&&(identical(other.email, email) || other.email == email)&&(identical(other.jurisdiction, jurisdiction) || other.jurisdiction == jurisdiction)&&(identical(other.cin, cin) || other.cin == cin)&&(identical(other.udyam, udyam) || other.udyam == udyam)&&(identical(other.bank, bank) || other.bank == bank));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,name,office,addr,gstin,phone,mobile,offMobile,email,jurisdiction,cin,udyam,bank);
}

@override
String toString() {
    return 'Seller(name: $name, office: $office, addr: $addr, gstin: $gstin, phone: $phone, mobile: $mobile, offMobile: $offMobile, email: $email, jurisdiction: $jurisdiction, cin: $cin, udyam: $udyam, bank: $bank)';
}


}

/// @nodoc
abstract mixin class _$SellerCopyWith<$Res> implements $SellerCopyWith<$Res> {
  factory _$SellerCopyWith(_Seller value, $Res Function(_Seller) _then) = __$SellerCopyWithImpl;
@override @useResult
$Res call({
 String name, String office, String addr, String gstin, String phone, String mobile, String offMobile, String email, String jurisdiction, String? cin, String? udyam, Bank? bank
});


@override $BankCopyWith<$Res>? get bank;

}
/// @nodoc
class __$SellerCopyWithImpl<$Res>
    implements _$SellerCopyWith<$Res> {
  __$SellerCopyWithImpl(this._self, this._then);

  final _Seller _self;
  final $Res Function(_Seller) _then;

/// Create a copy of Seller
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? name = null,Object? office = null,Object? addr = null,Object? gstin = null,Object? phone = null,Object? mobile = null,Object? offMobile = null,Object? email = null,Object? jurisdiction = null,Object? cin = freezed,Object? udyam = freezed,Object? bank = freezed,}) {
  return _then(_Seller(
name: null == name ? _self.name : name // ignore: cast_nullable_to_non_nullable
as String,office: null == office ? _self.office : office // ignore: cast_nullable_to_non_nullable
as String,addr: null == addr ? _self.addr : addr // ignore: cast_nullable_to_non_nullable
as String,gstin: null == gstin ? _self.gstin : gstin // ignore: cast_nullable_to_non_nullable
as String,phone: null == phone ? _self.phone : phone // ignore: cast_nullable_to_non_nullable
as String,mobile: null == mobile ? _self.mobile : mobile // ignore: cast_nullable_to_non_nullable
as String,offMobile: null == offMobile ? _self.offMobile : offMobile // ignore: cast_nullable_to_non_nullable
as String,email: null == email ? _self.email : email // ignore: cast_nullable_to_non_nullable
as String,jurisdiction: null == jurisdiction ? _self.jurisdiction : jurisdiction // ignore: cast_nullable_to_non_nullable
as String,cin: freezed == cin ? _self.cin : cin // ignore: cast_nullable_to_non_nullable
as String?,udyam: freezed == udyam ? _self.udyam : udyam // ignore: cast_nullable_to_non_nullable
as String?,bank: freezed == bank ? _self.bank : bank // ignore: cast_nullable_to_non_nullable
as Bank?,
  ));
}

/// Create a copy of Seller
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$BankCopyWith<$Res>? get bank {
    if (_self.bank == null) {
    return null;
  }

  return $BankCopyWith<$Res>(_self.bank!, (value) {
    return _then(_self.copyWith(bank: value));
  });
}
}

// dart format on

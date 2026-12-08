// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'outstanding_customer.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$OutstandingCustomer {

 String get id; String get business; num get amount; int get openInvoices; num? get avgDays; Reminder? get reminder;
/// Create a copy of OutstandingCustomer
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$OutstandingCustomerCopyWith<OutstandingCustomer> get copyWith => _$OutstandingCustomerCopyWithImpl<OutstandingCustomer>(this as OutstandingCustomer, _$identity);

  /// Serializes this OutstandingCustomer to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as OutstandingCustomer;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is OutstandingCustomer&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.business, _this.business) || other.business == _this.business)&&(identical(other.amount, _this.amount) || other.amount == _this.amount)&&(identical(other.openInvoices, _this.openInvoices) || other.openInvoices == _this.openInvoices)&&(identical(other.avgDays, _this.avgDays) || other.avgDays == _this.avgDays)&&(identical(other.reminder, _this.reminder) || other.reminder == _this.reminder));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as OutstandingCustomer;
  return Object.hash(runtimeType,_this.id,_this.business,_this.amount,_this.openInvoices,_this.avgDays,_this.reminder);
}

@override
String toString() {
  final _this = this as OutstandingCustomer;
  return 'OutstandingCustomer(id: ${_this.id}, business: ${_this.business}, amount: ${_this.amount}, openInvoices: ${_this.openInvoices}, avgDays: ${_this.avgDays}, reminder: ${_this.reminder})';
}


}

/// @nodoc
abstract mixin class $OutstandingCustomerCopyWith<$Res>  {
  factory $OutstandingCustomerCopyWith(OutstandingCustomer value, $Res Function(OutstandingCustomer) _then) = _$OutstandingCustomerCopyWithImpl;
@useResult
$Res call({
 String id, String business, num amount, int openInvoices, num? avgDays, Reminder? reminder
});


$ReminderCopyWith<$Res>? get reminder;

}
/// @nodoc
class _$OutstandingCustomerCopyWithImpl<$Res>
    implements $OutstandingCustomerCopyWith<$Res> {
  _$OutstandingCustomerCopyWithImpl(this._self, this._then);

  final OutstandingCustomer _self;
  final $Res Function(OutstandingCustomer) _then;

/// Create a copy of OutstandingCustomer
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? business = null,Object? amount = null,Object? openInvoices = null,Object? avgDays = freezed,Object? reminder = freezed,}) {
  return _then(OutstandingCustomer(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,amount: null == amount ? _self.amount : amount // ignore: cast_nullable_to_non_nullable
as num,openInvoices: null == openInvoices ? _self.openInvoices : openInvoices // ignore: cast_nullable_to_non_nullable
as int,avgDays: freezed == avgDays ? _self.avgDays : avgDays // ignore: cast_nullable_to_non_nullable
as num?,reminder: freezed == reminder ? _self.reminder : reminder // ignore: cast_nullable_to_non_nullable
as Reminder?,
  ));
}
/// Create a copy of OutstandingCustomer
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$ReminderCopyWith<$Res>? get reminder {
    if (_self.reminder == null) {
    return null;
  }

  return $ReminderCopyWith<$Res>(_self.reminder!, (value) {
    return _then(_self.copyWith(reminder: value));
  });
}
}


/// Adds pattern-matching-related methods to [OutstandingCustomer].
extension OutstandingCustomerPatterns on OutstandingCustomer {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _OutstandingCustomer value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _OutstandingCustomer() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _OutstandingCustomer value)  $default,){
final _that = this;
switch (_that) {
case _OutstandingCustomer():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _OutstandingCustomer value)?  $default,){
final _that = this;
switch (_that) {
case _OutstandingCustomer() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String business,  num amount,  int openInvoices,  num? avgDays,  Reminder? reminder)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _OutstandingCustomer() when $default != null:
return $default(_that.id,_that.business,_that.amount,_that.openInvoices,_that.avgDays,_that.reminder);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String business,  num amount,  int openInvoices,  num? avgDays,  Reminder? reminder)  $default,) {final _that = this;
switch (_that) {
case _OutstandingCustomer():
return $default(_that.id,_that.business,_that.amount,_that.openInvoices,_that.avgDays,_that.reminder);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String business,  num amount,  int openInvoices,  num? avgDays,  Reminder? reminder)?  $default,) {final _that = this;
switch (_that) {
case _OutstandingCustomer() when $default != null:
return $default(_that.id,_that.business,_that.amount,_that.openInvoices,_that.avgDays,_that.reminder);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _OutstandingCustomer implements OutstandingCustomer {
  const _OutstandingCustomer({required this.id, required this.business, required this.amount, required this.openInvoices, required this.avgDays, required this.reminder});
  factory _OutstandingCustomer.fromJson(Map<String, dynamic> json) => _$OutstandingCustomerFromJson(json);

@override final  String id;
@override final  String business;
@override final  num amount;
@override final  int openInvoices;
@override final  num? avgDays;
@override final  Reminder? reminder;

/// Create a copy of OutstandingCustomer
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$OutstandingCustomerCopyWith<_OutstandingCustomer> get copyWith => __$OutstandingCustomerCopyWithImpl<_OutstandingCustomer>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$OutstandingCustomerToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _OutstandingCustomer&&(identical(other.id, id) || other.id == id)&&(identical(other.business, business) || other.business == business)&&(identical(other.amount, amount) || other.amount == amount)&&(identical(other.openInvoices, openInvoices) || other.openInvoices == openInvoices)&&(identical(other.avgDays, avgDays) || other.avgDays == avgDays)&&(identical(other.reminder, reminder) || other.reminder == reminder));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,business,amount,openInvoices,avgDays,reminder);
}

@override
String toString() {
    return 'OutstandingCustomer(id: $id, business: $business, amount: $amount, openInvoices: $openInvoices, avgDays: $avgDays, reminder: $reminder)';
}


}

/// @nodoc
abstract mixin class _$OutstandingCustomerCopyWith<$Res> implements $OutstandingCustomerCopyWith<$Res> {
  factory _$OutstandingCustomerCopyWith(_OutstandingCustomer value, $Res Function(_OutstandingCustomer) _then) = __$OutstandingCustomerCopyWithImpl;
@override @useResult
$Res call({
 String id, String business, num amount, int openInvoices, num? avgDays, Reminder? reminder
});


@override $ReminderCopyWith<$Res>? get reminder;

}
/// @nodoc
class __$OutstandingCustomerCopyWithImpl<$Res>
    implements _$OutstandingCustomerCopyWith<$Res> {
  __$OutstandingCustomerCopyWithImpl(this._self, this._then);

  final _OutstandingCustomer _self;
  final $Res Function(_OutstandingCustomer) _then;

/// Create a copy of OutstandingCustomer
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? business = null,Object? amount = null,Object? openInvoices = null,Object? avgDays = freezed,Object? reminder = freezed,}) {
  return _then(_OutstandingCustomer(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,amount: null == amount ? _self.amount : amount // ignore: cast_nullable_to_non_nullable
as num,openInvoices: null == openInvoices ? _self.openInvoices : openInvoices // ignore: cast_nullable_to_non_nullable
as int,avgDays: freezed == avgDays ? _self.avgDays : avgDays // ignore: cast_nullable_to_non_nullable
as num?,reminder: freezed == reminder ? _self.reminder : reminder // ignore: cast_nullable_to_non_nullable
as Reminder?,
  ));
}

/// Create a copy of OutstandingCustomer
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$ReminderCopyWith<$Res>? get reminder {
    if (_self.reminder == null) {
    return null;
  }

  return $ReminderCopyWith<$Res>(_self.reminder!, (value) {
    return _then(_self.copyWith(reminder: value));
  });
}
}

// dart format on

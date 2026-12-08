// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'my_invoice.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$MyInvoice {

 String get id; String get number; DateTime get date; String get orderRef; String get customerId; String get business; num get total; num get paid; PayStatus get payStatus; Reminder? get reminder;
/// Create a copy of MyInvoice
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$MyInvoiceCopyWith<MyInvoice> get copyWith => _$MyInvoiceCopyWithImpl<MyInvoice>(this as MyInvoice, _$identity);

  /// Serializes this MyInvoice to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as MyInvoice;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is MyInvoice&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.number, _this.number) || other.number == _this.number)&&(identical(other.date, _this.date) || other.date == _this.date)&&(identical(other.orderRef, _this.orderRef) || other.orderRef == _this.orderRef)&&(identical(other.customerId, _this.customerId) || other.customerId == _this.customerId)&&(identical(other.business, _this.business) || other.business == _this.business)&&(identical(other.total, _this.total) || other.total == _this.total)&&(identical(other.paid, _this.paid) || other.paid == _this.paid)&&(identical(other.payStatus, _this.payStatus) || other.payStatus == _this.payStatus)&&(identical(other.reminder, _this.reminder) || other.reminder == _this.reminder));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as MyInvoice;
  return Object.hash(runtimeType,_this.id,_this.number,_this.date,_this.orderRef,_this.customerId,_this.business,_this.total,_this.paid,_this.payStatus,_this.reminder);
}

@override
String toString() {
  final _this = this as MyInvoice;
  return 'MyInvoice(id: ${_this.id}, number: ${_this.number}, date: ${_this.date}, orderRef: ${_this.orderRef}, customerId: ${_this.customerId}, business: ${_this.business}, total: ${_this.total}, paid: ${_this.paid}, payStatus: ${_this.payStatus}, reminder: ${_this.reminder})';
}


}

/// @nodoc
abstract mixin class $MyInvoiceCopyWith<$Res>  {
  factory $MyInvoiceCopyWith(MyInvoice value, $Res Function(MyInvoice) _then) = _$MyInvoiceCopyWithImpl;
@useResult
$Res call({
 String id, String number, DateTime date, String orderRef, String customerId, String business, num total, num paid, PayStatus payStatus, Reminder? reminder
});


$ReminderCopyWith<$Res>? get reminder;

}
/// @nodoc
class _$MyInvoiceCopyWithImpl<$Res>
    implements $MyInvoiceCopyWith<$Res> {
  _$MyInvoiceCopyWithImpl(this._self, this._then);

  final MyInvoice _self;
  final $Res Function(MyInvoice) _then;

/// Create a copy of MyInvoice
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? number = null,Object? date = null,Object? orderRef = null,Object? customerId = null,Object? business = null,Object? total = null,Object? paid = null,Object? payStatus = null,Object? reminder = freezed,}) {
  return _then(MyInvoice(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,number: null == number ? _self.number : number // ignore: cast_nullable_to_non_nullable
as String,date: null == date ? _self.date : date // ignore: cast_nullable_to_non_nullable
as DateTime,orderRef: null == orderRef ? _self.orderRef : orderRef // ignore: cast_nullable_to_non_nullable
as String,customerId: null == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as num,paid: null == paid ? _self.paid : paid // ignore: cast_nullable_to_non_nullable
as num,payStatus: null == payStatus ? _self.payStatus : payStatus // ignore: cast_nullable_to_non_nullable
as PayStatus,reminder: freezed == reminder ? _self.reminder : reminder // ignore: cast_nullable_to_non_nullable
as Reminder?,
  ));
}
/// Create a copy of MyInvoice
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


/// Adds pattern-matching-related methods to [MyInvoice].
extension MyInvoicePatterns on MyInvoice {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _MyInvoice value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _MyInvoice() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _MyInvoice value)  $default,){
final _that = this;
switch (_that) {
case _MyInvoice():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _MyInvoice value)?  $default,){
final _that = this;
switch (_that) {
case _MyInvoice() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String number,  DateTime date,  String orderRef,  String customerId,  String business,  num total,  num paid,  PayStatus payStatus,  Reminder? reminder)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _MyInvoice() when $default != null:
return $default(_that.id,_that.number,_that.date,_that.orderRef,_that.customerId,_that.business,_that.total,_that.paid,_that.payStatus,_that.reminder);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String number,  DateTime date,  String orderRef,  String customerId,  String business,  num total,  num paid,  PayStatus payStatus,  Reminder? reminder)  $default,) {final _that = this;
switch (_that) {
case _MyInvoice():
return $default(_that.id,_that.number,_that.date,_that.orderRef,_that.customerId,_that.business,_that.total,_that.paid,_that.payStatus,_that.reminder);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String number,  DateTime date,  String orderRef,  String customerId,  String business,  num total,  num paid,  PayStatus payStatus,  Reminder? reminder)?  $default,) {final _that = this;
switch (_that) {
case _MyInvoice() when $default != null:
return $default(_that.id,_that.number,_that.date,_that.orderRef,_that.customerId,_that.business,_that.total,_that.paid,_that.payStatus,_that.reminder);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _MyInvoice implements MyInvoice {
  const _MyInvoice({required this.id, required this.number, required this.date, required this.orderRef, required this.customerId, required this.business, required this.total, required this.paid, required this.payStatus, required this.reminder});
  factory _MyInvoice.fromJson(Map<String, dynamic> json) => _$MyInvoiceFromJson(json);

@override final  String id;
@override final  String number;
@override final  DateTime date;
@override final  String orderRef;
@override final  String customerId;
@override final  String business;
@override final  num total;
@override final  num paid;
@override final  PayStatus payStatus;
@override final  Reminder? reminder;

/// Create a copy of MyInvoice
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$MyInvoiceCopyWith<_MyInvoice> get copyWith => __$MyInvoiceCopyWithImpl<_MyInvoice>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$MyInvoiceToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _MyInvoice&&(identical(other.id, id) || other.id == id)&&(identical(other.number, number) || other.number == number)&&(identical(other.date, date) || other.date == date)&&(identical(other.orderRef, orderRef) || other.orderRef == orderRef)&&(identical(other.customerId, customerId) || other.customerId == customerId)&&(identical(other.business, business) || other.business == business)&&(identical(other.total, total) || other.total == total)&&(identical(other.paid, paid) || other.paid == paid)&&(identical(other.payStatus, payStatus) || other.payStatus == payStatus)&&(identical(other.reminder, reminder) || other.reminder == reminder));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hash(runtimeType,id,number,date,orderRef,customerId,business,total,paid,payStatus,reminder);
}

@override
String toString() {
    return 'MyInvoice(id: $id, number: $number, date: $date, orderRef: $orderRef, customerId: $customerId, business: $business, total: $total, paid: $paid, payStatus: $payStatus, reminder: $reminder)';
}


}

/// @nodoc
abstract mixin class _$MyInvoiceCopyWith<$Res> implements $MyInvoiceCopyWith<$Res> {
  factory _$MyInvoiceCopyWith(_MyInvoice value, $Res Function(_MyInvoice) _then) = __$MyInvoiceCopyWithImpl;
@override @useResult
$Res call({
 String id, String number, DateTime date, String orderRef, String customerId, String business, num total, num paid, PayStatus payStatus, Reminder? reminder
});


@override $ReminderCopyWith<$Res>? get reminder;

}
/// @nodoc
class __$MyInvoiceCopyWithImpl<$Res>
    implements _$MyInvoiceCopyWith<$Res> {
  __$MyInvoiceCopyWithImpl(this._self, this._then);

  final _MyInvoice _self;
  final $Res Function(_MyInvoice) _then;

/// Create a copy of MyInvoice
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? number = null,Object? date = null,Object? orderRef = null,Object? customerId = null,Object? business = null,Object? total = null,Object? paid = null,Object? payStatus = null,Object? reminder = freezed,}) {
  return _then(_MyInvoice(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,number: null == number ? _self.number : number // ignore: cast_nullable_to_non_nullable
as String,date: null == date ? _self.date : date // ignore: cast_nullable_to_non_nullable
as DateTime,orderRef: null == orderRef ? _self.orderRef : orderRef // ignore: cast_nullable_to_non_nullable
as String,customerId: null == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as num,paid: null == paid ? _self.paid : paid // ignore: cast_nullable_to_non_nullable
as num,payStatus: null == payStatus ? _self.payStatus : payStatus // ignore: cast_nullable_to_non_nullable
as PayStatus,reminder: freezed == reminder ? _self.reminder : reminder // ignore: cast_nullable_to_non_nullable
as Reminder?,
  ));
}

/// Create a copy of MyInvoice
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

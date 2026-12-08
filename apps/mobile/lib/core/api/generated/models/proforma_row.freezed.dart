// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'proforma_row.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$ProformaRow {

 String? get orderId; String get orderRef; String? get slipId; String get slipRef; DateTime get date; String? get customerId; String get business; PayMode get payMode; OrderStatus? get orderStatus; num get orderedMetres; num get packedMetres; num get total; num get paid; PayStatus get payStatus; String? get tallyInvoiceId; String? get tallyInvoiceNumber; String? get id; ProformaRowSource? get source; String? get tallyNumber;
/// Create a copy of ProformaRow
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$ProformaRowCopyWith<ProformaRow> get copyWith => _$ProformaRowCopyWithImpl<ProformaRow>(this as ProformaRow, _$identity);

  /// Serializes this ProformaRow to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as ProformaRow;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is ProformaRow&&(identical(other.orderId, _this.orderId) || other.orderId == _this.orderId)&&(identical(other.orderRef, _this.orderRef) || other.orderRef == _this.orderRef)&&(identical(other.slipId, _this.slipId) || other.slipId == _this.slipId)&&(identical(other.slipRef, _this.slipRef) || other.slipRef == _this.slipRef)&&(identical(other.date, _this.date) || other.date == _this.date)&&(identical(other.customerId, _this.customerId) || other.customerId == _this.customerId)&&(identical(other.business, _this.business) || other.business == _this.business)&&(identical(other.payMode, _this.payMode) || other.payMode == _this.payMode)&&(identical(other.orderStatus, _this.orderStatus) || other.orderStatus == _this.orderStatus)&&(identical(other.orderedMetres, _this.orderedMetres) || other.orderedMetres == _this.orderedMetres)&&(identical(other.packedMetres, _this.packedMetres) || other.packedMetres == _this.packedMetres)&&(identical(other.total, _this.total) || other.total == _this.total)&&(identical(other.paid, _this.paid) || other.paid == _this.paid)&&(identical(other.payStatus, _this.payStatus) || other.payStatus == _this.payStatus)&&(identical(other.tallyInvoiceId, _this.tallyInvoiceId) || other.tallyInvoiceId == _this.tallyInvoiceId)&&(identical(other.tallyInvoiceNumber, _this.tallyInvoiceNumber) || other.tallyInvoiceNumber == _this.tallyInvoiceNumber)&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.source, _this.source) || other.source == _this.source)&&(identical(other.tallyNumber, _this.tallyNumber) || other.tallyNumber == _this.tallyNumber));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as ProformaRow;
  return Object.hashAll([runtimeType,_this.orderId,_this.orderRef,_this.slipId,_this.slipRef,_this.date,_this.customerId,_this.business,_this.payMode,_this.orderStatus,_this.orderedMetres,_this.packedMetres,_this.total,_this.paid,_this.payStatus,_this.tallyInvoiceId,_this.tallyInvoiceNumber,_this.id,_this.source,_this.tallyNumber]);
}

@override
String toString() {
  final _this = this as ProformaRow;
  return 'ProformaRow(orderId: ${_this.orderId}, orderRef: ${_this.orderRef}, slipId: ${_this.slipId}, slipRef: ${_this.slipRef}, date: ${_this.date}, customerId: ${_this.customerId}, business: ${_this.business}, payMode: ${_this.payMode}, orderStatus: ${_this.orderStatus}, orderedMetres: ${_this.orderedMetres}, packedMetres: ${_this.packedMetres}, total: ${_this.total}, paid: ${_this.paid}, payStatus: ${_this.payStatus}, tallyInvoiceId: ${_this.tallyInvoiceId}, tallyInvoiceNumber: ${_this.tallyInvoiceNumber}, id: ${_this.id}, source: ${_this.source}, tallyNumber: ${_this.tallyNumber})';
}


}

/// @nodoc
abstract mixin class $ProformaRowCopyWith<$Res>  {
  factory $ProformaRowCopyWith(ProformaRow value, $Res Function(ProformaRow) _then) = _$ProformaRowCopyWithImpl;
@useResult
$Res call({
 String? orderId, String orderRef, String? slipId, String slipRef, DateTime date, String? customerId, String business, PayMode payMode, OrderStatus? orderStatus, num orderedMetres, num packedMetres, num total, num paid, PayStatus payStatus, String? tallyInvoiceId, String? tallyInvoiceNumber, String? id, ProformaRowSource? source, String? tallyNumber
});




}
/// @nodoc
class _$ProformaRowCopyWithImpl<$Res>
    implements $ProformaRowCopyWith<$Res> {
  _$ProformaRowCopyWithImpl(this._self, this._then);

  final ProformaRow _self;
  final $Res Function(ProformaRow) _then;

/// Create a copy of ProformaRow
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? orderId = freezed,Object? orderRef = null,Object? slipId = freezed,Object? slipRef = null,Object? date = null,Object? customerId = freezed,Object? business = null,Object? payMode = null,Object? orderStatus = freezed,Object? orderedMetres = null,Object? packedMetres = null,Object? total = null,Object? paid = null,Object? payStatus = null,Object? tallyInvoiceId = freezed,Object? tallyInvoiceNumber = freezed,Object? id = freezed,Object? source = freezed,Object? tallyNumber = freezed,}) {
  return _then(ProformaRow(
orderId: freezed == orderId ? _self.orderId : orderId // ignore: cast_nullable_to_non_nullable
as String?,orderRef: null == orderRef ? _self.orderRef : orderRef // ignore: cast_nullable_to_non_nullable
as String,slipId: freezed == slipId ? _self.slipId : slipId // ignore: cast_nullable_to_non_nullable
as String?,slipRef: null == slipRef ? _self.slipRef : slipRef // ignore: cast_nullable_to_non_nullable
as String,date: null == date ? _self.date : date // ignore: cast_nullable_to_non_nullable
as DateTime,customerId: freezed == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String?,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,payMode: null == payMode ? _self.payMode : payMode // ignore: cast_nullable_to_non_nullable
as PayMode,orderStatus: freezed == orderStatus ? _self.orderStatus : orderStatus // ignore: cast_nullable_to_non_nullable
as OrderStatus?,orderedMetres: null == orderedMetres ? _self.orderedMetres : orderedMetres // ignore: cast_nullable_to_non_nullable
as num,packedMetres: null == packedMetres ? _self.packedMetres : packedMetres // ignore: cast_nullable_to_non_nullable
as num,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as num,paid: null == paid ? _self.paid : paid // ignore: cast_nullable_to_non_nullable
as num,payStatus: null == payStatus ? _self.payStatus : payStatus // ignore: cast_nullable_to_non_nullable
as PayStatus,tallyInvoiceId: freezed == tallyInvoiceId ? _self.tallyInvoiceId : tallyInvoiceId // ignore: cast_nullable_to_non_nullable
as String?,tallyInvoiceNumber: freezed == tallyInvoiceNumber ? _self.tallyInvoiceNumber : tallyInvoiceNumber // ignore: cast_nullable_to_non_nullable
as String?,id: freezed == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String?,source: freezed == source ? _self.source : source // ignore: cast_nullable_to_non_nullable
as ProformaRowSource?,tallyNumber: freezed == tallyNumber ? _self.tallyNumber : tallyNumber // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}

}


/// Adds pattern-matching-related methods to [ProformaRow].
extension ProformaRowPatterns on ProformaRow {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _ProformaRow value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _ProformaRow() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _ProformaRow value)  $default,){
final _that = this;
switch (_that) {
case _ProformaRow():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _ProformaRow value)?  $default,){
final _that = this;
switch (_that) {
case _ProformaRow() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String? orderId,  String orderRef,  String? slipId,  String slipRef,  DateTime date,  String? customerId,  String business,  PayMode payMode,  OrderStatus? orderStatus,  num orderedMetres,  num packedMetres,  num total,  num paid,  PayStatus payStatus,  String? tallyInvoiceId,  String? tallyInvoiceNumber,  String? id,  ProformaRowSource? source,  String? tallyNumber)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _ProformaRow() when $default != null:
return $default(_that.orderId,_that.orderRef,_that.slipId,_that.slipRef,_that.date,_that.customerId,_that.business,_that.payMode,_that.orderStatus,_that.orderedMetres,_that.packedMetres,_that.total,_that.paid,_that.payStatus,_that.tallyInvoiceId,_that.tallyInvoiceNumber,_that.id,_that.source,_that.tallyNumber);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String? orderId,  String orderRef,  String? slipId,  String slipRef,  DateTime date,  String? customerId,  String business,  PayMode payMode,  OrderStatus? orderStatus,  num orderedMetres,  num packedMetres,  num total,  num paid,  PayStatus payStatus,  String? tallyInvoiceId,  String? tallyInvoiceNumber,  String? id,  ProformaRowSource? source,  String? tallyNumber)  $default,) {final _that = this;
switch (_that) {
case _ProformaRow():
return $default(_that.orderId,_that.orderRef,_that.slipId,_that.slipRef,_that.date,_that.customerId,_that.business,_that.payMode,_that.orderStatus,_that.orderedMetres,_that.packedMetres,_that.total,_that.paid,_that.payStatus,_that.tallyInvoiceId,_that.tallyInvoiceNumber,_that.id,_that.source,_that.tallyNumber);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String? orderId,  String orderRef,  String? slipId,  String slipRef,  DateTime date,  String? customerId,  String business,  PayMode payMode,  OrderStatus? orderStatus,  num orderedMetres,  num packedMetres,  num total,  num paid,  PayStatus payStatus,  String? tallyInvoiceId,  String? tallyInvoiceNumber,  String? id,  ProformaRowSource? source,  String? tallyNumber)?  $default,) {final _that = this;
switch (_that) {
case _ProformaRow() when $default != null:
return $default(_that.orderId,_that.orderRef,_that.slipId,_that.slipRef,_that.date,_that.customerId,_that.business,_that.payMode,_that.orderStatus,_that.orderedMetres,_that.packedMetres,_that.total,_that.paid,_that.payStatus,_that.tallyInvoiceId,_that.tallyInvoiceNumber,_that.id,_that.source,_that.tallyNumber);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _ProformaRow implements ProformaRow {
  const _ProformaRow({required this.orderId, required this.orderRef, required this.slipId, required this.slipRef, required this.date, required this.customerId, required this.business, required this.payMode, required this.orderStatus, required this.orderedMetres, required this.packedMetres, required this.total, required this.paid, required this.payStatus, required this.tallyInvoiceId, required this.tallyInvoiceNumber, this.id, this.source, this.tallyNumber});
  factory _ProformaRow.fromJson(Map<String, dynamic> json) => _$ProformaRowFromJson(json);

@override final  String? orderId;
@override final  String orderRef;
@override final  String? slipId;
@override final  String slipRef;
@override final  DateTime date;
@override final  String? customerId;
@override final  String business;
@override final  PayMode payMode;
@override final  OrderStatus? orderStatus;
@override final  num orderedMetres;
@override final  num packedMetres;
@override final  num total;
@override final  num paid;
@override final  PayStatus payStatus;
@override final  String? tallyInvoiceId;
@override final  String? tallyInvoiceNumber;
@override final  String? id;
@override final  ProformaRowSource? source;
@override final  String? tallyNumber;

/// Create a copy of ProformaRow
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$ProformaRowCopyWith<_ProformaRow> get copyWith => __$ProformaRowCopyWithImpl<_ProformaRow>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$ProformaRowToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _ProformaRow&&(identical(other.orderId, orderId) || other.orderId == orderId)&&(identical(other.orderRef, orderRef) || other.orderRef == orderRef)&&(identical(other.slipId, slipId) || other.slipId == slipId)&&(identical(other.slipRef, slipRef) || other.slipRef == slipRef)&&(identical(other.date, date) || other.date == date)&&(identical(other.customerId, customerId) || other.customerId == customerId)&&(identical(other.business, business) || other.business == business)&&(identical(other.payMode, payMode) || other.payMode == payMode)&&(identical(other.orderStatus, orderStatus) || other.orderStatus == orderStatus)&&(identical(other.orderedMetres, orderedMetres) || other.orderedMetres == orderedMetres)&&(identical(other.packedMetres, packedMetres) || other.packedMetres == packedMetres)&&(identical(other.total, total) || other.total == total)&&(identical(other.paid, paid) || other.paid == paid)&&(identical(other.payStatus, payStatus) || other.payStatus == payStatus)&&(identical(other.tallyInvoiceId, tallyInvoiceId) || other.tallyInvoiceId == tallyInvoiceId)&&(identical(other.tallyInvoiceNumber, tallyInvoiceNumber) || other.tallyInvoiceNumber == tallyInvoiceNumber)&&(identical(other.id, id) || other.id == id)&&(identical(other.source, source) || other.source == source)&&(identical(other.tallyNumber, tallyNumber) || other.tallyNumber == tallyNumber));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hashAll([runtimeType,orderId,orderRef,slipId,slipRef,date,customerId,business,payMode,orderStatus,orderedMetres,packedMetres,total,paid,payStatus,tallyInvoiceId,tallyInvoiceNumber,id,source,tallyNumber]);
}

@override
String toString() {
    return 'ProformaRow(orderId: $orderId, orderRef: $orderRef, slipId: $slipId, slipRef: $slipRef, date: $date, customerId: $customerId, business: $business, payMode: $payMode, orderStatus: $orderStatus, orderedMetres: $orderedMetres, packedMetres: $packedMetres, total: $total, paid: $paid, payStatus: $payStatus, tallyInvoiceId: $tallyInvoiceId, tallyInvoiceNumber: $tallyInvoiceNumber, id: $id, source: $source, tallyNumber: $tallyNumber)';
}


}

/// @nodoc
abstract mixin class _$ProformaRowCopyWith<$Res> implements $ProformaRowCopyWith<$Res> {
  factory _$ProformaRowCopyWith(_ProformaRow value, $Res Function(_ProformaRow) _then) = __$ProformaRowCopyWithImpl;
@override @useResult
$Res call({
 String? orderId, String orderRef, String? slipId, String slipRef, DateTime date, String? customerId, String business, PayMode payMode, OrderStatus? orderStatus, num orderedMetres, num packedMetres, num total, num paid, PayStatus payStatus, String? tallyInvoiceId, String? tallyInvoiceNumber, String? id, ProformaRowSource? source, String? tallyNumber
});




}
/// @nodoc
class __$ProformaRowCopyWithImpl<$Res>
    implements _$ProformaRowCopyWith<$Res> {
  __$ProformaRowCopyWithImpl(this._self, this._then);

  final _ProformaRow _self;
  final $Res Function(_ProformaRow) _then;

/// Create a copy of ProformaRow
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? orderId = freezed,Object? orderRef = null,Object? slipId = freezed,Object? slipRef = null,Object? date = null,Object? customerId = freezed,Object? business = null,Object? payMode = null,Object? orderStatus = freezed,Object? orderedMetres = null,Object? packedMetres = null,Object? total = null,Object? paid = null,Object? payStatus = null,Object? tallyInvoiceId = freezed,Object? tallyInvoiceNumber = freezed,Object? id = freezed,Object? source = freezed,Object? tallyNumber = freezed,}) {
  return _then(_ProformaRow(
orderId: freezed == orderId ? _self.orderId : orderId // ignore: cast_nullable_to_non_nullable
as String?,orderRef: null == orderRef ? _self.orderRef : orderRef // ignore: cast_nullable_to_non_nullable
as String,slipId: freezed == slipId ? _self.slipId : slipId // ignore: cast_nullable_to_non_nullable
as String?,slipRef: null == slipRef ? _self.slipRef : slipRef // ignore: cast_nullable_to_non_nullable
as String,date: null == date ? _self.date : date // ignore: cast_nullable_to_non_nullable
as DateTime,customerId: freezed == customerId ? _self.customerId : customerId // ignore: cast_nullable_to_non_nullable
as String?,business: null == business ? _self.business : business // ignore: cast_nullable_to_non_nullable
as String,payMode: null == payMode ? _self.payMode : payMode // ignore: cast_nullable_to_non_nullable
as PayMode,orderStatus: freezed == orderStatus ? _self.orderStatus : orderStatus // ignore: cast_nullable_to_non_nullable
as OrderStatus?,orderedMetres: null == orderedMetres ? _self.orderedMetres : orderedMetres // ignore: cast_nullable_to_non_nullable
as num,packedMetres: null == packedMetres ? _self.packedMetres : packedMetres // ignore: cast_nullable_to_non_nullable
as num,total: null == total ? _self.total : total // ignore: cast_nullable_to_non_nullable
as num,paid: null == paid ? _self.paid : paid // ignore: cast_nullable_to_non_nullable
as num,payStatus: null == payStatus ? _self.payStatus : payStatus // ignore: cast_nullable_to_non_nullable
as PayStatus,tallyInvoiceId: freezed == tallyInvoiceId ? _self.tallyInvoiceId : tallyInvoiceId // ignore: cast_nullable_to_non_nullable
as String?,tallyInvoiceNumber: freezed == tallyInvoiceNumber ? _self.tallyInvoiceNumber : tallyInvoiceNumber // ignore: cast_nullable_to_non_nullable
as String?,id: freezed == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String?,source: freezed == source ? _self.source : source // ignore: cast_nullable_to_non_nullable
as ProformaRowSource?,tallyNumber: freezed == tallyNumber ? _self.tallyNumber : tallyNumber // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}


}

// dart format on

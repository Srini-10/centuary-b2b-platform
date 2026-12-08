// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'my_invoice_detail.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$MyInvoiceDetail {

 String get id; String get number; DateTime get date; String get orderRef; String get customerId; String get business; num get total; num get paid; PayStatus get payStatus; Reminder? get reminder; String? get gstNo; InvoiceTotals get totals; bool get remindersOn; Seller get seller; List<Payment> get payments; String? get pdfUrl; List<InvoiceLine>? get lines; List<TallyLedgerRowOutput>? get ledgerRows; String? get irn; String? get ackNo; String? get ackDate; String? get qrCode; String? get eWayBillNo; String? get dispatchDocNo; String? get baleNo; String? get deliveryNote; String? get deliveryNoteDate; DateTime? get orderDate; String? get agentName; String? get paymentTerms;
/// Create a copy of MyInvoiceDetail
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$MyInvoiceDetailCopyWith<MyInvoiceDetail> get copyWith => _$MyInvoiceDetailCopyWithImpl<MyInvoiceDetail>(this as MyInvoiceDetail, _$identity);

  /// Serializes this MyInvoiceDetail to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as MyInvoiceDetail;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is MyInvoiceDetail&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.number, _this.number) || other.number == _this.number)&&(identical(other.date, _this.date) || other.date == _this.date)&&(identical(other.orderRef, _this.orderRef) || other.orderRef == _this.orderRef)&&(identical(other.customerId, _this.customerId) || other.customerId == _this.customerId)&&(identical(other.business, _this.business) || other.business == _this.business)&&(identical(other.total, _this.total) || other.total == _this.total)&&(identical(other.paid, _this.paid) || other.paid == _this.paid)&&(identical(other.payStatus, _this.payStatus) || other.payStatus == _this.payStatus)&&(identical(other.reminder, _this.reminder) || other.reminder == _this.reminder)&&(identical(other.gstNo, _this.gstNo) || other.gstNo == _this.gstNo)&&(identical(other.totals, _this.totals) || other.totals == _this.totals)&&(identical(other.remindersOn, _this.remindersOn) || other.remindersOn == _this.remindersOn)&&(identical(other.seller, _this.seller) || other.seller == _this.seller)&&const DeepCollectionEquality().equals(other.payments, _this.payments)&&(identical(other.pdfUrl, _this.pdfUrl) || other.pdfUrl == _this.pdfUrl)&&const DeepCollectionEquality().equals(other.lines, _this.lines)&&const DeepCollectionEquality().equals(other.ledgerRows, _this.ledgerRows)&&(identical(other.irn, _this.irn) || other.irn == _this.irn)&&(identical(other.ackNo, _this.ackNo) || other.ackNo == _this.ackNo)&&(identical(other.ackDate, _this.ackDate) || other.ackDate == _this.ackDate)&&(identical(other.qrCode, _this.qrCode) || other.qrCode == _this.qrCode)&&(identical(other.eWayBillNo, _this.eWayBillNo) || other.eWayBillNo == _this.eWayBillNo)&&(identical(other.dispatchDocNo, _this.dispatchDocNo) || other.dispatchDocNo == _this.dispatchDocNo)&&(identical(other.baleNo, _this.baleNo) || other.baleNo == _this.baleNo)&&(identical(other.deliveryNote, _this.deliveryNote) || other.deliveryNote == _this.deliveryNote)&&(identical(other.deliveryNoteDate, _this.deliveryNoteDate) || other.deliveryNoteDate == _this.deliveryNoteDate)&&(identical(other.orderDate, _this.orderDate) || other.orderDate == _this.orderDate)&&(identical(other.agentName, _this.agentName) || other.agentName == _this.agentName)&&(identical(other.paymentTerms, _this.paymentTerms) || other.paymentTerms == _this.paymentTerms));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as MyInvoiceDetail;
  return Object.hashAll([runtimeType,_this.id,_this.number,_this.date,_this.orderRef,_this.customerId,_this.business,_this.total,_this.paid,_this.payStatus,_this.reminder,_this.gstNo,_this.totals,_this.remindersOn,_this.seller,const DeepCollectionEquality().hash(_this.payments),_this.pdfUrl,const DeepCollectionEquality().hash(_this.lines),const DeepCollectionEquality().hash(_this.ledgerRows),_this.irn,_this.ackNo,_this.ackDate,_this.qrCode,_this.eWayBillNo,_this.dispatchDocNo,_this.baleNo,_this.deliveryNote,_this.deliveryNoteDate,_this.orderDate,_this.agentName,_this.paymentTerms]);
}

@override
String toString() {
  final _this = this as MyInvoiceDetail;
  return 'MyInvoiceDetail(id: ${_this.id}, number: ${_this.number}, date: ${_this.date}, orderRef: ${_this.orderRef}, customerId: ${_this.customerId}, business: ${_this.business}, total: ${_this.total}, paid: ${_this.paid}, payStatus: ${_this.payStatus}, reminder: ${_this.reminder}, gstNo: ${_this.gstNo}, totals: ${_this.totals}, remindersOn: ${_this.remindersOn}, seller: ${_this.seller}, payments: ${_this.payments}, pdfUrl: ${_this.pdfUrl}, lines: ${_this.lines}, ledgerRows: ${_this.ledgerRows}, irn: ${_this.irn}, ackNo: ${_this.ackNo}, ackDate: ${_this.ackDate}, qrCode: ${_this.qrCode}, eWayBillNo: ${_this.eWayBillNo}, dispatchDocNo: ${_this.dispatchDocNo}, baleNo: ${_this.baleNo}, deliveryNote: ${_this.deliveryNote}, deliveryNoteDate: ${_this.deliveryNoteDate}, orderDate: ${_this.orderDate}, agentName: ${_this.agentName}, paymentTerms: ${_this.paymentTerms})';
}


}

/// @nodoc
abstract mixin class $MyInvoiceDetailCopyWith<$Res>  {
  factory $MyInvoiceDetailCopyWith(MyInvoiceDetail value, $Res Function(MyInvoiceDetail) _then) = _$MyInvoiceDetailCopyWithImpl;
@useResult
$Res call({
 String id, String number, DateTime date, String orderRef, String customerId, String business, num total, num paid, PayStatus payStatus, Reminder? reminder, String? gstNo, InvoiceTotals totals, bool remindersOn, Seller seller, List<Payment> payments, String? pdfUrl, List<InvoiceLine>? lines, List<TallyLedgerRowOutput>? ledgerRows, String? irn, String? ackNo, String? ackDate, String? qrCode, String? eWayBillNo, String? dispatchDocNo, String? baleNo, String? deliveryNote, String? deliveryNoteDate, DateTime? orderDate, String? agentName, String? paymentTerms
});


$ReminderCopyWith<$Res>? get reminder;$InvoiceTotalsCopyWith<$Res> get totals;$SellerCopyWith<$Res> get seller;

}
/// @nodoc
class _$MyInvoiceDetailCopyWithImpl<$Res>
    implements $MyInvoiceDetailCopyWith<$Res> {
  _$MyInvoiceDetailCopyWithImpl(this._self, this._then);

  final MyInvoiceDetail _self;
  final $Res Function(MyInvoiceDetail) _then;

/// Create a copy of MyInvoiceDetail
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? number = null,Object? date = null,Object? orderRef = null,Object? customerId = null,Object? business = null,Object? total = null,Object? paid = null,Object? payStatus = null,Object? reminder = freezed,Object? gstNo = freezed,Object? totals = null,Object? remindersOn = null,Object? seller = null,Object? payments = null,Object? pdfUrl = freezed,Object? lines = freezed,Object? ledgerRows = freezed,Object? irn = freezed,Object? ackNo = freezed,Object? ackDate = freezed,Object? qrCode = freezed,Object? eWayBillNo = freezed,Object? dispatchDocNo = freezed,Object? baleNo = freezed,Object? deliveryNote = freezed,Object? deliveryNoteDate = freezed,Object? orderDate = freezed,Object? agentName = freezed,Object? paymentTerms = freezed,}) {
  return _then(MyInvoiceDetail(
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
as Reminder?,gstNo: freezed == gstNo ? _self.gstNo : gstNo // ignore: cast_nullable_to_non_nullable
as String?,totals: null == totals ? _self.totals : totals // ignore: cast_nullable_to_non_nullable
as InvoiceTotals,remindersOn: null == remindersOn ? _self.remindersOn : remindersOn // ignore: cast_nullable_to_non_nullable
as bool,seller: null == seller ? _self.seller : seller // ignore: cast_nullable_to_non_nullable
as Seller,payments: null == payments ? _self.payments : payments // ignore: cast_nullable_to_non_nullable
as List<Payment>,pdfUrl: freezed == pdfUrl ? _self.pdfUrl : pdfUrl // ignore: cast_nullable_to_non_nullable
as String?,lines: freezed == lines ? _self.lines : lines // ignore: cast_nullable_to_non_nullable
as List<InvoiceLine>?,ledgerRows: freezed == ledgerRows ? _self.ledgerRows : ledgerRows // ignore: cast_nullable_to_non_nullable
as List<TallyLedgerRowOutput>?,irn: freezed == irn ? _self.irn : irn // ignore: cast_nullable_to_non_nullable
as String?,ackNo: freezed == ackNo ? _self.ackNo : ackNo // ignore: cast_nullable_to_non_nullable
as String?,ackDate: freezed == ackDate ? _self.ackDate : ackDate // ignore: cast_nullable_to_non_nullable
as String?,qrCode: freezed == qrCode ? _self.qrCode : qrCode // ignore: cast_nullable_to_non_nullable
as String?,eWayBillNo: freezed == eWayBillNo ? _self.eWayBillNo : eWayBillNo // ignore: cast_nullable_to_non_nullable
as String?,dispatchDocNo: freezed == dispatchDocNo ? _self.dispatchDocNo : dispatchDocNo // ignore: cast_nullable_to_non_nullable
as String?,baleNo: freezed == baleNo ? _self.baleNo : baleNo // ignore: cast_nullable_to_non_nullable
as String?,deliveryNote: freezed == deliveryNote ? _self.deliveryNote : deliveryNote // ignore: cast_nullable_to_non_nullable
as String?,deliveryNoteDate: freezed == deliveryNoteDate ? _self.deliveryNoteDate : deliveryNoteDate // ignore: cast_nullable_to_non_nullable
as String?,orderDate: freezed == orderDate ? _self.orderDate : orderDate // ignore: cast_nullable_to_non_nullable
as DateTime?,agentName: freezed == agentName ? _self.agentName : agentName // ignore: cast_nullable_to_non_nullable
as String?,paymentTerms: freezed == paymentTerms ? _self.paymentTerms : paymentTerms // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}
/// Create a copy of MyInvoiceDetail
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
}/// Create a copy of MyInvoiceDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$InvoiceTotalsCopyWith<$Res> get totals {
  
  return $InvoiceTotalsCopyWith<$Res>(_self.totals, (value) {
    return _then(_self.copyWith(totals: value));
  });
}/// Create a copy of MyInvoiceDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$SellerCopyWith<$Res> get seller {
  
  return $SellerCopyWith<$Res>(_self.seller, (value) {
    return _then(_self.copyWith(seller: value));
  });
}
}


/// Adds pattern-matching-related methods to [MyInvoiceDetail].
extension MyInvoiceDetailPatterns on MyInvoiceDetail {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _MyInvoiceDetail value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _MyInvoiceDetail() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _MyInvoiceDetail value)  $default,){
final _that = this;
switch (_that) {
case _MyInvoiceDetail():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _MyInvoiceDetail value)?  $default,){
final _that = this;
switch (_that) {
case _MyInvoiceDetail() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String id,  String number,  DateTime date,  String orderRef,  String customerId,  String business,  num total,  num paid,  PayStatus payStatus,  Reminder? reminder,  String? gstNo,  InvoiceTotals totals,  bool remindersOn,  Seller seller,  List<Payment> payments,  String? pdfUrl,  List<InvoiceLine>? lines,  List<TallyLedgerRowOutput>? ledgerRows,  String? irn,  String? ackNo,  String? ackDate,  String? qrCode,  String? eWayBillNo,  String? dispatchDocNo,  String? baleNo,  String? deliveryNote,  String? deliveryNoteDate,  DateTime? orderDate,  String? agentName,  String? paymentTerms)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _MyInvoiceDetail() when $default != null:
return $default(_that.id,_that.number,_that.date,_that.orderRef,_that.customerId,_that.business,_that.total,_that.paid,_that.payStatus,_that.reminder,_that.gstNo,_that.totals,_that.remindersOn,_that.seller,_that.payments,_that.pdfUrl,_that.lines,_that.ledgerRows,_that.irn,_that.ackNo,_that.ackDate,_that.qrCode,_that.eWayBillNo,_that.dispatchDocNo,_that.baleNo,_that.deliveryNote,_that.deliveryNoteDate,_that.orderDate,_that.agentName,_that.paymentTerms);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String id,  String number,  DateTime date,  String orderRef,  String customerId,  String business,  num total,  num paid,  PayStatus payStatus,  Reminder? reminder,  String? gstNo,  InvoiceTotals totals,  bool remindersOn,  Seller seller,  List<Payment> payments,  String? pdfUrl,  List<InvoiceLine>? lines,  List<TallyLedgerRowOutput>? ledgerRows,  String? irn,  String? ackNo,  String? ackDate,  String? qrCode,  String? eWayBillNo,  String? dispatchDocNo,  String? baleNo,  String? deliveryNote,  String? deliveryNoteDate,  DateTime? orderDate,  String? agentName,  String? paymentTerms)  $default,) {final _that = this;
switch (_that) {
case _MyInvoiceDetail():
return $default(_that.id,_that.number,_that.date,_that.orderRef,_that.customerId,_that.business,_that.total,_that.paid,_that.payStatus,_that.reminder,_that.gstNo,_that.totals,_that.remindersOn,_that.seller,_that.payments,_that.pdfUrl,_that.lines,_that.ledgerRows,_that.irn,_that.ackNo,_that.ackDate,_that.qrCode,_that.eWayBillNo,_that.dispatchDocNo,_that.baleNo,_that.deliveryNote,_that.deliveryNoteDate,_that.orderDate,_that.agentName,_that.paymentTerms);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String id,  String number,  DateTime date,  String orderRef,  String customerId,  String business,  num total,  num paid,  PayStatus payStatus,  Reminder? reminder,  String? gstNo,  InvoiceTotals totals,  bool remindersOn,  Seller seller,  List<Payment> payments,  String? pdfUrl,  List<InvoiceLine>? lines,  List<TallyLedgerRowOutput>? ledgerRows,  String? irn,  String? ackNo,  String? ackDate,  String? qrCode,  String? eWayBillNo,  String? dispatchDocNo,  String? baleNo,  String? deliveryNote,  String? deliveryNoteDate,  DateTime? orderDate,  String? agentName,  String? paymentTerms)?  $default,) {final _that = this;
switch (_that) {
case _MyInvoiceDetail() when $default != null:
return $default(_that.id,_that.number,_that.date,_that.orderRef,_that.customerId,_that.business,_that.total,_that.paid,_that.payStatus,_that.reminder,_that.gstNo,_that.totals,_that.remindersOn,_that.seller,_that.payments,_that.pdfUrl,_that.lines,_that.ledgerRows,_that.irn,_that.ackNo,_that.ackDate,_that.qrCode,_that.eWayBillNo,_that.dispatchDocNo,_that.baleNo,_that.deliveryNote,_that.deliveryNoteDate,_that.orderDate,_that.agentName,_that.paymentTerms);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _MyInvoiceDetail implements MyInvoiceDetail {
  const _MyInvoiceDetail({required this.id, required this.number, required this.date, required this.orderRef, required this.customerId, required this.business, required this.total, required this.paid, required this.payStatus, required this.reminder, required this.gstNo, required this.totals, required this.remindersOn, required this.seller,  List<Payment> payments = const [], this.pdfUrl,  List<InvoiceLine>? lines,  List<TallyLedgerRowOutput>? ledgerRows, this.irn, this.ackNo, this.ackDate, this.qrCode, this.eWayBillNo, this.dispatchDocNo, this.baleNo, this.deliveryNote, this.deliveryNoteDate, this.orderDate, this.agentName, this.paymentTerms}): _payments = payments,_lines = lines,_ledgerRows = ledgerRows;
  factory _MyInvoiceDetail.fromJson(Map<String, dynamic> json) => _$MyInvoiceDetailFromJson(json);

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
@override final  String? gstNo;
@override final  InvoiceTotals totals;
@override final  bool remindersOn;
@override final  Seller seller;
 final  List<Payment> _payments;
@override@JsonKey() List<Payment> get payments {
  if (_payments is EqualUnmodifiableListView) return _payments;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_payments);
}

@override final  String? pdfUrl;
 final  List<InvoiceLine>? _lines;
@override List<InvoiceLine>? get lines {
  final value = _lines;
  if (value == null) return null;
  if (_lines is EqualUnmodifiableListView) return _lines;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(value);
}

 final  List<TallyLedgerRowOutput>? _ledgerRows;
@override List<TallyLedgerRowOutput>? get ledgerRows {
  final value = _ledgerRows;
  if (value == null) return null;
  if (_ledgerRows is EqualUnmodifiableListView) return _ledgerRows;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(value);
}

@override final  String? irn;
@override final  String? ackNo;
@override final  String? ackDate;
@override final  String? qrCode;
@override final  String? eWayBillNo;
@override final  String? dispatchDocNo;
@override final  String? baleNo;
@override final  String? deliveryNote;
@override final  String? deliveryNoteDate;
@override final  DateTime? orderDate;
@override final  String? agentName;
@override final  String? paymentTerms;

/// Create a copy of MyInvoiceDetail
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$MyInvoiceDetailCopyWith<_MyInvoiceDetail> get copyWith => __$MyInvoiceDetailCopyWithImpl<_MyInvoiceDetail>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$MyInvoiceDetailToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _MyInvoiceDetail&&(identical(other.id, id) || other.id == id)&&(identical(other.number, number) || other.number == number)&&(identical(other.date, date) || other.date == date)&&(identical(other.orderRef, orderRef) || other.orderRef == orderRef)&&(identical(other.customerId, customerId) || other.customerId == customerId)&&(identical(other.business, business) || other.business == business)&&(identical(other.total, total) || other.total == total)&&(identical(other.paid, paid) || other.paid == paid)&&(identical(other.payStatus, payStatus) || other.payStatus == payStatus)&&(identical(other.reminder, reminder) || other.reminder == reminder)&&(identical(other.gstNo, gstNo) || other.gstNo == gstNo)&&(identical(other.totals, totals) || other.totals == totals)&&(identical(other.remindersOn, remindersOn) || other.remindersOn == remindersOn)&&(identical(other.seller, seller) || other.seller == seller)&&const DeepCollectionEquality().equals(other.payments, _payments)&&(identical(other.pdfUrl, pdfUrl) || other.pdfUrl == pdfUrl)&&const DeepCollectionEquality().equals(other.lines, _lines)&&const DeepCollectionEquality().equals(other.ledgerRows, _ledgerRows)&&(identical(other.irn, irn) || other.irn == irn)&&(identical(other.ackNo, ackNo) || other.ackNo == ackNo)&&(identical(other.ackDate, ackDate) || other.ackDate == ackDate)&&(identical(other.qrCode, qrCode) || other.qrCode == qrCode)&&(identical(other.eWayBillNo, eWayBillNo) || other.eWayBillNo == eWayBillNo)&&(identical(other.dispatchDocNo, dispatchDocNo) || other.dispatchDocNo == dispatchDocNo)&&(identical(other.baleNo, baleNo) || other.baleNo == baleNo)&&(identical(other.deliveryNote, deliveryNote) || other.deliveryNote == deliveryNote)&&(identical(other.deliveryNoteDate, deliveryNoteDate) || other.deliveryNoteDate == deliveryNoteDate)&&(identical(other.orderDate, orderDate) || other.orderDate == orderDate)&&(identical(other.agentName, agentName) || other.agentName == agentName)&&(identical(other.paymentTerms, paymentTerms) || other.paymentTerms == paymentTerms));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hashAll([runtimeType,id,number,date,orderRef,customerId,business,total,paid,payStatus,reminder,gstNo,totals,remindersOn,seller,const DeepCollectionEquality().hash(_payments),pdfUrl,const DeepCollectionEquality().hash(_lines),const DeepCollectionEquality().hash(_ledgerRows),irn,ackNo,ackDate,qrCode,eWayBillNo,dispatchDocNo,baleNo,deliveryNote,deliveryNoteDate,orderDate,agentName,paymentTerms]);
}

@override
String toString() {
    return 'MyInvoiceDetail(id: $id, number: $number, date: $date, orderRef: $orderRef, customerId: $customerId, business: $business, total: $total, paid: $paid, payStatus: $payStatus, reminder: $reminder, gstNo: $gstNo, totals: $totals, remindersOn: $remindersOn, seller: $seller, payments: $payments, pdfUrl: $pdfUrl, lines: $lines, ledgerRows: $ledgerRows, irn: $irn, ackNo: $ackNo, ackDate: $ackDate, qrCode: $qrCode, eWayBillNo: $eWayBillNo, dispatchDocNo: $dispatchDocNo, baleNo: $baleNo, deliveryNote: $deliveryNote, deliveryNoteDate: $deliveryNoteDate, orderDate: $orderDate, agentName: $agentName, paymentTerms: $paymentTerms)';
}


}

/// @nodoc
abstract mixin class _$MyInvoiceDetailCopyWith<$Res> implements $MyInvoiceDetailCopyWith<$Res> {
  factory _$MyInvoiceDetailCopyWith(_MyInvoiceDetail value, $Res Function(_MyInvoiceDetail) _then) = __$MyInvoiceDetailCopyWithImpl;
@override @useResult
$Res call({
 String id, String number, DateTime date, String orderRef, String customerId, String business, num total, num paid, PayStatus payStatus, Reminder? reminder, String? gstNo, InvoiceTotals totals, bool remindersOn, Seller seller, List<Payment> payments, String? pdfUrl, List<InvoiceLine>? lines, List<TallyLedgerRowOutput>? ledgerRows, String? irn, String? ackNo, String? ackDate, String? qrCode, String? eWayBillNo, String? dispatchDocNo, String? baleNo, String? deliveryNote, String? deliveryNoteDate, DateTime? orderDate, String? agentName, String? paymentTerms
});


@override $ReminderCopyWith<$Res>? get reminder;@override $InvoiceTotalsCopyWith<$Res> get totals;@override $SellerCopyWith<$Res> get seller;

}
/// @nodoc
class __$MyInvoiceDetailCopyWithImpl<$Res>
    implements _$MyInvoiceDetailCopyWith<$Res> {
  __$MyInvoiceDetailCopyWithImpl(this._self, this._then);

  final _MyInvoiceDetail _self;
  final $Res Function(_MyInvoiceDetail) _then;

/// Create a copy of MyInvoiceDetail
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? id = null,Object? number = null,Object? date = null,Object? orderRef = null,Object? customerId = null,Object? business = null,Object? total = null,Object? paid = null,Object? payStatus = null,Object? reminder = freezed,Object? gstNo = freezed,Object? totals = null,Object? remindersOn = null,Object? seller = null,Object? payments = null,Object? pdfUrl = freezed,Object? lines = freezed,Object? ledgerRows = freezed,Object? irn = freezed,Object? ackNo = freezed,Object? ackDate = freezed,Object? qrCode = freezed,Object? eWayBillNo = freezed,Object? dispatchDocNo = freezed,Object? baleNo = freezed,Object? deliveryNote = freezed,Object? deliveryNoteDate = freezed,Object? orderDate = freezed,Object? agentName = freezed,Object? paymentTerms = freezed,}) {
  return _then(_MyInvoiceDetail(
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
as Reminder?,gstNo: freezed == gstNo ? _self.gstNo : gstNo // ignore: cast_nullable_to_non_nullable
as String?,totals: null == totals ? _self.totals : totals // ignore: cast_nullable_to_non_nullable
as InvoiceTotals,remindersOn: null == remindersOn ? _self.remindersOn : remindersOn // ignore: cast_nullable_to_non_nullable
as bool,seller: null == seller ? _self.seller : seller // ignore: cast_nullable_to_non_nullable
as Seller,payments: null == payments ? _self._payments : payments // ignore: cast_nullable_to_non_nullable
as List<Payment>,pdfUrl: freezed == pdfUrl ? _self.pdfUrl : pdfUrl // ignore: cast_nullable_to_non_nullable
as String?,lines: freezed == lines ? _self._lines : lines // ignore: cast_nullable_to_non_nullable
as List<InvoiceLine>?,ledgerRows: freezed == ledgerRows ? _self._ledgerRows : ledgerRows // ignore: cast_nullable_to_non_nullable
as List<TallyLedgerRowOutput>?,irn: freezed == irn ? _self.irn : irn // ignore: cast_nullable_to_non_nullable
as String?,ackNo: freezed == ackNo ? _self.ackNo : ackNo // ignore: cast_nullable_to_non_nullable
as String?,ackDate: freezed == ackDate ? _self.ackDate : ackDate // ignore: cast_nullable_to_non_nullable
as String?,qrCode: freezed == qrCode ? _self.qrCode : qrCode // ignore: cast_nullable_to_non_nullable
as String?,eWayBillNo: freezed == eWayBillNo ? _self.eWayBillNo : eWayBillNo // ignore: cast_nullable_to_non_nullable
as String?,dispatchDocNo: freezed == dispatchDocNo ? _self.dispatchDocNo : dispatchDocNo // ignore: cast_nullable_to_non_nullable
as String?,baleNo: freezed == baleNo ? _self.baleNo : baleNo // ignore: cast_nullable_to_non_nullable
as String?,deliveryNote: freezed == deliveryNote ? _self.deliveryNote : deliveryNote // ignore: cast_nullable_to_non_nullable
as String?,deliveryNoteDate: freezed == deliveryNoteDate ? _self.deliveryNoteDate : deliveryNoteDate // ignore: cast_nullable_to_non_nullable
as String?,orderDate: freezed == orderDate ? _self.orderDate : orderDate // ignore: cast_nullable_to_non_nullable
as DateTime?,agentName: freezed == agentName ? _self.agentName : agentName // ignore: cast_nullable_to_non_nullable
as String?,paymentTerms: freezed == paymentTerms ? _self.paymentTerms : paymentTerms // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}

/// Create a copy of MyInvoiceDetail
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
}/// Create a copy of MyInvoiceDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$InvoiceTotalsCopyWith<$Res> get totals {
  
  return $InvoiceTotalsCopyWith<$Res>(_self.totals, (value) {
    return _then(_self.copyWith(totals: value));
  });
}/// Create a copy of MyInvoiceDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$SellerCopyWith<$Res> get seller {
  
  return $SellerCopyWith<$Res>(_self.seller, (value) {
    return _then(_self.copyWith(seller: value));
  });
}
}

// dart format on

// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'proforma_detail.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$ProformaDetail {

 String? get orderId; String get orderRef; DateTime? get orderDate; OrderStatus? get orderStatus; String? get slipId; String get slipRef; DateTime get date; String? get deliveryNote; String? get deliveryNoteDate; String? get baleNo; String? get eWayBillNo; PayMode get payMode; PayStatus get payStatus; String? get tallyInvoiceId; String? get tallyInvoiceNumber; Seller get seller; Customer2 get customer; Head get head; List<InvoiceLine> get lines; num get orderedMetres; num get packedMetres; InvoiceFigures get figures; Advance? get advance; num get paid; num get balanceDue; List<Payment> get payments; String get narration; String? get id; ProformaDetailSource? get source; String? get tallyNumber; String? get dispatchDocNo; String? get paymentTerms;
/// Create a copy of ProformaDetail
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$ProformaDetailCopyWith<ProformaDetail> get copyWith => _$ProformaDetailCopyWithImpl<ProformaDetail>(this as ProformaDetail, _$identity);

  /// Serializes this ProformaDetail to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as ProformaDetail;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is ProformaDetail&&(identical(other.orderId, _this.orderId) || other.orderId == _this.orderId)&&(identical(other.orderRef, _this.orderRef) || other.orderRef == _this.orderRef)&&(identical(other.orderDate, _this.orderDate) || other.orderDate == _this.orderDate)&&(identical(other.orderStatus, _this.orderStatus) || other.orderStatus == _this.orderStatus)&&(identical(other.slipId, _this.slipId) || other.slipId == _this.slipId)&&(identical(other.slipRef, _this.slipRef) || other.slipRef == _this.slipRef)&&(identical(other.date, _this.date) || other.date == _this.date)&&(identical(other.deliveryNote, _this.deliveryNote) || other.deliveryNote == _this.deliveryNote)&&(identical(other.deliveryNoteDate, _this.deliveryNoteDate) || other.deliveryNoteDate == _this.deliveryNoteDate)&&(identical(other.baleNo, _this.baleNo) || other.baleNo == _this.baleNo)&&(identical(other.eWayBillNo, _this.eWayBillNo) || other.eWayBillNo == _this.eWayBillNo)&&(identical(other.payMode, _this.payMode) || other.payMode == _this.payMode)&&(identical(other.payStatus, _this.payStatus) || other.payStatus == _this.payStatus)&&(identical(other.tallyInvoiceId, _this.tallyInvoiceId) || other.tallyInvoiceId == _this.tallyInvoiceId)&&(identical(other.tallyInvoiceNumber, _this.tallyInvoiceNumber) || other.tallyInvoiceNumber == _this.tallyInvoiceNumber)&&(identical(other.seller, _this.seller) || other.seller == _this.seller)&&(identical(other.customer, _this.customer) || other.customer == _this.customer)&&(identical(other.head, _this.head) || other.head == _this.head)&&const DeepCollectionEquality().equals(other.lines, _this.lines)&&(identical(other.orderedMetres, _this.orderedMetres) || other.orderedMetres == _this.orderedMetres)&&(identical(other.packedMetres, _this.packedMetres) || other.packedMetres == _this.packedMetres)&&(identical(other.figures, _this.figures) || other.figures == _this.figures)&&(identical(other.advance, _this.advance) || other.advance == _this.advance)&&(identical(other.paid, _this.paid) || other.paid == _this.paid)&&(identical(other.balanceDue, _this.balanceDue) || other.balanceDue == _this.balanceDue)&&const DeepCollectionEquality().equals(other.payments, _this.payments)&&(identical(other.narration, _this.narration) || other.narration == _this.narration)&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.source, _this.source) || other.source == _this.source)&&(identical(other.tallyNumber, _this.tallyNumber) || other.tallyNumber == _this.tallyNumber)&&(identical(other.dispatchDocNo, _this.dispatchDocNo) || other.dispatchDocNo == _this.dispatchDocNo)&&(identical(other.paymentTerms, _this.paymentTerms) || other.paymentTerms == _this.paymentTerms));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as ProformaDetail;
  return Object.hashAll([runtimeType,_this.orderId,_this.orderRef,_this.orderDate,_this.orderStatus,_this.slipId,_this.slipRef,_this.date,_this.deliveryNote,_this.deliveryNoteDate,_this.baleNo,_this.eWayBillNo,_this.payMode,_this.payStatus,_this.tallyInvoiceId,_this.tallyInvoiceNumber,_this.seller,_this.customer,_this.head,const DeepCollectionEquality().hash(_this.lines),_this.orderedMetres,_this.packedMetres,_this.figures,_this.advance,_this.paid,_this.balanceDue,const DeepCollectionEquality().hash(_this.payments),_this.narration,_this.id,_this.source,_this.tallyNumber,_this.dispatchDocNo,_this.paymentTerms]);
}

@override
String toString() {
  final _this = this as ProformaDetail;
  return 'ProformaDetail(orderId: ${_this.orderId}, orderRef: ${_this.orderRef}, orderDate: ${_this.orderDate}, orderStatus: ${_this.orderStatus}, slipId: ${_this.slipId}, slipRef: ${_this.slipRef}, date: ${_this.date}, deliveryNote: ${_this.deliveryNote}, deliveryNoteDate: ${_this.deliveryNoteDate}, baleNo: ${_this.baleNo}, eWayBillNo: ${_this.eWayBillNo}, payMode: ${_this.payMode}, payStatus: ${_this.payStatus}, tallyInvoiceId: ${_this.tallyInvoiceId}, tallyInvoiceNumber: ${_this.tallyInvoiceNumber}, seller: ${_this.seller}, customer: ${_this.customer}, head: ${_this.head}, lines: ${_this.lines}, orderedMetres: ${_this.orderedMetres}, packedMetres: ${_this.packedMetres}, figures: ${_this.figures}, advance: ${_this.advance}, paid: ${_this.paid}, balanceDue: ${_this.balanceDue}, payments: ${_this.payments}, narration: ${_this.narration}, id: ${_this.id}, source: ${_this.source}, tallyNumber: ${_this.tallyNumber}, dispatchDocNo: ${_this.dispatchDocNo}, paymentTerms: ${_this.paymentTerms})';
}


}

/// @nodoc
abstract mixin class $ProformaDetailCopyWith<$Res>  {
  factory $ProformaDetailCopyWith(ProformaDetail value, $Res Function(ProformaDetail) _then) = _$ProformaDetailCopyWithImpl;
@useResult
$Res call({
 String? orderId, String orderRef, DateTime? orderDate, OrderStatus? orderStatus, String? slipId, String slipRef, DateTime date, String? deliveryNote, String? deliveryNoteDate, String? baleNo, String? eWayBillNo, PayMode payMode, PayStatus payStatus, String? tallyInvoiceId, String? tallyInvoiceNumber, Seller seller, Customer2 customer, Head head, List<InvoiceLine> lines, num orderedMetres, num packedMetres, InvoiceFigures figures, Advance? advance, num paid, num balanceDue, List<Payment> payments, String narration, String? id, ProformaDetailSource? source, String? tallyNumber, String? dispatchDocNo, String? paymentTerms
});


$SellerCopyWith<$Res> get seller;$Customer2CopyWith<$Res> get customer;$HeadCopyWith<$Res> get head;$InvoiceFiguresCopyWith<$Res> get figures;$AdvanceCopyWith<$Res>? get advance;

}
/// @nodoc
class _$ProformaDetailCopyWithImpl<$Res>
    implements $ProformaDetailCopyWith<$Res> {
  _$ProformaDetailCopyWithImpl(this._self, this._then);

  final ProformaDetail _self;
  final $Res Function(ProformaDetail) _then;

/// Create a copy of ProformaDetail
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? orderId = freezed,Object? orderRef = null,Object? orderDate = freezed,Object? orderStatus = freezed,Object? slipId = freezed,Object? slipRef = null,Object? date = null,Object? deliveryNote = freezed,Object? deliveryNoteDate = freezed,Object? baleNo = freezed,Object? eWayBillNo = freezed,Object? payMode = null,Object? payStatus = null,Object? tallyInvoiceId = freezed,Object? tallyInvoiceNumber = freezed,Object? seller = null,Object? customer = null,Object? head = null,Object? lines = null,Object? orderedMetres = null,Object? packedMetres = null,Object? figures = null,Object? advance = freezed,Object? paid = null,Object? balanceDue = null,Object? payments = null,Object? narration = null,Object? id = freezed,Object? source = freezed,Object? tallyNumber = freezed,Object? dispatchDocNo = freezed,Object? paymentTerms = freezed,}) {
  return _then(ProformaDetail(
orderId: freezed == orderId ? _self.orderId : orderId // ignore: cast_nullable_to_non_nullable
as String?,orderRef: null == orderRef ? _self.orderRef : orderRef // ignore: cast_nullable_to_non_nullable
as String,orderDate: freezed == orderDate ? _self.orderDate : orderDate // ignore: cast_nullable_to_non_nullable
as DateTime?,orderStatus: freezed == orderStatus ? _self.orderStatus : orderStatus // ignore: cast_nullable_to_non_nullable
as OrderStatus?,slipId: freezed == slipId ? _self.slipId : slipId // ignore: cast_nullable_to_non_nullable
as String?,slipRef: null == slipRef ? _self.slipRef : slipRef // ignore: cast_nullable_to_non_nullable
as String,date: null == date ? _self.date : date // ignore: cast_nullable_to_non_nullable
as DateTime,deliveryNote: freezed == deliveryNote ? _self.deliveryNote : deliveryNote // ignore: cast_nullable_to_non_nullable
as String?,deliveryNoteDate: freezed == deliveryNoteDate ? _self.deliveryNoteDate : deliveryNoteDate // ignore: cast_nullable_to_non_nullable
as String?,baleNo: freezed == baleNo ? _self.baleNo : baleNo // ignore: cast_nullable_to_non_nullable
as String?,eWayBillNo: freezed == eWayBillNo ? _self.eWayBillNo : eWayBillNo // ignore: cast_nullable_to_non_nullable
as String?,payMode: null == payMode ? _self.payMode : payMode // ignore: cast_nullable_to_non_nullable
as PayMode,payStatus: null == payStatus ? _self.payStatus : payStatus // ignore: cast_nullable_to_non_nullable
as PayStatus,tallyInvoiceId: freezed == tallyInvoiceId ? _self.tallyInvoiceId : tallyInvoiceId // ignore: cast_nullable_to_non_nullable
as String?,tallyInvoiceNumber: freezed == tallyInvoiceNumber ? _self.tallyInvoiceNumber : tallyInvoiceNumber // ignore: cast_nullable_to_non_nullable
as String?,seller: null == seller ? _self.seller : seller // ignore: cast_nullable_to_non_nullable
as Seller,customer: null == customer ? _self.customer : customer // ignore: cast_nullable_to_non_nullable
as Customer2,head: null == head ? _self.head : head // ignore: cast_nullable_to_non_nullable
as Head,lines: null == lines ? _self.lines : lines // ignore: cast_nullable_to_non_nullable
as List<InvoiceLine>,orderedMetres: null == orderedMetres ? _self.orderedMetres : orderedMetres // ignore: cast_nullable_to_non_nullable
as num,packedMetres: null == packedMetres ? _self.packedMetres : packedMetres // ignore: cast_nullable_to_non_nullable
as num,figures: null == figures ? _self.figures : figures // ignore: cast_nullable_to_non_nullable
as InvoiceFigures,advance: freezed == advance ? _self.advance : advance // ignore: cast_nullable_to_non_nullable
as Advance?,paid: null == paid ? _self.paid : paid // ignore: cast_nullable_to_non_nullable
as num,balanceDue: null == balanceDue ? _self.balanceDue : balanceDue // ignore: cast_nullable_to_non_nullable
as num,payments: null == payments ? _self.payments : payments // ignore: cast_nullable_to_non_nullable
as List<Payment>,narration: null == narration ? _self.narration : narration // ignore: cast_nullable_to_non_nullable
as String,id: freezed == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String?,source: freezed == source ? _self.source : source // ignore: cast_nullable_to_non_nullable
as ProformaDetailSource?,tallyNumber: freezed == tallyNumber ? _self.tallyNumber : tallyNumber // ignore: cast_nullable_to_non_nullable
as String?,dispatchDocNo: freezed == dispatchDocNo ? _self.dispatchDocNo : dispatchDocNo // ignore: cast_nullable_to_non_nullable
as String?,paymentTerms: freezed == paymentTerms ? _self.paymentTerms : paymentTerms // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}
/// Create a copy of ProformaDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$SellerCopyWith<$Res> get seller {
  
  return $SellerCopyWith<$Res>(_self.seller, (value) {
    return _then(_self.copyWith(seller: value));
  });
}/// Create a copy of ProformaDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$Customer2CopyWith<$Res> get customer {
  
  return $Customer2CopyWith<$Res>(_self.customer, (value) {
    return _then(_self.copyWith(customer: value));
  });
}/// Create a copy of ProformaDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$HeadCopyWith<$Res> get head {
  
  return $HeadCopyWith<$Res>(_self.head, (value) {
    return _then(_self.copyWith(head: value));
  });
}/// Create a copy of ProformaDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$InvoiceFiguresCopyWith<$Res> get figures {
  
  return $InvoiceFiguresCopyWith<$Res>(_self.figures, (value) {
    return _then(_self.copyWith(figures: value));
  });
}/// Create a copy of ProformaDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$AdvanceCopyWith<$Res>? get advance {
    if (_self.advance == null) {
    return null;
  }

  return $AdvanceCopyWith<$Res>(_self.advance!, (value) {
    return _then(_self.copyWith(advance: value));
  });
}
}


/// Adds pattern-matching-related methods to [ProformaDetail].
extension ProformaDetailPatterns on ProformaDetail {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _ProformaDetail value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _ProformaDetail() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _ProformaDetail value)  $default,){
final _that = this;
switch (_that) {
case _ProformaDetail():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _ProformaDetail value)?  $default,){
final _that = this;
switch (_that) {
case _ProformaDetail() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String? orderId,  String orderRef,  DateTime? orderDate,  OrderStatus? orderStatus,  String? slipId,  String slipRef,  DateTime date,  String? deliveryNote,  String? deliveryNoteDate,  String? baleNo,  String? eWayBillNo,  PayMode payMode,  PayStatus payStatus,  String? tallyInvoiceId,  String? tallyInvoiceNumber,  Seller seller,  Customer2 customer,  Head head,  List<InvoiceLine> lines,  num orderedMetres,  num packedMetres,  InvoiceFigures figures,  Advance? advance,  num paid,  num balanceDue,  List<Payment> payments,  String narration,  String? id,  ProformaDetailSource? source,  String? tallyNumber,  String? dispatchDocNo,  String? paymentTerms)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _ProformaDetail() when $default != null:
return $default(_that.orderId,_that.orderRef,_that.orderDate,_that.orderStatus,_that.slipId,_that.slipRef,_that.date,_that.deliveryNote,_that.deliveryNoteDate,_that.baleNo,_that.eWayBillNo,_that.payMode,_that.payStatus,_that.tallyInvoiceId,_that.tallyInvoiceNumber,_that.seller,_that.customer,_that.head,_that.lines,_that.orderedMetres,_that.packedMetres,_that.figures,_that.advance,_that.paid,_that.balanceDue,_that.payments,_that.narration,_that.id,_that.source,_that.tallyNumber,_that.dispatchDocNo,_that.paymentTerms);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String? orderId,  String orderRef,  DateTime? orderDate,  OrderStatus? orderStatus,  String? slipId,  String slipRef,  DateTime date,  String? deliveryNote,  String? deliveryNoteDate,  String? baleNo,  String? eWayBillNo,  PayMode payMode,  PayStatus payStatus,  String? tallyInvoiceId,  String? tallyInvoiceNumber,  Seller seller,  Customer2 customer,  Head head,  List<InvoiceLine> lines,  num orderedMetres,  num packedMetres,  InvoiceFigures figures,  Advance? advance,  num paid,  num balanceDue,  List<Payment> payments,  String narration,  String? id,  ProformaDetailSource? source,  String? tallyNumber,  String? dispatchDocNo,  String? paymentTerms)  $default,) {final _that = this;
switch (_that) {
case _ProformaDetail():
return $default(_that.orderId,_that.orderRef,_that.orderDate,_that.orderStatus,_that.slipId,_that.slipRef,_that.date,_that.deliveryNote,_that.deliveryNoteDate,_that.baleNo,_that.eWayBillNo,_that.payMode,_that.payStatus,_that.tallyInvoiceId,_that.tallyInvoiceNumber,_that.seller,_that.customer,_that.head,_that.lines,_that.orderedMetres,_that.packedMetres,_that.figures,_that.advance,_that.paid,_that.balanceDue,_that.payments,_that.narration,_that.id,_that.source,_that.tallyNumber,_that.dispatchDocNo,_that.paymentTerms);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String? orderId,  String orderRef,  DateTime? orderDate,  OrderStatus? orderStatus,  String? slipId,  String slipRef,  DateTime date,  String? deliveryNote,  String? deliveryNoteDate,  String? baleNo,  String? eWayBillNo,  PayMode payMode,  PayStatus payStatus,  String? tallyInvoiceId,  String? tallyInvoiceNumber,  Seller seller,  Customer2 customer,  Head head,  List<InvoiceLine> lines,  num orderedMetres,  num packedMetres,  InvoiceFigures figures,  Advance? advance,  num paid,  num balanceDue,  List<Payment> payments,  String narration,  String? id,  ProformaDetailSource? source,  String? tallyNumber,  String? dispatchDocNo,  String? paymentTerms)?  $default,) {final _that = this;
switch (_that) {
case _ProformaDetail() when $default != null:
return $default(_that.orderId,_that.orderRef,_that.orderDate,_that.orderStatus,_that.slipId,_that.slipRef,_that.date,_that.deliveryNote,_that.deliveryNoteDate,_that.baleNo,_that.eWayBillNo,_that.payMode,_that.payStatus,_that.tallyInvoiceId,_that.tallyInvoiceNumber,_that.seller,_that.customer,_that.head,_that.lines,_that.orderedMetres,_that.packedMetres,_that.figures,_that.advance,_that.paid,_that.balanceDue,_that.payments,_that.narration,_that.id,_that.source,_that.tallyNumber,_that.dispatchDocNo,_that.paymentTerms);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _ProformaDetail implements ProformaDetail {
  const _ProformaDetail({required this.orderId, required this.orderRef, required this.orderDate, required this.orderStatus, required this.slipId, required this.slipRef, required this.date, required this.deliveryNote, required this.deliveryNoteDate, required this.baleNo, required this.eWayBillNo, required this.payMode, required this.payStatus, required this.tallyInvoiceId, required this.tallyInvoiceNumber, required this.seller, required this.customer, required this.head, required  List<InvoiceLine> lines, required this.orderedMetres, required this.packedMetres, required this.figures, required this.advance, required this.paid, required this.balanceDue, required  List<Payment> payments, required this.narration, this.id, this.source, this.tallyNumber, this.dispatchDocNo, this.paymentTerms}): _lines = lines,_payments = payments;
  factory _ProformaDetail.fromJson(Map<String, dynamic> json) => _$ProformaDetailFromJson(json);

@override final  String? orderId;
@override final  String orderRef;
@override final  DateTime? orderDate;
@override final  OrderStatus? orderStatus;
@override final  String? slipId;
@override final  String slipRef;
@override final  DateTime date;
@override final  String? deliveryNote;
@override final  String? deliveryNoteDate;
@override final  String? baleNo;
@override final  String? eWayBillNo;
@override final  PayMode payMode;
@override final  PayStatus payStatus;
@override final  String? tallyInvoiceId;
@override final  String? tallyInvoiceNumber;
@override final  Seller seller;
@override final  Customer2 customer;
@override final  Head head;
 final  List<InvoiceLine> _lines;
@override List<InvoiceLine> get lines {
  if (_lines is EqualUnmodifiableListView) return _lines;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_lines);
}

@override final  num orderedMetres;
@override final  num packedMetres;
@override final  InvoiceFigures figures;
@override final  Advance? advance;
@override final  num paid;
@override final  num balanceDue;
 final  List<Payment> _payments;
@override List<Payment> get payments {
  if (_payments is EqualUnmodifiableListView) return _payments;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_payments);
}

@override final  String narration;
@override final  String? id;
@override final  ProformaDetailSource? source;
@override final  String? tallyNumber;
@override final  String? dispatchDocNo;
@override final  String? paymentTerms;

/// Create a copy of ProformaDetail
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$ProformaDetailCopyWith<_ProformaDetail> get copyWith => __$ProformaDetailCopyWithImpl<_ProformaDetail>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$ProformaDetailToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _ProformaDetail&&(identical(other.orderId, orderId) || other.orderId == orderId)&&(identical(other.orderRef, orderRef) || other.orderRef == orderRef)&&(identical(other.orderDate, orderDate) || other.orderDate == orderDate)&&(identical(other.orderStatus, orderStatus) || other.orderStatus == orderStatus)&&(identical(other.slipId, slipId) || other.slipId == slipId)&&(identical(other.slipRef, slipRef) || other.slipRef == slipRef)&&(identical(other.date, date) || other.date == date)&&(identical(other.deliveryNote, deliveryNote) || other.deliveryNote == deliveryNote)&&(identical(other.deliveryNoteDate, deliveryNoteDate) || other.deliveryNoteDate == deliveryNoteDate)&&(identical(other.baleNo, baleNo) || other.baleNo == baleNo)&&(identical(other.eWayBillNo, eWayBillNo) || other.eWayBillNo == eWayBillNo)&&(identical(other.payMode, payMode) || other.payMode == payMode)&&(identical(other.payStatus, payStatus) || other.payStatus == payStatus)&&(identical(other.tallyInvoiceId, tallyInvoiceId) || other.tallyInvoiceId == tallyInvoiceId)&&(identical(other.tallyInvoiceNumber, tallyInvoiceNumber) || other.tallyInvoiceNumber == tallyInvoiceNumber)&&(identical(other.seller, seller) || other.seller == seller)&&(identical(other.customer, customer) || other.customer == customer)&&(identical(other.head, head) || other.head == head)&&const DeepCollectionEquality().equals(other.lines, _lines)&&(identical(other.orderedMetres, orderedMetres) || other.orderedMetres == orderedMetres)&&(identical(other.packedMetres, packedMetres) || other.packedMetres == packedMetres)&&(identical(other.figures, figures) || other.figures == figures)&&(identical(other.advance, advance) || other.advance == advance)&&(identical(other.paid, paid) || other.paid == paid)&&(identical(other.balanceDue, balanceDue) || other.balanceDue == balanceDue)&&const DeepCollectionEquality().equals(other.payments, _payments)&&(identical(other.narration, narration) || other.narration == narration)&&(identical(other.id, id) || other.id == id)&&(identical(other.source, source) || other.source == source)&&(identical(other.tallyNumber, tallyNumber) || other.tallyNumber == tallyNumber)&&(identical(other.dispatchDocNo, dispatchDocNo) || other.dispatchDocNo == dispatchDocNo)&&(identical(other.paymentTerms, paymentTerms) || other.paymentTerms == paymentTerms));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hashAll([runtimeType,orderId,orderRef,orderDate,orderStatus,slipId,slipRef,date,deliveryNote,deliveryNoteDate,baleNo,eWayBillNo,payMode,payStatus,tallyInvoiceId,tallyInvoiceNumber,seller,customer,head,const DeepCollectionEquality().hash(_lines),orderedMetres,packedMetres,figures,advance,paid,balanceDue,const DeepCollectionEquality().hash(_payments),narration,id,source,tallyNumber,dispatchDocNo,paymentTerms]);
}

@override
String toString() {
    return 'ProformaDetail(orderId: $orderId, orderRef: $orderRef, orderDate: $orderDate, orderStatus: $orderStatus, slipId: $slipId, slipRef: $slipRef, date: $date, deliveryNote: $deliveryNote, deliveryNoteDate: $deliveryNoteDate, baleNo: $baleNo, eWayBillNo: $eWayBillNo, payMode: $payMode, payStatus: $payStatus, tallyInvoiceId: $tallyInvoiceId, tallyInvoiceNumber: $tallyInvoiceNumber, seller: $seller, customer: $customer, head: $head, lines: $lines, orderedMetres: $orderedMetres, packedMetres: $packedMetres, figures: $figures, advance: $advance, paid: $paid, balanceDue: $balanceDue, payments: $payments, narration: $narration, id: $id, source: $source, tallyNumber: $tallyNumber, dispatchDocNo: $dispatchDocNo, paymentTerms: $paymentTerms)';
}


}

/// @nodoc
abstract mixin class _$ProformaDetailCopyWith<$Res> implements $ProformaDetailCopyWith<$Res> {
  factory _$ProformaDetailCopyWith(_ProformaDetail value, $Res Function(_ProformaDetail) _then) = __$ProformaDetailCopyWithImpl;
@override @useResult
$Res call({
 String? orderId, String orderRef, DateTime? orderDate, OrderStatus? orderStatus, String? slipId, String slipRef, DateTime date, String? deliveryNote, String? deliveryNoteDate, String? baleNo, String? eWayBillNo, PayMode payMode, PayStatus payStatus, String? tallyInvoiceId, String? tallyInvoiceNumber, Seller seller, Customer2 customer, Head head, List<InvoiceLine> lines, num orderedMetres, num packedMetres, InvoiceFigures figures, Advance? advance, num paid, num balanceDue, List<Payment> payments, String narration, String? id, ProformaDetailSource? source, String? tallyNumber, String? dispatchDocNo, String? paymentTerms
});


@override $SellerCopyWith<$Res> get seller;@override $Customer2CopyWith<$Res> get customer;@override $HeadCopyWith<$Res> get head;@override $InvoiceFiguresCopyWith<$Res> get figures;@override $AdvanceCopyWith<$Res>? get advance;

}
/// @nodoc
class __$ProformaDetailCopyWithImpl<$Res>
    implements _$ProformaDetailCopyWith<$Res> {
  __$ProformaDetailCopyWithImpl(this._self, this._then);

  final _ProformaDetail _self;
  final $Res Function(_ProformaDetail) _then;

/// Create a copy of ProformaDetail
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? orderId = freezed,Object? orderRef = null,Object? orderDate = freezed,Object? orderStatus = freezed,Object? slipId = freezed,Object? slipRef = null,Object? date = null,Object? deliveryNote = freezed,Object? deliveryNoteDate = freezed,Object? baleNo = freezed,Object? eWayBillNo = freezed,Object? payMode = null,Object? payStatus = null,Object? tallyInvoiceId = freezed,Object? tallyInvoiceNumber = freezed,Object? seller = null,Object? customer = null,Object? head = null,Object? lines = null,Object? orderedMetres = null,Object? packedMetres = null,Object? figures = null,Object? advance = freezed,Object? paid = null,Object? balanceDue = null,Object? payments = null,Object? narration = null,Object? id = freezed,Object? source = freezed,Object? tallyNumber = freezed,Object? dispatchDocNo = freezed,Object? paymentTerms = freezed,}) {
  return _then(_ProformaDetail(
orderId: freezed == orderId ? _self.orderId : orderId // ignore: cast_nullable_to_non_nullable
as String?,orderRef: null == orderRef ? _self.orderRef : orderRef // ignore: cast_nullable_to_non_nullable
as String,orderDate: freezed == orderDate ? _self.orderDate : orderDate // ignore: cast_nullable_to_non_nullable
as DateTime?,orderStatus: freezed == orderStatus ? _self.orderStatus : orderStatus // ignore: cast_nullable_to_non_nullable
as OrderStatus?,slipId: freezed == slipId ? _self.slipId : slipId // ignore: cast_nullable_to_non_nullable
as String?,slipRef: null == slipRef ? _self.slipRef : slipRef // ignore: cast_nullable_to_non_nullable
as String,date: null == date ? _self.date : date // ignore: cast_nullable_to_non_nullable
as DateTime,deliveryNote: freezed == deliveryNote ? _self.deliveryNote : deliveryNote // ignore: cast_nullable_to_non_nullable
as String?,deliveryNoteDate: freezed == deliveryNoteDate ? _self.deliveryNoteDate : deliveryNoteDate // ignore: cast_nullable_to_non_nullable
as String?,baleNo: freezed == baleNo ? _self.baleNo : baleNo // ignore: cast_nullable_to_non_nullable
as String?,eWayBillNo: freezed == eWayBillNo ? _self.eWayBillNo : eWayBillNo // ignore: cast_nullable_to_non_nullable
as String?,payMode: null == payMode ? _self.payMode : payMode // ignore: cast_nullable_to_non_nullable
as PayMode,payStatus: null == payStatus ? _self.payStatus : payStatus // ignore: cast_nullable_to_non_nullable
as PayStatus,tallyInvoiceId: freezed == tallyInvoiceId ? _self.tallyInvoiceId : tallyInvoiceId // ignore: cast_nullable_to_non_nullable
as String?,tallyInvoiceNumber: freezed == tallyInvoiceNumber ? _self.tallyInvoiceNumber : tallyInvoiceNumber // ignore: cast_nullable_to_non_nullable
as String?,seller: null == seller ? _self.seller : seller // ignore: cast_nullable_to_non_nullable
as Seller,customer: null == customer ? _self.customer : customer // ignore: cast_nullable_to_non_nullable
as Customer2,head: null == head ? _self.head : head // ignore: cast_nullable_to_non_nullable
as Head,lines: null == lines ? _self._lines : lines // ignore: cast_nullable_to_non_nullable
as List<InvoiceLine>,orderedMetres: null == orderedMetres ? _self.orderedMetres : orderedMetres // ignore: cast_nullable_to_non_nullable
as num,packedMetres: null == packedMetres ? _self.packedMetres : packedMetres // ignore: cast_nullable_to_non_nullable
as num,figures: null == figures ? _self.figures : figures // ignore: cast_nullable_to_non_nullable
as InvoiceFigures,advance: freezed == advance ? _self.advance : advance // ignore: cast_nullable_to_non_nullable
as Advance?,paid: null == paid ? _self.paid : paid // ignore: cast_nullable_to_non_nullable
as num,balanceDue: null == balanceDue ? _self.balanceDue : balanceDue // ignore: cast_nullable_to_non_nullable
as num,payments: null == payments ? _self._payments : payments // ignore: cast_nullable_to_non_nullable
as List<Payment>,narration: null == narration ? _self.narration : narration // ignore: cast_nullable_to_non_nullable
as String,id: freezed == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String?,source: freezed == source ? _self.source : source // ignore: cast_nullable_to_non_nullable
as ProformaDetailSource?,tallyNumber: freezed == tallyNumber ? _self.tallyNumber : tallyNumber // ignore: cast_nullable_to_non_nullable
as String?,dispatchDocNo: freezed == dispatchDocNo ? _self.dispatchDocNo : dispatchDocNo // ignore: cast_nullable_to_non_nullable
as String?,paymentTerms: freezed == paymentTerms ? _self.paymentTerms : paymentTerms // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}

/// Create a copy of ProformaDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$SellerCopyWith<$Res> get seller {
  
  return $SellerCopyWith<$Res>(_self.seller, (value) {
    return _then(_self.copyWith(seller: value));
  });
}/// Create a copy of ProformaDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$Customer2CopyWith<$Res> get customer {
  
  return $Customer2CopyWith<$Res>(_self.customer, (value) {
    return _then(_self.copyWith(customer: value));
  });
}/// Create a copy of ProformaDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$HeadCopyWith<$Res> get head {
  
  return $HeadCopyWith<$Res>(_self.head, (value) {
    return _then(_self.copyWith(head: value));
  });
}/// Create a copy of ProformaDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$InvoiceFiguresCopyWith<$Res> get figures {
  
  return $InvoiceFiguresCopyWith<$Res>(_self.figures, (value) {
    return _then(_self.copyWith(figures: value));
  });
}/// Create a copy of ProformaDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$AdvanceCopyWith<$Res>? get advance {
    if (_self.advance == null) {
    return null;
  }

  return $AdvanceCopyWith<$Res>(_self.advance!, (value) {
    return _then(_self.copyWith(advance: value));
  });
}
}

// dart format on

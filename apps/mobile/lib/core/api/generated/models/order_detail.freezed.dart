// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'order_detail.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$OrderDetail {

 String get holdReason; Totals get totals; String get ref; String get requestNo; int get version; OrderStatus get status; DateTime get placedAt; DateTime? get orderedAt; String get placedBy; bool get partial; PayMode get payMode; OrderProforma? get proforma; String get rejectReason; String get id; String get lr; num? get cutLength; DeliveryMode get deliveryMode; DateTime? get deliveryDate; DateTime? get expectedDelivery; String get transport; String get deliveryPlace; String get remarks; bool get withdrawn; OrderTally? get tally; List<OrderLine> get lines; List<TimelineStep> get timeline; List<OrderDocument> get documents; OrderAgent? get agent; String? get proformaSlipId; num get proformaDue; OrderAdvance? get advance; String get bookedGstNo; String get bookedMobile; List<String> get approvalIssues; OrderParty get customer; List<OrderSlip> get slips; List<String>? get tags; List<String>? get voucherNo; bool? get fullyPacked;
/// Create a copy of OrderDetail
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$OrderDetailCopyWith<OrderDetail> get copyWith => _$OrderDetailCopyWithImpl<OrderDetail>(this as OrderDetail, _$identity);

  /// Serializes this OrderDetail to a JSON map.
  Map<String, dynamic> toJson();


@override
bool operator ==(Object other) {
  final _this = this as OrderDetail;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is OrderDetail&&(identical(other.holdReason, _this.holdReason) || other.holdReason == _this.holdReason)&&(identical(other.totals, _this.totals) || other.totals == _this.totals)&&(identical(other.ref, _this.ref) || other.ref == _this.ref)&&(identical(other.requestNo, _this.requestNo) || other.requestNo == _this.requestNo)&&(identical(other.version, _this.version) || other.version == _this.version)&&(identical(other.status, _this.status) || other.status == _this.status)&&(identical(other.placedAt, _this.placedAt) || other.placedAt == _this.placedAt)&&(identical(other.orderedAt, _this.orderedAt) || other.orderedAt == _this.orderedAt)&&(identical(other.placedBy, _this.placedBy) || other.placedBy == _this.placedBy)&&(identical(other.partial, _this.partial) || other.partial == _this.partial)&&(identical(other.payMode, _this.payMode) || other.payMode == _this.payMode)&&(identical(other.proforma, _this.proforma) || other.proforma == _this.proforma)&&(identical(other.rejectReason, _this.rejectReason) || other.rejectReason == _this.rejectReason)&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.lr, _this.lr) || other.lr == _this.lr)&&(identical(other.cutLength, _this.cutLength) || other.cutLength == _this.cutLength)&&(identical(other.deliveryMode, _this.deliveryMode) || other.deliveryMode == _this.deliveryMode)&&(identical(other.deliveryDate, _this.deliveryDate) || other.deliveryDate == _this.deliveryDate)&&(identical(other.expectedDelivery, _this.expectedDelivery) || other.expectedDelivery == _this.expectedDelivery)&&(identical(other.transport, _this.transport) || other.transport == _this.transport)&&(identical(other.deliveryPlace, _this.deliveryPlace) || other.deliveryPlace == _this.deliveryPlace)&&(identical(other.remarks, _this.remarks) || other.remarks == _this.remarks)&&(identical(other.withdrawn, _this.withdrawn) || other.withdrawn == _this.withdrawn)&&(identical(other.tally, _this.tally) || other.tally == _this.tally)&&const DeepCollectionEquality().equals(other.lines, _this.lines)&&const DeepCollectionEquality().equals(other.timeline, _this.timeline)&&const DeepCollectionEquality().equals(other.documents, _this.documents)&&(identical(other.agent, _this.agent) || other.agent == _this.agent)&&(identical(other.proformaSlipId, _this.proformaSlipId) || other.proformaSlipId == _this.proformaSlipId)&&(identical(other.proformaDue, _this.proformaDue) || other.proformaDue == _this.proformaDue)&&(identical(other.advance, _this.advance) || other.advance == _this.advance)&&(identical(other.bookedGstNo, _this.bookedGstNo) || other.bookedGstNo == _this.bookedGstNo)&&(identical(other.bookedMobile, _this.bookedMobile) || other.bookedMobile == _this.bookedMobile)&&const DeepCollectionEquality().equals(other.approvalIssues, _this.approvalIssues)&&(identical(other.customer, _this.customer) || other.customer == _this.customer)&&const DeepCollectionEquality().equals(other.slips, _this.slips)&&const DeepCollectionEquality().equals(other.tags, _this.tags)&&const DeepCollectionEquality().equals(other.voucherNo, _this.voucherNo)&&(identical(other.fullyPacked, _this.fullyPacked) || other.fullyPacked == _this.fullyPacked));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as OrderDetail;
  return Object.hashAll([runtimeType,_this.holdReason,_this.totals,_this.ref,_this.requestNo,_this.version,_this.status,_this.placedAt,_this.orderedAt,_this.placedBy,_this.partial,_this.payMode,_this.proforma,_this.rejectReason,_this.id,_this.lr,_this.cutLength,_this.deliveryMode,_this.deliveryDate,_this.expectedDelivery,_this.transport,_this.deliveryPlace,_this.remarks,_this.withdrawn,_this.tally,const DeepCollectionEquality().hash(_this.lines),const DeepCollectionEquality().hash(_this.timeline),const DeepCollectionEquality().hash(_this.documents),_this.agent,_this.proformaSlipId,_this.proformaDue,_this.advance,_this.bookedGstNo,_this.bookedMobile,const DeepCollectionEquality().hash(_this.approvalIssues),_this.customer,const DeepCollectionEquality().hash(_this.slips),const DeepCollectionEquality().hash(_this.tags),const DeepCollectionEquality().hash(_this.voucherNo),_this.fullyPacked]);
}

@override
String toString() {
  final _this = this as OrderDetail;
  return 'OrderDetail(holdReason: ${_this.holdReason}, totals: ${_this.totals}, ref: ${_this.ref}, requestNo: ${_this.requestNo}, version: ${_this.version}, status: ${_this.status}, placedAt: ${_this.placedAt}, orderedAt: ${_this.orderedAt}, placedBy: ${_this.placedBy}, partial: ${_this.partial}, payMode: ${_this.payMode}, proforma: ${_this.proforma}, rejectReason: ${_this.rejectReason}, id: ${_this.id}, lr: ${_this.lr}, cutLength: ${_this.cutLength}, deliveryMode: ${_this.deliveryMode}, deliveryDate: ${_this.deliveryDate}, expectedDelivery: ${_this.expectedDelivery}, transport: ${_this.transport}, deliveryPlace: ${_this.deliveryPlace}, remarks: ${_this.remarks}, withdrawn: ${_this.withdrawn}, tally: ${_this.tally}, lines: ${_this.lines}, timeline: ${_this.timeline}, documents: ${_this.documents}, agent: ${_this.agent}, proformaSlipId: ${_this.proformaSlipId}, proformaDue: ${_this.proformaDue}, advance: ${_this.advance}, bookedGstNo: ${_this.bookedGstNo}, bookedMobile: ${_this.bookedMobile}, approvalIssues: ${_this.approvalIssues}, customer: ${_this.customer}, slips: ${_this.slips}, tags: ${_this.tags}, voucherNo: ${_this.voucherNo}, fullyPacked: ${_this.fullyPacked})';
}


}

/// @nodoc
abstract mixin class $OrderDetailCopyWith<$Res>  {
  factory $OrderDetailCopyWith(OrderDetail value, $Res Function(OrderDetail) _then) = _$OrderDetailCopyWithImpl;
@useResult
$Res call({
 String holdReason, Totals totals, String ref, String requestNo, int version, OrderStatus status, DateTime placedAt, DateTime? orderedAt, String placedBy, bool partial, PayMode payMode, OrderProforma? proforma, String rejectReason, String id, String lr, num? cutLength, DeliveryMode deliveryMode, DateTime? deliveryDate, DateTime? expectedDelivery, String transport, String deliveryPlace, String remarks, bool withdrawn, OrderTally? tally, List<OrderLine> lines, List<TimelineStep> timeline, List<OrderDocument> documents, OrderAgent? agent, String? proformaSlipId, num proformaDue, OrderAdvance? advance, String bookedGstNo, String bookedMobile, List<String> approvalIssues, OrderParty customer, List<OrderSlip> slips, List<String>? tags, List<String>? voucherNo, bool? fullyPacked
});


$TotalsCopyWith<$Res> get totals;$OrderProformaCopyWith<$Res>? get proforma;$OrderTallyCopyWith<$Res>? get tally;$OrderAgentCopyWith<$Res>? get agent;$OrderAdvanceCopyWith<$Res>? get advance;$OrderPartyCopyWith<$Res> get customer;

}
/// @nodoc
class _$OrderDetailCopyWithImpl<$Res>
    implements $OrderDetailCopyWith<$Res> {
  _$OrderDetailCopyWithImpl(this._self, this._then);

  final OrderDetail _self;
  final $Res Function(OrderDetail) _then;

/// Create a copy of OrderDetail
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? holdReason = null,Object? totals = null,Object? ref = null,Object? requestNo = null,Object? version = null,Object? status = null,Object? placedAt = null,Object? orderedAt = freezed,Object? placedBy = null,Object? partial = null,Object? payMode = null,Object? proforma = freezed,Object? rejectReason = null,Object? id = null,Object? lr = null,Object? cutLength = freezed,Object? deliveryMode = null,Object? deliveryDate = freezed,Object? expectedDelivery = freezed,Object? transport = null,Object? deliveryPlace = null,Object? remarks = null,Object? withdrawn = null,Object? tally = freezed,Object? lines = null,Object? timeline = null,Object? documents = null,Object? agent = freezed,Object? proformaSlipId = freezed,Object? proformaDue = null,Object? advance = freezed,Object? bookedGstNo = null,Object? bookedMobile = null,Object? approvalIssues = null,Object? customer = null,Object? slips = null,Object? tags = freezed,Object? voucherNo = freezed,Object? fullyPacked = freezed,}) {
  return _then(OrderDetail(
holdReason: null == holdReason ? _self.holdReason : holdReason // ignore: cast_nullable_to_non_nullable
as String,totals: null == totals ? _self.totals : totals // ignore: cast_nullable_to_non_nullable
as Totals,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,requestNo: null == requestNo ? _self.requestNo : requestNo // ignore: cast_nullable_to_non_nullable
as String,version: null == version ? _self.version : version // ignore: cast_nullable_to_non_nullable
as int,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as OrderStatus,placedAt: null == placedAt ? _self.placedAt : placedAt // ignore: cast_nullable_to_non_nullable
as DateTime,orderedAt: freezed == orderedAt ? _self.orderedAt : orderedAt // ignore: cast_nullable_to_non_nullable
as DateTime?,placedBy: null == placedBy ? _self.placedBy : placedBy // ignore: cast_nullable_to_non_nullable
as String,partial: null == partial ? _self.partial : partial // ignore: cast_nullable_to_non_nullable
as bool,payMode: null == payMode ? _self.payMode : payMode // ignore: cast_nullable_to_non_nullable
as PayMode,proforma: freezed == proforma ? _self.proforma : proforma // ignore: cast_nullable_to_non_nullable
as OrderProforma?,rejectReason: null == rejectReason ? _self.rejectReason : rejectReason // ignore: cast_nullable_to_non_nullable
as String,id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,lr: null == lr ? _self.lr : lr // ignore: cast_nullable_to_non_nullable
as String,cutLength: freezed == cutLength ? _self.cutLength : cutLength // ignore: cast_nullable_to_non_nullable
as num?,deliveryMode: null == deliveryMode ? _self.deliveryMode : deliveryMode // ignore: cast_nullable_to_non_nullable
as DeliveryMode,deliveryDate: freezed == deliveryDate ? _self.deliveryDate : deliveryDate // ignore: cast_nullable_to_non_nullable
as DateTime?,expectedDelivery: freezed == expectedDelivery ? _self.expectedDelivery : expectedDelivery // ignore: cast_nullable_to_non_nullable
as DateTime?,transport: null == transport ? _self.transport : transport // ignore: cast_nullable_to_non_nullable
as String,deliveryPlace: null == deliveryPlace ? _self.deliveryPlace : deliveryPlace // ignore: cast_nullable_to_non_nullable
as String,remarks: null == remarks ? _self.remarks : remarks // ignore: cast_nullable_to_non_nullable
as String,withdrawn: null == withdrawn ? _self.withdrawn : withdrawn // ignore: cast_nullable_to_non_nullable
as bool,tally: freezed == tally ? _self.tally : tally // ignore: cast_nullable_to_non_nullable
as OrderTally?,lines: null == lines ? _self.lines : lines // ignore: cast_nullable_to_non_nullable
as List<OrderLine>,timeline: null == timeline ? _self.timeline : timeline // ignore: cast_nullable_to_non_nullable
as List<TimelineStep>,documents: null == documents ? _self.documents : documents // ignore: cast_nullable_to_non_nullable
as List<OrderDocument>,agent: freezed == agent ? _self.agent : agent // ignore: cast_nullable_to_non_nullable
as OrderAgent?,proformaSlipId: freezed == proformaSlipId ? _self.proformaSlipId : proformaSlipId // ignore: cast_nullable_to_non_nullable
as String?,proformaDue: null == proformaDue ? _self.proformaDue : proformaDue // ignore: cast_nullable_to_non_nullable
as num,advance: freezed == advance ? _self.advance : advance // ignore: cast_nullable_to_non_nullable
as OrderAdvance?,bookedGstNo: null == bookedGstNo ? _self.bookedGstNo : bookedGstNo // ignore: cast_nullable_to_non_nullable
as String,bookedMobile: null == bookedMobile ? _self.bookedMobile : bookedMobile // ignore: cast_nullable_to_non_nullable
as String,approvalIssues: null == approvalIssues ? _self.approvalIssues : approvalIssues // ignore: cast_nullable_to_non_nullable
as List<String>,customer: null == customer ? _self.customer : customer // ignore: cast_nullable_to_non_nullable
as OrderParty,slips: null == slips ? _self.slips : slips // ignore: cast_nullable_to_non_nullable
as List<OrderSlip>,tags: freezed == tags ? _self.tags : tags // ignore: cast_nullable_to_non_nullable
as List<String>?,voucherNo: freezed == voucherNo ? _self.voucherNo : voucherNo // ignore: cast_nullable_to_non_nullable
as List<String>?,fullyPacked: freezed == fullyPacked ? _self.fullyPacked : fullyPacked // ignore: cast_nullable_to_non_nullable
as bool?,
  ));
}
/// Create a copy of OrderDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$TotalsCopyWith<$Res> get totals {
  
  return $TotalsCopyWith<$Res>(_self.totals, (value) {
    return _then(_self.copyWith(totals: value));
  });
}/// Create a copy of OrderDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$OrderProformaCopyWith<$Res>? get proforma {
    if (_self.proforma == null) {
    return null;
  }

  return $OrderProformaCopyWith<$Res>(_self.proforma!, (value) {
    return _then(_self.copyWith(proforma: value));
  });
}/// Create a copy of OrderDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$OrderTallyCopyWith<$Res>? get tally {
    if (_self.tally == null) {
    return null;
  }

  return $OrderTallyCopyWith<$Res>(_self.tally!, (value) {
    return _then(_self.copyWith(tally: value));
  });
}/// Create a copy of OrderDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$OrderAgentCopyWith<$Res>? get agent {
    if (_self.agent == null) {
    return null;
  }

  return $OrderAgentCopyWith<$Res>(_self.agent!, (value) {
    return _then(_self.copyWith(agent: value));
  });
}/// Create a copy of OrderDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$OrderAdvanceCopyWith<$Res>? get advance {
    if (_self.advance == null) {
    return null;
  }

  return $OrderAdvanceCopyWith<$Res>(_self.advance!, (value) {
    return _then(_self.copyWith(advance: value));
  });
}/// Create a copy of OrderDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$OrderPartyCopyWith<$Res> get customer {
  
  return $OrderPartyCopyWith<$Res>(_self.customer, (value) {
    return _then(_self.copyWith(customer: value));
  });
}
}


/// Adds pattern-matching-related methods to [OrderDetail].
extension OrderDetailPatterns on OrderDetail {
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

@optionalTypeArgs TResult maybeMap<TResult extends Object?>(TResult Function( _OrderDetail value)?  $default,{required TResult orElse(),}){
final _that = this;
switch (_that) {
case _OrderDetail() when $default != null:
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

@optionalTypeArgs TResult map<TResult extends Object?>(TResult Function( _OrderDetail value)  $default,){
final _that = this;
switch (_that) {
case _OrderDetail():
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

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(TResult? Function( _OrderDetail value)?  $default,){
final _that = this;
switch (_that) {
case _OrderDetail() when $default != null:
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

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>(TResult Function( String holdReason,  Totals totals,  String ref,  String requestNo,  int version,  OrderStatus status,  DateTime placedAt,  DateTime? orderedAt,  String placedBy,  bool partial,  PayMode payMode,  OrderProforma? proforma,  String rejectReason,  String id,  String lr,  num? cutLength,  DeliveryMode deliveryMode,  DateTime? deliveryDate,  DateTime? expectedDelivery,  String transport,  String deliveryPlace,  String remarks,  bool withdrawn,  OrderTally? tally,  List<OrderLine> lines,  List<TimelineStep> timeline,  List<OrderDocument> documents,  OrderAgent? agent,  String? proformaSlipId,  num proformaDue,  OrderAdvance? advance,  String bookedGstNo,  String bookedMobile,  List<String> approvalIssues,  OrderParty customer,  List<OrderSlip> slips,  List<String>? tags,  List<String>? voucherNo,  bool? fullyPacked)?  $default,{required TResult orElse(),}) {final _that = this;
switch (_that) {
case _OrderDetail() when $default != null:
return $default(_that.holdReason,_that.totals,_that.ref,_that.requestNo,_that.version,_that.status,_that.placedAt,_that.orderedAt,_that.placedBy,_that.partial,_that.payMode,_that.proforma,_that.rejectReason,_that.id,_that.lr,_that.cutLength,_that.deliveryMode,_that.deliveryDate,_that.expectedDelivery,_that.transport,_that.deliveryPlace,_that.remarks,_that.withdrawn,_that.tally,_that.lines,_that.timeline,_that.documents,_that.agent,_that.proformaSlipId,_that.proformaDue,_that.advance,_that.bookedGstNo,_that.bookedMobile,_that.approvalIssues,_that.customer,_that.slips,_that.tags,_that.voucherNo,_that.fullyPacked);case _:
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

@optionalTypeArgs TResult when<TResult extends Object?>(TResult Function( String holdReason,  Totals totals,  String ref,  String requestNo,  int version,  OrderStatus status,  DateTime placedAt,  DateTime? orderedAt,  String placedBy,  bool partial,  PayMode payMode,  OrderProforma? proforma,  String rejectReason,  String id,  String lr,  num? cutLength,  DeliveryMode deliveryMode,  DateTime? deliveryDate,  DateTime? expectedDelivery,  String transport,  String deliveryPlace,  String remarks,  bool withdrawn,  OrderTally? tally,  List<OrderLine> lines,  List<TimelineStep> timeline,  List<OrderDocument> documents,  OrderAgent? agent,  String? proformaSlipId,  num proformaDue,  OrderAdvance? advance,  String bookedGstNo,  String bookedMobile,  List<String> approvalIssues,  OrderParty customer,  List<OrderSlip> slips,  List<String>? tags,  List<String>? voucherNo,  bool? fullyPacked)  $default,) {final _that = this;
switch (_that) {
case _OrderDetail():
return $default(_that.holdReason,_that.totals,_that.ref,_that.requestNo,_that.version,_that.status,_that.placedAt,_that.orderedAt,_that.placedBy,_that.partial,_that.payMode,_that.proforma,_that.rejectReason,_that.id,_that.lr,_that.cutLength,_that.deliveryMode,_that.deliveryDate,_that.expectedDelivery,_that.transport,_that.deliveryPlace,_that.remarks,_that.withdrawn,_that.tally,_that.lines,_that.timeline,_that.documents,_that.agent,_that.proformaSlipId,_that.proformaDue,_that.advance,_that.bookedGstNo,_that.bookedMobile,_that.approvalIssues,_that.customer,_that.slips,_that.tags,_that.voucherNo,_that.fullyPacked);case _:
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

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>(TResult? Function( String holdReason,  Totals totals,  String ref,  String requestNo,  int version,  OrderStatus status,  DateTime placedAt,  DateTime? orderedAt,  String placedBy,  bool partial,  PayMode payMode,  OrderProforma? proforma,  String rejectReason,  String id,  String lr,  num? cutLength,  DeliveryMode deliveryMode,  DateTime? deliveryDate,  DateTime? expectedDelivery,  String transport,  String deliveryPlace,  String remarks,  bool withdrawn,  OrderTally? tally,  List<OrderLine> lines,  List<TimelineStep> timeline,  List<OrderDocument> documents,  OrderAgent? agent,  String? proformaSlipId,  num proformaDue,  OrderAdvance? advance,  String bookedGstNo,  String bookedMobile,  List<String> approvalIssues,  OrderParty customer,  List<OrderSlip> slips,  List<String>? tags,  List<String>? voucherNo,  bool? fullyPacked)?  $default,) {final _that = this;
switch (_that) {
case _OrderDetail() when $default != null:
return $default(_that.holdReason,_that.totals,_that.ref,_that.requestNo,_that.version,_that.status,_that.placedAt,_that.orderedAt,_that.placedBy,_that.partial,_that.payMode,_that.proforma,_that.rejectReason,_that.id,_that.lr,_that.cutLength,_that.deliveryMode,_that.deliveryDate,_that.expectedDelivery,_that.transport,_that.deliveryPlace,_that.remarks,_that.withdrawn,_that.tally,_that.lines,_that.timeline,_that.documents,_that.agent,_that.proformaSlipId,_that.proformaDue,_that.advance,_that.bookedGstNo,_that.bookedMobile,_that.approvalIssues,_that.customer,_that.slips,_that.tags,_that.voucherNo,_that.fullyPacked);case _:
  return null;

}
}

}

/// @nodoc
@JsonSerializable()

class _OrderDetail implements OrderDetail {
  const _OrderDetail({required this.holdReason, required this.totals, required this.ref, required this.requestNo, required this.version, required this.status, required this.placedAt, required this.orderedAt, required this.placedBy, required this.partial, required this.payMode, required this.proforma, required this.rejectReason, required this.id, required this.lr, required this.cutLength, required this.deliveryMode, required this.deliveryDate, required this.expectedDelivery, required this.transport, required this.deliveryPlace, required this.remarks, required this.withdrawn, required this.tally, required  List<OrderLine> lines, required  List<TimelineStep> timeline, required  List<OrderDocument> documents, required this.agent, required this.proformaSlipId, required this.proformaDue, required this.advance, required this.bookedGstNo, required this.bookedMobile, required  List<String> approvalIssues, required this.customer, required  List<OrderSlip> slips,  List<String>? tags,  List<String>? voucherNo, this.fullyPacked}): _lines = lines,_timeline = timeline,_documents = documents,_approvalIssues = approvalIssues,_slips = slips,_tags = tags,_voucherNo = voucherNo;
  factory _OrderDetail.fromJson(Map<String, dynamic> json) => _$OrderDetailFromJson(json);

@override final  String holdReason;
@override final  Totals totals;
@override final  String ref;
@override final  String requestNo;
@override final  int version;
@override final  OrderStatus status;
@override final  DateTime placedAt;
@override final  DateTime? orderedAt;
@override final  String placedBy;
@override final  bool partial;
@override final  PayMode payMode;
@override final  OrderProforma? proforma;
@override final  String rejectReason;
@override final  String id;
@override final  String lr;
@override final  num? cutLength;
@override final  DeliveryMode deliveryMode;
@override final  DateTime? deliveryDate;
@override final  DateTime? expectedDelivery;
@override final  String transport;
@override final  String deliveryPlace;
@override final  String remarks;
@override final  bool withdrawn;
@override final  OrderTally? tally;
 final  List<OrderLine> _lines;
@override List<OrderLine> get lines {
  if (_lines is EqualUnmodifiableListView) return _lines;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_lines);
}

 final  List<TimelineStep> _timeline;
@override List<TimelineStep> get timeline {
  if (_timeline is EqualUnmodifiableListView) return _timeline;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_timeline);
}

 final  List<OrderDocument> _documents;
@override List<OrderDocument> get documents {
  if (_documents is EqualUnmodifiableListView) return _documents;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_documents);
}

@override final  OrderAgent? agent;
@override final  String? proformaSlipId;
@override final  num proformaDue;
@override final  OrderAdvance? advance;
@override final  String bookedGstNo;
@override final  String bookedMobile;
 final  List<String> _approvalIssues;
@override List<String> get approvalIssues {
  if (_approvalIssues is EqualUnmodifiableListView) return _approvalIssues;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_approvalIssues);
}

@override final  OrderParty customer;
 final  List<OrderSlip> _slips;
@override List<OrderSlip> get slips {
  if (_slips is EqualUnmodifiableListView) return _slips;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(_slips);
}

 final  List<String>? _tags;
@override List<String>? get tags {
  final value = _tags;
  if (value == null) return null;
  if (_tags is EqualUnmodifiableListView) return _tags;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(value);
}

 final  List<String>? _voucherNo;
@override List<String>? get voucherNo {
  final value = _voucherNo;
  if (value == null) return null;
  if (_voucherNo is EqualUnmodifiableListView) return _voucherNo;
  // ignore: implicit_dynamic_type
  return EqualUnmodifiableListView(value);
}

@override final  bool? fullyPacked;

/// Create a copy of OrderDetail
/// with the given fields replaced by the non-null parameter values.
@override @JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
_$OrderDetailCopyWith<_OrderDetail> get copyWith => __$OrderDetailCopyWithImpl<_OrderDetail>(this, _$identity);

@override
Map<String, dynamic> toJson() {
  return _$OrderDetailToJson(this, );
}

@override
bool operator ==(Object other) {
    return identical(this, other) || (other.runtimeType == runtimeType&&other is _OrderDetail&&(identical(other.holdReason, holdReason) || other.holdReason == holdReason)&&(identical(other.totals, totals) || other.totals == totals)&&(identical(other.ref, ref) || other.ref == ref)&&(identical(other.requestNo, requestNo) || other.requestNo == requestNo)&&(identical(other.version, version) || other.version == version)&&(identical(other.status, status) || other.status == status)&&(identical(other.placedAt, placedAt) || other.placedAt == placedAt)&&(identical(other.orderedAt, orderedAt) || other.orderedAt == orderedAt)&&(identical(other.placedBy, placedBy) || other.placedBy == placedBy)&&(identical(other.partial, partial) || other.partial == partial)&&(identical(other.payMode, payMode) || other.payMode == payMode)&&(identical(other.proforma, proforma) || other.proforma == proforma)&&(identical(other.rejectReason, rejectReason) || other.rejectReason == rejectReason)&&(identical(other.id, id) || other.id == id)&&(identical(other.lr, lr) || other.lr == lr)&&(identical(other.cutLength, cutLength) || other.cutLength == cutLength)&&(identical(other.deliveryMode, deliveryMode) || other.deliveryMode == deliveryMode)&&(identical(other.deliveryDate, deliveryDate) || other.deliveryDate == deliveryDate)&&(identical(other.expectedDelivery, expectedDelivery) || other.expectedDelivery == expectedDelivery)&&(identical(other.transport, transport) || other.transport == transport)&&(identical(other.deliveryPlace, deliveryPlace) || other.deliveryPlace == deliveryPlace)&&(identical(other.remarks, remarks) || other.remarks == remarks)&&(identical(other.withdrawn, withdrawn) || other.withdrawn == withdrawn)&&(identical(other.tally, tally) || other.tally == tally)&&const DeepCollectionEquality().equals(other.lines, _lines)&&const DeepCollectionEquality().equals(other.timeline, _timeline)&&const DeepCollectionEquality().equals(other.documents, _documents)&&(identical(other.agent, agent) || other.agent == agent)&&(identical(other.proformaSlipId, proformaSlipId) || other.proformaSlipId == proformaSlipId)&&(identical(other.proformaDue, proformaDue) || other.proformaDue == proformaDue)&&(identical(other.advance, advance) || other.advance == advance)&&(identical(other.bookedGstNo, bookedGstNo) || other.bookedGstNo == bookedGstNo)&&(identical(other.bookedMobile, bookedMobile) || other.bookedMobile == bookedMobile)&&const DeepCollectionEquality().equals(other.approvalIssues, _approvalIssues)&&(identical(other.customer, customer) || other.customer == customer)&&const DeepCollectionEquality().equals(other.slips, _slips)&&const DeepCollectionEquality().equals(other.tags, _tags)&&const DeepCollectionEquality().equals(other.voucherNo, _voucherNo)&&(identical(other.fullyPacked, fullyPacked) || other.fullyPacked == fullyPacked));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
    return Object.hashAll([runtimeType,holdReason,totals,ref,requestNo,version,status,placedAt,orderedAt,placedBy,partial,payMode,proforma,rejectReason,id,lr,cutLength,deliveryMode,deliveryDate,expectedDelivery,transport,deliveryPlace,remarks,withdrawn,tally,const DeepCollectionEquality().hash(_lines),const DeepCollectionEquality().hash(_timeline),const DeepCollectionEquality().hash(_documents),agent,proformaSlipId,proformaDue,advance,bookedGstNo,bookedMobile,const DeepCollectionEquality().hash(_approvalIssues),customer,const DeepCollectionEquality().hash(_slips),const DeepCollectionEquality().hash(_tags),const DeepCollectionEquality().hash(_voucherNo),fullyPacked]);
}

@override
String toString() {
    return 'OrderDetail(holdReason: $holdReason, totals: $totals, ref: $ref, requestNo: $requestNo, version: $version, status: $status, placedAt: $placedAt, orderedAt: $orderedAt, placedBy: $placedBy, partial: $partial, payMode: $payMode, proforma: $proforma, rejectReason: $rejectReason, id: $id, lr: $lr, cutLength: $cutLength, deliveryMode: $deliveryMode, deliveryDate: $deliveryDate, expectedDelivery: $expectedDelivery, transport: $transport, deliveryPlace: $deliveryPlace, remarks: $remarks, withdrawn: $withdrawn, tally: $tally, lines: $lines, timeline: $timeline, documents: $documents, agent: $agent, proformaSlipId: $proformaSlipId, proformaDue: $proformaDue, advance: $advance, bookedGstNo: $bookedGstNo, bookedMobile: $bookedMobile, approvalIssues: $approvalIssues, customer: $customer, slips: $slips, tags: $tags, voucherNo: $voucherNo, fullyPacked: $fullyPacked)';
}


}

/// @nodoc
abstract mixin class _$OrderDetailCopyWith<$Res> implements $OrderDetailCopyWith<$Res> {
  factory _$OrderDetailCopyWith(_OrderDetail value, $Res Function(_OrderDetail) _then) = __$OrderDetailCopyWithImpl;
@override @useResult
$Res call({
 String holdReason, Totals totals, String ref, String requestNo, int version, OrderStatus status, DateTime placedAt, DateTime? orderedAt, String placedBy, bool partial, PayMode payMode, OrderProforma? proforma, String rejectReason, String id, String lr, num? cutLength, DeliveryMode deliveryMode, DateTime? deliveryDate, DateTime? expectedDelivery, String transport, String deliveryPlace, String remarks, bool withdrawn, OrderTally? tally, List<OrderLine> lines, List<TimelineStep> timeline, List<OrderDocument> documents, OrderAgent? agent, String? proformaSlipId, num proformaDue, OrderAdvance? advance, String bookedGstNo, String bookedMobile, List<String> approvalIssues, OrderParty customer, List<OrderSlip> slips, List<String>? tags, List<String>? voucherNo, bool? fullyPacked
});


@override $TotalsCopyWith<$Res> get totals;@override $OrderProformaCopyWith<$Res>? get proforma;@override $OrderTallyCopyWith<$Res>? get tally;@override $OrderAgentCopyWith<$Res>? get agent;@override $OrderAdvanceCopyWith<$Res>? get advance;@override $OrderPartyCopyWith<$Res> get customer;

}
/// @nodoc
class __$OrderDetailCopyWithImpl<$Res>
    implements _$OrderDetailCopyWith<$Res> {
  __$OrderDetailCopyWithImpl(this._self, this._then);

  final _OrderDetail _self;
  final $Res Function(_OrderDetail) _then;

/// Create a copy of OrderDetail
/// with the given fields replaced by the non-null parameter values.
@override @pragma('vm:prefer-inline') $Res call({Object? holdReason = null,Object? totals = null,Object? ref = null,Object? requestNo = null,Object? version = null,Object? status = null,Object? placedAt = null,Object? orderedAt = freezed,Object? placedBy = null,Object? partial = null,Object? payMode = null,Object? proforma = freezed,Object? rejectReason = null,Object? id = null,Object? lr = null,Object? cutLength = freezed,Object? deliveryMode = null,Object? deliveryDate = freezed,Object? expectedDelivery = freezed,Object? transport = null,Object? deliveryPlace = null,Object? remarks = null,Object? withdrawn = null,Object? tally = freezed,Object? lines = null,Object? timeline = null,Object? documents = null,Object? agent = freezed,Object? proformaSlipId = freezed,Object? proformaDue = null,Object? advance = freezed,Object? bookedGstNo = null,Object? bookedMobile = null,Object? approvalIssues = null,Object? customer = null,Object? slips = null,Object? tags = freezed,Object? voucherNo = freezed,Object? fullyPacked = freezed,}) {
  return _then(_OrderDetail(
holdReason: null == holdReason ? _self.holdReason : holdReason // ignore: cast_nullable_to_non_nullable
as String,totals: null == totals ? _self.totals : totals // ignore: cast_nullable_to_non_nullable
as Totals,ref: null == ref ? _self.ref : ref // ignore: cast_nullable_to_non_nullable
as String,requestNo: null == requestNo ? _self.requestNo : requestNo // ignore: cast_nullable_to_non_nullable
as String,version: null == version ? _self.version : version // ignore: cast_nullable_to_non_nullable
as int,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as OrderStatus,placedAt: null == placedAt ? _self.placedAt : placedAt // ignore: cast_nullable_to_non_nullable
as DateTime,orderedAt: freezed == orderedAt ? _self.orderedAt : orderedAt // ignore: cast_nullable_to_non_nullable
as DateTime?,placedBy: null == placedBy ? _self.placedBy : placedBy // ignore: cast_nullable_to_non_nullable
as String,partial: null == partial ? _self.partial : partial // ignore: cast_nullable_to_non_nullable
as bool,payMode: null == payMode ? _self.payMode : payMode // ignore: cast_nullable_to_non_nullable
as PayMode,proforma: freezed == proforma ? _self.proforma : proforma // ignore: cast_nullable_to_non_nullable
as OrderProforma?,rejectReason: null == rejectReason ? _self.rejectReason : rejectReason // ignore: cast_nullable_to_non_nullable
as String,id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as String,lr: null == lr ? _self.lr : lr // ignore: cast_nullable_to_non_nullable
as String,cutLength: freezed == cutLength ? _self.cutLength : cutLength // ignore: cast_nullable_to_non_nullable
as num?,deliveryMode: null == deliveryMode ? _self.deliveryMode : deliveryMode // ignore: cast_nullable_to_non_nullable
as DeliveryMode,deliveryDate: freezed == deliveryDate ? _self.deliveryDate : deliveryDate // ignore: cast_nullable_to_non_nullable
as DateTime?,expectedDelivery: freezed == expectedDelivery ? _self.expectedDelivery : expectedDelivery // ignore: cast_nullable_to_non_nullable
as DateTime?,transport: null == transport ? _self.transport : transport // ignore: cast_nullable_to_non_nullable
as String,deliveryPlace: null == deliveryPlace ? _self.deliveryPlace : deliveryPlace // ignore: cast_nullable_to_non_nullable
as String,remarks: null == remarks ? _self.remarks : remarks // ignore: cast_nullable_to_non_nullable
as String,withdrawn: null == withdrawn ? _self.withdrawn : withdrawn // ignore: cast_nullable_to_non_nullable
as bool,tally: freezed == tally ? _self.tally : tally // ignore: cast_nullable_to_non_nullable
as OrderTally?,lines: null == lines ? _self._lines : lines // ignore: cast_nullable_to_non_nullable
as List<OrderLine>,timeline: null == timeline ? _self._timeline : timeline // ignore: cast_nullable_to_non_nullable
as List<TimelineStep>,documents: null == documents ? _self._documents : documents // ignore: cast_nullable_to_non_nullable
as List<OrderDocument>,agent: freezed == agent ? _self.agent : agent // ignore: cast_nullable_to_non_nullable
as OrderAgent?,proformaSlipId: freezed == proformaSlipId ? _self.proformaSlipId : proformaSlipId // ignore: cast_nullable_to_non_nullable
as String?,proformaDue: null == proformaDue ? _self.proformaDue : proformaDue // ignore: cast_nullable_to_non_nullable
as num,advance: freezed == advance ? _self.advance : advance // ignore: cast_nullable_to_non_nullable
as OrderAdvance?,bookedGstNo: null == bookedGstNo ? _self.bookedGstNo : bookedGstNo // ignore: cast_nullable_to_non_nullable
as String,bookedMobile: null == bookedMobile ? _self.bookedMobile : bookedMobile // ignore: cast_nullable_to_non_nullable
as String,approvalIssues: null == approvalIssues ? _self._approvalIssues : approvalIssues // ignore: cast_nullable_to_non_nullable
as List<String>,customer: null == customer ? _self.customer : customer // ignore: cast_nullable_to_non_nullable
as OrderParty,slips: null == slips ? _self._slips : slips // ignore: cast_nullable_to_non_nullable
as List<OrderSlip>,tags: freezed == tags ? _self._tags : tags // ignore: cast_nullable_to_non_nullable
as List<String>?,voucherNo: freezed == voucherNo ? _self._voucherNo : voucherNo // ignore: cast_nullable_to_non_nullable
as List<String>?,fullyPacked: freezed == fullyPacked ? _self.fullyPacked : fullyPacked // ignore: cast_nullable_to_non_nullable
as bool?,
  ));
}

/// Create a copy of OrderDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$TotalsCopyWith<$Res> get totals {
  
  return $TotalsCopyWith<$Res>(_self.totals, (value) {
    return _then(_self.copyWith(totals: value));
  });
}/// Create a copy of OrderDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$OrderProformaCopyWith<$Res>? get proforma {
    if (_self.proforma == null) {
    return null;
  }

  return $OrderProformaCopyWith<$Res>(_self.proforma!, (value) {
    return _then(_self.copyWith(proforma: value));
  });
}/// Create a copy of OrderDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$OrderTallyCopyWith<$Res>? get tally {
    if (_self.tally == null) {
    return null;
  }

  return $OrderTallyCopyWith<$Res>(_self.tally!, (value) {
    return _then(_self.copyWith(tally: value));
  });
}/// Create a copy of OrderDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$OrderAgentCopyWith<$Res>? get agent {
    if (_self.agent == null) {
    return null;
  }

  return $OrderAgentCopyWith<$Res>(_self.agent!, (value) {
    return _then(_self.copyWith(agent: value));
  });
}/// Create a copy of OrderDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$OrderAdvanceCopyWith<$Res>? get advance {
    if (_self.advance == null) {
    return null;
  }

  return $OrderAdvanceCopyWith<$Res>(_self.advance!, (value) {
    return _then(_self.copyWith(advance: value));
  });
}/// Create a copy of OrderDetail
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$OrderPartyCopyWith<$Res> get customer {
  
  return $OrderPartyCopyWith<$Res>(_self.customer, (value) {
    return _then(_self.copyWith(customer: value));
  });
}
}

// dart format on

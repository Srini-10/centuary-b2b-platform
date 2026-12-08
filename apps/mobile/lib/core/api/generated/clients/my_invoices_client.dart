// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/agent_outstanding.dart';
import '../models/my_invoice_detail.dart';
import '../models/my_invoices.dart';
import '../models/pay_mode.dart';
import '../models/pay_status.dart';
import '../models/proforma_detail.dart';
import '../models/proforma_page.dart';

part 'my_invoices_client.g.dart';

@RestApi()
abstract class MyInvoicesClient {
  factory MyInvoicesClient(Dio dio, {String? baseUrl}) = _MyInvoicesClient;

  @GET('/v1/me/invoices')
  Future<MyInvoices> listMyInvoices();

  @GET('/v1/me/invoices/{id}')
  Future<MyInvoiceDetail> getMyInvoice({
    @Path('id') required String id,
  });

  @GET('/v1/me/proformas')
  Future<ProformaPage> listMyProformas({
    @Query('q') String? q,
    @Query('customerId') String? customerId,
    @Query('agentIds') String? agentIds,
    @Query('payStatus') PayStatus? payStatus,
    @Query('payMode') PayMode? payMode,
    @Query('from') DateTime? from,
    @Query('to') DateTime? to,
    @Query('offset') int? offset = 0,
    @Query('limit') int? limit = 200,
  });

  @GET('/v1/me/proformas/{id}')
  Future<ProformaDetail> getMyProforma({
    @Path('id') required String id,
    @Query('slipId') String? slipId,
    @Query('proformaId') String? proformaId,
  });

  @GET('/v1/me/outstanding')
  Future<AgentOutstanding> getMyOutstanding();
}

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

part 'my_documents_client.g.dart';

@RestApi()
abstract class MyDocumentsClient {
  factory MyDocumentsClient(Dio dio, {String? baseUrl}) = _MyDocumentsClient;

  @GET('/v1/me/invoices/{id}/document')
  Future<String> getMyInvoiceDocument({
    @Path('id') required String id,
  });

  @GET('/v1/me/proformas/{id}/document')
  Future<String> getMyProformaDocument({
    @Path('id') required String id,
    @Query('slipId') String? slipId,
    @Query('proformaId') String? proformaId,
  });

  @GET('/v1/me/pricelists/{id}/document')
  Future<String> getMyPricelistDocument({
    @Path('id') required String id,
  });
}

// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/my_requests.dart';
import '../models/pricelist_input.dart';
import '../models/pricelist_request.dart';
import '../models/sample_input.dart';
import '../models/sample_request.dart';

part 'my_requests_client.g.dart';

@RestApi()
abstract class MyRequestsClient {
  factory MyRequestsClient(Dio dio, {String? baseUrl}) = _MyRequestsClient;

  @GET('/v1/me/requests')
  Future<MyRequests> getMyRequests();

  @POST('/v1/me/samples')
  Future<SampleRequest> requestSample({
    @Body() required SampleInput body,
  });

  @POST('/v1/me/pricelists')
  Future<PricelistRequest> requestPricelist({
    @Body() required PricelistInput body,
  });
}

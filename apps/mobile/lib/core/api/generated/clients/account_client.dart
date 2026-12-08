// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/agent_customer_detail.dart';
import '../models/agent_customer_list.dart';
import '../models/agent_home.dart';
import '../models/agent_profile.dart';
import '../models/customer_home.dart';
import '../models/customer_profile.dart';

part 'account_client.g.dart';

@RestApi()
abstract class AccountClient {
  factory AccountClient(Dio dio, {String? baseUrl}) = _AccountClient;

  @GET('/v1/me/customer-home')
  Future<CustomerHome> getCustomerHome();

  @GET('/v1/me/agent-home')
  Future<AgentHome> getAgentHome();

  @GET('/v1/me/customer-profile')
  Future<CustomerProfile> getCustomerProfile();

  @GET('/v1/me/agent-profile')
  Future<AgentProfile> getAgentProfile();

  @GET('/v1/me/customers')
  Future<AgentCustomerList> listMyCustomers();

  @GET('/v1/me/customers/{id}')
  Future<AgentCustomerDetail> getMyCustomer({
    @Path('id') required String id,
  });
}

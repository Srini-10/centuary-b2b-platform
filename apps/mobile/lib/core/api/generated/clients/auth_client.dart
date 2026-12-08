// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:dio/dio.dart';
import 'package:retrofit/retrofit.dart';

import '../models/app_login.dart';
import '../models/app_refresh.dart';
import '../models/app_session.dart';
import '../models/change_password.dart';
import '../models/session.dart';
import '../models/web_login.dart';

part 'auth_client.g.dart';

@RestApi()
abstract class AuthClient {
  factory AuthClient(Dio dio, {String? baseUrl}) = _AuthClient;

  @POST('/v1/auth/web/login')
  Future<Session> webLogin({
    @Body() required WebLogin body,
  });

  @POST('/v1/auth/web/refresh')
  Future<Session> webRefresh();

  @POST('/v1/auth/web/logout')
  Future<void> webLogout();

  @POST('/v1/auth/app/login')
  Future<AppSession> appLogin({
    @Body() required AppLogin body,
  });

  @POST('/v1/auth/app/refresh')
  Future<AppSession> appRefresh({
    @Body() required AppRefresh body,
  });

  @POST('/v1/auth/app/logout')
  Future<void> appLogout({
    @Body() required AppRefresh body,
  });

  @GET('/v1/auth/me')
  Future<Session> me();

  @POST('/v1/auth/password')
  Future<void> changePassword({
    @Body() required ChangePassword body,
  });
}

import 'dart:convert';
import 'dart:io';

import 'package:centuary/core/api/api.dart';
import 'package:centuary/core/api/generated/export.dart';
import 'package:centuary/core/api/retry.dart';
import 'package:centuary/core/auth/session.dart';
import 'package:centuary/core/company/active_company.dart';
import 'package:centuary/core/settings/settings.dart';
import 'package:cz_ui/cz_ui.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

// Recorded API responses (test/fixtures/*.json): a map of "GET /path" to {status, body}, plus the signed-in session and
// the agent's active company.
class Fixture {
  Fixture._(this.role, this.user, this.company, this.responses);

  factory Fixture.load(String role) {
    var file = File('test/fixtures/$role.json');
    if (!file.existsSync()) {
      file = File('apps/mobile/test/fixtures/$role.json');
    }
    final json = jsonDecode(file.readAsStringSync()) as Map<String, Object?>;
    final session = json['session']! as Map<String, Object?>;
    return Fixture._(
      role,
      SessionUser.fromJson(session['user']! as Map<String, Object?>),
      json['company'] as String?,
      (json['responses']! as Map<String, Object?>).cast<String, Object?>(),
    );
  }

  final String role;
  final SessionUser user;
  final String? company;
  final Map<String, Object?> responses;

  bool get agent => user.role == Role.agent;

  Map<String, Object?> body(String key) => (responses[key]! as Map<String, Object?>)['body']! as Map<String, Object?>;

  // The same recording with a busier cart: two decimal lines of one fabric (summed on the card), a line worth over
  // ₹1 lakh and proforma pricing, the cases the narrow-screen findings were about.
  Fixture withFilledCart() {
    final products = (body('GET /v1/catalog')['products']! as List<Object?>).cast<Map<String, Object?>>();
    final priciest = [...products]..sort((a, b) => (b['price']! as num).compareTo(a['price']! as num));
    Map<String, Object?> line(String id, Map<String, Object?> p, num qty) => {
      'id': id,
      'productId': p['id'],
      'name': p['name'],
      'shortNo': p['shortNo'],
      'unit': p['unit'],
      'price': p['price'],
      'gstRate': p['gstRate'],
      'imageUrl': p['imageUrl'],
      'color': null,
      'size': null,
      'gsm': null,
      'qty': qty,
      'tan': null,
      'cutPiece': null,
      'cutLen': null,
    };
    final cart = {...body('GET /v1/cart')};
    cart['lines'] = [
      line('00000000-0000-4000-8000-0000000000a1', priciest.first, 100.1),
      line('00000000-0000-4000-8000-0000000000a2', priciest.first, 200.2),
      line('00000000-0000-4000-8000-0000000000a3', priciest[1], 1000),
    ];
    cart['checkout'] = {...(cart['checkout']! as Map<String, Object?>), 'payMode': 'Proforma'};
    return Fixture._(role, user, company, {
      ...responses,
      'GET /v1/cart': {'status': 200, 'body': cart},
    });
  }
}

// Serves the recording to Dio; anything unrecorded answers 404 with a problem body and is noted in [missing].
class FixtureAdapter implements HttpClientAdapter {
  FixtureAdapter(this.fixture);

  final Fixture fixture;
  final requests = <RequestOptions>[];
  final missing = <String>{};

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    requests.add(options);
    final key = '${options.method} ${options.uri.path}';
    final hit = fixture.responses[key] as Map<String, Object?>?;
    if (hit == null) {
      missing.add(key);
      return ResponseBody.fromString(
        jsonEncode({'title': 'Not Found', 'detail': 'No recorded response for $key'}),
        404,
        headers: {
          Headers.contentTypeHeader: ['application/problem+json'],
        },
      );
    }
    return ResponseBody.fromString(
      jsonEncode(hit['body']),
      hit['status']! as int,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

class _SignedInSession extends SessionController {
  _SignedInSession(this.user);

  final SessionUser user;

  @override
  SessionState build() => SignedIn(user);
}

class FixedSettingsController extends SettingsController {
  FixedSettingsController(this.settings);

  final Settings settings;

  @override
  Settings build() => settings;
}

class SignedOutSessionController extends SessionController {
  SignedOutSessionController([this.notice]);

  final String? notice;

  @override
  SessionState build() => SignedOut(notice: notice);
}

class _TestCompany extends ActiveCompanyController {
  _TestCompany(this.initial);

  final String? initial;

  @override
  String? build() => initial;

  @override
  Future<void> select(String id) async => state = id;
}

// A container signed out at the login screen.
ProviderContainer loggedOutContainer({
  AppRole role = AppRole.customer,
  CzThemeKey theme = CzThemeKey.professional,
  String? notice,
  DateTime Function()? clock,
}) => ProviderContainer(
  overrides: [
    deviceLabelProvider.overrideWithValue('test'),
    if (clock != null) clockProvider.overrideWithValue(clock),
    sessionProvider.overrideWith(() => SignedOutSessionController(notice)),
    settingsProvider.overrideWith(
      () => FixedSettingsController(
        Settings(theme: theme, mode: ThemeMode.light, role: role),
      ),
    ),
  ],
);

// A container signed in as the fixture's user, its HTTP served from the recording.
ProviderContainer fixtureContainer(
  Fixture fixture,
  FixtureAdapter adapter, {
  CzThemeKey theme = CzThemeKey.professional,
}) => ProviderContainer(
  retry: apiRetry,
  overrides: [
    deviceLabelProvider.overrideWithValue('test'),
    sessionProvider.overrideWith(() => _SignedInSession(fixture.user)),
    settingsProvider.overrideWith(
      () => FixedSettingsController(
        Settings(theme: theme, mode: ThemeMode.light, role: fixture.agent ? AppRole.agent : AppRole.customer),
      ),
    ),
    // Customers work across all their companies and never set one, as in the app.
    activeCompanyProvider.overrideWith(() => _TestCompany(fixture.agent ? fixture.company : null)),
    dioProvider.overrideWith((ref) {
      final company = ref.watch(activeCompanyProvider);
      final dio = Dio(BaseOptions(baseUrl: 'http://fixtures.test'))..httpClientAdapter = adapter;
      if (company != null) dio.options.headers[companyHeader] = company;
      ref.onDispose(dio.close);
      return dio;
    }),
  ],
);

Future<ByteData> _loadInterFont() async {
  try {
    return await rootBundle.load('packages/cz_ui/assets/fonts/InterVariable.ttf');
  } catch (_) {
    for (final path in [
      'packages/cz_ui/assets/fonts/InterVariable.ttf',
      '../../packages/cz_ui/assets/fonts/InterVariable.ttf',
      '../packages/cz_ui/assets/fonts/InterVariable.ttf',
    ]) {
      final file = File(path);
      if (file.existsSync()) {
        final bytes = file.readAsBytesSync();
        return ByteData.view(bytes.buffer);
      }
    }
    rethrow;
  }
}

// The real Inter, so text measures as it does on a phone (the test font draws every glyph a full em wide). It also
// stands in for the platform monospace behind czMonoStyle, which tests can't load (real monospace is ~10% wider).
Future<void> loadAppFonts() async {
  final fontFuture = _loadInterFont();
  for (final family in [czFontFamily, 'Menlo']) {
    await (FontLoader(family)..addFont(fontFuture)).load();
  }
}

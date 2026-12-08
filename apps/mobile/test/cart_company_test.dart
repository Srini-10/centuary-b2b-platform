import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:centuary/core/company/active_company.dart';
import 'package:centuary/data/cart_repository.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support/fixture_app.dart';

// The server keeps an agent's cart lines per company, so the app's cart must follow the company the agent works in.
class _PerCompanyAdapter extends FixtureAdapter {
  _PerCompanyAdapter(super.fixture, this.otherCompany);

  final String otherCompany;
  Completer<void>? hold;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    final inOther = options.headers[companyHeader] == otherCompany;
    if (options.method == 'GET' && options.uri.path == '/v1/cart' && inOther) {
      requests.add(options);
      return _json({...fixture.body('GET /v1/cart'), 'lines': <Object?>[]});
    }
    if (options.method == 'PUT' && options.uri.path.endsWith('/qty')) {
      // A step answered slowly, after the agent has already switched.
      requests.add(options);
      await hold?.future;
      return _json(fixture.body('GET /v1/cart'));
    }
    return super.fetch(options, requestStream, cancelFuture);
  }

  ResponseBody _json(Object body) => ResponseBody.fromString(
    jsonEncode(body),
    200,
    headers: {
      Headers.contentTypeHeader: [Headers.jsonContentType],
    },
  );
}

void main() {
  final fixture = Fixture.load('agent').withFilledCart();
  final first = fixture.company!;
  final second = fixture.user.companies.firstWhere((c) => c.id != first).id;

  test('switching company reloads the cart with the new company header', () async {
    final adapter = _PerCompanyAdapter(fixture, second);
    final container = fixtureContainer(fixture, adapter);
    addTearDown(container.dispose);
    final sub = container.listen(cartProvider, (_, _) {});
    addTearDown(sub.close);

    expect((await container.read(cartProvider.future)).lines, hasLength(3));
    expect(adapter.requests.last.headers[companyHeader], first);

    await container.read(activeCompanyProvider.notifier).select(second);
    expect((await container.read(cartProvider.future)).lines, isEmpty);
    final carts = adapter.requests.where((r) => r.method == 'GET' && r.uri.path == '/v1/cart');
    expect(carts.last.headers[companyHeader], second);
  });

  test("a step answered after the switch doesn't bring back the old company's lines", () async {
    final adapter = _PerCompanyAdapter(fixture, second)..hold = Completer<void>();
    final container = fixtureContainer(fixture, adapter);
    addTearDown(container.dispose);
    final sub = container.listen(cartProvider, (_, _) {});
    addTearDown(sub.close);

    final cart = await container.read(cartProvider.future);
    final step = container.read(cartProvider.notifier).step(cart.lines.first, 150);
    await container.read(activeCompanyProvider.notifier).select(second);
    expect((await container.read(cartProvider.future)).lines, isEmpty);

    adapter.hold!.complete();
    await step;
    expect(container.read(cartProvider).value!.lines, isEmpty);
  });
}

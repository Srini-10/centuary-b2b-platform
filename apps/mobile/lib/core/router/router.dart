import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../features/agent/account/agent_account_screen.dart';
import '../../features/agent/agent_shell.dart';
import '../../features/agent/cart/agent_cart_screen.dart';
import '../../features/agent/cart/request_sent_screen.dart';
import '../../features/agent/customers/agent_customer_screen.dart';
import '../../features/agent/home/agent_home_screen.dart';
import '../../features/agent/orders/agent_order_screen.dart';
import '../../features/agent/orders/agent_orders_screen.dart';
import '../../features/agent/products/agent_products_screen.dart';
import '../../features/auth/change_password_screen.dart';
import '../../features/auth/login_screen.dart';
import '../../features/auth/splash_screen.dart';
import '../../features/customer/account/customer_account_screen.dart';
import '../../features/customer/account/customer_invoices_screen.dart';
import '../../features/customer/account/customer_outstanding_screen.dart';
import '../../features/customer/account/customer_samples_screen.dart';
import '../../features/customer/cart/customer_cart_screen.dart';
import '../../features/customer/cart/order_placed_screen.dart';
import '../../features/customer/customer_shell.dart';
import '../../features/customer/home/customer_home_screen.dart';
import '../../features/customer/orders/customer_order_screen.dart';
import '../../features/customer/orders/customer_orders_screen.dart';
import '../../features/customer/products/customer_products_screen.dart';
import '../../features/dev/design_system_screen.dart';
import '../../features/shared/pricelist_request_detail_screen.dart';
import '../../features/shared/product_detail_screen.dart';
import '../../features/shared/sample_request_detail_screen.dart';
import '../api/generated/export.dart';
import '../auth/session.dart';
import '../company/active_company.dart';
import '../config/env.dart';

final routerProvider = Provider((ref) {
  final session = ValueNotifier(ref.read(sessionProvider));
  ref.listen(sessionProvider, (_, next) => session.value = next);
  final router = GoRouter(
    initialLocation: '/splash',
    refreshListenable: session,
    redirect: (_, state) => _redirect(session.value, state.matchedLocation),
    errorBuilder: (context, state) => Scaffold(
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.search_off_rounded, size: 56, color: Colors.grey),
              const SizedBox(height: 16),
              const Text('Page Not Found', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              const Text(
                "This page doesn't exist or has moved.",
                style: TextStyle(color: Colors.grey),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 24),
              FilledButton(
                onPressed: () => context.go('/splash'),
                child: const Text('Return to Home'),
              ),
            ],
          ),
        ),
      ),
    ),
    routes: [
      GoRoute(path: '/splash', builder: (_, _) => const SplashScreen()),
      GoRoute(path: '/login', builder: (_, _) => const LoginScreen()),
      GoRoute(path: '/password', builder: (_, _) => const ChangePasswordScreen()),
      if (Env.isDev) GoRoute(path: '/dev/design-system', builder: (_, _) => const DesignSystemScreen()),
      StatefulShellRoute.indexedStack(
        builder: (_, state, shell) => CustomerShell(shell: shell, location: state.uri.path),
        branches: [
          _branch('/c/home', const CustomerHomeScreen()),
          _branch('/c/products', const CustomerProductsScreen(), routes: [_product('/c/cart', atCheckout: true)]),
          _branch(
            '/c/cart',
            const CustomerCartScreen(),
            routes: [
              GoRoute(
                path: 'placed',
                builder: (_, state) => OrderPlacedScreen(
                  id: state.uri.queryParameters['id'] ?? '',
                  ref: state.uri.queryParameters['ref'] ?? '',
                  also: state.uri.queryParameters['also'] ?? '',
                ),
              ),
            ],
          ),
          _branch(
            '/c/orders',
            const CustomerOrdersScreen(),
            routes: [
              GoRoute(
                path: ':id',
                builder: (_, state) => CustomerOrderScreen(id: state.pathParameters['id']!),
              ),
            ],
          ),
          _branch(
            '/c/account',
            const CustomerAccountScreen(),
            routes: [
              GoRoute(path: 'invoices', builder: (_, _) => const CustomerInvoicesScreen()),
              GoRoute(path: 'outstanding', builder: (_, _) => const CustomerOutstandingScreen()),
              GoRoute(
                path: 'samples',
                builder: (_, _) => const CustomerSamplesScreen(),
                routes: [
                  GoRoute(
                    path: ':id',
                    builder: (_, state) => SampleRequestDetailScreen(
                      id: state.pathParameters['id']!,
                      initial: state.extra as SampleRequest?,
                      backPath: '/c/account/samples',
                    ),
                  ),
                ],
              ),
              GoRoute(
                path: 'pricelists/:id',
                builder: (_, state) => PricelistRequestDetailScreen(
                  id: state.pathParameters['id']!,
                  initial: state.extra as PricelistRequest?,
                  backPath: '/c/account/samples',
                ),
              ),
              _voluntaryPassword,
            ],
          ),
        ],
      ),
      StatefulShellRoute.indexedStack(
        builder: (_, _, shell) => AgentShell(shell: shell),
        branches: [
          _branch('/a/home', const AgentHomeScreen()),
          _branch('/a/products', const AgentProductsScreen(), routes: [_product('/a/cart')]),
          _branch(
            '/a/cart',
            const AgentCartScreen(),
            routes: [
              GoRoute(
                path: 'sent',
                builder: (_, state) => RequestSentScreen(
                  request: state.uri.queryParameters['request'] ?? '',
                  business: state.uri.queryParameters['business'] ?? '',
                ),
              ),
            ],
          ),
          _branch(
            '/a/orders',
            const AgentOrdersScreen(),
            routes: [
              GoRoute(
                path: ':id',
                builder: (_, state) => AgentOrderScreen(id: state.pathParameters['id']!),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/a/account',
                builder: (_, state) => CompanyScope(child: AgentAccountScreen(tab: state.uri.queryParameters['tab'])),
                routes: [
                  GoRoute(
                    path: 'customers/:id',
                    builder: (_, state) => AgentCustomerScreen(id: state.pathParameters['id']!),
                  ),
                  GoRoute(
                    path: 'samples/:id',
                    builder: (_, state) => SampleRequestDetailScreen(
                      id: state.pathParameters['id']!,
                      initial: state.extra as SampleRequest?,
                      backPath: '/a/account?tab=samples',
                    ),
                  ),
                  GoRoute(
                    path: 'pricelists/:id',
                    builder: (_, state) => PricelistRequestDetailScreen(
                      id: state.pathParameters['id']!,
                      initial: state.extra as PricelistRequest?,
                      backPath: '/a/account?tab=samples',
                    ),
                  ),
                  _voluntaryPassword,
                ],
              ),
            ],
          ),
        ],
      ),
    ],
  );
  ref.onDispose(() {
    router.dispose();
    session.dispose();
  });
  return router;
});

StatefulShellBranch _branch(String path, Widget screen, {List<RouteBase> routes = const []}) => StatefulShellBranch(
  routes: [GoRoute(path: path, builder: (_, _) => CompanyScope(child: screen), routes: routes)],
);

GoRoute _product(String cartPath, {bool atCheckout = false}) => GoRoute(
  path: ':id',
  builder: (_, state) =>
      ProductDetailScreen(id: state.pathParameters['id']!, cartPath: cartPath, atCheckout: atCheckout),
);

// Opened from Account; the first-login change lives at /password.
final _voluntaryPassword = GoRoute(path: 'password', builder: (_, _) => const ChangePasswordScreen(forced: false));

String? _redirect(SessionState session, String location) {
  final target = switch (session) {
    SessionRestoring() => '/splash',
    SignedOut() => '/login',
    SignedIn(:final user) when user.mustChangePassword => '/password',
    SignedIn(:final user) => user.role == Role.agent ? '/a' : '/c',
  };
  if (target == '/a' || target == '/c') {
    return location.startsWith('$target/') || location.startsWith('/dev/') ? null : '$target/home';
  }
  return location == target ? null : target;
}

import 'package:cz_ui/cz_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/api/api.dart';
import '../core/api/generated/export.dart';
import '../core/auth/session.dart';
import '../core/company/active_company.dart';
import 'orders_repository.dart';

const _emptyCart = Cart(
  lines: [],
  checkout: Checkout(
    customerId: null,
    payMode: PayMode.normal,
    deliveryMode: DeliveryMode.readyDelivery,
    deliveryDate: null,
    transport: '',
    deliveryPlace: '',
    remarks: '',
  ),
  offers: [],
  editing: null,
);

// The signed-in user's cart on the server. Steps and checkout edits show at once and are sent in order behind the scenes.
final cartProvider = AsyncNotifierProvider<CartController, Cart>(CartController.new);

class CartController extends AsyncNotifier<Cart> {
  Future<void> _queue = Future.value();
  // Bumped on every rebuild (sign-in, an agent's company switch), so calls queued or answered for the old cart never
  // touch the new one. The notifier instance outlives rebuilds, hence the explicit reset.
  int _generation = 0;

  CartClient get _api => ref.read(apiProvider).cart;

  @override
  Future<Cart> build() async {
    final user = ref.watch(currentUserProvider.select((user) => user?.id));
    // The server keeps an agent's lines per company, so a switch loads that company's cart.
    ref.watch(activeCompanyProvider);
    _generation++;
    _queue = Future.value();
    if (user == null) return _emptyCart;
    return _api.getCart();
  }

  Future<void> add(CartLineInput line) => _send(() => _api.addCartLine(body: line));

  Future<void> setQuantity(CartLine line, CzQtyValue value) => _send(
    () => _api.setCartLine(
      id: line.id,
      body: CartLineQuantity(qty: value.qty, tan: value.tan, cutPiece: value.cutPiece, cutLen: value.cutLen),
    ),
  );

  // The stepper sets total metres; a tan × cut line keeps its cut piece as the cut length, and 0 removes the line.
  Future<void> step(CartLine line, num qty) => _send(
    () => _api.stepCartLine(
      id: line.id,
      body: CartLineStep(qty: qty),
    ),
    optimistic: (cart) => cart.copyWith(
      lines: [
        for (final l in cart.lines)
          if (l.id != line.id)
            l
          else if (qty > 0)
            l.copyWith(qty: qty, tan: null, cutPiece: null, cutLen: l.cutLen ?? l.cutPiece),
      ],
    ),
  );

  Future<void> remove(CartLine line) => _send(
    () => _api.removeCartLine(id: line.id),
    optimistic: (cart) => cart.copyWith(
      lines: [
        for (final l in cart.lines)
          if (l.id != line.id) l,
      ],
    ),
  );

  Future<void> setCheckout(Checkout next) => _send(
    () => _api.setCheckout(
      body: CheckoutInput(
        customerId: next.customerId,
        payMode: next.payMode,
        deliveryMode: next.deliveryMode,
        deliveryDate: next.deliveryDate,
        transport: next.transport,
        deliveryPlace: next.deliveryPlace,
        remarks: next.remarks,
      ),
    ),
    optimistic: (cart) => cart.copyWith(checkout: next),
  );

  // One key per placement attempt, so a retry after a dropped connection can't place the order twice.
  Future<OrderPlaced> place(String key) async {
    await _queue;
    final generation = _generation;
    final placed = await ref.read(apiProvider).myOrders.placeOrder(idempotencyKey: key);
    refreshOrders(ref.invalidate);
    final cart = await _api.getCart();
    if (generation == _generation) state = AsyncData(cart);
    return placed;
  }

  Future<void> withdraw(OrderDetail order) async {
    await _queue;
    final generation = _generation;
    final cart = await ref
        .read(apiProvider)
        .myOrders
        .withdrawOrder(
          id: order.id,
          body: OrderVersion(version: order.version),
        );
    if (generation == _generation) state = AsyncData(cart);
    refreshOrders(ref.invalidate);
  }

  Future<void> _send(Future<Cart> Function() call, {Cart Function(Cart cart)? optimistic}) {
    final generation = _generation;
    final before = state.value;
    if (optimistic != null && before != null) state = AsyncData(optimistic(before));
    final run = _queue.then((_) async {
      // Queued before a company switch: dropped rather than sent with the new company's header.
      if (generation != _generation) return;
      try {
        final cart = await call();
        if (generation == _generation) state = AsyncData(cart);
      } catch (error) {
        if (generation == _generation) {
          final fresh = await _api.getCart().catchError((Object _) => before ?? _emptyCart);
          if (generation == _generation) state = AsyncData(fresh);
        }
        rethrow;
      }
    });
    _queue = run.then<void>((_) {}, onError: (Object _) {});
    return run;
  }
}

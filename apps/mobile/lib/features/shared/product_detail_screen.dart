import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/api/api_failure.dart';
import '../../core/api/generated/export.dart';
import '../../core/auth/session.dart';
import '../../core/domain/ordering.dart';
import '../../data/cart_repository.dart';
import '../../data/catalog_repository.dart';
import 'load_state.dart';
import 'sample_request_sheet.dart';

// One fabric: price and the quantity calculator (colour, size and GSM are no longer chosen). Adding goes to the cart, as in the prototype.
class ProductDetailScreen extends ConsumerStatefulWidget {
  const ProductDetailScreen({super.key, required this.id, required this.cartPath, this.atCheckout = false});

  final String id;
  final String cartPath;
  // The customer reads "+5% GST at checkout"; the agent just "+5% GST".
  final bool atCheckout;

  @override
  ConsumerState<ProductDetailScreen> createState() => _ProductDetailScreenState();
}

class _ProductDetailScreenState extends ConsumerState<ProductDetailScreen> {
  // A second tap during the round trip would add the quantity again.
  bool _busy = false;

  Future<void> _add(CatalogProduct p, CzQtyValue value) async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      await ref
          .read(cartProvider.notifier)
          .add(
            CartLineInput(
              productId: p.id,
              qty: value.qty,
              tan: value.tan,
              cutPiece: value.cutPiece,
              cutLen: value.cutLen,
            ),
          );
      if (!mounted) return;
      showCzToast(context, 'Added ${qtyText(value.qty)} ${unitAbbr(p.unit)} to cart');
      context.go(widget.cartPath);
    } catch (error) {
      if (mounted) showCzToast(context, ApiFailure.from(error).message, tone: CzToastTone.err);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final catalog = ref.watch(catalogProvider);
    final p = catalog.value == null ? null : productById(catalog.value!, widget.id);
    return CzScreen(
      header: CzMobileHeader(
        title: p?.name ?? 'Product',
        sub: p == null ? null : ((p.batchEnabled && p.batch.isNotEmpty) ? '${p.shortNo} · Batch ${p.batch}' : p.shortNo),
        onBack: context.pop,
      ),
      onRefresh: () => ref.refresh(catalogProvider.future),
      gap: 14,
      children: [
        LoadState(
          value: catalog,
          loading: const CzSkeletonDetail(items: 2),
          onRetry: () => ref.invalidate(catalogProvider),
          builder: (_) => p == null
              ? const CzEmptyState(icon: CzIcons.package, title: 'This fabric is no longer available')
              : _body(p),
        ),
      ],
    );
  }

  Widget _body(CatalogProduct p) {
    return CzStack(
      gap: 14,
      children: [
        CzProductImage(height: 150, url: p.imageUrl),
        Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.baseline,
              textBaseline: TextBaseline.alphabetic,
              spacing: 8,
              children: [
                CzText(inr(p.price), size: 24, weight: context.cz.font.wBold),
                Flexible(
                  child: CzText(
                    'per ${unitName(p.unit)} · +${qtyText(p.gstRate)}% GST${widget.atCheckout ? ' at checkout' : ''}',
                    size: 11.5,
                    tone: CzTextTone.soft,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 7),
            CzInline(
              gap: 6,
              children: [
                CzBadge('Wth ${qtyText(p.wth)}'),
                CzBadge(p.unit.json ?? 'Unknown', tone: CzBadgeTone.mute),
                if (p.batchEnabled && p.batch.isNotEmpty) CzBadge('Batch ${p.batch}', tone: CzBadgeTone.mute),
              ],
            ),
            if (p.description.isNotEmpty) ...[
              const SizedBox(height: 9),
              CzText(p.description, size: 12.5, tone: CzTextTone.mid, height: 1.55),
            ],
          ],
        ),
        CzCard(
          child: CzStack(
            gap: 13,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  CzText('Quantity', size: 11.5, weight: context.cz.font.wBold, tone: CzTextTone.mid),
                  const SizedBox(height: 9),
                  CzQtyPanel(
                    product: CzQtyProduct(
                      name: p.name,
                      price: p.price,
                      kilograms: p.unit == Unit.kgs,
                      unitLabel: unitAbbr(p.unit),
                      shortNo: p.shortNo,
                    ),
                    onConfirm: (value) => _add(p, value),
                    busy: _busy,
                  ),
                ],
              ),
            ],
          ),
        ),
        CzButton(
          label: 'Request sample swatch',
          icon: CzIcons.flaskConical,
          variant: CzButtonVariant.secondary,
          full: true,
          onPressed: () {
            final user = ref.read(currentUserProvider);
            showSampleRequestSheet(
              context,
              agent: user?.role == Role.agent,
              initialProductIds: [p.id],
            );
          },
        ),
      ],
    );
  }
}

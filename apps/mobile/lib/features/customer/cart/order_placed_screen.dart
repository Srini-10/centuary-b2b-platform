import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

class OrderPlacedScreen extends StatelessWidget {
  const OrderPlacedScreen({super.key, required this.id, required this.ref, this.also = ''});

  final String id;
  final String ref;
  // A cart holding fabrics of more than one mill is placed as one order each (A11).
  final String also;

  @override
  Widget build(BuildContext context) {
    return CzSuccessState(
      title: 'Order placed',
      actions: [
        CzButton(label: 'Back home', variant: CzButtonVariant.outline, onPressed: () => context.go('/c/home')),
        CzButton(label: 'Track order', icon: CzIcons.fileText, onPressed: () => context.go('/c/orders/$id')),
      ],
      children: [
        Column(
          children: [
            const CzText('Your order number is', size: 13, tone: CzTextTone.mid, height: 1.55, align: TextAlign.center),
            CzText(ref, size: 17, weight: 800, tone: CzTextTone.primary, mono: true),
            if (also.isNotEmpty) CzText('Also placed as $also', size: 12.5, tone: CzTextTone.mid, height: 1.55, align: TextAlign.center),
          ],
        ),
        const CzMeasure(
          width: 260,
          child: CzText(
            'It is now with Centuary for approval. You can edit or cancel until it is approved.',
            size: 12,
            tone: CzTextTone.soft,
            height: 1.5,
            align: TextAlign.center,
          ),
        ),
      ],
    );
  }
}

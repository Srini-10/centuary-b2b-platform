import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

// Shows the REQ number; the prototype labelled the ORD number as the request number.
class RequestSentScreen extends StatelessWidget {
  const RequestSentScreen({super.key, required this.request, required this.business});

  final String request;
  final String business;

  @override
  Widget build(BuildContext context) {
    return CzSuccessState(
      title: 'Request sent',
      actionsGap: 8,
      actions: [
        CzButton(label: 'New order', variant: CzButtonVariant.outline, onPressed: () => context.go('/a/products')),
        CzButton(label: 'View orders', icon: CzIcons.clipboardList, onPressed: () => context.go('/a/orders')),
      ],
      children: [
        CzText('For $business', size: 13, tone: CzTextTone.mid),
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const CzText('Request number ', size: 12, tone: CzTextTone.mid),
            CzText(request, size: 12, weight: 800, tone: CzTextTone.primary, mono: true),
          ],
        ),
        const CzMeasure(
          width: 265,
          child: CzText(
            'Centuary admin will review it and issue an order number on approval.',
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

import 'package:flutter/widgets.dart';

import '../foundations/cz_seller.dart';
import '../theme/cz_theme.dart';

// The mill's name, address and GSTIN heading an invoice sheet; the customer's sheet sets it half a point smaller.
class CzSellerBox extends StatelessWidget {
  const CzSellerBox({super.key, this.compact = false, this.name = CzSeller.name, this.addr = CzSeller.addr, this.gstin = CzSeller.gstin});

  final bool compact;
  // The letterhead of the company that raised the document; the platform's own by default.
  final String name;
  final String addr;
  final String gstin;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final size = compact ? 11.0 : 11.5;
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: c.bgSubtle,
        border: Border.all(color: c.border),
        borderRadius: BorderRadius.circular(t.radius.input + (compact ? 2 : 0)),
      ),
      child: Text.rich(
        TextSpan(
          children: [
            TextSpan(
              text: '$name\n',
              style: czTextStyle(size: size + 1, weight: t.font.wBold, color: c.text, height: 1.6),
            ),
            TextSpan(text: '$addr\nGSTIN: $gstin'),
          ],
        ),
        style: czTextStyle(size: size, weight: 400, color: c.textMid, height: 1.6),
      ),
    );
  }
}

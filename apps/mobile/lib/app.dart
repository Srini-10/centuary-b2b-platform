import 'dart:math' as math;

import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'core/router/router.dart';
import 'core/settings/settings.dart';
import 'core/sync/sync_manager.dart';

class CentuaryApp extends ConsumerWidget {
  const CentuaryApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final settings = ref.watch(settingsProvider);
    return MaterialApp.router(
      title: 'Centuary',
      debugShowCheckedModeBanner: false,
      theme: CzTheme.data(CzTokens.of(settings.theme, dark: false)),
      darkTheme: CzTheme.data(CzTokens.of(settings.theme, dark: true)),
      themeMode: settings.mode,
      routerConfig: ref.watch(routerProvider),
      // Toasts keep to the same text-size limit as the screens they sit over; wide web screens show a 390px phone frame.
      builder: (context, child) {
        final content = MediaQuery.withClampedTextScaling(
          maxScaleFactor: 1.3,
          child: CzToaster(child: AppSyncScope(child: child!)),
        );
        if (!kIsWeb) return content;
        final mq = MediaQuery.of(context);
        if (mq.size.width <= 440) return content;
        final dark = Theme.of(context).brightness == Brightness.dark;
        final rounded = mq.size.height >= 700;
        final frameWidth = 390.0;
        final frameHeight = rounded ? math.min(mq.size.height - 32, 860.0) : mq.size.height;
        return ColoredBox(
          color: dark ? const Color(0xFF0E1015) : const Color(0xFFE9ECF1),
          child: Center(
            child: Container(
              width: frameWidth,
              height: frameHeight,
              decoration: BoxDecoration(
                borderRadius: rounded ? BorderRadius.circular(28) : BorderRadius.zero,
                border: rounded
                    ? Border.all(color: dark ? const Color(0xFF2B2F3A) : const Color(0xFFD0D5DD), width: 1)
                    : null,
                boxShadow: rounded
                    ? [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: dark ? 0.55 : 0.14),
                          blurRadius: 36,
                          offset: const Offset(0, 14),
                        ),
                      ]
                    : null,
              ),
              clipBehavior: rounded ? Clip.antiAlias : Clip.none,
              child: MediaQuery(
                data: mq.copyWith(
                  size: Size(frameWidth, frameHeight),
                  padding: EdgeInsets.zero,
                  viewPadding: EdgeInsets.zero,
                ),
                child: content,
              ),
            ),
          ),
        );
      },
    );
  }
}

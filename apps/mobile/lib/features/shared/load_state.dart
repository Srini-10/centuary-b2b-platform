import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api/api_failure.dart';

// First load shows a skeleton, a failure offers a retry; a refresh keeps the current data on screen, with a note when it
// failed.
class LoadState<T> extends StatelessWidget {
  const LoadState({super.key, required this.value, required this.onRetry, required this.builder, this.loading});

  final AsyncValue<T> value;
  final VoidCallback onRetry;
  final Widget Function(T data) builder;
  final Widget? loading;

  @override
  Widget build(BuildContext context) {
    if (value.hasValue) {
      final data = builder(value.requireValue);
      if (!value.hasError || value.isLoading) return data;
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        spacing: 10,
        children: [
          CzNotice(
            "Couldn't refresh: ${ApiFailure.from(value.error!).message}",
            icon: CzIcons.alertTriangle,
            tone: CzNoticeTone.error,
            small: true,
          ),
          data,
        ],
      );
    }
    if (value.hasError) {
      return CzEmptyState(
        icon: CzIcons.alertTriangle,
        title: "Couldn't load this",
        body: ApiFailure.from(value.error!).message,
        action: CzButton(
          label: 'Try again',
          variant: CzButtonVariant.outline,
          size: CzButtonSize.sm,
          icon: CzIcons.rotateCcw,
          onPressed: onRetry,
        ),
      );
    }
    return loading ?? const CzSkeletonCard();
  }
}

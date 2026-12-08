import 'dart:math';

// A fresh key per placement attempt; the API returns the same order if the request is retried.
String newIdempotencyKey() {
  final random = Random.secure();
  return List.generate(16, (_) => random.nextInt(256).toRadixString(16).padLeft(2, '0')).join();
}

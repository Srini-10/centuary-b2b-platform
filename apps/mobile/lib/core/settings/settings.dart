import 'package:cz_ui/cz_ui.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../api/generated/export.dart';

abstract final class PrefKeys {
  static const theme = 'cz.theme';
  static const mode = 'cz.mode';
  static const role = 'cz.role';
  static const installed = 'cz.installed';
  // The company each agent login last worked in, as a JSON map of user id to company id.
  static const company = 'cz.company';
  static const webSession = 'cz.web_session';
  static const all = {theme, mode, role, installed, company, webSession};
}

final preferencesProvider = Provider<SharedPreferencesWithCache>(
  (ref) => throw UnimplementedError('Overridden in main'),
);

final clockProvider = Provider<DateTime Function()>((ref) => DateTime.now);

class Settings {
  const Settings({required this.theme, required this.mode, required this.role});

  final CzThemeKey theme;
  final ThemeMode mode;
  final AppRole role;
}

final settingsProvider = NotifierProvider<SettingsController, Settings>(SettingsController.new);

class SettingsController extends Notifier<Settings> {
  SharedPreferencesWithCache get _prefs => ref.read(preferencesProvider);

  @override
  Settings build() {
    final prefs = ref.watch(preferencesProvider);
    return Settings(
      theme: CzThemeKey.values.asNameMap()[prefs.getString(PrefKeys.theme)] ?? CzThemeKey.professional,
      mode: ThemeMode.values.asNameMap()[prefs.getString(PrefKeys.mode)] ?? ThemeMode.system,
      role: AppRole.values.asNameMap()[prefs.getString(PrefKeys.role)] ?? AppRole.customer,
    );
  }

  Future<void> setTheme(CzThemeKey theme) async {
    state = Settings(theme: theme, mode: state.mode, role: state.role);
    await _prefs.setString(PrefKeys.theme, theme.name);
  }

  Future<void> setMode(ThemeMode mode) async {
    state = Settings(theme: state.theme, mode: mode, role: state.role);
    await _prefs.setString(PrefKeys.mode, mode.name);
  }

  Future<void> setRole(AppRole role) async {
    state = Settings(theme: state.theme, mode: state.mode, role: role);
    await _prefs.setString(PrefKeys.role, role.name);
  }
}

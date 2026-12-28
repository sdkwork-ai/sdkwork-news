import 'package:flutter/material.dart'; // ignore: deprecated_member_use
import 'package:sdkwork_settings_flutter/sdkwork_settings_flutter.dart';

import '../controllers/account_controller.dart';
import '../settings/news_settings_catalog.dart';
import '../settings/news_settings_store.dart';
import 'news_settings_screen.dart';

/// News settings surface for the account tab.
///
/// Owns the shared settings controller (catalog, store, draft values, dirty
/// tracking, validation, auto/manual save) and renders it with the News-owned
/// screen that follows the H5 mobile settings center (baseline §3.25).
class NewsSettingsPage extends StatefulWidget {
  const NewsSettingsPage({
    super.key,
    required this.controller,
    required this.onBack,
    this.headerActions,
    this.initialSectionId,
    this.onAction,
    this.slots,
  });

  final AccountController controller;
  final List<Widget>? headerActions;
  final String? initialSectionId;
  final VoidCallback onBack;
  final ValueChanged<String>? onAction;
  final SdkworkSettingsSlotRegistry? slots;

  @override
  State<NewsSettingsPage> createState() => _NewsSettingsPageState();
}

class _NewsSettingsPageState extends State<NewsSettingsPage> {
  late final SdkworkSettingsController _settingsController =
      SdkworkSettingsController(
    catalog: buildNewsSettingsCatalog(),
    store: NewsAccountSettingsStore(widget.controller),
    query: const SdkworkSettingsQuery(
      appId: 'sdkwork-news',
      scope: SdkworkSettingsScope.user,
    ),
  );

  @override
  void dispose() {
    _settingsController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final strings = Localizations.localeOf(context).languageCode == 'en'
        ? const SdkworkSettingsStrings()
        : SdkworkSettingsStrings.chinese;
    return NewsSettingsScreen(
      controller: _settingsController,
      headerActions: widget.headerActions,
      initialSectionId: widget.initialSectionId,
      slots: widget.slots,
      strings: strings,
      onAction: (settingId, setting, _) {
        final action = setting.metadata['action'] ?? settingId;
        widget.onAction?.call(action);
      },
      onBack: widget.onBack,
    );
  }
}

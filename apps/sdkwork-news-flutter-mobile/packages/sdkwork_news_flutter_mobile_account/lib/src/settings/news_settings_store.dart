import 'package:sdkwork_settings_flutter/sdkwork_settings_flutter.dart';

import '../controllers/account_controller.dart';
import '../models/account_preferences.dart';

/// Bridges the shared settings store port onto the News account preferences so
/// the settings center and the account pages read and write one source truth.
class NewsAccountSettingsStore implements SdkworkSettingsStore {
  NewsAccountSettingsStore(this.controller);

  final AccountController controller;

  @override
  Future<Map<String, Object?>?> load(SdkworkSettingsQuery query) async {
    final preferences = controller.preferences;
    return <String, Object?>{
      'appearance.theme': preferences.appearance.name,
      'appearance.accent': preferences.accent,
      'language.locale': preferences.localeTag,
      'news.reading.auto-summary': true,
      'notifications.enabled': preferences.notificationsEnabled,
      'news.notifications.breaking': preferences.breakingNews,
      'news.notifications.agent-digests': preferences.agentDigests,
      'news.notifications.quiet-hours': preferences.quietHours,
      'privacy.personalization': preferences.personalizedNews,
      'privacy.analytics': preferences.analytics,
      'news.privacy.agent-learning': preferences.agentLearning,
      'news.storage.wifi-only': preferences.offlineWifiOnly,
      ...preferences.extraSettings,
    };
  }

  static const _knownSettingIds = <String>{
    'appearance.theme',
    'appearance.accent',
    'language.locale',
    'news.reading.auto-summary',
    'notifications.enabled',
    'news.notifications.breaking',
    'news.notifications.agent-digests',
    'news.notifications.quiet-hours',
    'privacy.personalization',
    'privacy.analytics',
    'news.privacy.agent-learning',
    'news.storage.wifi-only',
  };

  @override
  Future<void> save(
    SdkworkSettingsQuery query,
    Map<String, Object?> values,
    List<String> changedSettingIds,
  ) async {
    await controller.updatePreferences((current) {
      return current.copyWith(
        appearance: _appearance(values['appearance.theme']),
        accent: _accent(values['appearance.accent'], current.accent),
        localeTag: _string(values['language.locale'], current.localeTag),
        notificationsEnabled: _boolean(
          values['notifications.enabled'],
          current.notificationsEnabled,
        ),
        breakingNews: _boolean(
          values['news.notifications.breaking'],
          current.breakingNews,
        ),
        agentDigests: _boolean(
          values['news.notifications.agent-digests'],
          current.agentDigests,
        ),
        quietHours: _boolean(
          values['news.notifications.quiet-hours'],
          current.quietHours,
        ),
        personalizedNews: _boolean(
          values['privacy.personalization'],
          current.personalizedNews,
        ),
        analytics: _boolean(
          values['privacy.analytics'],
          current.analytics,
        ),
        agentLearning: _boolean(
          values['news.privacy.agent-learning'],
          current.agentLearning,
        ),
        offlineWifiOnly: _boolean(
          values['news.storage.wifi-only'],
          current.offlineWifiOnly,
        ),
        extraSettings: <String, Object?>{
          for (final entry in values.entries)
            if (!_knownSettingIds.contains(entry.key) &&
                entry.value != null)
              entry.key: entry.value!,
        },
      );
    });
  }

  @override
  Future<void> reset(
    SdkworkSettingsQuery query, {
    List<String>? settingIds,
  }) async {
    await controller.updatePreferences((current) {
      return current.copyWith(
        appearance: AccountAppearance.system,
        accent: 'blue',
        localeTag: 'zh-CN',
        notificationsEnabled: true,
        breakingNews: true,
        agentDigests: true,
        quietHours: false,
        personalizedNews: true,
        analytics: false,
        agentLearning: true,
        offlineWifiOnly: true,
        extraSettings: const <String, Object?>{},
      );
    });
  }

  AccountAppearance _appearance(Object? value) {
    return AccountAppearance.values.firstWhere(
      (candidate) => candidate.name == value,
      orElse: () => AccountAppearance.system,
    );
  }

  String _accent(Object? value, String fallback) {
    const supported = <String>['blue', 'cyan', 'violet', 'emerald', 'amber'];
    return value is String && supported.contains(value) ? value : fallback;
  }

  String _string(Object? value, String fallback) {
    return value is String && value.isNotEmpty ? value : fallback;
  }

  bool _boolean(Object? value, bool fallback) {
    return value is bool ? value : fallback;
  }
}

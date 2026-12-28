import 'dart:async';

import 'package:flutter/material.dart'; // ignore: deprecated_member_use
import 'package:sdkwork_news_flutter_mobile_commons/sdkwork_news_flutter_mobile_commons.dart';

import '../controllers/account_controller.dart';
import '../models/account_profile.dart';
import 'account_detail_page.dart';
import 'news_settings_page.dart';

const Map<String, AccountDetailKind> _settingsActionKinds = {
  'open-profile': AccountDetailKind.profile,
  'open-account-security': AccountDetailKind.security,
  'open-devices': AccountDetailKind.devices,
  'open-subscription': AccountDetailKind.subscription,
  'open-usage': AccountDetailKind.usage,
  'open-offline-downloads': AccountDetailKind.offline,
  'open-help': AccountDetailKind.help,
  'open-about': AccountDetailKind.about,
  'open-terms': AccountDetailKind.about,
  'open-privacy-policy': AccountDetailKind.about,
};

class AccountPage extends StatefulWidget {
  const AccountPage({
    super.key,
    required this.controller,
    this.locale = const Locale('zh', 'CN'),
    this.onLocaleChanged,
    this.onSecondaryPageChanged,
    this.onSignOut,
    this.demoMode = false,
  });

  final AccountController controller;
  final Locale locale;
  final ValueChanged<Locale>? onLocaleChanged;
  final ValueChanged<bool>? onSecondaryPageChanged;
  final Future<void> Function()? onSignOut;
  final bool demoMode;

  @override
  State<AccountPage> createState() => _AccountPageState();
}

class _AccountPageState extends State<AccountPage> {
  AccountDetailKind? _selectedDetail;
  bool _signingOut = false;

  @override
  void initState() {
    super.initState();
    widget.controller.initialize();
  }

  Future<void> _handleSignOut() async {
    if (_signingOut) return;
    setState(() => _signingOut = true);
    try {
      await widget.onSignOut?.call();
    } finally {
      if (mounted) setState(() => _signingOut = false);
    }
  }

  void _handleSettingsAction(String action, NewsStrings strings) {
    if (action == 'sign-out') {
      unawaited(_handleSignOut());
      return;
    }
    if (action == 'clear-cache') {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(strings.text('account.cacheCleared'))),
      );
      return;
    }
    if (action == 'reset-settings') {
      unawaited(widget.controller.resetSettings());
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(strings.text('account.settingsReset'))),
      );
      return;
    }
    final kind = _settingsActionKinds[action];
    if (kind != null) {
      setState(() => _selectedDetail = kind);
    }
  }

  void _openDetail(AccountDetailKind kind) {
    setState(() => _selectedDetail = kind);
    widget.onSecondaryPageChanged?.call(true);
  }

  void _closeDetail() {
    setState(() => _selectedDetail = null);
    widget.onSecondaryPageChanged?.call(false);
  }

  @override
  void dispose() {
    widget.onSecondaryPageChanged?.call(false);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: widget.controller,
      builder: (context, _) {
        final strings = NewsStrings.of(context);
        final profile = widget.controller.profile;
        if (_selectedDetail == AccountDetailKind.settings && profile != null) {
          return NewsSettingsPage(
            controller: widget.controller,
            onBack: _closeDetail,
            onAction: (action) => _handleSettingsAction(action, strings),
          );
        }
        if (_selectedDetail != null && profile != null) {
          return AccountDetailPage(
            controller: widget.controller,
            kind: _selectedDetail!,
            profile: profile,
            locale: widget.locale,
            onBack: _closeDetail,
            onLocaleChanged: widget.onLocaleChanged,
            demoMode: widget.demoMode,
          );
        }
        return SafeArea(
          bottom: false,
          child: ColoredBox(
            color: NewsPalette.bg,
            child: Column(
              children: [
                _AccountHeader(
                  onOpenSettings: () =>
                      _openDetail(AccountDetailKind.settings),
                  strings: strings,
                ),
                Expanded(
                  child: profile == null
                      ? widget.controller.errorMessage == null
                          ? const Center(child: CircularProgressIndicator())
                          : _AccountLoadFailure(
                              message: strings.text('account.loadFailed'),
                              retryLabel: strings.text('common.retry'),
                              onRetry: widget.controller.retry,
                            )
                      : ListView(
                          key: const PageStorageKey('account'),
                          padding: EdgeInsets.fromLTRB(
                            14,
                            12,
                            14,
                            28 + MediaQuery.paddingOf(context).bottom,
                          ),
                          children: [
                            _ProfileRow(
                              profile: profile,
                              demoMode: widget.demoMode,
                              onTap: () =>
                                  _openDetail(AccountDetailKind.profile),
                              strings: strings,
                            ),
                            _AvailabilityCards(
                              onOpenSubscription: () =>
                                  _openDetail(AccountDetailKind.subscription),
                              onOpenUsage: () =>
                                  _openDetail(AccountDetailKind.usage),
                              strings: strings,
                            ),
                            _AccountGroup(
                              title: strings.text('account.contentData'),
                              rows: [
                                _AccountRowData(
                                  icon: Icons.bookmark_border_rounded,
                                  label: strings.text('account.favorites'),
                                  value: _countLabel(
                                    profile.favoriteCount,
                                    strings,
                                  ),
                                  onTap: () =>
                                      _openDetail(AccountDetailKind.saved),
                                ),
                                _AccountRowData(
                                  icon: Icons.history_rounded,
                                  label: strings.text('account.history'),
                                  value: _countLabel(
                                    profile.historyCount,
                                    strings,
                                  ),
                                  onTap: () =>
                                      _openDetail(AccountDetailKind.history),
                                ),
                                _AccountRowData(
                                  icon: Icons.download_outlined,
                                  label: strings.text('account.offline'),
                                  value: _countLabel(
                                    profile.offlineCount,
                                    strings,
                                  ),
                                  onTap: () =>
                                      _openDetail(AccountDetailKind.offline),
                                ),
                                _AccountRowData(
                                  icon: Icons.bar_chart_rounded,
                                  label: strings.text('account.usage'),
                                  value: strings.text('account.thisMonth'),
                                  onTap: () =>
                                      _openDetail(AccountDetailKind.usage),
                                ),
                              ],
                            ),
                            _AccountGroup(
                              title: strings.text('account.preferences'),
                              rows: [
                                _AccountRowData(
                                  icon: Icons.tune_rounded,
                                  label: strings.text('account.settings'),
                                  value:
                                      strings.text('account.settingsValue'),
                                  onTap: () =>
                                      _openDetail(AccountDetailKind.settings),
                                ),
                              ],
                            ),
                            _AccountGroup(
                              title: strings.text('account.security'),
                              rows: [
                                _AccountRowData(
                                  icon: Icons.key_rounded,
                                  label: strings.text('account.accountSecurity'),
                                  value: strings.text('account.changePassword'),
                                  onTap: () =>
                                      _openDetail(AccountDetailKind.security),
                                ),
                                _AccountRowData(
                                  icon: Icons.devices_outlined,
                                  label: strings.text('account.devices'),
                                  value: strings.text('account.devicesValue'),
                                  onTap: () =>
                                      _openDetail(AccountDetailKind.devices),
                                ),
                                _AccountRowData(
                                  icon: Icons.help_outline_rounded,
                                  label: strings.text('account.help'),
                                  value: strings.text('account.helpValue'),
                                  onTap: () =>
                                      _openDetail(AccountDetailKind.help),
                                ),
                                _AccountRowData(
                                  icon: Icons.info_outline_rounded,
                                  label: strings.text('account.about'),
                                  value: strings.text('account.aboutValue'),
                                  onTap: () =>
                                      _openDetail(AccountDetailKind.about),
                                ),
                              ],
                            ),
                            const SizedBox(height: 21),
                            _AccountFooter(
                              demoMode: widget.demoMode,
                              onSignOut: widget.onSignOut == null
                                  ? null
                                  : () => unawaited(_handleSignOut()),
                              signingOut: _signingOut,
                              strings: strings,
                            ),
                          ],
                        ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _AccountFooter extends StatelessWidget {
  const _AccountFooter({
    required this.demoMode,
    required this.onSignOut,
    required this.signingOut,
    required this.strings,
  });

  final bool demoMode;
  final VoidCallback? onSignOut;
  final bool signingOut;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    final version = StringBuffer(strings.text('account.footerVersion'));
    if (demoMode) version.write(strings.text('account.demoSuffix'));
    return Container(
      constraints: const BoxConstraints(minHeight: 68),
      padding: const EdgeInsets.only(top: 12),
      decoration: BoxDecoration(
        border: Border(top: BorderSide(color: NewsPalette.lineSoft)),
      ),
      child: Row(
        children: [
          TextButton.icon(
            key: const ValueKey('account.signout'),
            onPressed: onSignOut == null || signingOut ? null : onSignOut,
            icon: const Icon(Icons.logout_rounded, size: 15),
            label: Text(
              signingOut
                  ? strings.text('account.signingOut')
                  : demoMode
                      ? strings.text('account.signOutDemo')
                      : strings.text('account.signOut'),
            ),
            style: TextButton.styleFrom(
              foregroundColor: NewsPalette.dangerStrong,
              padding: const EdgeInsets.symmetric(horizontal: 8),
              minimumSize: const Size(0, 34),
              textStyle: const TextStyle(fontSize: 10),
            ),
          ),
          const Spacer(),
          Text(
            version.toString(),
            style: TextStyle(color: NewsPalette.muted, fontSize: 8),
          ),
        ],
      ),
    );
  }
}

class _AccountHeader extends StatelessWidget {
  const _AccountHeader({required this.onOpenSettings, required this.strings});

  final VoidCallback onOpenSettings;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: const BoxConstraints(minHeight: 64),
      padding: const EdgeInsets.symmetric(horizontal: 16),
      decoration: BoxDecoration(
        color: NewsPalette.surface,
        border: Border(bottom: BorderSide(color: NewsPalette.line)),
      ),
      child: Row(
        children: [
          Expanded(
            child: Text(
              strings.text('account.title'),
              style: NewsTypography.pageTitle(22),
            ),
          ),
          Semantics(
            button: true,
            label: strings.text('account.settings'),
            child: SizedBox(
              width: 36,
              height: 36,
              child: IconButton(
                key: const ValueKey('account.settings.open'),
                padding: EdgeInsets.zero,
                tooltip: strings.text('account.settings'),
                onPressed: onOpenSettings,
                icon: Icon(
                  Icons.tune_rounded,
                  size: 20,
                  color: NewsPalette.ink,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ProfileRow extends StatelessWidget {
  const _ProfileRow({
    required this.profile,
    required this.demoMode,
    required this.onTap,
    required this.strings,
  });

  final AccountProfile profile;
  final bool demoMode;
  final VoidCallback onTap;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    final contact = profile.email?.isNotEmpty == true
        ? profile.email!
        : strings.text('account.noContact');
    return Semantics(
      button: true,
      child: InkWell(
        onTap: onTap,
        child: Container(
          constraints: const BoxConstraints(minHeight: 104),
          padding: const EdgeInsets.symmetric(horizontal: 3, vertical: 15),
          decoration: BoxDecoration(
            border: Border(bottom: BorderSide(color: NewsPalette.line)),
          ),
          child: Row(
            children: [
              Container(
                width: 56,
                height: 56,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: NewsPalette.accentSolid,
                  borderRadius: BorderRadius.circular(NewsRadii.panel),
                ),
                child: Text(
                  profile.initial,
                  style: TextStyle(
                    color: NewsPalette.onAccent,
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      profile.displayName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: NewsPalette.ink,
                        fontSize: 16,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      contact,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: NewsPalette.ink2,
                        fontSize: 10,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      demoMode
                          ? strings.text('account.identityDemo')
                          : strings.text('account.identityIam'),
                      style: TextStyle(
                        color: NewsPalette.muted,
                        fontSize: 8,
                      ),
                    ),
                  ],
                ),
              ),
              Icon(
                Icons.chevron_right_rounded,
                size: 18,
                color: NewsPalette.muted,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _AvailabilityCards extends StatelessWidget {
  const _AvailabilityCards({
    required this.onOpenSubscription,
    required this.onOpenUsage,
    required this.strings,
  });

  final VoidCallback onOpenSubscription;
  final VoidCallback onOpenUsage;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(top: 14, bottom: 20),
      child: Row(
        children: [
          Expanded(
            child: _AvailabilityCard(
              label: strings.text('account.subscriptionLabel'),
              value: strings.text('account.enterprise'),
              hint: strings.text('account.manage'),
              icon: Icons.workspace_premium_outlined,
              onTap: onOpenSubscription,
            ),
          ),
          const SizedBox(width: 9),
          Expanded(
            child: _AvailabilityCard(
              label: strings.text('account.savedLabel'),
              value: strings.text('account.savedValue'),
              hint: strings.text('account.viewUsage'),
              icon: Icons.schedule_rounded,
              onTap: onOpenUsage,
            ),
          ),
        ],
      ),
    );
  }
}

class _AvailabilityCard extends StatelessWidget {
  const _AvailabilityCard({
    required this.label,
    required this.value,
    required this.hint,
    required this.icon,
    required this.onTap,
  });

  final String label;
  final String value;
  final String hint;
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: '$label $value',
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(NewsRadii.input),
        child: Container(
          constraints: const BoxConstraints(minHeight: 58),
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            color: NewsPalette.surface,
            borderRadius: BorderRadius.circular(NewsRadii.input),
            border: Border.all(color: NewsPalette.line),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(icon, size: 13, color: NewsPalette.accent),
                  const SizedBox(width: 5),
                  Text(
                    label,
                    style: TextStyle(
                      color: NewsPalette.muted,
                      fontSize: 10,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Text(
                value,
                style: TextStyle(
                  color: NewsPalette.ink,
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                hint,
                style: TextStyle(color: NewsPalette.muted, fontSize: 8),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _AccountRowData {
  const _AccountRowData({
    required this.icon,
    required this.label,
    this.value,
    this.onTap,
  });

  final IconData icon;
  final String label;
  final String? value;
  final VoidCallback? onTap;
}

class _AccountGroup extends StatelessWidget {
  const _AccountGroup({required this.title, required this.rows});

  final String title;
  final List<_AccountRowData> rows;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 17),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(bottom: 7),
            child: Text(
              title,
              style: TextStyle(color: NewsPalette.ink2, fontSize: 10),
            ),
          ),
          ClipRRect(
            borderRadius: BorderRadius.circular(NewsRadii.input),
            child: ColoredBox(
              color: NewsPalette.surface,
              child: Column(
                children: [
                  for (var index = 0; index < rows.length; index += 1)
                    _AccountRow(
                      row: rows[index],
                      showDivider: index < rows.length - 1,
                    ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _AccountRow extends StatelessWidget {
  const _AccountRow({required this.row, required this.showDivider});

  final _AccountRowData row;
  final bool showDivider;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: row.label,
      child: InkWell(
        onTap: row.onTap,
        child: Container(
          constraints: const BoxConstraints(minHeight: 49),
          padding: const EdgeInsets.symmetric(horizontal: 11),
          decoration: BoxDecoration(
            border: showDivider
                ? Border(bottom: BorderSide(color: NewsPalette.line))
                : null,
          ),
          child: Row(
            children: [
              Container(
                width: 28,
                height: 28,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: NewsPalette.surfaceSunken,
                  borderRadius: BorderRadius.circular(NewsRadii.xs),
                ),
                child: Icon(row.icon, size: 16, color: NewsPalette.ink2),
              ),
              const SizedBox(width: 9),
              Expanded(
                child: Text(
                  row.label,
                  style: TextStyle(color: NewsPalette.ink, fontSize: 10),
                ),
              ),
              if (row.value != null)
                ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 150),
                  child: Text(
                    row.value!,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    textAlign: TextAlign.right,
                    style: TextStyle(
                      color: NewsPalette.muted,
                      fontSize: 8,
                    ),
                  ),
                ),
              const SizedBox(width: 4),
              Icon(
                Icons.chevron_right_rounded,
                size: 15,
                color: NewsPalette.faint,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

String _countLabel(int? value, NewsStrings strings) =>
    value == null ? strings.text('common.unavailable') : '$value';

class _AccountLoadFailure extends StatelessWidget {
  const _AccountLoadFailure({
    required this.message,
    required this.retryLabel,
    required this.onRetry,
  });

  final String message;
  final String retryLabel;
  final Future<void> Function() onRetry;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      container: true,
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 410),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 40),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                Icons.wifi_off_rounded,
                size: 23,
                color: NewsPalette.muted,
              ),
              const SizedBox(height: 12),
              Text(
                message,
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: NewsPalette.ink,
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 12),
              OutlinedButton.icon(
                onPressed: onRetry,
                style: OutlinedButton.styleFrom(
                  minimumSize: const Size(0, 32),
                  padding: const EdgeInsets.symmetric(horizontal: 14),
                  side: BorderSide(color: NewsPalette.line),
                  foregroundColor: NewsPalette.ink2,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(NewsRadii.search),
                  ),
                  textStyle: TextStyle(fontSize: 11),
                ),
                icon: const Icon(Icons.refresh_rounded, size: 14),
                label: Text(retryLabel),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

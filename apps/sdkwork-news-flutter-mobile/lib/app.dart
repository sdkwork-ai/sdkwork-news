import 'dart:async';

import 'package:flutter/material.dart'; // ignore: deprecated_member_use
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:sdkwork_news_flutter_mobile_account/sdkwork_news_flutter_mobile_account.dart';
import 'package:sdkwork_news_flutter_mobile_ai_store/sdkwork_news_flutter_mobile_ai_store.dart';
import 'package:sdkwork_news_flutter_mobile_assistant/sdkwork_news_flutter_mobile_assistant.dart';
import 'package:sdkwork_news_flutter_mobile_comments/sdkwork_news_flutter_mobile_comments.dart';
import 'package:sdkwork_news_flutter_mobile_commons/sdkwork_news_flutter_mobile_commons.dart';
import 'package:sdkwork_news_flutter_mobile_news/sdkwork_news_flutter_mobile_news.dart';
import 'package:sdkwork_news_flutter_mobile_shell/sdkwork_news_flutter_mobile_shell.dart';

import 'bootstrap/runtime.dart';

const _newsLocaleFragments = <NewsLocaleFragment>[
  ...newsCommonsLocaleFragments,
  ...newsShellLocaleFragments,
  ...newsAssistantLocaleFragments,
  ...newsFeedLocaleFragments,
  ...newsCommentsLocaleFragments,
  ...newsAiStoreLocaleFragments,
  ...newsAccountLocaleFragments,
];

class NewsApp extends StatefulWidget {
  const NewsApp({super.key, required this.runtime});

  final NewsRuntime runtime;

  @override
  State<NewsApp> createState() => _NewsAppState();
}

class _NewsAppState extends State<NewsApp> {
  Locale _locale = const Locale('zh', 'CN');
  bool _signedOut = false;

  AccountController? get _accountController => widget.runtime.accountController;

  Future<void> _handleSignOut() async {
    await widget.runtime.signOut?.call();
    if (mounted) {
      setState(() => _signedOut = true);
    }
  }

  @override
  void initState() {
    super.initState();
    _accountController?.addListener(_syncAccountPreferences);
    unawaited(_accountController?.initialize());
  }

  void _syncAccountPreferences() {
    final localeTag = _accountController?.preferences.localeTag;
    if (localeTag == null) return;
    final next = localeTag == 'en-US'
        ? const Locale('en', 'US')
        : const Locale('zh', 'CN');
    if (_locale != next && mounted) {
      setState(() => _locale = next);
    }
  }

  void _selectLocale(Locale locale) {
    if (_locale == locale) {
      return;
    }
    setState(() => _locale = locale);
  }

  @override
  void dispose() {
    _accountController?.removeListener(_syncAccountPreferences);
    widget.runtime.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final accent = newsAccentFromId(_accountController?.preferences.accent);
    return AnimatedBuilder(
      animation: _accountController ?? const _NoopListenable(),
      builder: (context, _) => MaterialApp(
        debugShowCheckedModeBanner: false,
        title: 'SDKWork News',
        theme: NewsTheme.light(accent),
        darkTheme: NewsTheme.dark(accent),
        themeMode: _themeMode(_accountController?.preferences.appearance),
        builder: (context, child) {
          NewsPalette.apply(
            brightness: Theme.of(context).brightness,
            accent: accent,
          );
          final media = MediaQuery.of(context);
          return MediaQuery(
            data: media.copyWith(
              textScaler: TextScaler.linear(
                _newsTextScaleFactor(_accountController?.preferences),
              ),
            ),
            child: child ?? const SizedBox.shrink(),
          );
        },
        locale: _locale,
        supportedLocales: NewsStrings.supportedLocales,
        localizationsDelegates: const [
          NewsStringsDelegate(_newsLocaleFragments),
          GlobalMaterialLocalizations.delegate, // ignore: deprecated_member_use
          GlobalWidgetsLocalizations.delegate,
          // ignore: deprecated_member_use
          GlobalCupertinoLocalizations.delegate,
        ],
        home: widget.runtime.requiresSignIn || _signedOut
            ? NewsAuthRequiredPage(
                demoMode: widget.runtime.demoMode,
                onReenterDemo: widget.runtime.demoMode
                    ? () => setState(() => _signedOut = false)
                    : null,
              )
            : NewsMobileShell(
                controller: widget.runtime.shellController!,
                news: NewsFeedPage(
                  commentsRepository: widget.runtime.commentsRepository,
                  controller: widget.runtime.newsController!,
                  onSecondaryPageChanged:
                      widget.runtime.shellController!.setSecondaryPage,
                ),
                assistant: AssistantPage(
                  controller: widget.runtime.assistantController!,
                  onSecondaryPageChanged:
                      widget.runtime.shellController!.setSecondaryPage,
                ),
                store: AiStorePage(
                  controller: widget.runtime.storeController!,
                  onSecondaryPageChanged:
                      widget.runtime.shellController!.setSecondaryPage,
                ),
                account: AccountPage(
                  controller: widget.runtime.accountController!,
                  locale: _locale,
                  onLocaleChanged: _selectLocale,
                  onSecondaryPageChanged:
                      widget.runtime.shellController!.setSecondaryPage,
                  onSignOut: _handleSignOut,
                  demoMode: widget.runtime.demoMode,
                ),
              ),
      ),
    );
  }
}

ThemeMode _themeMode(AccountAppearance? appearance) => switch (appearance) {
      AccountAppearance.light => ThemeMode.light,
      AccountAppearance.dark => ThemeMode.dark,
      _ => ThemeMode.system,
    };

/// Applies the persisted `appearance.font-size` preference (baseline §3.25).
double _newsTextScaleFactor(AccountPreferences? preferences) {
  return switch (preferences?.extraSettings['appearance.font-size']) {
    'small' => 0.9,
    'large' => 1.15,
    _ => 1.0,
  };
}

class _NoopListenable implements Listenable {
  const _NoopListenable();

  @override
  void addListener(VoidCallback listener) {}

  @override
  void removeListener(VoidCallback listener) {}
}

class NewsAuthRequiredPage extends StatelessWidget {
  const NewsAuthRequiredPage({
    super.key,
    this.demoMode = false,
    this.onReenterDemo,
  });

  final bool demoMode;
  final VoidCallback? onReenterDemo;

  @override
  Widget build(BuildContext context) {
    final strings = NewsStrings.of(context);
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(28),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 58,
                  height: 58,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: NewsPalette.accentSolid,
                    borderRadius: BorderRadius.circular(NewsRadii.mark),
                  ),
                  child: const Icon(Icons.newspaper_rounded,
                      color: Colors.white, size: 30),
                ),
                const SizedBox(height: 18),
                Text(
                  strings.text('app.name'),
                  style: Theme.of(context)
                      .textTheme
                      .headlineSmall
                      ?.copyWith(fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 8),
                Text(
                  demoMode
                      ? strings.text('auth.demoSignedOut')
                      : strings.text('auth.required'),
                  textAlign: TextAlign.center,
                  style: NewsTypography.note(),
                ),
                if (demoMode) ...[
                  const SizedBox(height: 4),
                  Text(
                    strings.text('auth.demoSignedOutHint'),
                    textAlign: TextAlign.center,
                    style: NewsTypography.note(),
                  ),
                ],
                const SizedBox(height: 18),
                FilledButton.icon(
                  key: const ValueKey('auth.action'),
                  onPressed: demoMode
                      ? onReenterDemo
                      : () => ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text(
                                strings.text('auth.loginUnavailable'),
                              ),
                            ),
                          ),
                  icon: const Icon(Icons.login_rounded),
                  label: Text(
                    demoMode
                        ? strings.text('auth.reenterDemo')
                        : strings.text('auth.login'),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class NewsBootstrapFailureApp extends StatelessWidget {
  const NewsBootstrapFailureApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: NewsTheme.light(),
      home: Scaffold(
        body: SafeArea(
          child: Center(
            child: Padding(
              padding: const EdgeInsets.all(28),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 58,
                    height: 58,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: NewsPalette.accentSolid,
                      borderRadius: BorderRadius.circular(NewsRadii.mark),
                    ),
                    child: const Icon(Icons.newspaper_rounded,
                        color: Colors.white, size: 30),
                  ),
                  const SizedBox(height: 18),
                  Text(
                    'SDKWork 头条',
                    style: NewsTypography.pageTitle(22),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    '服务配置未就绪，请稍后重试或联系管理员。',
                    textAlign: TextAlign.center,
                    style: NewsTypography.note(),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

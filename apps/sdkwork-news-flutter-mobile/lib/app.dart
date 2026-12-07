import 'dart:async';

import 'package:flutter/material.dart';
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

  AccountController? get _accountController => widget.runtime.accountController;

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
    return AnimatedBuilder(
      animation: _accountController ?? const _NoopListenable(),
      builder: (context, _) => MaterialApp(
        debugShowCheckedModeBanner: false,
        title: 'SDKWork News',
        theme: NewsTheme.light(),
        darkTheme: NewsTheme.dark(),
        themeMode: _themeMode(_accountController?.preferences.appearance),
        builder: (context, child) {
          NewsPalette.applyBrightness(Theme.of(context).brightness);
          return child ?? const SizedBox.shrink();
        },
        locale: _locale,
        supportedLocales: NewsStrings.supportedLocales,
        localizationsDelegates: const [
          NewsStringsDelegate(_newsLocaleFragments),
          GlobalMaterialLocalizations.delegate,
          GlobalWidgetsLocalizations.delegate,
          GlobalCupertinoLocalizations.delegate,
        ],
        home: widget.runtime.requiresSignIn
            ? const NewsAuthRequiredPage()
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

class _NoopListenable implements Listenable {
  const _NoopListenable();

  @override
  void addListener(VoidCallback listener) {}

  @override
  void removeListener(VoidCallback listener) {}
}

class NewsAuthRequiredPage extends StatelessWidget {
  const NewsAuthRequiredPage({super.key});
  @override
  Widget build(BuildContext context) {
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
                    color: NewsPalette.primary,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: const Icon(Icons.newspaper_rounded,
                      color: Colors.white, size: 30),
                ),
                const SizedBox(height: 18),
                Text(
                  NewsStrings.of(context).text('app.name'),
                  style: Theme.of(context)
                      .textTheme
                      .headlineSmall
                      ?.copyWith(fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 8),
                Text(
                  NewsStrings.of(context).text('auth.required'),
                  textAlign: TextAlign.center,
                  style: const TextStyle(color: NewsPalette.muted),
                ),
                const SizedBox(height: 18),
                FilledButton.icon(
                  onPressed: () => ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(
                        NewsStrings.of(context).text('auth.loginUnavailable'),
                      ),
                    ),
                  ),
                  icon: const Icon(Icons.login_rounded),
                  label: Text(NewsStrings.of(context).text('auth.login')),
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
                      color: NewsPalette.primary,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: const Icon(Icons.newspaper_rounded,
                        color: Colors.white, size: 30),
                  ),
                  const SizedBox(height: 18),
                  const Text(
                    'SDKWork 头条',
                    style: TextStyle(
                      color: NewsPalette.ink,
                      fontSize: 22,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    '服务配置未就绪，请稍后重试或联系管理员。',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: NewsPalette.muted, height: 1.6),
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

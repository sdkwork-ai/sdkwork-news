import 'package:flutter/material.dart'; // ignore: deprecated_member_use
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sdkwork_news_flutter_mobile/app.dart';
import 'package:sdkwork_news_flutter_mobile/bootstrap/runtime.dart';
import 'package:sdkwork_news_flutter_mobile_account/sdkwork_news_flutter_mobile_account.dart';
import 'package:sdkwork_news_flutter_mobile_ai_store/sdkwork_news_flutter_mobile_ai_store.dart';
import 'package:sdkwork_news_flutter_mobile_assistant/sdkwork_news_flutter_mobile_assistant.dart';
import 'package:sdkwork_news_flutter_mobile_comments/sdkwork_news_flutter_mobile_comments.dart';
import 'package:sdkwork_news_flutter_mobile_commons/sdkwork_news_flutter_mobile_commons.dart';
import 'package:sdkwork_news_flutter_mobile_news/sdkwork_news_flutter_mobile_news.dart';
import 'package:sdkwork_news_flutter_mobile_shell/sdkwork_news_flutter_mobile_shell.dart';

const _testLocaleFragments = <NewsLocaleFragment>[
  ...newsCommonsLocaleFragments,
  ...newsShellLocaleFragments,
  ...newsAssistantLocaleFragments,
  ...newsFeedLocaleFragments,
  ...newsCommentsLocaleFragments,
  ...newsAiStoreLocaleFragments,
  ...newsAccountLocaleFragments,
];

void main() {
  test('clears a secondary page when switching primary tabs', () {
    final controller = NewsShellController();
    controller.setSecondaryPage(true);

    controller.select(NewsShellTab.assistant);

    expect(controller.activeTab, NewsShellTab.assistant);
    expect(controller.isSecondaryPage, isFalse);
  });

  testWidgets('renders the four-tab news-first shell', (tester) async {
    final runtime = NewsRuntime.demo();
    await tester.pumpWidget(NewsApp(runtime: runtime));
    await tester.pumpAndSettle();

    expect(find.byType(NavigationBar), findsOneWidget);
    expect(find.text('首页'), findsOneWidget);
    expect(find.text('助手'), findsOneWidget);
    expect(find.text('精选'), findsOneWidget);
    expect(find.text('我的'), findsOneWidget);
  });

  testWidgets('hides the bottom tab bar inside assistant conversations',
      (tester) async {
    final runtime = NewsRuntime.demo();
    await tester.pumpWidget(NewsApp(runtime: runtime));
    await tester.pumpAndSettle();

    await tester.tap(find.text('助手'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('市场雷达'));
    await tester.pumpAndSettle();
    expect(find.byType(NavigationBar), findsNothing);

    await tester.tap(find.byTooltip('返回'));
    await tester.pumpAndSettle();
    expect(find.byType(NavigationBar), findsOneWidget);
  });

  testWidgets('renders explicit unavailable states without demo fallback',
      (tester) async {
    final newsController =
        NewsFeedController(const UnavailableNewsFeedRepository());
    await tester.pumpWidget(
      _TestApp(child: NewsFeedPage(controller: newsController)),
    );
    await tester.pumpAndSettle();
    expect(
      find.text('新闻服务未连接'),
      findsOneWidget,
      reason: _visibleText(tester),
    );

    final storeController =
        AiStoreController(const UnavailableAiStoreRepository());
    await tester.pumpWidget(
      _TestApp(child: AiStorePage(controller: storeController)),
    );
    await tester.pumpAndSettle();
    expect(find.text('AI Store 暂不可用'), findsOneWidget);

    final accountController =
        AccountController(_UnavailableAccountRepository());
    await tester.pumpWidget(
      _TestApp(child: AccountPage(controller: accountController)),
    );
    await tester.pumpAndSettle();
    expect(find.text('账号信息暂不可用'), findsOneWidget);

    newsController.dispose();
    storeController.dispose();
    accountController.dispose();
  });

  testWidgets('loads feature-owned English locale fragments', (tester) async {
    final runtime = NewsRuntime.demo();
    await tester.pumpWidget(
      MaterialApp(
        locale: const Locale('en', 'US'),
        supportedLocales: NewsStrings.supportedLocales,
        localizationsDelegates: const [
          NewsStringsDelegate(_testLocaleFragments),
          GlobalMaterialLocalizations.delegate, // ignore: deprecated_member_use
          GlobalWidgetsLocalizations.delegate,
          // ignore: deprecated_member_use
          GlobalCupertinoLocalizations.delegate,
        ],
        home: NewsMobileShell(
          controller: runtime.shellController!,
          assistant: AssistantPage(controller: runtime.assistantController!),
          news: NewsFeedPage(controller: runtime.newsController!),
          store: AiStorePage(controller: runtime.storeController!),
          account: AccountPage(controller: runtime.accountController!),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(
      find.text('For you'),
      findsOneWidget,
      reason: _visibleText(tester),
    );
    expect(find.text('Home'), findsOneWidget);
    expect(find.text('Assistant'), findsOneWidget);
    expect(find.text('Discover'), findsOneWidget);
    expect(find.text('Account'), findsOneWidget);

    runtime.dispose();
  });

  testWidgets('switches locale from account settings', (tester) async {
    final runtime = NewsRuntime.demo();
    await tester.pumpWidget(NewsApp(runtime: runtime));
    await tester.pumpAndSettle();

    await tester.tap(find.text('我的'));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('account.settings.open')));
    await tester.pumpAndSettle();
    await tester.tap(find.text('语言与地区').first);
    await tester.pumpAndSettle();

    await tester.tap(find.text('语言'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('English (US)'));
    await tester.pumpAndSettle();
    await tester.pump(const Duration(seconds: 1));
    await tester.pumpAndSettle();

    expect(runtime.accountController!.preferences.localeTag, 'en-US');
    expect(find.byType(NavigationBar), findsNothing);
    // Detail back returns to the settings list (baseline §4.8).
    await tester.tap(find.byKey(const ValueKey('settings.back')));
    await tester.pumpAndSettle();
    expect(find.text('Settings'), findsOneWidget);
    expect(find.byType(NavigationBar), findsNothing);
    // List back closes settings and restores the tab bar.
    await tester.tap(find.byKey(const ValueKey('settings.back')));
    await tester.pumpAndSettle();

    expect(find.text('Home'), findsOneWidget);
    expect(find.text('Assistant'), findsOneWidget);
    expect(find.text('Discover'), findsOneWidget);
    expect(find.byTooltip('Settings'), findsOneWidget);
  });

  testWidgets('searches the Flutter news feed', (tester) async {
    final controller = NewsFeedController(DemoNewsFeedRepository());
    addTearDown(controller.dispose);
    await tester.pumpWidget(
      _TestApp(child: NewsFeedPage(controller: controller)),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const ValueKey('news.search.open')));
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('news.search.page')), findsOneWidget);
    expect(find.byKey(const ValueKey('news.search.back')), findsOneWidget);
    await tester.enterText(
      find.byKey(const ValueKey('news.search.input')),
      '供应链',
    );
    await tester.tap(find.byKey(const ValueKey('news.search.submit')));
    await tester.pumpAndSettle();

    expect(find.byKey(const ValueKey('news.search.page')), findsOneWidget);
    expect(find.text('“供应链”的搜索结果'), findsOneWidget);
    expect(find.text('全球供应链继续区域化，制造企业重新校准库存策略'), findsOneWidget);
    expect(find.text('AI Agent 开始进入企业核心工作流，评估标准正在改变'), findsNothing);
    expect(find.byKey(const ValueKey('news.search.clear')), findsOneWidget);
    expect(controller.query, isNull);
    expect(
      controller.articles.any(
        (article) => article.title == 'AI Agent 开始进入企业核心工作流，评估标准正在改变',
      ),
      isTrue,
    );

    await tester.tap(find.text('全球供应链继续区域化，制造企业重新校准库存策略'));
    await tester.pumpAndSettle();
    expect(find.text('资讯详情'), findsOneWidget);

    await tester.tap(find.byKey(const ValueKey('news.detail.back')));
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('news.search.page')), findsOneWidget);
    expect(find.byKey(const ValueKey('news.search.clear')), findsOneWidget);
  });

  testWidgets('opens news search as a separate route and restores the feed',
      (tester) async {
    final runtime = NewsRuntime.demo();
    await tester.pumpWidget(NewsApp(runtime: runtime));
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const ValueKey('news.search.open')));
    await tester.pumpAndSettle();

    expect(find.byKey(const ValueKey('news.search.page')), findsOneWidget);
    expect(find.text('SDKWork 头条'), findsNothing);
    expect(find.byType(NavigationBar), findsNothing);

    await tester.tap(find.byKey(const ValueKey('news.search.back')));
    await tester.pumpAndSettle();

    expect(find.byKey(const ValueKey('news.search.page')), findsNothing);
    expect(find.text('SDKWork 头条'), findsOneWidget);
    expect(find.byType(NavigationBar), findsOneWidget);
  });

  testWidgets('opens a news detail and hides the mobile tab bar',
      (tester) async {
    final runtime = NewsRuntime.demo();
    await tester.pumpWidget(NewsApp(runtime: runtime));
    await tester.pumpAndSettle();

    await tester.drag(
      find.byType(CustomScrollView),
      const Offset(0, -220),
    );
    await tester.pumpAndSettle();
    final lead = find.text(
      'AI Agent 开始进入企业核心工作流，评估标准正在改变',
    );
    await tester.ensureVisible(lead);
    await tester.tap(lead);
    await tester.pumpAndSettle();

    expect(find.byKey(const ValueKey('news.detail.back')), findsOneWidget);
    expect(find.text('资讯详情'), findsOneWidget);
    expect(find.byType(NavigationBar), findsNothing);
    // H5 renders the like count in both the detail header and the 54px action
    // bar, so the counter appears twice.
    expect(find.text('356'), findsNWidgets(2));

    await tester.tap(find.byKey(const ValueKey('news.detail.like')));
    await tester.pumpAndSettle();
    expect(find.byIcon(Icons.favorite_rounded), findsWidgets);
    expect(find.text('357'), findsNWidgets(2));

    await tester.tap(find.byKey(const ValueKey('news.detail.save')));
    await tester.pumpAndSettle();
    expect(find.byIcon(Icons.bookmark_rounded), findsOneWidget);

    await tester.tap(find.byKey(const ValueKey('news.detail.back')));
    await tester.pumpAndSettle();

    expect(find.byType(NavigationBar), findsOneWidget);
  });

  testWidgets('searches AI Store and completes its detail lifecycle',
      (tester) async {
    final runtime = NewsRuntime.demo();
    await tester.pumpWidget(NewsApp(runtime: runtime));
    await tester.pumpAndSettle();

    await tester.tap(find.byIcon(Icons.explore_outlined));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('store.search.open')));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byKey(const ValueKey('store.search.input')),
      'Data',
    );
    await tester.tap(find.byKey(const ValueKey('store.search.submit')));
    await tester.pumpAndSettle();

    expect(find.text('Data Brief'), findsOneWidget);
    expect(find.text('Deep Research'), findsNothing);
    await tester.tap(find.text('Data Brief'));
    await tester.pumpAndSettle();

    expect(find.byKey(const ValueKey('store.detail.back')), findsOneWidget);
    expect(find.byType(NavigationBar), findsNothing);
    await tester.tap(find.byKey(const ValueKey('store.detail.install')));
    await tester.pumpAndSettle();
    expect(
      runtime.storeController!.installedIds,
      contains('data-brief'),
    );

    await tester.tap(find.byKey(const ValueKey('store.detail.back')));
    await tester.pumpAndSettle();
    expect(find.byType(NavigationBar), findsOneWidget);
  });

  testWidgets('selects a Skill version from the installer sheet',
      (tester) async {
    final runtime = NewsRuntime.demo();
    await tester.pumpWidget(NewsApp(runtime: runtime));
    await tester.pumpAndSettle();

    await tester.tap(find.byIcon(Icons.explore_outlined));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Skills').first);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Financial Reader').first);
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const ValueKey('store.detail.selectVersion')));
    await tester.pumpAndSettle();
    expect(find.text('选择 Skill 版本'), findsOneWidget);
    expect(find.text('1.4.0'), findsOneWidget);

    await tester.tap(
      find.byKey(
        const ValueKey('store.skillSheet.artifact.financial-reader-1.4.0'),
      ),
    );
    await tester.pumpAndSettle();

    expect(
      runtime.storeController!.installedIds,
      contains('financial-reader'),
    );
    expect(find.byKey(const ValueKey('store.skillSheet')), findsNothing);
    expect(
        find.byKey(const ValueKey('store.detail.installed')), findsOneWidget);
  });

  testWidgets('applies the persisted appearance font-size preference',
      (tester) async {
    final runtime = NewsRuntime.demo();
    await runtime.accountController!.initialize();
    await runtime.accountController!.updatePreferences(
      (current) => current.copyWith(
        extraSettings: const <String, Object?>{
          'appearance.font-size': 'large',
        },
      ),
    );
    await tester.pumpWidget(NewsApp(runtime: runtime));
    await tester.pumpAndSettle();

    final context = tester.element(find.byType(NavigationBar).first);
    expect(MediaQuery.textScalerOf(context).scale(10), closeTo(11.5, 0.01));
  });

  testWidgets('opens account settings, persists a toggle, and hides tabs',
      (tester) async {
    final runtime = NewsRuntime.demo();
    await tester.pumpWidget(NewsApp(runtime: runtime));
    await tester.pumpAndSettle();

    await tester.tap(find.byIcon(Icons.person_outline_rounded));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('account.settings.open')));
    await tester.pumpAndSettle();

    expect(find.byType(NavigationBar), findsNothing);
    final notificationsSection = find.text('选择接收哪些动态以及接收方式。');
    await tester.scrollUntilVisible(
      notificationsSection,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.pumpAndSettle();
    await tester.tap(notificationsSection);
    await tester.pumpAndSettle();

    final toggle = find.byKey(const ValueKey('notifications.enabled'));
    expect(tester.widget<Semantics>(toggle).properties.toggled, isTrue);
    await tester.tap(toggle);
    await tester.pumpAndSettle();
    await tester.pump(const Duration(seconds: 1));
    await tester.pumpAndSettle();
    expect(runtime.accountController!.preferences.notificationsEnabled, false);
    expect(tester.widget<Semantics>(toggle).properties.toggled, isFalse);

    // Detail back returns to the settings list (baseline §4.8).
    await tester.tap(find.byKey(const ValueKey('settings.back')));
    await tester.pumpAndSettle();
    expect(find.byType(NavigationBar), findsNothing);
    // List back closes settings and restores the tab bar.
    await tester.tap(find.byKey(const ValueKey('settings.back')));
    await tester.pumpAndSettle();
    expect(find.byType(NavigationBar), findsOneWidget);
  });

  testWidgets('assistant digest actions update the conversation composer',
      (tester) async {
    final runtime = NewsRuntime.demo();
    await tester.pumpWidget(NewsApp(runtime: runtime));
    await tester.pumpAndSettle();

    await tester.tap(find.text('助手'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('市场雷达'));
    await tester.pumpAndSettle();
    final followUp = find.text('继续追问');
    await tester.scrollUntilVisible(
      followUp,
      160,
      scrollable: find.byType(Scrollable).last,
    );
    await tester.tap(followUp);
    await tester.pump();
    expect(
      find.text('请继续解释这项变化的影响，并列出需要验证的证据。'),
      findsOneWidget,
    );

    await tester.tap(find.text('完整分析'));
    await tester.pumpAndSettle();
    expect(find.text('收起分析'), findsOneWidget);
    expect(
      find.textContaining('进一步观察显示'),
      findsOneWidget,
    );
  });

  testWidgets('edits an assistant profile with simultaneous cron rules',
      (tester) async {
    final runtime = NewsRuntime.demo();
    await tester.pumpWidget(NewsApp(runtime: runtime));
    await tester.pumpAndSettle();

    await tester.tap(find.text('助手'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('市场雷达'));
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('助手设置'));
    await tester.pumpAndSettle();

    expect(find.text('30 8 * * *'), findsOneWidget);
    expect(find.text('0 18 * * *'), findsOneWidget);
    expect(find.text('30 17 * * 5'), findsOneWidget);
    expect(find.text('30 9 1 * *'), findsOneWidget);

    await tester.enterText(
      find.widgetWithText(TextField, '智能体名称'),
      '政策决策雷达',
    );
    await tester.enterText(
      find.widgetWithText(TextField, '可信来源'),
      '央行、国务院',
    );
    final save = find.widgetWithText(FilledButton, '保存设置');
    await tester.ensureVisible(save);
    await tester.tap(save);
    await tester.pumpAndSettle();

    expect(find.text('政策决策雷达'), findsOneWidget);
    expect(
      runtime.assistantController!.selectedAgent?.trustedSources,
      ['央行', '国务院'],
    );
  });

  testWidgets('signs out from the account footer and re-enters demo mode',
      (tester) async {
    final runtime = NewsRuntime.demo();
    await tester.pumpWidget(NewsApp(runtime: runtime));
    await tester.pumpAndSettle();

    await tester.tap(find.text('我的'));
    await tester.pumpAndSettle();
    final signOut = find.byKey(const ValueKey('account.signout'));
    await tester.scrollUntilVisible(
      signOut,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.pumpAndSettle();
    expect(find.textContaining('SDKWork News 0.1.0'), findsOneWidget);
    await tester.tap(signOut);
    await tester.pumpAndSettle();

    expect(find.text('演示账户已退出'), findsOneWidget);
    expect(find.byType(NavigationBar), findsNothing);
    await tester.tap(find.byKey(const ValueKey('auth.action')));
    await tester.pumpAndSettle();
    expect(find.byType(NavigationBar), findsOneWidget);
  });
}

class _TestApp extends StatelessWidget {
  const _TestApp({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) => MaterialApp(
        locale: const Locale('zh', 'CN'),
        supportedLocales: NewsStrings.supportedLocales,
        localizationsDelegates: const [
          NewsStringsDelegate(_testLocaleFragments),
          GlobalMaterialLocalizations.delegate, // ignore: deprecated_member_use
          GlobalWidgetsLocalizations.delegate,
          // ignore: deprecated_member_use
          GlobalCupertinoLocalizations.delegate,
        ],
        home: Scaffold(body: child),
      );
}

class _UnavailableAccountRepository implements AccountRepository {
  @override
  Future<AccountProfile> currentProfile() =>
      Future.error(StateError('IAM unavailable'));

  @override
  Future<AccountProfile> updateDisplayName(String displayName) =>
      Future.error(StateError('IAM unavailable'));
}

String _visibleText(WidgetTester tester) => tester
    .widgetList<Text>(find.byType(Text))
    .map((widget) => widget.data ?? widget.textSpan?.toPlainText() ?? '')
    .where((value) => value.isNotEmpty)
    .join(' | ');

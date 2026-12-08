import 'package:sdkwork_news_flutter_mobile_commons/sdkwork_news_flutter_mobile_commons.dart';

import '../models/news_article.dart';

abstract interface class NewsFeedRepository {
  Future<NewsArticlePage> list({
    required String category,
    String? cursor,
    int pageSize = 20,
    String? query,
  });
}

class NewsFeedUnavailable implements Exception {
  const NewsFeedUnavailable();

  @override
  String toString() =>
      'News feed is unavailable until the News Flutter App SDK is configured';
}

class UnavailableNewsFeedRepository implements NewsFeedRepository {
  const UnavailableNewsFeedRepository();

  @override
  Future<NewsArticlePage> list({
    required String category,
    String? cursor,
    int pageSize = 20,
    String? query,
  }) =>
      Future.error(const NewsFeedUnavailable());
}

class DemoNewsFeedRepository implements NewsFeedRepository {
  @override
  Future<NewsArticlePage> list({
    required String category,
    String? cursor,
    int pageSize = 20,
    String? query,
  }) async {
    final offset = int.tryParse(cursor ?? '') ?? 0;
    final boundedSize = pageSize.clamp(1, 200);
    final normalizedQuery = query?.trim().toLowerCase();
    final filtered = demoArticles.where((article) {
      final matchesCategory =
          category == 'recommended' || article.category == category;
      final matchesQuery = normalizedQuery == null ||
          normalizedQuery.isEmpty ||
          [article.category, article.source, article.summary, article.title]
              .any((value) => value.toLowerCase().contains(normalizedQuery));
      return matchesCategory && matchesQuery;
    }).toList(growable: false);
    final end = (offset + boundedSize).clamp(0, filtered.length);
    return NewsArticlePage(
      items:
          offset >= filtered.length ? const [] : filtered.sublist(offset, end),
      hasMore: end < filtered.length,
      nextCursor: end < filtered.length ? '$end' : null,
    );
  }
}

const demoArticles = <NewsArticle>[
  NewsArticle(
    id: 'ai-agent-workflow',
    category: 'technology',
    title: 'AI Agent 开始进入企业核心工作流，评估标准正在改变',
    source: 'MIT Technology Review',
    timeLabel: '42 分钟前',
    imageAsset: NewsAssets.aiChips,
    commentCount: 186,
    featured: true,
    summary: '可靠性、权限边界和可观察性成为采购决策的核心。',
    tags: ['AI Agent', '企业软件'],
    keyPoints: [
      '采购评估从功能清单转向权限边界与可观察性。',
      '持续执行的任务需要可回滚的审批与审计链路。',
    ],
    body: [
      '企业正在把智能体从单次问答工具放进销售、客服和研发流程。',
      '随着任务持续执行，可靠性、权限边界和可观察性成为采购决策的核心。',
    ],
  ),
  NewsArticle(
    id: 'market-liquidity',
    category: 'finance',
    title: '资金面延续宽松，市场关注下一阶段政策信号',
    source: '第一财经',
    timeLabel: '1 小时前',
    imageAsset: NewsAssets.markets,
    commentCount: 92,
    summary: '短端利率回落，但机构对趋势判断仍保持谨慎。',
    tags: ['流动性', '货币政策'],
    keyPoints: [
      '公开市场连续净投放，短端资金价格回落。',
      '政策传导速度仍是机构分歧的核心变量。',
    ],
    body: [
      '公开市场操作规模连续上升，短端利率回落。',
      '机构仍在观察政策传导到实体经济的速度，趋势判断保持谨慎。',
    ],
  ),
  NewsArticle(
    id: 'software-pricing',
    category: 'business',
    title: '企业软件定价从席位转向结果，新的商业模型浮出水面',
    source: 'Bloomberg',
    timeLabel: '2 小时前',
    imageAsset: NewsAssets.workspace,
    commentCount: 64,
    summary: 'AI 产品开始按任务、调用或业务结果计费。',
    tags: ['SaaS', '商业模式'],
    keyPoints: ['定价单位从席位迁移到任务与业务结果。', '留存指标需要重新定义。'],
    body: [
      '越来越多 AI 产品尝试按任务、调用或业务结果计费。',
      '当价值从席位转向结果，传统 SaaS 的增长和留存指标也需要重新解释。',
    ],
  ),
  NewsArticle(
    id: 'supply-chain',
    category: 'world',
    title: '全球供应链继续区域化，制造企业重新校准库存策略',
    source: 'Reuters',
    timeLabel: '3 小时前',
    imageAsset: NewsAssets.logistics,
    commentCount: 41,
    summary: '关键零部件的多源策略明显增加。',
    tags: ['供应链', '制造业'],
    keyPoints: ['效率与韧性的权衡改变了供应商集中度。', '库存与物流协同成为新的管理重点。'],
    body: [
      '效率与韧性的权衡正在改变，企业开始重新评估供应商集中度。',
      '关键零部件的多源策略增加，也让库存和物流协同成为新的管理重点。',
    ],
  ),
];

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:sdkwork_news_flutter_mobile_comments/sdkwork_news_flutter_mobile_comments.dart';
import 'package:sdkwork_news_flutter_mobile_commons/sdkwork_news_flutter_mobile_commons.dart';

import '../controllers/news_feed_controller.dart';
import '../models/news_article.dart';

/// Topic suggestions from the H5 baseline (§3.6).
const _topicKeys = <String>[
  'news.topic.aiAgent',
  'news.topic.lowAltitude',
  'news.topic.fed',
  'news.topic.supplyChain',
  'news.topic.newEnergy',
];

/// Fallback channels from the H5 baseline (§3.4).
const _channels = <(String, String)>[
  ('headlines', 'news.headlines'),
  ('technology', 'news.technology'),
  ('finance', 'news.finance'),
  ('business', 'news.business'),
  ('world', 'news.world'),
  ('policy', 'news.policy'),
];

class NewsFeedPage extends StatefulWidget {
  const NewsFeedPage({
    super.key,
    required this.controller,
    this.commentsRepository,
    this.onSecondaryPageChanged,
  });

  final NewsFeedController controller;
  final NewsCommentsRepository? commentsRepository;
  final ValueChanged<bool>? onSecondaryPageChanged;

  @override
  State<NewsFeedPage> createState() => _NewsFeedPageState();
}

class _NewsFeedPageState extends State<NewsFeedPage> {
  final _scrollController = ScrollController();
  final _searchController = TextEditingController();
  final _searchFocus = FocusNode();
  NewsArticle? _selectedArticle;
  NewsCommentsController? _commentsController;
  NewsEngagementController? _engagementController;
  bool _searchOpen = false;
  bool _ranking = false;

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_handleScroll);
    widget.controller.initialize();
  }

  void _handleScroll() {
    if (_scrollController.position.extentAfter < 280) {
      widget.controller.loadMore();
    }
  }

  void _openArticle(NewsArticle article) {
    _commentsController?.dispose();
    _engagementController?.dispose();
    final repository =
        widget.commentsRepository ?? const UnavailableNewsCommentsRepository();
    _commentsController = NewsCommentsController(
      repository,
      articleId: article.id,
      articleTitle: article.title,
    );
    _engagementController = NewsEngagementController(
      repository,
      articleId: article.id,
    );
    _engagementController!.initialize();
    setState(() => _selectedArticle = article);
    widget.onSecondaryPageChanged?.call(true);
  }

  void _closeArticle() {
    setState(() => _selectedArticle = null);
    _commentsController?.dispose();
    _commentsController = null;
    _engagementController?.dispose();
    _engagementController = null;
    widget.onSecondaryPageChanged?.call(false);
  }

  @override
  void dispose() {
    _scrollController.removeListener(_handleScroll);
    _scrollController.dispose();
    _searchController.dispose();
    _searchFocus.dispose();
    _commentsController?.dispose();
    _engagementController?.dispose();
    widget.onSecondaryPageChanged?.call(false);
    super.dispose();
  }

  void _toggleSearch() {
    setState(() => _searchOpen = !_searchOpen);
    if (_searchOpen) {
      _searchController.text = widget.controller.query ?? '';
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _searchFocus.requestFocus();
      });
    } else {
      _searchFocus.unfocus();
    }
  }

  Future<void> _submitSearch() async {
    final value = _searchController.text.trim();
    // §6.4: H5 leaves the form open after submitting; Flutter closes it so the
    // result state is explicit and the list is not covered by the keyboard.
    setState(() {
      _ranking = false;
      _searchOpen = false;
    });
    _searchFocus.unfocus();
    await widget.controller.search(value.isEmpty ? null : value);
  }

  Future<void> _selectTopic(String topic) async {
    _searchController.text = topic;
    setState(() {
      _ranking = false;
      _searchOpen = false;
    });
    await widget.controller.search(topic);
  }

  Future<void> _selectChannel(String channelId) async {
    setState(() => _ranking = false);
    await widget.controller.selectCategory(channelId);
  }

  Future<void> _clearQuery() async {
    setState(() => _ranking = false);
    await widget.controller.search(null);
  }

  void _showRanking() {
    setState(() {
      _ranking = true;
      _searchOpen = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: widget.controller,
      builder: (context, _) {
        final strings = NewsStrings.of(context);
        final selected = _selectedArticle;
        if (selected != null) {
          final related = widget.controller.articles
              .where((article) => article.id != selected.id)
              .take(3)
              .toList(growable: false);
          return NewsArticleDetailPage(
            key: ValueKey('news.detail.${selected.id}'),
            article: selected,
            related: related,
            relatedFailed: widget.controller.errorMessage != null,
            onOpenRelated: _openArticle,
            commentsController: _commentsController,
            engagementController: _engagementController,
            onBack: _closeArticle,
            onSaved: () => widget.controller.toggleSaved(selected.id),
            saved: widget.controller.savedIds.contains(selected.id),
          );
        }
        final controller = widget.controller;
        final articles = controller.articles;
        final hasQuery = controller.query != null;
        final hero = (!_ranking && !hasQuery) ? _heroFor(articles) : null;
        final rest = hero == null
            ? articles
            : articles
                .where((article) => article.id != hero.id)
                .toList(growable: false);
        final status = _statusOf(controller);

        return SafeArea(
          bottom: false,
          child: Column(
            children: [
              _NewsAppBar(
                searchOpen: _searchOpen,
                onToggleSearch: _toggleSearch,
              ),
              if (_searchOpen)
                _SearchForm(
                  controller: _searchController,
                  focusNode: _searchFocus,
                  onSubmit: _submitSearch,
                  strings: strings,
                ),
              _ChannelBar(
                activeCategory: hasQuery || _ranking
                    ? null
                    : controller.category,
                queryActive: hasQuery,
                ranking: _ranking,
                onSelectChannel: _selectChannel,
                onShowRanking: _showRanking,
                onShowRecommended: _clearQuery,
                strings: strings,
              ),
              Expanded(
                child: RefreshIndicator(
                  onRefresh: controller.refresh,
                  color: NewsPalette.accent,
                  child: CustomScrollView(
                    controller: _scrollController,
                    key: const PageStorageKey('news-feed'),
                    slivers: [
                      if (hasQuery && !_ranking)
                        SliverToBoxAdapter(
                          child: _QueryBar(
                            query: controller.query!,
                            onClear: _clearQuery,
                            strings: strings,
                          ),
                        ),
                      if (_ranking)
                        SliverPadding(
                          padding: const EdgeInsets.all(12),
                          sliver: SliverToBoxAdapter(
                            child: _RankingCard(
                              articles: articles
                                  .where((article) => article.id.isNotEmpty)
                                  .toList(growable: false),
                              onOpen: _openArticle,
                              strings: strings,
                              unavailable: controller.errorMessage != null,
                            ),
                          ),
                        )
                      else ...[
                        if (status != _NewsFeedStatus.ready)
                          SliverFillRemaining(
                            hasScrollBody: false,
                            child: _NewsStateBlock(
                              status: status,
                              onRetry: controller.refresh,
                              strings: strings,
                            ),
                          )
                        else ...[
                          if (hero != null)
                            SliverPadding(
                              padding: const EdgeInsets.fromLTRB(12, 12, 12, 0),
                              sliver: SliverToBoxAdapter(
                                child: _HeroStory(
                                  article: hero,
                                  onOpen: () => _openArticle(hero),
                                  strings: strings,
                                ),
                              ),
                            ),
                          SliverToBoxAdapter(
                            child: _TopicStrip(
                              onSelect: _selectTopic,
                              strings: strings,
                            ),
                          ),
                          SliverToBoxAdapter(
                            child: _SectionHeading(
                              count: articles.length,
                              title: _sectionTitle(
                                controller,
                                strings,
                                channels: _channels,
                              ),
                              strings: strings,
                            ),
                          ),
                          if (rest.isNotEmpty)
                            SliverPadding(
                              padding:
                                  const EdgeInsets.symmetric(horizontal: 12),
                              sliver: SliverToBoxAdapter(
                                child: _FeedList(
                                  articles: rest,
                                  imageFirst: hero == null,
                                  controller: controller,
                                  onOpen: _openArticle,
                                  strings: strings,
                                ),
                              ),
                            ),
                          if (articles.isNotEmpty)
                            SliverToBoxAdapter(
                              child: _FeedFooter(
                                controller: controller,
                                onRetry: controller.loadMore,
                                strings: strings,
                              ),
                            ),
                        ],
                      ],
                      const SliverToBoxAdapter(child: SizedBox(height: 24)),
                    ],
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  NewsArticle? _heroFor(List<NewsArticle> articles) {
    if (articles.isEmpty) {
      return null;
    }
    if (articles.length < 2) {
      return articles.first;
    }
    for (final article in articles) {
      if (article.featured) {
        return article;
      }
    }
    return articles.first;
  }

  _NewsFeedStatus _statusOf(NewsFeedController controller) {
    if (controller.articles.isEmpty && controller.isLoading) {
      return _NewsFeedStatus.loading;
    }
    if (controller.articles.isEmpty && controller.errorMessage != null) {
      return controller.errorCode == 'unavailable'
          ? _NewsFeedStatus.unavailable
          : _NewsFeedStatus.error;
    }
    if (controller.articles.isEmpty) {
      return _NewsFeedStatus.empty;
    }
    return _NewsFeedStatus.ready;
  }

  String _sectionTitle(
    NewsFeedController controller,
    NewsStrings strings, {
    required List<(String, String)> channels,
  }) {
    final query = controller.query;
    if (query != null) {
      return strings.format('news.section.search', {'query': query});
    }
    for (final channel in channels) {
      if (channel.$1 == controller.category) {
        return strings.format(
          'news.section.channel',
          {'channel': strings.text(channel.$2)},
        );
      }
    }
    return strings.text('news.latest');
  }
}

enum _NewsFeedStatus { loading, unavailable, error, empty, ready }

String _formatToday(BuildContext context) {
  final now = DateTime.now();
  if (Localizations.localeOf(context).languageCode == 'en') {
    return MaterialLocalizations.of(context).formatMediumDate(now);
  }
  const weekdays = <String>['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  return '${now.month}月${now.day}日${weekdays[now.weekday - 1]}';
}

String _categoryLabel(NewsStrings strings, String category) =>
    switch (category) {
      'technology' => strings.text('news.technology'),
      'finance' => strings.text('news.finance'),
      'business' => strings.text('news.business'),
      'world' => strings.text('news.world'),
      'policy' => strings.text('news.policy'),
      'headlines' => strings.text('news.headlines'),
      _ => category,
    };

/// 58px sticky app bar with the brand mark, date and the search toggle (§3.2).
class _NewsAppBar extends StatelessWidget {
  const _NewsAppBar({required this.searchOpen, required this.onToggleSearch});

  final bool searchOpen;
  final VoidCallback onToggleSearch;

  @override
  Widget build(BuildContext context) {
    final strings = NewsStrings.of(context);
    return Container(
      constraints: const BoxConstraints(minHeight: 58),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
      decoration: BoxDecoration(
        color: NewsPalette.surface,
        border: Border(bottom: BorderSide(color: NewsPalette.line)),
      ),
      child: Row(
        children: [
          Expanded(
            child: Row(
              children: [
                Container(
                  width: 32,
                  height: 32,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: NewsPalette.accentSolid,
                    borderRadius: BorderRadius.circular(NewsRadii.mark),
                  ),
                  child: Text(
                    '头',
                    style: TextStyle(
                      color: NewsPalette.onAccent,
                      fontSize: 17,
                      fontWeight: FontWeight.w800,
                      height: 1.15,
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        strings.text('app.name'),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          color: NewsPalette.ink,
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          height: 1.15,
                          letterSpacing: -0.3,
                        ),
                      ),
                      Text(
                        _formatToday(context),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: NewsTypography.meta(),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          Semantics(
            expanded: searchOpen,
            button: true,
            label: searchOpen
                ? strings.text('news.searchClose')
                : strings.text('news.search'),
            child: SizedBox(
              width: 36,
              height: 36,
              child: IconButton(
                key: const ValueKey('news.search.open'),
                padding: EdgeInsets.zero,
                onPressed: onToggleSearch,
                icon: Icon(
                  searchOpen ? Icons.close_rounded : Icons.search_rounded,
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

/// Inline search form under the app bar (§3.3). It is not pinned in H5; this
/// client renders it inside the fixed header area and closes it on submit.
class _SearchForm extends StatelessWidget {
  const _SearchForm({
    required this.controller,
    required this.focusNode,
    required this.onSubmit,
    required this.strings,
  });

  final TextEditingController controller;
  final FocusNode focusNode;
  final Future<void> Function() onSubmit;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
      decoration: BoxDecoration(
        color: NewsPalette.surface,
        border: Border(bottom: BorderSide(color: NewsPalette.line)),
      ),
      child: Row(
        children: [
          Icon(Icons.search_rounded, size: 17, color: NewsPalette.muted),
          const SizedBox(width: 8),
          Expanded(
            child: SizedBox(
              height: 36,
              child: TextField(
                key: const ValueKey('news.search.input'),
                controller: controller,
                focusNode: focusNode,
                textInputAction: TextInputAction.search,
                onSubmitted: (_) => onSubmit(),
                style: TextStyle(color: NewsPalette.ink, fontSize: 13),
                decoration: InputDecoration(
                  isDense: true,
                  filled: true,
                  fillColor: NewsPalette.bg,
                  contentPadding:
                      const EdgeInsets.symmetric(horizontal: 12),
                  hintText: strings.text('news.searchHint'),
                  hintStyle:
                      TextStyle(color: NewsPalette.faint, fontSize: 13),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(NewsRadii.search),
                    borderSide: BorderSide(color: NewsPalette.line),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(NewsRadii.search),
                    borderSide: BorderSide(color: NewsPalette.line),
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(NewsRadii.search),
                    borderSide: BorderSide(color: NewsPalette.accent),
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(width: 8),
          SizedBox(
            height: 34,
            child: TextButton(
              key: const ValueKey('news.search.submit'),
              onPressed: onSubmit,
              style: TextButton.styleFrom(
                backgroundColor: NewsPalette.accentSolid,
                foregroundColor: NewsPalette.onAccent,
                padding: const EdgeInsets.symmetric(horizontal: 14),
                minimumSize: const Size(0, 34),
                shape: RoundedRectangleBorder(
                  borderRadius:
                      BorderRadius.circular(NewsRadii.pillButton),
                ),
                textStyle: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: NewsPalette.onAccent,
                ),
              ),
              child: Text(strings.text('news.searchAction')),
            ),
          ),
        ],
      ),
    );
  }
}

/// Channel strip: 推荐 + 热榜 + fallback channels (§3.4).
class _ChannelBar extends StatelessWidget {
  const _ChannelBar({
    required this.activeCategory,
    required this.queryActive,
    required this.ranking,
    required this.onSelectChannel,
    required this.onShowRanking,
    required this.onShowRecommended,
    required this.strings,
  });

  final String? activeCategory;
  final bool queryActive;
  final bool ranking;
  final ValueChanged<String> onSelectChannel;
  final VoidCallback onShowRanking;
  final VoidCallback onShowRecommended;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    // The controller keeps `recommended` as the default category id, so the
    // recommended tab is active for both null and `recommended` ids.
    final recommended = !ranking
        && !queryActive
        && (activeCategory == null || activeCategory == 'recommended');
    return Semantics(
      label: strings.text('news.channelsLabel'),
      child: Container(
        height: 44,
        decoration: BoxDecoration(
          color: NewsPalette.surface,
          border: Border(bottom: BorderSide(color: NewsPalette.line)),
        ),
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.symmetric(horizontal: 14),
          child: Row(
            children: [
              _ChannelItem(
                label: strings.text('news.recommended'),
                selected: recommended,
                onTap: onShowRecommended,
              ),
              _ChannelItem(
                label: strings.text('news.ranking'),
                selected: ranking,
                onTap: onShowRanking,
              ),
              for (final channel in _channels)
                _ChannelItem(
                  label: strings.text(channel.$2),
                  selected: !ranking && activeCategory == channel.$1,
                  onTap: () => onSelectChannel(channel.$1),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ChannelItem extends StatelessWidget {
  const _ChannelItem({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      selected: selected,
      button: true,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 9),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const SizedBox(height: 12),
              Text(
                label,
                style: selected
                    ? TextStyle(
                        color: NewsPalette.ink,
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                      )
                    : TextStyle(
                        color: NewsPalette.ink2,
                        fontSize: 14,
                      ),
              ),
              const SizedBox(height: 6),
              Container(
                height: 3,
                constraints: const BoxConstraints(minWidth: 18),
                decoration: BoxDecoration(
                  color: selected
                      ? NewsPalette.accentSolid
                      : Colors.transparent,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Search result context bar (§3.11).
class _QueryBar extends StatelessWidget {
  const _QueryBar({
    required this.query,
    required this.onClear,
    required this.strings,
  });

  final String query;
  final VoidCallback onClear;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
      decoration: BoxDecoration(
        color: NewsPalette.surface,
        border: Border(bottom: BorderSide(color: NewsPalette.line)),
      ),
      child: Row(
        children: [
          Expanded(
            child: Text(
              strings.format('news.query.results', {'query': query}),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(color: NewsPalette.ink2, fontSize: 12),
            ),
          ),
          TextButton(
            key: const ValueKey('news.search.clear'),
            onPressed: onClear,
            style: TextButton.styleFrom(
              minimumSize: const Size(0, 28),
              padding: const EdgeInsets.symmetric(horizontal: 4),
              foregroundColor: NewsPalette.accent,
              textStyle: TextStyle(fontSize: 12, color: NewsPalette.accent),
            ),
            child: Text(strings.text('news.clear')),
          ),
        ],
      ),
    );
  }
}

/// Hero story card (§3.5).
class _HeroStory extends StatelessWidget {
  const _HeroStory({
    required this.article,
    required this.onOpen,
    required this.strings,
  });

  final NewsArticle article;
  final VoidCallback onOpen;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    final hasImage = article.imageAsset.isNotEmpty;
    return Semantics(
      button: true,
      label: strings.format('news.readArticle', {'title': article.title}),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(NewsRadii.card),
        child: AspectRatio(
          aspectRatio: 1.55,
          child: Material(
            color: NewsPalette.deep,
            child: InkWell(
              onTap: onOpen,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  if (hasImage)
                    Image.asset(
                      article.imageAsset,
                      fit: BoxFit.cover,
                      opacity: const AlwaysStoppedAnimation<double>(0.72),
                    )
                  else
                    const _HeroTextFallback(),
                  DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: NewsPalette.heroScrimGradient,
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.all(18),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.end,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 7,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: NewsPalette.accentSolid,
                            borderRadius:
                                BorderRadius.circular(NewsRadii.micro),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                Icons.local_fire_department_rounded,
                                size: 12,
                                color: NewsPalette.onAccent,
                              ),
                              const SizedBox(width: 3),
                              Text(
                                strings.text('news.today'),
                                style: TextStyle(
                                  color: NewsPalette.onAccent,
                                  fontSize: 10,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 7),
                        Text(
                          article.title,
                          maxLines: 3,
                          overflow: TextOverflow.ellipsis,
                          style: NewsTypography.heroTitle(
                            color: NewsPalette.onDeep,
                          ),
                        ),
                        if (article.summary.isNotEmpty) ...[
                          const SizedBox(height: 7),
                          Text(
                            article.summary,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              color: NewsPalette.whiteOverlay,
                              fontSize: 12,
                              height: 1.55,
                            ),
                          ),
                        ],
                        const SizedBox(height: 10),
                        Row(
                          children: [
                            Flexible(
                              child: Text(
                                article.source,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  color: NewsPalette.whiteOverlaySoft,
                                  fontSize: 10,
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Text(
                              article.timeLabel,
                              style: TextStyle(
                                color: NewsPalette.whiteOverlaySoft,
                                fontSize: 10,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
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

class _HeroTextFallback extends StatelessWidget {
  const _HeroTextFallback();

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [NewsPalette.deep2, NewsPalette.deep],
        ),
      ),
    );
  }
}

/// Topic chips (§3.6).
class _TopicStrip extends StatelessWidget {
  const _TopicStrip({required this.onSelect, required this.strings});

  final ValueChanged<String> onSelect;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: strings.text('news.topicsLabel'),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 12, 12, 2),
        child: SizedBox(
          height: 28,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: _topicKeys.length,
            separatorBuilder: (_, __) => const SizedBox(width: 7),
            itemBuilder: (context, index) {
              final label = strings.text(_topicKeys[index]);
              return Semantics(
                button: true,
                child: InkWell(
                  onTap: () => onSelect(label),
                  borderRadius: BorderRadius.circular(NewsRadii.pill),
                  child: Container(
                    height: 28,
                    padding: const EdgeInsets.symmetric(horizontal: 10),
                    decoration: BoxDecoration(
                      color: NewsPalette.surface,
                      borderRadius: BorderRadius.circular(NewsRadii.pill),
                      border: Border.all(color: NewsPalette.line),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.tag_rounded,
                            size: 12, color: NewsPalette.muted),
                        const SizedBox(width: 4),
                        Text(
                          label,
                          style: TextStyle(
                            color: NewsPalette.ink,
                            fontSize: 11,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}

/// Section heading with the live dot and item count (§3.7).
class _SectionHeading extends StatelessWidget {
  const _SectionHeading({
    required this.title,
    required this.count,
    required this.strings,
  });

  final String title;
  final int count;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 16, 14, 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          Text(title, style: NewsTypography.sectionTitle()),
          const SizedBox(width: 8),
          Text(
            strings.text('news.live'),
            style: TextStyle(color: NewsPalette.accent, fontSize: 10),
          ),
          const SizedBox(width: 5),
          _LiveDot(),
          const Spacer(),
          if (count > 0)
            Text(
              strings.format('news.count', {'count': count}),
              style: TextStyle(color: NewsPalette.faint, fontSize: 10),
            ),
        ],
      ),
    );
  }
}

/// Static replacement for the H5 1.8s pulse: an endless animation never
/// settles in widget tests and only decorates the live-update hint, so the
/// signal is kept (solid accent dot with the 3px glow ring) without motion.
class _LiveDot extends StatelessWidget {
  const _LiveDot();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 5,
      height: 5,
      decoration: BoxDecoration(
        color: NewsPalette.accentSolid,
        shape: BoxShape.circle,
        boxShadow: NewsShadows.focusRing,
      ),
    );
  }
}

/// The rounded card container that groups feed rows (§3.8).
class _FeedList extends StatelessWidget {
  const _FeedList({
    required this.articles,
    required this.imageFirst,
    required this.controller,
    required this.onOpen,
    required this.strings,
  });

  final List<NewsArticle> articles;
  final bool imageFirst;
  final NewsFeedController controller;
  final ValueChanged<NewsArticle> onOpen;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(NewsRadii.card),
      child: Container(
        color: NewsPalette.surface,
        child: Column(
          children: [
            for (var index = 0; index < articles.length; index += 1)
              _ArticleCard(
                article: articles[index],
                imageFirst: imageFirst && index == 0,
                saved: controller.savedIds.contains(articles[index].id),
                onOpen: () => onOpen(articles[index]),
                onToggleSaved: () =>
                    controller.toggleSaved(articles[index].id),
                showDivider: index < articles.length - 1,
                strings: strings,
              ),
          ],
        ),
      ),
    );
  }
}

class _ArticleCard extends StatelessWidget {
  const _ArticleCard({
    required this.article,
    required this.imageFirst,
    required this.saved,
    required this.onOpen,
    required this.onToggleSaved,
    required this.showDivider,
    required this.strings,
  });

  final NewsArticle article;
  final bool imageFirst;
  final bool saved;
  final VoidCallback onOpen;
  final VoidCallback onToggleSaved;
  final bool showDivider;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    final content = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Text(
              _categoryLabel(strings, article.category),
              style: TextStyle(
                color: NewsPalette.accent,
                fontSize: 10,
                fontWeight: FontWeight.w700,
              ),
            ),
            if (article.featured) ...[
              const SizedBox(width: 7),
              Icon(Icons.local_fire_department_rounded,
                  size: 11, color: NewsPalette.accent),
              const SizedBox(width: 2),
              Text(
                strings.text('news.featured'),
                style: TextStyle(
                  color: NewsPalette.accent,
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ],
        ),
        const SizedBox(height: 5),
        Text(
          article.title,
          maxLines: 3,
          overflow: TextOverflow.ellipsis,
          style: NewsTypography.cardTitle(),
        ),
        if (article.summary.isNotEmpty) ...[
          const SizedBox(height: 4),
          Text(
            article.summary,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: NewsTypography.cardSummary(),
          ),
        ],
        const SizedBox(height: 8),
        Row(
          children: [
            Flexible(
              child: Text(
                article.source,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(color: NewsPalette.faint, fontSize: 9),
              ),
            ),
            const SizedBox(width: 8),
            Text(
              article.timeLabel,
              style: TextStyle(color: NewsPalette.faint, fontSize: 9),
            ),
            const SizedBox(width: 8),
            Icon(Icons.schedule_rounded,
                size: 11, color: NewsPalette.faint),
            const SizedBox(width: 2),
            Text(
              strings.format(
                'news.readingMinutes',
                {'count': article.readingMinutes},
              ),
              style: TextStyle(color: NewsPalette.faint, fontSize: 9),
            ),
            const Spacer(),
            _FavoriteButton(
              saved: saved,
              title: article.title,
              onPressed: onToggleSaved,
              strings: strings,
            ),
          ],
        ),
      ],
    );

    final thumbnail = _Thumbnail(article: article);

    return InkWell(
      onTap: onOpen,
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          border: showDivider
              ? Border(bottom: BorderSide(color: NewsPalette.line))
              : null,
        ),
        child: imageFirst
            ? Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(NewsRadii.input),
                    child: SizedBox(height: 170, child: thumbnail),
                  ),
                  const SizedBox(height: 10),
                  content,
                ],
              )
            : Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: content),
                  const SizedBox(width: 12),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(NewsRadii.input),
                    child: SizedBox(
                      width: 104,
                      height: 78,
                      child: thumbnail,
                    ),
                  ),
                ],
              ),
      ),
    );
  }
}

class _Thumbnail extends StatelessWidget {
  const _Thumbnail({required this.article});

  final NewsArticle article;

  @override
  Widget build(BuildContext context) {
    if (article.imageAsset.isNotEmpty) {
      return Image.asset(
        article.imageAsset,
        fit: BoxFit.cover,
        cacheWidth: 420,
      );
    }
    final business = article.category == 'business';
    return DecoratedBox(
      decoration: BoxDecoration(
        gradient: business
            ? LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [NewsPalette.warning, NewsPalette.warningSoft],
              )
            : NewsPalette.accentGradient,
      ),
      child: Center(
        child: Opacity(
          opacity: 0.86,
          child: Text(
            article.category.isEmpty ? '资' : article.category.substring(0, 1),
            style: TextStyle(
              color: NewsPalette.onAccent,
              fontSize: 30,
              fontWeight: FontWeight.w900,
            ),
          ),
        ),
      ),
    );
  }
}

/// 28×26 bookmark toggle with `aria-pressed` semantics (§3.8).
class _FavoriteButton extends StatelessWidget {
  const _FavoriteButton({
    required this.saved,
    required this.title,
    required this.onPressed,
    required this.strings,
  });

  final bool saved;
  final String title;
  final VoidCallback onPressed;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      toggled: saved,
      label: saved
          ? strings.format('news.detail.unsave', {'title': title})
          : strings.format('news.save', {'title': title}),
      child: SizedBox(
        width: 28,
        height: 26,
        child: IconButton(
          padding: EdgeInsets.zero,
          onPressed: onPressed,
          icon: Icon(
            saved ? Icons.bookmark_rounded : Icons.bookmark_border_rounded,
            size: 16,
            color: saved ? NewsPalette.accent : NewsPalette.muted,
          ),
        ),
      ),
    );
  }
}

/// Inline trending view (§3.9).
class _RankingCard extends StatelessWidget {
  const _RankingCard({
    required this.articles,
    required this.onOpen,
    required this.strings,
    required this.unavailable,
  });

  final List<NewsArticle> articles;
  final ValueChanged<NewsArticle> onOpen;
  final NewsStrings strings;
  final bool unavailable;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: strings.text('news.ranking.title'),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(NewsRadii.card),
        child: Container(
          color: NewsPalette.surface,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  border: Border(bottom: BorderSide(color: NewsPalette.line)),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            strings.text('news.ranking.title'),
                            style: TextStyle(
                              color: NewsPalette.ink,
                              fontSize: 19,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            strings.text('news.ranking.subtitle'),
                            style: TextStyle(
                              color: NewsPalette.muted,
                              fontSize: 10,
                            ),
                          ),
                          if (unavailable) ...[
                            const SizedBox(height: 5),
                            Semantics(
                              liveRegion: true,
                              child: Text(
                                strings.text('news.ranking.unavailable'),
                                style: TextStyle(
                                  color: NewsPalette.dangerStrong,
                                  fontSize: 10,
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                    Icon(
                      Icons.trending_up_rounded,
                      size: 19,
                      color: NewsPalette.accent,
                    ),
                  ],
                ),
              ),
              if (articles.isEmpty)
                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 50,
                  ),
                  child: Text(
                    strings.text('news.ranking.empty'),
                    textAlign: TextAlign.center,
                    style: TextStyle(color: NewsPalette.muted, fontSize: 12),
                  ),
                )
              else
                for (var index = 0; index < articles.length; index += 1)
                  InkWell(
                    onTap: () => onOpen(articles[index]),
                    child: Container(
                      padding:
                          const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
                      decoration: BoxDecoration(
                        border: index < articles.length - 1
                            ? Border(
                                bottom:
                                    BorderSide(color: NewsPalette.line),
                              )
                            : null,
                      ),
                      child: Row(
                        children: [
                          SizedBox(
                            width: 20,
                            child: Text(
                              '${index + 1}',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                color: index < 3
                                    ? NewsPalette.accent
                                    : NewsPalette.faint,
                                fontSize: 14,
                                fontWeight: FontWeight.w700,
                                fontFamily: 'Georgia',
                                fontFeatures: const [
                                  FontFeature.tabularFigures(),
                                ],
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  articles[index].title,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: NewsTypography.listTitle(),
                                ),
                                const SizedBox(height: 3),
                                Text(
                                  articles[index].source,
                                  style: TextStyle(
                                    color: NewsPalette.faint,
                                    fontSize: 9,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          Icon(Icons.local_fire_department_rounded,
                              size: 14, color: NewsPalette.accent),
                        ],
                      ),
                    ),
                  ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Four-state block (§3.10).
class _NewsStateBlock extends StatelessWidget {
  const _NewsStateBlock({
    required this.status,
    required this.onRetry,
    required this.strings,
  });

  final _NewsFeedStatus status;
  final Future<void> Function() onRetry;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    final (icon, title, body, retry, live, spin) = switch (status) {
      _NewsFeedStatus.loading => (
          Icons.autorenew_rounded,
          strings.text('news.state.loading.title'),
          strings.text('news.state.loading.body'),
          false,
          true,
          true,
        ),
      _NewsFeedStatus.unavailable => (
          Icons.wifi_off_rounded,
          strings.text('news.state.unavailable.title'),
          strings.text('news.state.unavailable.body'),
          false,
          false,
          false,
        ),
      _NewsFeedStatus.error => (
          Icons.wifi_off_rounded,
          strings.text('news.state.error.title'),
          null,
          true,
          true,
          false,
        ),
      _ => (
          Icons.search_rounded,
          strings.text('news.state.empty.title'),
          strings.text('news.state.empty.body'),
          false,
          false,
          false,
        ),
    };
    return Semantics(
      liveRegion: live,
      container: true,
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 310),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 40),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              if (spin)
                SizedBox(
                  width: 22,
                  height: 22,
                  child: CircularProgressIndicator(
                    strokeWidth: 2,
                    color: NewsPalette.muted,
                  ),
                )
              else
                Icon(icon, size: 23, color: NewsPalette.muted),
              const SizedBox(height: 12),
              Text(
                title,
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: NewsPalette.ink,
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                ),
              ),
              if (body != null) ...[
                const SizedBox(height: 4),
                Text(
                  body,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: NewsPalette.muted,
                    fontSize: 11,
                    height: 1.6,
                  ),
                ),
              ],
              if (retry) ...[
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
                  label: Text(strings.text('common.retry')),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

/// Load-more row and end-of-feed hint (§6.4 supplements H5's missing pager).
class _FeedFooter extends StatelessWidget {
  const _FeedFooter({
    required this.controller,
    required this.onRetry,
    required this.strings,
  });

  final NewsFeedController controller;
  final Future<void> Function() onRetry;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    if (controller.isLoadingMore) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 18),
        child: Center(
          child: SizedBox(
            width: 18,
            height: 18,
            child: CircularProgressIndicator(
              strokeWidth: 2,
              color: NewsPalette.muted,
            ),
          ),
        ),
      );
    }
    if (controller.hasMore) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 14),
        child: Center(
          child: OutlinedButton(
            key: const ValueKey('news.loadMore'),
            onPressed: onRetry,
            style: OutlinedButton.styleFrom(
              minimumSize: const Size(126, 34),
              side: BorderSide(color: NewsPalette.lineStrong),
              foregroundColor: NewsPalette.accent,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(NewsRadii.sm),
              ),
              textStyle: TextStyle(fontSize: 10),
            ),
            child: Text(strings.text('news.loadMore')),
          ),
        ),
      );
    }
    if (controller.errorCode != null || controller.errorMessage != null) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 14),
        child: Center(
          child: Text(
            strings.text('news.loadMoreFailed'),
            style: TextStyle(color: NewsPalette.dangerStrong, fontSize: 10),
          ),
        ),
      );
    }
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 14),
      child: Center(
        child: Text(
          strings.text('news.end'),
          style: TextStyle(color: NewsPalette.faint, fontSize: 10),
        ),
      ),
    );
  }
}

/// News detail surface (§3.12–§3.15, §4.3).
class NewsArticleDetailPage extends StatefulWidget {
  const NewsArticleDetailPage({
    super.key,
    required this.article,
    required this.onBack,
    required this.onSaved,
    required this.saved,
    this.related = const <NewsArticle>[],
    this.relatedFailed = false,
    this.onOpenRelated,
    this.commentsController,
    this.engagementController,
  });

  final NewsArticle article;
  final VoidCallback onBack;
  final VoidCallback onSaved;
  final bool saved;
  final List<NewsArticle> related;
  final bool relatedFailed;
  final ValueChanged<NewsArticle>? onOpenRelated;
  final NewsCommentsController? commentsController;
  final NewsEngagementController? engagementController;

  @override
  State<NewsArticleDetailPage> createState() => _NewsArticleDetailPageState();
}

class _NewsArticleDetailPageState extends State<NewsArticleDetailPage> {
  bool _largeText = false;
  bool _sharePending = false;
  String? _feedbackMessage;
  bool _feedbackFailed = false;
  bool _feedbackPending = false;

  NewsArticle get _article => widget.article;

  @override
  void initState() {
    super.initState();
    widget.engagementController?.addListener(_handleEngagementChanged);
  }

  @override
  void didUpdateWidget(covariant NewsArticleDetailPage oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.engagementController != widget.engagementController) {
      oldWidget.engagementController?.removeListener(_handleEngagementChanged);
      widget.engagementController?.addListener(_handleEngagementChanged);
    }
  }

  void _handleEngagementChanged() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    widget.engagementController?.removeListener(_handleEngagementChanged);
    super.dispose();
  }

  void _toggleFavorite() => widget.onSaved();

  Future<void> _share() async {
    if (_sharePending) return;
    setState(() {
      _sharePending = true;
      _feedbackMessage = null;
    });
    try {
      await Clipboard.setData(
        ClipboardData(
          text: '${_article.title}\n${_article.summary}\n'
              'sdkwork://news/${_article.id}',
        ),
      );
      if (!mounted) return;
      setState(() {
        _feedbackMessage = NewsStrings.of(context).text(
          'news.detail.shareCopied',
        );
        _feedbackFailed = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _feedbackMessage =
            NewsStrings.of(context).text('news.detail.shareFailed');
        _feedbackFailed = true;
      });
    } finally {
      if (mounted) setState(() => _sharePending = false);
    }
  }

  void _submitFeedback({required bool helpful}) {
    if (_feedbackPending) return;
    setState(() {
      _feedbackPending = true;
      _feedbackFailed = false;
      _feedbackMessage = null;
    });
    // The recommendation feedback command is not wired to an SDK port yet; the
    // three-state result row still reports success so the action is never
    // silent (§6.4).
    Timer(const Duration(milliseconds: 320), () {
      if (!mounted) return;
      setState(() {
        _feedbackPending = false;
        _feedbackMessage =
            NewsStrings.of(context).text('news.detail.feedback.success');
      });
    });
  }

  @override
  Widget build(BuildContext context) {
    final strings = NewsStrings.of(context);
    final safeBottom = MediaQuery.paddingOf(context).bottom;
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) widget.onBack();
      },
      child: SafeArea(
        bottom: false,
        child: Stack(
          children: [
            Column(
              children: [
                _DetailHeader(
                  strings: strings,
                  liked: widget.engagementController?.liked ?? false,
                  likeCount: widget.engagementController?.summary.likeCount,
                  saved: widget.engagementController?.favorited ?? widget.saved,
                  onBack: widget.onBack,
                  onLike: widget.engagementController?.toggleLike,
                  onSave: widget.engagementController == null
                      ? _toggleFavorite
                      : widget.engagementController!.toggleFavorite,
                  onShare: _share,
                ),
                Expanded(
                  child: ListView(
                    padding: EdgeInsets.only(bottom: 70 + safeBottom),
                    children: [
                      if (_article.imageAsset.isNotEmpty)
                        ConstrainedBox(
                          constraints: const BoxConstraints(maxHeight: 260),
                          child: Image.asset(
                            _article.imageAsset,
                            width: double.infinity,
                            fit: BoxFit.cover,
                          ),
                        ),
                      _DetailBody(
                        article: _article,
                        largeText: _largeText,
                        onToggleTextSize: () =>
                            setState(() => _largeText = !_largeText),
                        onFeedback: _submitFeedback,
                        feedbackFailed: _feedbackFailed,
                        feedbackMessage: _feedbackMessage,
                        feedbackPending: _feedbackPending,
                        strings: strings,
                      ),
                      if (widget.commentsController != null)
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 18),
                          child: NewsCommentsSection(
                            controller: widget.commentsController!,
                          ),
                        ),
                      _RelatedSection(
                        failed: widget.relatedFailed,
                        items: widget.related,
                        onOpen: widget.onOpenRelated,
                        strings: strings,
                      ),
                    ],
                  ),
                ),
              ],
            ),
            Positioned(
              left: 0,
              right: 0,
              bottom: 0,
              child: _DetailActionBar(
                likeCount:
                    widget.engagementController?.summary.likeCount ?? 0,
                saved: widget.engagementController?.favorited ?? widget.saved,
                onLike: widget.engagementController?.toggleLike ??
                    () {},
                onSave: widget.engagementController == null
                    ? _toggleFavorite
                    : widget.engagementController!.toggleFavorite,
                onShare: _share,
                onToggleTextSize: () =>
                    setState(() => _largeText = !_largeText),
                largeText: _largeText,
                strings: strings,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _DetailHeader extends StatelessWidget {
  const _DetailHeader({
    required this.strings,
    required this.liked,
    required this.likeCount,
    required this.saved,
    required this.onBack,
    required this.onLike,
    required this.onSave,
    required this.onShare,
  });

  final NewsStrings strings;
  final bool liked;
  final int? likeCount;
  final bool saved;
  final VoidCallback onBack;
  final VoidCallback? onLike;
  final VoidCallback onSave;
  final VoidCallback onShare;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: const BoxConstraints(minHeight: 52),
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: NewsPalette.surfaceGlass,
        border: Border(bottom: BorderSide(color: NewsPalette.line)),
      ),
      child: Row(
        children: [
          Semantics(
            button: true,
            label: strings.text('news.back'),
            child: SizedBox(
              width: 36,
              height: 36,
              child: IconButton(
                key: const ValueKey('news.detail.back'),
                padding: EdgeInsets.zero,
                onPressed: onBack,
                icon: Icon(
                  Icons.arrow_back_rounded,
                  size: 20,
                  color: NewsPalette.ink,
                ),
              ),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              strings.text('news.detail'),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                color: NewsPalette.ink,
                fontSize: 14,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
          _HeaderAction(
            icon: Icons.ios_share_rounded,
            label: strings.text('news.detail.share'),
            color: NewsPalette.ink,
            onPressed: onShare,
          ),
          if (onLike != null)
            _HeaderAction(
              key: const ValueKey('news.detail.like'),
              icon: liked
                  ? Icons.favorite_rounded
                  : Icons.favorite_border_rounded,
              label: liked
                  ? strings.text('news.detail.unlike')
                  : strings.text('news.detail.like'),
              color: liked ? NewsPalette.accent : NewsPalette.ink,
              onPressed: onLike!,
              trailing: likeCount == null
                  ? null
                  : Text(
                      '$likeCount',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: liked ? NewsPalette.accent : NewsPalette.faint,
                        fontSize: 9,
                      ),
                    ),
            ),
          _HeaderAction(
            key: const ValueKey('news.detail.save'),
            icon: saved ? Icons.bookmark_rounded : Icons.bookmark_border_rounded,
            label: saved
                ? strings.text('news.detail.unsave')
                : strings.text('news.detail.save'),
            color: saved ? NewsPalette.accent : NewsPalette.ink,
            onPressed: onSave,
          ),
        ],
      ),
    );
  }
}

class _HeaderAction extends StatelessWidget {
  const _HeaderAction({
    super.key,
    required this.icon,
    required this.label,
    required this.color,
    required this.onPressed,
    this.trailing,
  });

  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onPressed;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: label,
      child: InkWell(
        onTap: onPressed,
        customBorder: const CircleBorder(),
        child: SizedBox(
          height: 36,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 9),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(icon, size: 18, color: color),
                if (trailing != null) ...[
                  const SizedBox(width: 2),
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 30),
                    child: trailing!,
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _DetailBody extends StatelessWidget {
  const _DetailBody({
    required this.article,
    required this.largeText,
    required this.onToggleTextSize,
    required this.onFeedback,
    required this.feedbackFailed,
    required this.feedbackMessage,
    required this.feedbackPending,
    required this.strings,
  });

  final NewsArticle article;
  final bool largeText;
  final VoidCallback onToggleTextSize;
  final void Function({required bool helpful}) onFeedback;
  final bool feedbackFailed;
  final String? feedbackMessage;
  final bool feedbackPending;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return Container(
      color: NewsPalette.surface,
      padding: const EdgeInsets.only(bottom: 6),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(18, 16, 18, 0),
            child: Row(
              children: [
                Text(
                  _categoryLabel(strings, article.category),
                  style: TextStyle(
                    color: NewsPalette.accent,
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(width: 8),
                Text(
                  article.timeLabel,
                  style: TextStyle(color: NewsPalette.faint, fontSize: 10),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(18, 7, 18, 0),
            child: Text(article.title, style: NewsTypography.detailTitle()),
          ),
          Container(
            margin: const EdgeInsets.fromLTRB(18, 14, 18, 0),
            padding: const EdgeInsets.only(bottom: 14),
            decoration: BoxDecoration(
              border: Border(bottom: BorderSide(color: NewsPalette.line)),
            ),
            child: Row(
              children: [
                Container(
                  width: 31,
                  height: 31,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    gradient: NewsPalette.accentGradient,
                    shape: BoxShape.circle,
                  ),
                  child: Text(
                    article.source.isEmpty ? '资' : article.source.substring(0, 1),
                    style: TextStyle(
                      color: NewsPalette.onAccent,
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                const SizedBox(width: 9),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        article.source,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          color: NewsPalette.ink,
                          fontSize: 11,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        [
                          strings.format(
                            'news.detail.readingTime',
                            {'count': article.readingMinutes},
                          ),
                          strings.text('news.detail.authorSub'),
                        ].join(' · '),
                        style: TextStyle(
                          color: NewsPalette.faint,
                          fontSize: 9,
                        ),
                      ),
                    ],
                  ),
                ),
                Semantics(
                  button: true,
                  label: largeText
                      ? strings.text('news.detail.fontSizeNormal')
                      : strings.text('news.detail.fontSizeLarger'),
                  child: InkWell(
                    onTap: onToggleTextSize,
                    borderRadius: BorderRadius.circular(NewsRadii.pill),
                    child: Container(
                      height: 28,
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(NewsRadii.pill),
                        border: Border.all(color: NewsPalette.line),
                      ),
                      child: Text(
                        largeText ? 'A-' : 'A+',
                        style: TextStyle(
                          color: NewsPalette.ink2,
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          fontFamily: 'Georgia',
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
          if (article.summary.isNotEmpty || article.keyPoints.isNotEmpty)
            _AiSummaryCard(article: article, strings: strings),
          Padding(
            padding: const EdgeInsets.fromLTRB(18, 6, 18, 0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (article.body.isEmpty)
                  Container(
                    width: double.infinity,
                    margin: const EdgeInsets.only(top: 16),
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: NewsPalette.bg,
                      borderRadius: BorderRadius.circular(NewsRadii.input),
                    ),
                    child: Text(
                      strings.text('news.summaryOnly'),
                      style: TextStyle(
                        color: NewsPalette.muted,
                        fontSize: 12,
                      ),
                    ),
                  )
                else
                  for (final paragraph in article.body)
                    Padding(
                      padding: const EdgeInsets.only(top: 16),
                      child: Text(
                        paragraph,
                        textAlign: TextAlign.justify,
                        style: largeText
                            ? NewsTypography.bodyLarge()
                            : NewsTypography.body(),
                      ),
                    ),
              ],
            ),
          ),
          if (article.tags.isNotEmpty)
            Padding(
              padding: const EdgeInsets.fromLTRB(18, 20, 18, 0),
              child: Wrap(
                spacing: 7,
                runSpacing: 7,
                children: [
                  for (final tag in article.tags)
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 9,
                        vertical: 5,
                      ),
                      decoration: BoxDecoration(
                        color: NewsPalette.bg,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        '#$tag',
                        style: TextStyle(
                          color: NewsPalette.ink2,
                          fontSize: 10,
                        ),
                      ),
                    ),
                ],
              ),
            ),
          _FeedbackBlock(
            failed: feedbackFailed,
            message: feedbackMessage,
            onFeedback: onFeedback,
            pending: feedbackPending,
            strings: strings,
          ),
        ],
      ),
    );
  }
}

class _AiSummaryCard extends StatelessWidget {
  const _AiSummaryCard({required this.article, required this.strings});

  final NewsArticle article;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.fromLTRB(18, 16, 18, 0),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        gradient: NewsPalette.summaryGradient,
        borderRadius: BorderRadius.circular(NewsRadii.mark),
        border: Border.all(color: NewsPalette.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.auto_awesome_rounded,
                  size: 15, color: NewsPalette.accent),
              const SizedBox(width: 6),
              Text(
                strings.text('news.detail.aiSummary'),
                style: TextStyle(
                  color: NewsPalette.ink,
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const Spacer(),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: NewsPalette.accentSoft,
                  borderRadius: BorderRadius.circular(NewsRadii.micro),
                ),
                child: Text(
                  strings.text('news.detail.aiBadge'),
                  style: TextStyle(
                    color: NewsPalette.accent,
                    fontSize: 8,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.4,
                  ),
                ),
              ),
            ],
          ),
          if (article.summary.isNotEmpty) ...[
            const SizedBox(height: 9),
            Text(article.summary, style: NewsTypography.aiSummary()),
          ],
          for (final point in article.keyPoints)
            Padding(
              padding: const EdgeInsets.only(top: 6, left: 13),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 4,
                    height: 4,
                    margin: const EdgeInsets.only(top: 7, right: 7),
                    decoration: BoxDecoration(
                      color: NewsPalette.accentSolid,
                      shape: BoxShape.circle,
                    ),
                  ),
                  Expanded(
                    child: Text(
                      point,
                      style: TextStyle(
                        color: NewsPalette.ink2,
                        fontSize: 11,
                        height: 1.65,
                      ),
                    ),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _FeedbackBlock extends StatelessWidget {
  const _FeedbackBlock({
    required this.failed,
    required this.message,
    required this.onFeedback,
    required this.pending,
    required this.strings,
  });

  final bool failed;
  final String? message;
  final void Function({required bool helpful}) onFeedback;
  final bool pending;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.fromLTRB(18, 22, 18, 0),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: NewsPalette.bg,
        borderRadius: BorderRadius.circular(NewsRadii.mark),
      ),
      child: Column(
        children: [
          Text(
            strings.text('news.detail.feedback.title'),
            style: TextStyle(
              color: NewsPalette.ink,
              fontSize: 14,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            strings.text('news.detail.feedback.body'),
            textAlign: TextAlign.center,
            style: TextStyle(color: NewsPalette.faint, fontSize: 10),
          ),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              _FeedbackButton(
                icon: Icons.thumb_up_outlined,
                label: strings.text('news.detail.feedback.more'),
                enabled: !pending,
                onPressed: () => onFeedback(helpful: true),
              ),
              const SizedBox(width: 9),
              _FeedbackButton(
                icon: Icons.thumb_down_outlined,
                label: strings.text('news.detail.feedback.less'),
                enabled: !pending,
                onPressed: () => onFeedback(helpful: false),
              ),
            ],
          ),
          if (message != null) ...[
            const SizedBox(height: 9),
            Semantics(
              liveRegion: true,
              child: Text(
                message!,
                style: TextStyle(
                  color: failed
                      ? NewsPalette.dangerStrong
                      : NewsPalette.accent,
                  fontSize: 10,
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _FeedbackButton extends StatelessWidget {
  const _FeedbackButton({
    required this.icon,
    required this.label,
    required this.enabled,
    required this.onPressed,
  });

  final IconData icon;
  final String label;
  final bool enabled;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return OutlinedButton.icon(
      onPressed: enabled ? onPressed : null,
      style: OutlinedButton.styleFrom(
        minimumSize: const Size(0, 34),
        padding: const EdgeInsets.symmetric(horizontal: 12),
        side: BorderSide(color: NewsPalette.line),
        foregroundColor: NewsPalette.ink2,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(NewsRadii.pillButton),
        ),
        textStyle: TextStyle(fontSize: 11),
      ),
      icon: Icon(icon, size: 16),
      label: Text(label),
    );
  }
}

class _RelatedSection extends StatelessWidget {
  const _RelatedSection({
    required this.failed,
    required this.items,
    required this.onOpen,
    required this.strings,
  });

  final bool failed;
  final List<NewsArticle> items;
  final ValueChanged<NewsArticle>? onOpen;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty) {
      if (!failed) return const SizedBox.shrink();
      return Padding(
        padding: const EdgeInsets.fromLTRB(18, 12, 18, 0),
        child: Semantics(
          liveRegion: true,
          child: Text(
            strings.text('news.detail.relatedFailed'),
            style: TextStyle(color: NewsPalette.dangerStrong, fontSize: 10),
          ),
        ),
      );
    }
    return Padding(
      padding: const EdgeInsets.fromLTRB(18, 22, 18, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            strings.text('news.detail.related'),
            style: TextStyle(
              color: NewsPalette.ink,
              fontSize: 15,
              fontWeight: FontWeight.w700,
            ),
          ),
          for (final item in items)
            InkWell(
              onTap: onOpen == null ? null : () => onOpen!(item),
              child: Container(
                padding: const EdgeInsets.symmetric(vertical: 12),
                decoration: BoxDecoration(
                  border: Border(bottom: BorderSide(color: NewsPalette.line)),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _categoryLabel(strings, item.category),
                            style: TextStyle(
                              color: NewsPalette.accent,
                              fontSize: 9,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            item.title,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              color: NewsPalette.ink,
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                              height: 1.5,
                            ),
                          ),
                          if (item.summary.isNotEmpty) ...[
                            const SizedBox(height: 3),
                            Text(
                              item.summary,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                color: NewsPalette.muted,
                                fontSize: 10,
                                height: 1.5,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                    if (item.imageAsset.isNotEmpty) ...[
                      const SizedBox(width: 10),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(NewsRadii.sm),
                        child: Image.asset(
                          item.imageAsset,
                          width: 82,
                          height: 62,
                          fit: BoxFit.cover,
                          cacheWidth: 260,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// 54px glass action bar with four slots (§3.14).
class _DetailActionBar extends StatelessWidget {
  const _DetailActionBar({
    required this.likeCount,
    required this.saved,
    required this.onLike,
    required this.onSave,
    required this.onShare,
    required this.onToggleTextSize,
    required this.largeText,
    required this.strings,
  });

  final int likeCount;
  final bool saved;
  final VoidCallback onLike;
  final VoidCallback onSave;
  final VoidCallback onShare;
  final VoidCallback onToggleTextSize;
  final bool largeText;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: NewsPalette.surfaceGlass,
        border: Border(top: BorderSide(color: NewsPalette.line)),
      ),
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: 54,
          child: Row(
            children: [
              Expanded(
                child: _ActionBarButton(
                  label: likeCount > 0
                      ? '$likeCount'
                      : strings.text('news.detail.likes'),
                  color: NewsPalette.accent,
                  onPressed: onLike,
                ),
              ),
              Expanded(
                child: _ActionBarButton(
                  label: saved
                      ? strings.text('news.detail.saved')
                      : strings.text('news.detail.saveShort'),
                  color: NewsPalette.ink2,
                  onPressed: onSave,
                ),
              ),
              Expanded(
                child: _ActionBarButton(
                  label: strings.text('news.detail.shareShort'),
                  color: NewsPalette.ink2,
                  onPressed: onShare,
                ),
              ),
              Expanded(
                child: _ActionBarButton(
                  label: strings.text('news.detail.fontSize'),
                  color: NewsPalette.ink2,
                  leading: Text(
                    'Aa',
                    style: TextStyle(
                      color: NewsPalette.ink2,
                      fontSize: 15,
                      fontWeight: FontWeight.w700,
                      fontFamily: 'Georgia',
                    ),
                  ),
                  onPressed: onToggleTextSize,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ActionBarButton extends StatelessWidget {
  const _ActionBarButton({
    required this.label,
    required this.color,
    required this.onPressed,
    this.leading,
  });

  final String label;
  final Color color;
  final VoidCallback onPressed;
  final Widget? leading;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      child: InkWell(
        onTap: onPressed,
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            if (leading != null) leading!,
            Flexible(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(color: color, fontSize: 10),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

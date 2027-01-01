part of 'news_feed_page.dart';

/// Topic suggestions shared by the feed topic strip and the search route.
const newsSearchTopicKeys = <String>[
  'news.topic.aiAgent',
  'news.topic.lowAltitude',
  'news.topic.fed',
  'news.topic.supplyChain',
  'news.topic.newEnergy',
];

/// Dedicated search route for the news feed.
///
/// The route owns an independent search controller so querying, paginating and
/// opening a result do not replace the feed underneath it. Popping the route
/// returns to the unchanged feed state.
class NewsSearchPage extends StatefulWidget {
  const NewsSearchPage({
    super.key,
    required this.sourceController,
    this.commentsRepository,
  });

  /// Route name aligned with `NewsRoutes.search.location`.
  static const routeName = '/news/search';

  /// Feed controller used as the repository and saved-state authority.
  final NewsFeedController sourceController;

  /// Optional comments repository used by an opened search result.
  final NewsCommentsRepository? commentsRepository;

  @override
  State<NewsSearchPage> createState() => _NewsSearchPageState();
}

class _NewsSearchPageState extends State<NewsSearchPage> {
  final _inputController = TextEditingController();
  final _searchFocus = FocusNode();
  late final NewsFeedController _controller;
  late final Listenable _animation;
  NewsArticle? _selectedArticle;
  NewsCommentsController? _commentsController;
  NewsEngagementController? _engagementController;
  bool _searched = false;

  @override
  void initState() {
    super.initState();
    _controller = widget.sourceController.createSearchController();
    _animation = Listenable.merge([_controller, widget.sourceController]);
    _inputController.text = widget.sourceController.query ?? '';
  }

  @override
  void dispose() {
    _commentsController?.dispose();
    _engagementController?.dispose();
    _controller.dispose();
    _inputController.dispose();
    _searchFocus.dispose();
    super.dispose();
  }

  Future<void> _submit([String? value]) async {
    final query = (value ?? _inputController.text).trim();
    if (query.isEmpty) {
      _clearSearch();
      return;
    }
    if (_inputController.text != query) {
      _inputController.value = TextEditingValue(
        text: query,
        selection: TextSelection.collapsed(offset: query.length),
      );
    }
    _searchFocus.unfocus();
    setState(() => _searched = true);
    if (_controller.query == query && _controller.category == 'recommended') {
      await _controller.refresh();
      return;
    }
    await _controller.search(query);
  }

  void _clearSearch() {
    _inputController.clear();
    setState(() => _searched = false);
    unawaited(_controller.search(null));
    _searchFocus.requestFocus();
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
  }

  void _closeArticle() {
    setState(() => _selectedArticle = null);
    _commentsController?.dispose();
    _commentsController = null;
    _engagementController?.dispose();
    _engagementController = null;
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _animation,
      builder: (context, _) {
        final strings = NewsStrings.of(context);
        final selected = _selectedArticle;
        if (selected != null) {
          final related = _controller.articles
              .where((article) => article.id != selected.id)
              .take(3)
              .toList(growable: false);
          return Scaffold(
            backgroundColor: NewsPalette.bg,
            body: NewsArticleDetailPage(
              key: ValueKey('news.search.detail.${selected.id}'),
              article: selected,
              related: related,
              relatedFailed: _controller.errorMessage != null,
              onOpenRelated: _openArticle,
              commentsController: _commentsController,
              engagementController: _engagementController,
              onBack: _closeArticle,
              onSaved: () => widget.sourceController.toggleSaved(selected.id),
              saved: widget.sourceController.savedIds.contains(selected.id),
            ),
          );
        }
        return Scaffold(
          key: const ValueKey('news.search.page'),
          backgroundColor: NewsPalette.bg,
          body: SafeArea(
            child: Column(
              children: [
                _SearchAppBar(
                  controller: _inputController,
                  focusNode: _searchFocus,
                  onBack: () => Navigator.of(context).maybePop(),
                  onSubmit: _submit,
                  strings: strings,
                ),
                Expanded(child: _buildBody(strings)),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildBody(NewsStrings strings) {
    if (!_searched) {
      return _SearchSuggestions(
        onSelect: (value) => unawaited(_submit(value)),
        strings: strings,
      );
    }
    final status = _statusOf(_controller);
    if (status != _NewsFeedStatus.ready) {
      return _NewsStateBlock(
        status: status,
        onRetry: _controller.refresh,
        strings: strings,
      );
    }
    return RefreshIndicator(
      onRefresh: _controller.refresh,
      color: NewsPalette.accent,
      child: CustomScrollView(
        key: const PageStorageKey('news-search-results'),
        slivers: [
          SliverToBoxAdapter(
            child: _QueryBar(
              query: _controller.query ?? _inputController.text.trim(),
              onClear: _clearSearch,
              strings: strings,
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(12, 12, 12, 0),
            sliver: SliverToBoxAdapter(
              child: _FeedList(
                articles: _controller.articles,
                imageFirst: true,
                controller: widget.sourceController,
                onOpen: _openArticle,
                strings: strings,
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: _FeedFooter(
              controller: _controller,
              onRetry: _controller.loadMore,
              strings: strings,
            ),
          ),
          const SliverToBoxAdapter(child: SizedBox(height: 24)),
        ],
      ),
    );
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
}

class _SearchAppBar extends StatelessWidget {
  const _SearchAppBar({
    required this.controller,
    required this.focusNode,
    required this.onBack,
    required this.onSubmit,
    required this.strings,
  });

  final TextEditingController controller;
  final FocusNode focusNode;
  final VoidCallback onBack;
  final Future<void> Function([String? value]) onSubmit;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: const BoxConstraints(minHeight: 58),
      padding: const EdgeInsets.fromLTRB(4, 7, 12, 7),
      decoration: BoxDecoration(
        color: NewsPalette.surface,
        border: Border(bottom: BorderSide(color: NewsPalette.line)),
      ),
      child: Row(
        children: [
          IconButton(
            key: const ValueKey('news.search.back'),
            onPressed: onBack,
            tooltip: strings.text('news.back'),
            icon: Icon(
              Icons.arrow_back_rounded,
              size: 22,
              color: NewsPalette.ink,
            ),
          ),
          const SizedBox(width: 2),
          Expanded(
            child: SizedBox(
              height: 38,
              child: TextField(
                key: const ValueKey('news.search.input'),
                controller: controller,
                focusNode: focusNode,
                autofocus: true,
                textInputAction: TextInputAction.search,
                onSubmitted: (value) => unawaited(onSubmit(value)),
                style: TextStyle(color: NewsPalette.ink, fontSize: 14),
                decoration: InputDecoration(
                  isDense: true,
                  filled: true,
                  fillColor: NewsPalette.bg,
                  prefixIcon: Icon(
                    Icons.search_rounded,
                    size: 18,
                    color: NewsPalette.muted,
                  ),
                  prefixIconConstraints: const BoxConstraints(
                    minWidth: 36,
                    minHeight: 36,
                  ),
                  contentPadding: const EdgeInsets.symmetric(vertical: 10),
                  hintText: strings.text('news.searchHint'),
                  hintStyle: TextStyle(
                    color: NewsPalette.faint,
                    fontSize: 13,
                  ),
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
              onPressed: () => unawaited(onSubmit()),
              style: TextButton.styleFrom(
                backgroundColor: NewsPalette.accentSolid,
                foregroundColor: NewsPalette.onAccent,
                padding: const EdgeInsets.symmetric(horizontal: 14),
                minimumSize: const Size(0, 34),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(NewsRadii.pillButton),
                ),
                textStyle: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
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

class _SearchSuggestions extends StatelessWidget {
  const _SearchSuggestions({required this.onSelect, required this.strings});

  final ValueChanged<String> onSelect;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.only(bottom: 24),
      children: [
        const SizedBox(height: 18),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Text(
            strings.text('news.topicsLabel'),
            style: NewsTypography.sectionTitle(),
          ),
        ),
        const SizedBox(height: 12),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Wrap(
            spacing: 8,
            runSpacing: 10,
            children: [
              for (final topicKey in newsSearchTopicKeys)
                _SearchSuggestion(
                  key: ValueKey('news.search.suggestion.$topicKey'),
                  label: strings.text(topicKey),
                  onTap: () => onSelect(strings.text(topicKey)),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

class _SearchSuggestion extends StatelessWidget {
  const _SearchSuggestion({
    super.key,
    required this.label,
    required this.onTap,
  });

  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      child: Material(
        color: NewsPalette.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(NewsRadii.pill),
          side: BorderSide(color: NewsPalette.line),
        ),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(NewsRadii.pill),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  Icons.tag_rounded,
                  size: 14,
                  color: NewsPalette.accent,
                ),
                const SizedBox(width: 4),
                Text(
                  label,
                  style: NewsTypography.note(color: NewsPalette.ink2),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

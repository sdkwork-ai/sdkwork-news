class NewsArticle {
  const NewsArticle({
    required this.id,
    required this.category,
    required this.title,
    required this.source,
    required this.timeLabel,
    required this.imageAsset,
    required this.commentCount,
    this.summary = '',
    this.body = const <String>[],
    this.tags = const <String>[],
    this.keyPoints = const <String>[],
    this.featured = false,
  });

  final String id;
  final String category;
  final String title;
  final String source;
  final String timeLabel;
  final String imageAsset;
  final int commentCount;
  final String summary;
  final List<String> body;
  final List<String> tags;
  final List<String> keyPoints;

  /// Marks the editor-picked story that the H5 feed badges with 「精选」.
  final bool featured;

  /// Estimated reading time in minutes; H5 renders `{n} 分钟`.
  int get readingMinutes {
    final characters = summary.length +
        body.fold<int>(0, (total, paragraph) => total + paragraph.length);
    if (characters <= 0) {
      return 1;
    }
    return (characters / 260).ceil().clamp(1, 30);
  }
}

class NewsArticlePage {
  const NewsArticlePage({
    required this.items,
    required this.hasMore,
    this.nextCursor,
  });

  final List<NewsArticle> items;
  final bool hasMore;
  final String? nextCursor;
}

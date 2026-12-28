import 'package:flutter/material.dart'; // ignore: deprecated_member_use
import 'package:sdkwork_news_flutter_mobile_commons/sdkwork_news_flutter_mobile_commons.dart';

import '../controllers/news_comments_controller.dart';
import '../models/news_comment.dart';

class NewsCommentsSection extends StatefulWidget {
  const NewsCommentsSection({
    super.key,
    required this.controller,
  });

  final NewsCommentsController controller;

  @override
  State<NewsCommentsSection> createState() => _NewsCommentsSectionState();
}

class _NewsCommentsSectionState extends State<NewsCommentsSection> {
  final _input = TextEditingController();
  String? _replyToId;
  String? _replyToName;

  @override
  void initState() {
    super.initState();
    widget.controller.initialize();
  }

  @override
  void dispose() {
    _input.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final body = _input.text.trim();
    if (body.isEmpty) {
      return;
    }
    final succeeded = await widget.controller.submit(
      body,
      parentId: _replyToId,
    );
    if (!mounted) {
      return;
    }
    if (succeeded) {
      _input.clear();
      setState(() {
        _replyToId = null;
        _replyToName = null;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(NewsStrings.of(context).text('comments.published'))),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final strings = NewsStrings.of(context);
    return AnimatedBuilder(
      animation: widget.controller,
      builder: (context, _) {
        final controller = widget.controller;
        final count = controller.summary?.publishedCount ??
            controller.comments.length;
        return Container(
          margin: const EdgeInsets.only(top: 26),
          padding: const EdgeInsets.only(top: 18),
          decoration: BoxDecoration(
            border: Border(top: BorderSide(color: NewsPalette.line)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(
                    Icons.chat_bubble_outline_rounded,
                    size: 17,
                    color: NewsPalette.ink,
                  ),
                  const SizedBox(width: 6),
                  Text(
                    strings.text('comments.title'),
                    style: NewsTypography.commentsTitle(),
                  ),
                  const SizedBox(width: 6),
                  Container(
                    constraints: const BoxConstraints(minWidth: 20),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 6,
                      vertical: 1,
                    ),
                    decoration: BoxDecoration(
                      color: NewsPalette.accentSoft,
                      borderRadius: BorderRadius.circular(9),
                    ),
                    child: Text(
                      '$count',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        color: NewsPalette.accent,
                        fontSize: 10,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  const Spacer(),
                  Text(
                    strings.text('comments.disclaimer'),
                    style: TextStyle(
                      color: NewsPalette.faint,
                      fontSize: 9,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.all(13),
                decoration: BoxDecoration(
                  color: NewsPalette.bg,
                  borderRadius: BorderRadius.circular(NewsRadii.composer),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 30,
                          height: 30,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            gradient: NewsPalette.accentGradient,
                            shape: BoxShape.circle,
                          ),
                          child: Text(
                            strings.text('comments.me'),
                            style: TextStyle(
                              color: NewsPalette.onAccent,
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            _replyToName == null
                                ? strings.text('comments.compose')
                                : strings
                                    .text('comments.replyingTo')
                                    .replaceAll('{name}', _replyToName ?? ''),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              color: NewsPalette.ink,
                              fontSize: 11,
                            ),
                          ),
                        ),
                        if (_replyToName != null)
                          TextButton(
                            onPressed: () => setState(() {
                              _replyToId = null;
                              _replyToName = null;
                            }),
                            style: TextButton.styleFrom(
                              minimumSize: const Size(0, 26),
                              padding:
                                  const EdgeInsets.symmetric(horizontal: 4),
                              foregroundColor: NewsPalette.accent,
                              textStyle: TextStyle(
                                fontSize: 9,
                                color: NewsPalette.accent,
                              ),
                            ),
                            child: Text(
                              strings.text('comments.cancelReply'),
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: _input,
                      maxLength: 300,
                      maxLines: 5,
                      minLines: 3,
                      onChanged: (_) => setState(() {}),
                      style: TextStyle(
                        color: NewsPalette.ink,
                        fontSize: 12,
                        height: 1.6,
                      ),
                      decoration: InputDecoration(
                        filled: true,
                        fillColor: NewsPalette.surface,
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: 11,
                          vertical: 10,
                        ),
                        hintText: _replyToName == null
                            ? strings.text('comments.placeholder')
                            : strings
                                .text('comments.replyPlaceholder')
                                .replaceAll('{name}', _replyToName ?? ''),
                        hintStyle: TextStyle(
                          color: NewsPalette.faint,
                          fontSize: 12,
                        ),
                        counterText: '',
                        border: OutlineInputBorder(
                          borderRadius:
                              BorderRadius.circular(NewsRadii.panel),
                          borderSide: BorderSide(color: NewsPalette.line),
                        ),
                        enabledBorder: OutlineInputBorder(
                          borderRadius:
                              BorderRadius.circular(NewsRadii.panel),
                          borderSide: BorderSide(color: NewsPalette.line),
                        ),
                        focusedBorder: OutlineInputBorder(
                          borderRadius:
                              BorderRadius.circular(NewsRadii.panel),
                          borderSide: BorderSide(color: NewsPalette.accent),
                        ),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Text(
                          strings.format(
                            'comments.counter',
                            {'count': _input.text.length},
                          ),
                          style: TextStyle(
                            color: NewsPalette.faint,
                            fontSize: 9,
                          ),
                        ),
                        const Spacer(),
                        SizedBox(
                          height: 30,
                          child: TextButton.icon(
                            onPressed: controller.isSubmitting ||
                                    _input.text.trim().isEmpty
                                ? null
                                : _submit,
                            style: TextButton.styleFrom(
                              backgroundColor: NewsPalette.accentSolid,
                              foregroundColor: NewsPalette.onAccent,
                              disabledBackgroundColor:
                                  NewsPalette.accentSolid.withValues(alpha: 0.45),
                              disabledForegroundColor: NewsPalette.onAccent,
                              minimumSize: const Size(0, 30),
                              padding:
                                  const EdgeInsets.symmetric(horizontal: 13),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(15),
                              ),
                              textStyle: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: NewsPalette.onAccent,
                              ),
                            ),
                            icon: controller.isSubmitting
                                ? SizedBox(
                                    width: 14,
                                    height: 14,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: NewsPalette.onAccent,
                                    ),
                                  )
                                : const Icon(Icons.send_rounded, size: 14),
                            label: Text(
                              controller.isSubmitting
                                  ? strings.text('comments.sending')
                                  : strings.text('comments.send'),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              if (controller.isLoading)
                SizedBox(
                  height: 150,
                  child: Center(
                    child: SizedBox(
                      width: 22,
                      height: 22,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: NewsPalette.muted,
                      ),
                    ),
                  ),
                )
              else if (controller.errorMessage != null)
                _StateMessage(
                  title: strings.text('comments.loadFailed'),
                  body: strings.text('comments.unavailable'),
                  actionLabel: strings.text('common.retry'),
                  onAction: controller.refresh,
                )
              else if (controller.comments.isEmpty)
                _StateMessage(
                  title: strings.text('comments.empty'),
                  body: strings.text('comments.emptyHint'),
                )
              else
                Column(
                  children: [
                    for (final comment in controller.comments)
                      _CommentTile(
                        comment: comment,
                        onLike: () => controller.toggleLike(comment.id),
                        onReply: () => setState(() {
                          _replyToId = comment.id;
                          _replyToName = comment.authorName;
                        }),
                        onRemove: comment.authorId == 'viewer'
                            ? () => controller.remove(comment.id)
                            : null,
                      ),
                    if (controller.hasMore)
                      SizedBox(
                        width: double.infinity,
                        height: 36,
                        child: OutlinedButton(
                          onPressed: controller.isLoadingMore
                              ? null
                              : controller.loadMore,
                          style: OutlinedButton.styleFrom(
                            minimumSize: const Size(0, 36),
                            side: BorderSide(color: NewsPalette.line),
                            foregroundColor: NewsPalette.ink2,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(
                                NewsRadii.search,
                              ),
                            ),
                            textStyle: TextStyle(fontSize: 11),
                          ),
                          child: Text(
                            controller.isLoadingMore
                                ? strings.text('comments.loading')
                                : strings.text('comments.loadMore'),
                          ),
                        ),
                      ),
                  ],
                ),
              if (controller.actionErrorMessage != null)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Semantics(
                    liveRegion: true,
                    child: Text(
                      strings.text('comments.failed'),
                      style: TextStyle(
                        color: NewsPalette.dangerStrong,
                        fontSize: 10,
                      ),
                    ),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}

class _CommentTile extends StatelessWidget {
  const _CommentTile({
    required this.comment,
    required this.onLike,
    required this.onReply,
    required this.onRemove,
  });

  final NewsComment comment;
  final VoidCallback onLike;
  final VoidCallback onReply;
  final VoidCallback? onRemove;

  @override
  Widget build(BuildContext context) {
    final strings = NewsStrings.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 14),
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: NewsPalette.line)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 30,
            height: 30,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              gradient: NewsPalette.accentGradient,
              shape: BoxShape.circle,
            ),
            child: Text(
              comment.authorName.isEmpty
                  ? '?'
                  : comment.authorName.substring(0, 1),
              style: TextStyle(
                color: NewsPalette.onAccent,
                fontSize: 11,
                fontWeight: FontWeight.w800,
              ),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Flexible(
                      child: Text(
                        comment.authorName,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          color: NewsPalette.ink,
                          fontSize: 11,
                        ),
                      ),
                    ),
                    if (comment.quoteAuthorName != null) ...[
                      const SizedBox(width: 6),
                      Text(
                        strings
                            .text('comments.replyingTo')
                            .replaceAll('{name}', comment.quoteAuthorName!),
                        style: TextStyle(
                          color: NewsPalette.accent,
                          fontSize: 9,
                        ),
                      ),
                    ],
                    const Spacer(),
                    Text(
                      _relativeTime(comment.createdAt),
                      style: TextStyle(
                        color: NewsPalette.subtle,
                        fontSize: 9,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(comment.body, style: NewsTypography.commentBody()),
                const SizedBox(height: 6),
                Row(
                  children: [
                    _CommentAction(
                      icon: comment.viewerLiked
                          ? Icons.favorite_rounded
                          : Icons.favorite_border_rounded,
                      label: comment.likeCount > 0
                          ? '${comment.likeCount}'
                          : strings.text('comments.like'),
                      active: comment.viewerLiked,
                      onTap: onLike,
                    ),
                    const SizedBox(width: 14),
                    _CommentAction(
                      icon: Icons.reply_rounded,
                      label: strings.text('comments.reply'),
                      onTap: onReply,
                    ),
                    if (onRemove != null) ...[
                      const SizedBox(width: 14),
                      _CommentAction(
                        icon: Icons.delete_outline_rounded,
                        label: strings.text('comments.delete'),
                        onTap: onRemove!,
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _CommentAction extends StatelessWidget {
  const _CommentAction({
    required this.icon,
    required this.label,
    required this.onTap,
    this.active = false,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final bool active;

  @override
  Widget build(BuildContext context) {
    final color = active ? NewsPalette.accent : NewsPalette.faint;
    return Semantics(
      button: true,
      toggled: active,
      label: label,
      child: InkWell(
        onTap: onTap,
        child: Container(
          constraints: const BoxConstraints(minHeight: 30),
          padding: const EdgeInsets.symmetric(horizontal: 2),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 14, color: color),
              const SizedBox(width: 3),
              Text(label, style: TextStyle(color: color, fontSize: 9)),
            ],
          ),
        ),
      ),
    );
  }
}

class _StateMessage extends StatelessWidget {
  const _StateMessage({
    required this.title,
    required this.body,
    this.actionLabel,
    this.onAction,
  });

  final String title;
  final String body;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    return ConstrainedBox(
      constraints: const BoxConstraints(minHeight: 150),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 26),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(
              title,
              style: TextStyle(
                color: NewsPalette.ink,
                fontWeight: FontWeight.w700,
                fontSize: 13,
              ),
            ),
            const SizedBox(height: 5),
            Text(
              body,
              textAlign: TextAlign.center,
              style: TextStyle(color: NewsPalette.muted, fontSize: 10),
            ),
            if (onAction != null && actionLabel != null) ...[
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: onAction,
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
                child: Text(actionLabel!),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

String _relativeTime(DateTime value) {
  final minutes = DateTime.now().toUtc().difference(value.toUtc()).inMinutes;
  if (minutes < 1) {
    return '刚刚';
  }
  if (minutes < 60) {
    return '$minutes 分钟前';
  }
  final hours = minutes ~/ 60;
  if (hours < 24) {
    return '$hours 小时前';
  }
  return '${hours ~/ 24} 天前';
}

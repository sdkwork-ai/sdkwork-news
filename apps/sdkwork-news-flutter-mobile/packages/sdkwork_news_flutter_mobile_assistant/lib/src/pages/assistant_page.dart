import 'dart:async';

import 'package:flutter/material.dart'; // ignore: deprecated_member_use
import 'package:sdkwork_news_flutter_mobile_commons/sdkwork_news_flutter_mobile_commons.dart';
import 'package:sdkwork_news_flutter_mobile_core/sdkwork_news_flutter_mobile_core.dart';

import '../controllers/assistant_controller.dart';

class AssistantPage extends StatefulWidget {
  const AssistantPage(
      {super.key, required this.controller, this.onSecondaryPageChanged});

  final AssistantController controller;
  final ValueChanged<bool>? onSecondaryPageChanged;

  @override
  State<AssistantPage> createState() => _AssistantPageState();
}

class _AssistantPageState extends State<AssistantPage> {
  @override
  void initState() {
    super.initState();
    widget.controller.addListener(_handleControllerChanged);
    widget.controller.initialize();
  }

  void _handleControllerChanged() {
    widget.onSecondaryPageChanged
        ?.call(widget.controller.selectedAgent != null);
  }

  void _openAgent(NewsAgent agent) {
    widget.onSecondaryPageChanged?.call(true);
    unawaited(widget.controller.selectAgent(agent));
  }

  void _closeConversation() {
    widget.onSecondaryPageChanged?.call(false);
    widget.controller.closeConversation();
  }

  @override
  void didUpdateWidget(covariant AssistantPage oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.controller != widget.controller) {
      oldWidget.controller.removeListener(_handleControllerChanged);
      widget.controller.addListener(_handleControllerChanged);
    }
    if (oldWidget.onSecondaryPageChanged != widget.onSecondaryPageChanged) {
      widget.onSecondaryPageChanged
          ?.call(widget.controller.selectedAgent != null);
    }
  }

  @override
  void dispose() {
    widget.controller.removeListener(_handleControllerChanged);
    widget.onSecondaryPageChanged?.call(false);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: widget.controller,
      builder: (context, _) {
        final agent = widget.controller.selectedAgent;
        return agent == null
            ? _AssistantInbox(
                controller: widget.controller,
                onAgentSelected: _openAgent,
              )
            : _AssistantConversation(
                controller: widget.controller,
                agent: agent,
                onClose: _closeConversation,
              );
      },
    );
  }
}

class _AssistantInbox extends StatefulWidget {
  const _AssistantInbox({
    required this.controller,
    required this.onAgentSelected,
  });

  final AssistantController controller;
  final ValueChanged<NewsAgent> onAgentSelected;

  @override
  State<_AssistantInbox> createState() => _AssistantInboxState();
}

class _AssistantInboxState extends State<_AssistantInbox> {
  final _search = TextEditingController();
  String _query = '';

  AssistantController get controller => widget.controller;

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  List<NewsAgent> get _visibleAgents {
    final query = _query.trim().toLowerCase();
    if (query.isEmpty) return controller.agents;
    return controller.agents
        .where(
          (agent) =>
              agent.name.toLowerCase().contains(query) ||
              agent.description.toLowerCase().contains(query),
        )
        .toList(growable: false);
  }

  @override
  Widget build(BuildContext context) {
    final strings = NewsStrings.of(context);
    final agents = _visibleAgents;
    return SafeArea(
      bottom: false,
      child: ColoredBox(
        color: NewsPalette.bg,
        child: CustomScrollView(
          key: const PageStorageKey('assistant-inbox'),
          slivers: [
            SliverToBoxAdapter(
              child: _InboxHeader(
                canCreate: !controller.isLoading,
                onCreate: () => _showCreateSheet(context, controller),
                strings: strings,
              ),
            ),
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 0),
              sliver: SliverList.list(
                children: [
                  SizedBox(
                    height: 38,
                    child: TextField(
                      controller: _search,
                      onChanged: (value) => setState(() => _query = value),
                      style: TextStyle(color: NewsPalette.ink, fontSize: 13),
                      decoration: InputDecoration(
                        filled: true,
                        fillColor: NewsPalette.surface,
                        contentPadding:
                            const EdgeInsets.symmetric(horizontal: 10),
                        hintText: strings.text('assistant.search'),
                        hintStyle: TextStyle(
                          color: NewsPalette.faint,
                          fontSize: 13,
                        ),
                        prefixIcon: Icon(
                          Icons.search_rounded,
                          size: 17,
                          color: NewsPalette.muted,
                        ),
                        prefixIconConstraints: const BoxConstraints(
                          minWidth: 36,
                          minHeight: 36,
                        ),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(NewsRadii.panel),
                          borderSide: BorderSide(color: NewsPalette.line),
                        ),
                        enabledBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(NewsRadii.panel),
                          borderSide: BorderSide(color: NewsPalette.line),
                        ),
                        focusedBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(NewsRadii.panel),
                          borderSide: BorderSide(color: NewsPalette.accent),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  _ReadingSummary(strings: strings),
                  const SizedBox(height: 18),
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          strings.text('assistant.sessions'),
                          style: TextStyle(
                            color: NewsPalette.ink,
                            fontSize: 14,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      TextButton(
                        onPressed: controller.markAllRead,
                        style: TextButton.styleFrom(
                          minimumSize: const Size(0, 28),
                          padding: const EdgeInsets.symmetric(horizontal: 4),
                          foregroundColor: NewsPalette.accent,
                          textStyle: TextStyle(
                            fontSize: 10,
                            color: NewsPalette.accent,
                          ),
                        ),
                        child: Text(strings.text('assistant.markAllRead')),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                ],
              ),
            ),
            if (controller.isLoading && controller.agents.isEmpty)
              SliverToBoxAdapter(
                child: _AssistantState(
                  minHeight: 118,
                  title: strings.text('assistant.syncAgents'),
                  loading: true,
                ),
              )
            else if (controller.errorMessage != null &&
                controller.agents.isEmpty)
              SliverToBoxAdapter(
                child: _AssistantState(
                  minHeight: 118,
                  title: strings.text('assistant.agentsUnavailable'),
                  icon: Icons.cloud_off_rounded,
                  actionLabel: strings.text('assistant.retry'),
                  onAction: controller.initialize,
                  liveRegion: true,
                ),
              )
            else if (controller.agents.isEmpty)
              SliverToBoxAdapter(
                child: _AssistantState(
                  minHeight: 118,
                  title: strings.text('assistant.noAgents'),
                  icon: Icons.smart_toy_outlined,
                ),
              )
            else if (agents.isEmpty)
              SliverToBoxAdapter(
                child: _AssistantState(
                  minHeight: 118,
                  title: strings.text('assistant.noMatch'),
                  icon: Icons.search_off_rounded,
                ),
              )
            else
              SliverPadding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                sliver: SliverList.builder(
                  itemCount: agents.length,
                  itemBuilder: (context, index) {
                    final agent = agents[index];
                    return _AgentRow(
                      agent: agent,
                      onTap: () => widget.onAgentSelected(agent),
                    );
                  },
                ),
              ),
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 17, 16, 24),
              sliver: SliverToBoxAdapter(
                child: _CreateAgentCard(
                  onPressed: () => _showCreateSheet(context, controller),
                  strings: strings,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _InboxHeader extends StatelessWidget {
  const _InboxHeader({
    required this.canCreate,
    required this.onCreate,
    required this.strings,
  });

  final bool canCreate;
  final VoidCallback onCreate;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: const BoxConstraints(minHeight: 76),
      padding: const EdgeInsets.fromLTRB(17, 10, 17, 8),
      alignment: Alignment.bottomCenter,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  strings.text('assistant.title'),
                  style: NewsTypography.pageTitle(23),
                ),
                Text(
                  strings.text('assistant.updates'),
                  style: TextStyle(color: NewsPalette.muted, fontSize: 11),
                ),
              ],
            ),
          ),
          Semantics(
            button: true,
            label: strings.text('assistant.create'),
            child: SizedBox(
              width: 44,
              height: 44,
              child: IconButton.filled(
                padding: EdgeInsets.zero,
                onPressed: canCreate ? onCreate : null,
                style: IconButton.styleFrom(
                  backgroundColor: NewsPalette.accentSolid,
                  foregroundColor: NewsPalette.onAccent,
                  disabledBackgroundColor: NewsPalette.surfaceActive,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(NewsRadii.mark),
                  ),
                ),
                icon: const Icon(Icons.add_rounded, size: 20),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _AssistantState extends StatelessWidget {
  const _AssistantState({
    required this.minHeight,
    required this.title,
    this.icon,
    this.loading = false,
    this.actionLabel,
    this.onAction,
    this.liveRegion = false,
  });

  final double minHeight;
  final String title;
  final IconData? icon;
  final bool loading;
  final String? actionLabel;
  final VoidCallback? onAction;
  final bool liveRegion;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: liveRegion,
      container: true,
      child: ConstrainedBox(
        constraints: BoxConstraints(minHeight: minHeight),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 26),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              if (loading)
                SizedBox(
                  width: 22,
                  height: 22,
                  child: CircularProgressIndicator(
                    strokeWidth: 2,
                    color: NewsPalette.muted,
                  ),
                )
              else if (icon != null)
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
              if (onAction != null && actionLabel != null) ...[
                const SizedBox(height: 12),
                OutlinedButton.icon(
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
                  icon: const Icon(Icons.refresh_rounded, size: 14),
                  label: Text(actionLabel!),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _ReadingSummary extends StatelessWidget {
  const _ReadingSummary({required this.strings});

  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: NewsPalette.accentDeep,
        borderRadius: BorderRadius.circular(NewsRadii.mark),
      ),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(
                child: _Metric(
                  icon: Icons.auto_awesome_outlined,
                  label: strings.text('assistant.todayRead'),
                  value: '246',
                  unit: strings.text('assistant.items'),
                ),
              ),
              Container(
                width: 1,
                height: 48,
                color: NewsPalette.whiteOverlayLine,
              ),
              Expanded(
                child: _Metric(
                  icon: Icons.schedule_rounded,
                  label: strings.text('assistant.savedTime'),
                  value: '1.7',
                  unit: strings.text('assistant.hours'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Container(
            height: 44,
            padding: const EdgeInsets.symmetric(horizontal: 11),
            decoration: BoxDecoration(
              color: NewsPalette.whiteOverlayFill,
              borderRadius: BorderRadius.circular(NewsRadii.sm),
            ),
            child: Row(
              children: [
                Icon(
                  Icons.calendar_month_outlined,
                  color: NewsPalette.onDeep,
                  size: 16,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    strings.text('assistant.nextRun'),
                    style: TextStyle(
                      color: NewsPalette.onDeep,
                      fontSize: 10,
                    ),
                  ),
                ),
                Icon(
                  Icons.chevron_right_rounded,
                  color: NewsPalette.onDeep,
                  size: 16,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Metric extends StatelessWidget {
  const _Metric({
    required this.icon,
    required this.label,
    required this.value,
    required this.unit,
  });

  final IconData icon;
  final String label;
  final String value;
  final String unit;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 4),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 15, color: NewsPalette.accentOnDeep),
              const SizedBox(width: 5),
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: NewsPalette.onDeep2,
                    fontSize: 10,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                value,
                style: TextStyle(
                  color: NewsPalette.onDeep,
                  fontSize: 22,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(width: 5),
              Padding(
                padding: const EdgeInsets.only(bottom: 3),
                child: Text(
                  unit,
                  style: TextStyle(
                    color: NewsPalette.onDeep2,
                    fontSize: 9,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _AgentRow extends StatelessWidget {
  const _AgentRow({required this.agent, required this.onTap});

  final NewsAgent agent;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: agent.name,
      child: Stack(
        children: [
          InkWell(
            onTap: onTap,
            child: Container(
              constraints: const BoxConstraints(minHeight: 78),
              padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 12),
              decoration: BoxDecoration(
                border: Border(bottom: BorderSide(color: NewsPalette.line)),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  AgentAvatar(
                    initial: agent.initial,
                    color: Color(agent.colorValue),
                    size: 44,
                  ),
                  const SizedBox(width: 11),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                agent.name,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  color: NewsPalette.ink,
                                  fontSize: 14,
                                ),
                              ),
                            ),
                            Text(
                              agent.lastActivityLabel,
                              style: TextStyle(
                                color: NewsPalette.faint,
                                fontSize: 9,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 3),
                        Padding(
                          padding: const EdgeInsets.only(right: 20),
                          child: Text(
                            agent.summary,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              color: NewsPalette.ink2,
                              fontSize: 11,
                              height: 1.45,
                            ),
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          agent.description,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            color: NewsPalette.faint,
                            fontSize: 9,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          if (agent.unreadCount > 0)
            Positioned(
              right: 7,
              top: 39,
              child: Container(
                constraints: const BoxConstraints(minWidth: 18, minHeight: 18),
                alignment: Alignment.center,
                padding: const EdgeInsets.symmetric(horizontal: 5),
                decoration: BoxDecoration(
                  color: NewsPalette.accentSolid,
                  borderRadius: BorderRadius.circular(9),
                ),
                child: Text(
                  '${agent.unreadCount}',
                  style: TextStyle(
                    color: NewsPalette.onAccent,
                    fontSize: 9,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _CreateAgentCard extends StatelessWidget {
  const _CreateAgentCard({required this.onPressed, required this.strings});

  final VoidCallback onPressed;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      child: InkWell(
        onTap: onPressed,
        borderRadius: BorderRadius.circular(NewsRadii.panel),
        child: Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(NewsRadii.panel),
            border: Border.all(
              color: NewsPalette.lineStrong,
              style: BorderStyle.solid,
            ),
          ),
          child: Row(
            children: [
              Icon(Icons.smart_toy_outlined,
                  size: 21, color: NewsPalette.accent),
              const SizedBox(width: 9),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      strings.text('assistant.newCapability'),
                      style: TextStyle(
                        color: NewsPalette.accent,
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      strings.text('assistant.createHint'),
                      style: TextStyle(
                        color: NewsPalette.muted,
                        fontSize: 9,
                      ),
                    ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded,
                  size: 18, color: NewsPalette.accent),
            ],
          ),
        ),
      ),
    );
  }
}

class _AssistantConversation extends StatefulWidget {
  const _AssistantConversation({
    required this.controller,
    required this.agent,
    required this.onClose,
  });

  final AssistantController controller;
  final NewsAgent agent;
  final VoidCallback onClose;

  @override
  State<_AssistantConversation> createState() => _AssistantConversationState();
}

class _AssistantConversationState extends State<_AssistantConversation> {
  final _composer = TextEditingController();
  final _composerFocus = FocusNode();
  bool _showFullAnalysis = false;

  @override
  void dispose() {
    _composer.dispose();
    _composerFocus.dispose();
    super.dispose();
  }

  bool get _canSend =>
      _composer.text.trim().isNotEmpty && !widget.controller.isSending;

  Future<void> _send() async {
    final value = _composer.text.trim();
    if (value.isEmpty) {
      return;
    }
    _composer.clear();
    setState(() {});
    await widget.controller.send(value);
  }

  void _preparePrompt(String value) {
    _composer.text = value;
    _composer.selection = TextSelection.collapsed(offset: value.length);
    _composerFocus.requestFocus();
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final strings = NewsStrings.of(context);
    final controller = widget.controller;
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) widget.onClose();
      },
      child: SafeArea(
        bottom: false,
        child: ColoredBox(
          color: NewsPalette.surfaceSunken,
          child: Column(
            children: [
              Container(
                constraints: const BoxConstraints(minHeight: 58),
                padding: const EdgeInsets.symmetric(horizontal: 10),
                decoration: BoxDecoration(
                  color: NewsPalette.surfaceSoft,
                  border: Border(bottom: BorderSide(color: NewsPalette.line)),
                ),
                child: Row(
                  children: [
                    Semantics(
                      button: true,
                      label: strings.text('assistant.back'),
                      child: SizedBox(
                        width: 34,
                        height: 34,
                        child: IconButton(
                          padding: EdgeInsets.zero,
                          tooltip: MaterialLocalizations.of(context)
                              .backButtonTooltip,
                          onPressed: widget.onClose,
                          icon: Icon(
                            Icons.arrow_back_rounded,
                            size: 21,
                            color: NewsPalette.ink,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    AgentAvatar(
                      initial: widget.agent.initial,
                      color: Color(widget.agent.colorValue),
                      size: 34,
                      radius: NewsRadii.input,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            widget.agent.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              color: NewsPalette.ink,
                              fontSize: 14,
                            ),
                          ),
                          Row(
                            children: [
                              Container(
                                width: 6,
                                height: 6,
                                decoration: BoxDecoration(
                                  color: NewsPalette.success,
                                  shape: BoxShape.circle,
                                ),
                              ),
                              const SizedBox(width: 4),
                              Text(
                                strings.text('assistant.working'),
                                style: TextStyle(
                                  color: NewsPalette.faint,
                                  fontSize: 9,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    Semantics(
                      button: true,
                      label: strings.text('assistant.settings'),
                      child: SizedBox(
                        width: 34,
                        height: 34,
                        child: IconButton(
                          padding: EdgeInsets.zero,
                          tooltip: strings.text('assistant.settings'),
                          onPressed: () => _showProfileSheet(
                            context,
                            controller,
                            widget.agent,
                          ),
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
              ),
              Expanded(
                child: controller.isLoading
                    ? _AssistantState(
                        minHeight: 180,
                        title: strings.text('assistant.syncMessages'),
                        loading: true,
                      )
                    : controller.errorMessage != null &&
                            controller.messages.isEmpty
                        ? _AssistantState(
                            minHeight: 180,
                            title:
                                strings.text('assistant.messagesUnavailable'),
                            icon: Icons.cloud_off_rounded,
                            actionLabel: strings.text('assistant.retry'),
                            onAction: () =>
                                controller.selectAgent(widget.agent),
                            liveRegion: true,
                          )
                        : controller.messages.isEmpty
                            ? _AssistantState(
                                minHeight: 180,
                                title: strings.text('assistant.empty'),
                                icon: Icons.chat_bubble_outline_rounded,
                              )
                            : ListView(
                                key: PageStorageKey(
                                  'assistant-conversation-${widget.agent.id}',
                                ),
                                padding: const EdgeInsets.fromLTRB(
                                  12,
                                  15,
                                  12,
                                  18,
                                ),
                                children: [
                                  Center(
                                    child: Padding(
                                      padding:
                                          const EdgeInsets.only(bottom: 14),
                                      child: Text(
                                        strings.text('assistant.today'),
                                        style: TextStyle(
                                          color: NewsPalette.faint,
                                          fontSize: 9,
                                        ),
                                      ),
                                    ),
                                  ),
                                  for (final message in controller.messages)
                                    _MessageBubble(
                                      message: message,
                                      agent: widget.agent,
                                    ),
                                  _DigestCard(
                                    strings: strings,
                                    expanded: _showFullAnalysis,
                                    onFollowUp: () => _preparePrompt(
                                      strings.text('assistant.followUpPrompt'),
                                    ),
                                    onToggleAnalysis: () => setState(
                                      () => _showFullAnalysis =
                                          !_showFullAnalysis,
                                    ),
                                  ),
                                  _ActionCard(
                                    strings: strings,
                                    onTap: () => _preparePrompt(
                                      strings.text(
                                        'assistant.trackActionPrompt',
                                      ),
                                    ),
                                  ),
                                  if (controller.errorMessage != null)
                                    Container(
                                      margin: const EdgeInsets.fromLTRB(
                                        4,
                                        12,
                                        4,
                                        0,
                                      ),
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 10,
                                        vertical: 9,
                                      ),
                                      decoration: BoxDecoration(
                                        color: NewsPalette.dangerSoft,
                                        borderRadius: BorderRadius.circular(
                                          NewsRadii.sm,
                                        ),
                                      ),
                                      child: Semantics(
                                        liveRegion: true,
                                        child: Text(
                                          strings.text(
                                            'assistant.sendFailed',
                                          ),
                                          style: TextStyle(
                                            color: NewsPalette.dangerStrong,
                                            fontSize: 10,
                                          ),
                                        ),
                                      ),
                                    ),
                                ],
                              ),
              ),
              Container(
                padding: const EdgeInsets.fromLTRB(8, 7, 8, 7),
                decoration: BoxDecoration(
                  color: NewsPalette.surfaceSoft,
                  border: Border(top: BorderSide(color: NewsPalette.line)),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    IconButton(
                      tooltip: strings.text('assistant.attachNews'),
                      onPressed: () => _showAttachmentSheet(context, strings),
                      icon: Icon(
                        Icons.add_circle_outline_rounded,
                        size: 20,
                        color: NewsPalette.muted,
                      ),
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Container(
                        constraints: const BoxConstraints(minHeight: 37),
                        decoration: BoxDecoration(
                          color: NewsPalette.surface,
                          borderRadius: BorderRadius.circular(NewsRadii.input),
                          border: Border.all(color: NewsPalette.line),
                        ),
                        child: TextField(
                          controller: _composer,
                          focusNode: _composerFocus,
                          minLines: 1,
                          maxLines: 4,
                          onChanged: (_) => setState(() {}),
                          textInputAction: TextInputAction.send,
                          onSubmitted: (_) => _send(),
                          style: TextStyle(
                            color: NewsPalette.ink,
                            fontSize: 12,
                            height: 1.42,
                          ),
                          decoration: InputDecoration(
                            isDense: true,
                            filled: false,
                            border: InputBorder.none,
                            enabledBorder: InputBorder.none,
                            focusedBorder: InputBorder.none,
                            contentPadding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 9,
                            ),
                            hintText: strings.text('assistant.ask'),
                            hintStyle: TextStyle(
                              color: NewsPalette.faint,
                              fontSize: 12,
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
                    Semantics(
                      button: true,
                      label: strings.text('assistant.send'),
                      child: SizedBox(
                        width: 35,
                        height: 35,
                        child: IconButton.filled(
                          tooltip: strings.text('assistant.send'),
                          padding: EdgeInsets.zero,
                          onPressed: _canSend ? _send : null,
                          style: IconButton.styleFrom(
                            backgroundColor: NewsPalette.accentSolid,
                            foregroundColor: NewsPalette.onAccent,
                            disabledBackgroundColor: NewsPalette.surfaceActive,
                            disabledForegroundColor: NewsPalette.faint,
                            shape: RoundedRectangleBorder(
                              borderRadius:
                                  BorderRadius.circular(NewsRadii.input),
                            ),
                          ),
                          icon: controller.isSending
                              ? SizedBox.square(
                                  dimension: 18,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: NewsPalette.onAccent,
                                  ),
                                )
                              : const Icon(Icons.send_rounded, size: 18),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _showAttachmentSheet(
    BuildContext context,
    NewsStrings strings,
  ) async {
    final prompt = await showModalBottomSheet<String>(
      context: context,
      useSafeArea: true,
      builder: (context) => Padding(
        padding: const EdgeInsets.fromLTRB(10, 12, 10, 20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.newspaper_outlined),
              title: Text(strings.text('assistant.attachNews')),
              onTap: () => Navigator.of(context).pop(
                strings.text('assistant.attachNewsPrompt'),
              ),
            ),
            ListTile(
              leading: const Icon(Icons.link_rounded),
              title: Text(strings.text('assistant.attachLink')),
              onTap: () => Navigator.of(context).pop(
                strings.text('assistant.attachLinkPrompt'),
              ),
            ),
          ],
        ),
      ),
    );
    if (prompt != null && mounted) _preparePrompt(prompt);
  }
}

class _MessageBubble extends StatelessWidget {
  const _MessageBubble({required this.message, required this.agent});

  final NewsMessage message;
  final NewsAgent agent;

  @override
  Widget build(BuildContext context) {
    final maxWidth = MediaQuery.sizeOf(context).width;
    if (message.role == NewsMessageRole.system) {
      return Container(
        margin: const EdgeInsets.only(bottom: 13),
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
        decoration: BoxDecoration(
          color: NewsPalette.surfaceHover,
          borderRadius: BorderRadius.circular(NewsRadii.panel),
        ),
        child: Text(
          message.text,
          style: TextStyle(color: NewsPalette.ink2, fontSize: 11),
        ),
      );
    }
    final isUser = message.role == NewsMessageRole.user;
    final body = Container(
      constraints: BoxConstraints(maxWidth: maxWidth * (isUser ? 0.8 : 0.92)),
      margin: EdgeInsets.only(bottom: isUser ? 13 : 13),
      padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 9),
      decoration: BoxDecoration(
        color: isUser ? NewsPalette.accentSoft : NewsPalette.surface,
        borderRadius: isUser
            ? BorderRadius.circular(NewsRadii.panel)
            : const BorderRadius.only(
                topLeft: Radius.circular(NewsRadii.micro),
                topRight: Radius.circular(NewsRadii.panel),
                bottomRight: Radius.circular(NewsRadii.panel),
                bottomLeft: Radius.circular(NewsRadii.panel),
              ),
        border: isUser ? null : Border.all(color: NewsPalette.line),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Flexible(
            child: Text(
              message.text,
              style: TextStyle(
                color: NewsPalette.ink,
                fontSize: 12,
                height: 1.6,
              ),
            ),
          ),
          if (message.streaming) const _StreamCaret(),
        ],
      ),
    );
    return Align(
      alignment: isUser ? Alignment.centerRight : Alignment.centerLeft,
      child: isUser
          ? body
          : Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Padding(
                  padding: const EdgeInsets.only(top: 0),
                  child: AgentAvatar(
                    initial: agent.initial,
                    color: Color(agent.colorValue),
                    size: 30,
                    radius: NewsRadii.input,
                  ),
                ),
                const SizedBox(width: 8),
                Flexible(child: body),
              ],
            ),
    );
  }
}

class _StreamCaret extends StatefulWidget {
  const _StreamCaret();

  @override
  State<_StreamCaret> createState() => _StreamCaretState();
}

class _StreamCaretState extends State<_StreamCaret>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 800),
  )..repeat();

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      if (_controller.isAnimating) {
        _controller.stop();
      }
    } else if (!_controller.isAnimating) {
      _controller.repeat();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (MediaQuery.disableAnimationsOf(context)) {
      return Container(
        width: 2,
        height: 12,
        margin: const EdgeInsets.only(left: 3, bottom: 2),
        color: NewsPalette.accentSolid,
      );
    }
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) => Container(
        width: 2,
        height: 12,
        margin: const EdgeInsets.only(left: 3, bottom: 2),
        color: _controller.value < 0.5
            ? NewsPalette.accentSolid
            : Colors.transparent,
      ),
    );
  }
}

class _DigestCard extends StatelessWidget {
  const _DigestCard({
    required this.strings,
    required this.expanded,
    required this.onFollowUp,
    required this.onToggleAnalysis,
  });

  final NewsStrings strings;
  final bool expanded;
  final VoidCallback onFollowUp;
  final VoidCallback onToggleAnalysis;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(left: 38, bottom: 13),
      decoration: BoxDecoration(
        color: NewsPalette.surface,
        borderRadius: BorderRadius.circular(NewsRadii.panel),
        border: Border.all(color: NewsPalette.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            height: 39,
            padding: const EdgeInsets.symmetric(horizontal: 11),
            decoration: BoxDecoration(
              border: Border(bottom: BorderSide(color: NewsPalette.line)),
            ),
            child: Row(
              children: [
                Text(
                  strings.text('assistant.digest'),
                  style: TextStyle(
                    color: NewsPalette.accent,
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(width: 5),
                Icon(Icons.auto_awesome_rounded,
                    size: 15, color: NewsPalette.accent),
                const Spacer(),
                Text(
                  '08:31',
                  style: TextStyle(color: NewsPalette.muted, fontSize: 9),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                  decoration: BoxDecoration(
                    color: NewsPalette.dangerSoft,
                    borderRadius: BorderRadius.circular(NewsRadii.micro),
                  ),
                  child: Text(
                    strings.text('assistant.highImpact'),
                    style: TextStyle(
                      color: NewsPalette.dangerStrong,
                      fontSize: 8,
                    ),
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  '公开市场操作节奏出现边际变化',
                  style: TextStyle(
                    color: NewsPalette.ink,
                    fontSize: 14,
                    height: 1.4,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  '连续三日净投放规模上升，短端资金价格回落。变化尚未构成政策转向。',
                  style: TextStyle(
                    color: NewsPalette.ink2,
                    fontSize: 10,
                    height: 1.65,
                  ),
                ),
                if (expanded)
                  Container(
                    margin: const EdgeInsets.only(top: 10),
                    padding: const EdgeInsets.only(top: 10),
                    decoration: BoxDecoration(
                      border: Border(
                        top: BorderSide(color: NewsPalette.line),
                      ),
                    ),
                    child: Text(
                      strings.text('assistant.analysisBody'),
                      style: TextStyle(
                        color: NewsPalette.ink2,
                        fontSize: 10,
                        height: 1.65,
                      ),
                    ),
                  ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 10,
                  runSpacing: 6,
                  children: [
                    _Evidence(
                      icon: Icons.description_outlined,
                      label: strings.text('assistant.sources'),
                    ),
                    _Evidence(
                      icon: Icons.verified_user_outlined,
                      label: strings.text('assistant.confidence'),
                    ),
                    _Evidence(
                      icon: Icons.schedule_rounded,
                      label: strings.text('assistant.readingTime'),
                    ),
                  ],
                ),
              ],
            ),
          ),
          Container(
            height: 41,
            padding: const EdgeInsets.symmetric(horizontal: 11),
            decoration: BoxDecoration(
              border: Border(top: BorderSide(color: NewsPalette.line)),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                SizedBox(
                  height: 27,
                  child: TextButton(
                    onPressed: onFollowUp,
                    style: TextButton.styleFrom(
                      minimumSize: const Size(0, 27),
                      padding: const EdgeInsets.symmetric(horizontal: 9),
                      foregroundColor: NewsPalette.ink2,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(NewsRadii.xs),
                      ),
                      textStyle: TextStyle(fontSize: 9),
                    ),
                    child: Text(strings.text('assistant.followUp')),
                  ),
                ),
                const SizedBox(width: 7),
                SizedBox(
                  height: 27,
                  child: TextButton(
                    onPressed: onToggleAnalysis,
                    style: TextButton.styleFrom(
                      minimumSize: const Size(0, 27),
                      padding: const EdgeInsets.symmetric(horizontal: 9),
                      backgroundColor: NewsPalette.accentSolid,
                      foregroundColor: NewsPalette.onAccent,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(NewsRadii.xs),
                      ),
                      textStyle: TextStyle(
                        fontSize: 9,
                        color: NewsPalette.onAccent,
                      ),
                    ),
                    child: Text(
                      strings.text(
                        expanded
                            ? 'assistant.collapseAnalysis'
                            : 'assistant.fullAnalysis',
                      ),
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

class _Evidence extends StatelessWidget {
  const _Evidence({required this.icon, required this.label});

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 14, color: NewsPalette.muted),
        const SizedBox(width: 3),
        Text(
          label,
          style: TextStyle(color: NewsPalette.muted, fontSize: 9),
        ),
      ],
    );
  }
}

class _ActionCard extends StatelessWidget {
  const _ActionCard({required this.strings, required this.onTap});

  final NewsStrings strings;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(left: 38, bottom: 13),
      decoration: BoxDecoration(
        color: NewsPalette.surface,
        borderRadius: BorderRadius.circular(NewsRadii.input),
        border: Border.all(color: NewsPalette.line),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(NewsRadii.input),
        child: Padding(
          padding: const EdgeInsets.all(10),
          child: Row(
            children: [
              Icon(Icons.notifications_active_outlined,
                  size: 16, color: NewsPalette.warning),
              const SizedBox(width: 7),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      strings.text('assistant.action'),
                      style: TextStyle(
                        color: NewsPalette.ink,
                        fontSize: 9,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      '收盘后复核成交量与资金变化',
                      style: TextStyle(
                        color: NewsPalette.ink2,
                        fontSize: 9,
                      ),
                    ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded,
                  size: 16, color: NewsPalette.muted),
            ],
          ),
        ),
      ),
    );
  }
}

Future<void> _showCreateSheet(
  BuildContext context,
  AssistantController controller,
) async {
  final draft = await showModalBottomSheet<NewsAgentDraft>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    builder: (_) => const _CreateAgentSheet(),
  );
  if (draft != null) {
    await controller.createAgent(draft);
  }
}

class _CreateAgentSheet extends StatefulWidget {
  const _CreateAgentSheet();

  @override
  State<_CreateAgentSheet> createState() => _CreateAgentSheetState();
}

class _CreateAgentSheetState extends State<_CreateAgentSheet> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _scope = TextEditingController();
  final _description = TextEditingController();

  @override
  void dispose() {
    _name.dispose();
    _scope.dispose();
    _description.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final strings = NewsStrings.of(context);
    return Padding(
      padding: EdgeInsets.fromLTRB(
        18,
        0,
        18,
        18 + MediaQuery.viewInsetsOf(context).bottom,
      ),
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(strings.text('assistant.create'),
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w800,
                    )),
            const SizedBox(height: 14),
            TextFormField(
              controller: _name,
              decoration: InputDecoration(
                labelText: strings.text('assistant.name'),
              ),
              validator: (value) => value == null || value.trim().length < 2
                  ? strings.text('assistant.name')
                  : null,
            ),
            const SizedBox(height: 10),
            TextFormField(
              controller: _scope,
              decoration: InputDecoration(
                labelText: strings.text('assistant.scope'),
              ),
              validator: (value) => value == null || value.trim().isEmpty
                  ? strings.text('assistant.scope')
                  : null,
            ),
            const SizedBox(height: 10),
            TextFormField(
              controller: _description,
              maxLines: 2,
              decoration: InputDecoration(
                labelText: strings.text('assistant.description'),
              ),
            ),
            const SizedBox(height: 16),
            Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                TextButton(
                  onPressed: () => Navigator.pop(context),
                  child: Text(strings.text('assistant.cancel')),
                ),
                const SizedBox(width: 8),
                FilledButton(
                  onPressed: () {
                    if (!_formKey.currentState!.validate()) {
                      return;
                    }
                    Navigator.pop(
                      context,
                      NewsAgentDraft(
                        name: _name.text.trim(),
                        description: _description.text.trim(),
                        scopes: [_scope.text.trim()],
                        schedule: const ReadingSchedule.standard(),
                      ),
                    );
                  },
                  child: Text(strings.text('assistant.createAction')),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

Future<void> _showProfileSheet(
  BuildContext context,
  AssistantController controller,
  NewsAgent agent,
) async {
  final updated = await showModalBottomSheet<NewsAgent>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    builder: (_) => SafeArea(
      child: SingleChildScrollView(child: _ProfileSheet(agent: agent)),
    ),
  );
  if (updated != null) {
    await controller.saveProfile(updated);
  }
}

class _ProfileSheet extends StatefulWidget {
  const _ProfileSheet({required this.agent});

  final NewsAgent agent;

  @override
  State<_ProfileSheet> createState() => _ProfileSheetState();
}

class _ProfileSheetState extends State<_ProfileSheet> {
  late final TextEditingController _name =
      TextEditingController(text: widget.agent.name);
  late final TextEditingController _description =
      TextEditingController(text: widget.agent.description);
  late final TextEditingController _scopes =
      TextEditingController(text: widget.agent.scopes.join('、'));
  late final TextEditingController _trustedSources =
      TextEditingController(text: widget.agent.trustedSources.join('、'));
  late NewsAgentOutputStyle _outputStyle = widget.agent.outputStyle;
  late bool _enabled = widget.agent.schedule.enabled;
  late bool _trustedOnly = widget.agent.trustedSourcesOnly;
  late List<ReadingDailySlot> _daily = [...widget.agent.schedule.daily];
  late ReadingWeeklyRule _weekly = widget.agent.schedule.weekly;
  late ReadingMonthlyRule _monthly = widget.agent.schedule.monthly;
  late String _timezone = widget.agent.schedule.timezone;

  @override
  void dispose() {
    _name.dispose();
    _description.dispose();
    _scopes.dispose();
    _trustedSources.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final strings = NewsStrings.of(context);
    final schedule = widget.agent.schedule.copyWith(
      daily: _daily,
      enabled: _enabled,
      monthly: _monthly,
      timezone: _timezone,
      weekly: _weekly,
    );
    final profileIsValid =
        _name.text.trim().isNotEmpty && _description.text.trim().isNotEmpty;
    final scheduleIssue = _validateSchedule(schedule);
    final scheduleIsValid = scheduleIssue == null;
    return Padding(
      padding: const EdgeInsets.fromLTRB(18, 0, 18, 24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(strings.text('assistant.settings'),
              style: Theme.of(context)
                  .textTheme
                  .titleLarge
                  ?.copyWith(fontWeight: FontWeight.w800)),
          const SizedBox(height: 3),
          Text(
            strings.text('assistant.settingsSubtitle'),
            style: Theme.of(context)
                .textTheme
                .bodySmall
                ?.copyWith(color: NewsPalette.muted),
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _name,
            decoration: InputDecoration(
              labelText: strings.text('assistant.name'),
            ),
            onChanged: (_) => setState(() {}),
          ),
          const SizedBox(height: 10),
          TextField(
            controller: _description,
            decoration: InputDecoration(
              labelText: strings.text('assistant.description'),
            ),
            maxLines: 2,
            onChanged: (_) => setState(() {}),
          ),
          const SizedBox(height: 10),
          TextField(
            controller: _scopes,
            decoration: InputDecoration(
              labelText: strings.text('assistant.scope'),
              helperText: strings.text('assistant.listHint'),
            ),
          ),
          const SizedBox(height: 10),
          TextField(
            controller: _trustedSources,
            decoration: InputDecoration(
              labelText: strings.text('assistant.trustedSources'),
              helperText: strings.text('assistant.listHint'),
            ),
          ),
          const SizedBox(height: 10),
          DropdownButtonFormField<NewsAgentOutputStyle>(
            initialValue: _outputStyle,
            decoration: InputDecoration(
              labelText: strings.text('assistant.outputStyle'),
            ),
            items: [
              DropdownMenuItem(
                value: NewsAgentOutputStyle.brief,
                child: Text(strings.text('assistant.outputBrief')),
              ),
              DropdownMenuItem(
                value: NewsAgentOutputStyle.analytical,
                child: Text(strings.text('assistant.outputAnalytical')),
              ),
              DropdownMenuItem(
                value: NewsAgentOutputStyle.executive,
                child: Text(strings.text('assistant.outputExecutive')),
              ),
            ],
            onChanged: (value) {
              if (value != null) setState(() => _outputStyle = value);
            },
          ),
          const SizedBox(height: 18),
          Text(
            strings.text('assistant.schedule'),
            style: Theme.of(context)
                .textTheme
                .titleMedium
                ?.copyWith(fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 10),
          _buildDailyEditor(context, strings),
          const Divider(height: 22),
          _buildWeeklyEditor(context, strings),
          const Divider(height: 22),
          _buildMonthlyEditor(context, strings),
          const SizedBox(height: 10),
          DropdownButtonFormField<String>(
            initialValue: _timezone,
            decoration: InputDecoration(
              labelText: strings.text('assistant.timezone'),
            ),
            items: [
              for (final timezone in _timezoneOptions)
                DropdownMenuItem(value: timezone, child: Text(timezone)),
            ],
            onChanged: (value) {
              if (value != null) setState(() => _timezone = value);
            },
          ),
          const SizedBox(height: 12),
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  strings.text('assistant.cronPreview'),
                  style: TextStyle(
                    color: NewsPalette.ink,
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                if (scheduleIssue != null)
                  Container(
                    margin: const EdgeInsets.only(top: 6),
                    padding: const EdgeInsets.all(9),
                    decoration: BoxDecoration(
                      color: NewsPalette.dangerSoft,
                      borderRadius: BorderRadius.circular(NewsRadii.xs),
                      border: Border.all(color: NewsPalette.line),
                    ),
                    child: Semantics(
                      liveRegion: true,
                      label: strings.text(scheduleIssue),
                      child: ExcludeSemantics(
                        child: Text(
                          strings.text(scheduleIssue),
                          style: TextStyle(
                            color: NewsPalette.dangerStrong,
                            fontSize: 10,
                          ),
                        ),
                      ),
                    ),
                  )
                else
                  for (final row in _cronRows(schedule, strings))
                    Container(
                      constraints: const BoxConstraints(minHeight: 30),
                      margin: const EdgeInsets.only(top: 6),
                      padding: const EdgeInsets.symmetric(horizontal: 9),
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: NewsPalette.accentSolid,
                        borderRadius: BorderRadius.circular(NewsRadii.xs),
                      ),
                      child: Row(
                        children: [
                          Text(
                            row.$1,
                            style: TextStyle(
                              color: NewsPalette.onAccent,
                              fontSize: 10,
                            ),
                          ),
                          const Spacer(),
                          Text(
                            row.$2,
                            style: TextStyle(
                              color: NewsPalette.whiteOverlaySoft,
                              fontSize: 9,
                              fontFamily: 'monospace',
                            ),
                          ),
                        ],
                      ),
                    ),
                if (scheduleIssue == null &&
                    _cronRows(schedule, strings).isEmpty)
                  Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: Text(
                      strings.text('assistant.paused'),
                      style: TextStyle(
                        color: NewsPalette.muted,
                        fontSize: 11,
                      ),
                    ),
                  ),
              ],
            ),
          ),
          SwitchListTile.adaptive(
            contentPadding: EdgeInsets.zero,
            title: Text(strings.text('assistant.enabled')),
            subtitle:
                Text(strings.cronCount(schedule.toCronExpressions().length)),
            value: _enabled,
            onChanged: (value) => setState(() => _enabled = value),
          ),
          SwitchListTile.adaptive(
            contentPadding: EdgeInsets.zero,
            title: Text(strings.text('assistant.trustedOnly')),
            subtitle: Text(strings.text('assistant.trustedOnlyHint')),
            value: _trustedOnly,
            onChanged: (value) => setState(() => _trustedOnly = value),
          ),
          const SizedBox(height: 8),
          FilledButton(
            onPressed: profileIsValid && scheduleIsValid
                ? () => Navigator.pop(
                      context,
                      widget.agent.copyWith(
                        name: _name.text.trim(),
                        description: _description.text.trim(),
                        scopes: _parseProfileList(_scopes.text),
                        trustedSources: _parseProfileList(_trustedSources.text),
                        outputStyle: _outputStyle,
                        schedule: schedule,
                        trustedSourcesOnly: _trustedOnly,
                      ),
                    )
                : null,
            child: Text(strings.text('assistant.save')),
          ),
        ],
      ),
    );
  }

  Widget _buildDailyEditor(BuildContext context, NewsStrings strings) {
    return Column(
      children: [
        SwitchListTile.adaptive(
          contentPadding: EdgeInsets.zero,
          title: Text(strings.text('assistant.daily')),
          subtitle: Text(strings.text('assistant.dailyHint')),
          value: _daily.any((slot) => slot.enabled),
          onChanged: (enabled) => setState(
            () => _daily = [
              for (final slot in _daily) slot.copyWith(enabled: enabled),
            ],
          ),
        ),
        for (var index = 0; index < _daily.length; index += 1)
          _TimeRow(
            label: strings
                .text('assistant.dailySlot')
                .replaceAll('{index}', '${index + 1}'),
            time: TimeOfDay(
              hour: _daily[index].hour,
              minute: _daily[index].minute,
            ),
            onTap: () => _pickDailyTime(context, index),
            onDelete: _daily.length > 1
                ? () => setState(
                      () => _daily = [
                        for (var itemIndex = 0;
                            itemIndex < _daily.length;
                            itemIndex += 1)
                          if (itemIndex != index) _daily[itemIndex],
                      ],
                    )
                : null,
          ),
        if (_daily.length < 12)
          Align(
            alignment: Alignment.centerLeft,
            child: TextButton.icon(
              onPressed: () {
                final used = {
                  for (final slot in _daily) _clockLabel(slot),
                };
                final next = _findNextDailyTime(used);
                setState(
                  () => _daily = [
                    ..._daily,
                    ReadingDailySlot(
                      id: 'slot-${_daily.length + 1}',
                      hour: next.$1,
                      minute: next.$2,
                    ),
                  ],
                );
              },
              icon: const Icon(Icons.add_rounded, size: 18),
              label: Text(strings.text('assistant.addDailySlot')),
            ),
          ),
      ],
    );
  }

  Widget _buildWeeklyEditor(BuildContext context, NewsStrings strings) {
    final weekdayLabels = MaterialLocalizations.of(context).narrowWeekdays;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SwitchListTile.adaptive(
          contentPadding: EdgeInsets.zero,
          title: Text(strings.text('assistant.weekly')),
          subtitle: Text(strings.text('assistant.weeklyHint')),
          value: _weekly.enabled,
          onChanged: (value) =>
              setState(() => _weekly = _weekly.copyWith(enabled: value)),
        ),
        Wrap(
          spacing: 6,
          runSpacing: 6,
          children: [
            for (var day = DateTime.monday; day <= DateTime.sunday; day += 1)
              FilterChip(
                label: Text(
                  day == DateTime.sunday
                      ? weekdayLabels.first
                      : weekdayLabels[day],
                ),
                selected: _weekly.weekdays.contains(day),
                onSelected: (selected) => setState(() {
                  final weekdays = selected
                      ? {..._weekly.weekdays, day}.toList()
                      : _weekly.weekdays.where((item) => item != day).toList();
                  weekdays.sort();
                  _weekly = _weekly.copyWith(weekdays: weekdays);
                }),
              ),
          ],
        ),
        _TimeRow(
          label: strings.text('assistant.summaryTime'),
          time: TimeOfDay(hour: _weekly.hour, minute: _weekly.minute),
          onTap: () => _pickWeeklyTime(context),
        ),
      ],
    );
  }

  Widget _buildMonthlyEditor(BuildContext context, NewsStrings strings) {
    return Column(
      children: [
        SwitchListTile.adaptive(
          contentPadding: EdgeInsets.zero,
          title: Text(strings.text('assistant.monthly')),
          subtitle: Text(strings.text('assistant.monthlyHint')),
          value: _monthly.enabled,
          onChanged: (value) =>
              setState(() => _monthly = _monthly.copyWith(enabled: value)),
        ),
        DropdownButtonFormField<int>(
          initialValue: _monthly.day,
          decoration: InputDecoration(
            labelText: strings.text('assistant.monthlyDay'),
            prefixIcon: const Icon(Icons.event_outlined),
          ),
          items: [
            for (var day = 1; day <= 28; day += 1)
              DropdownMenuItem(value: day, child: Text('$day')),
          ],
          onChanged: (value) {
            if (value != null) {
              setState(() => _monthly = _monthly.copyWith(day: value));
            }
          },
        ),
        const SizedBox(height: 8),
        _TimeRow(
          label: strings.text('assistant.reviewTime'),
          time: TimeOfDay(hour: _monthly.hour, minute: _monthly.minute),
          onTap: () => _pickMonthlyTime(context),
        ),
      ],
    );
  }

  Future<void> _pickDailyTime(BuildContext context, int index) async {
    final current = _daily[index];
    final value = await showTimePicker(
      context: context,
      initialTime: TimeOfDay(hour: current.hour, minute: current.minute),
    );
    if (value != null) {
      setState(() {
        _daily = [
          for (var itemIndex = 0; itemIndex < _daily.length; itemIndex += 1)
            itemIndex == index
                ? current.copyWith(hour: value.hour, minute: value.minute)
                : _daily[itemIndex],
        ];
      });
    }
  }

  Future<void> _pickWeeklyTime(BuildContext context) async {
    final value = await showTimePicker(
      context: context,
      initialTime: TimeOfDay(hour: _weekly.hour, minute: _weekly.minute),
    );
    if (value != null) {
      setState(() =>
          _weekly = _weekly.copyWith(hour: value.hour, minute: value.minute));
    }
  }

  Future<void> _pickMonthlyTime(BuildContext context) async {
    final value = await showTimePicker(
      context: context,
      initialTime: TimeOfDay(hour: _monthly.hour, minute: _monthly.minute),
    );
    if (value != null) {
      setState(() =>
          _monthly = _monthly.copyWith(hour: value.hour, minute: value.minute));
    }
  }
}

const _timezoneOptions = <String>[
  'Asia/Shanghai',
  'Asia/Hong_Kong',
  'Asia/Tokyo',
  'Europe/London',
  'America/New_York',
  'UTC',
];

String _clockLabel(ReadingDailySlot slot) =>
    '${slot.hour.toString().padLeft(2, '0')}:'
    '${slot.minute.toString().padLeft(2, '0')}';

(int, int) _findNextDailyTime(Set<String> used) {
  for (var offset = 0; offset < 24; offset += 1) {
    final hour = (10 + offset) % 24;
    for (final minute in const [0, 30]) {
      final label =
          '${hour.toString().padLeft(2, '0')}:${minute.toString().padLeft(2, '0')}';
      if (!used.contains(label)) {
        return (hour, minute);
      }
    }
  }
  return (0, 0);
}

String? _validateSchedule(ReadingSchedule schedule) {
  if (!_timezoneOptions.contains(schedule.timezone)) {
    return 'assistant.scheduleIssue.timezone';
  }
  final dailyTimes = <String>{};
  for (final slot in schedule.daily) {
    if (slot.enabled) {
      final label = _clockLabel(slot);
      if (!dailyTimes.add(label)) {
        return 'assistant.scheduleIssue.duplicate';
      }
    }
  }
  if (schedule.weekly.enabled && schedule.weekly.weekdays.isEmpty) {
    return 'assistant.scheduleIssue.weekdays';
  }
  if (schedule.monthly.enabled &&
      (schedule.monthly.day < 1 || schedule.monthly.day > 28)) {
    return 'assistant.scheduleIssue.monthlyDay';
  }
  if (schedule.enabled &&
      !schedule.daily.any((slot) => slot.enabled) &&
      !schedule.weekly.enabled &&
      !schedule.monthly.enabled) {
    return 'assistant.scheduleIssue.empty';
  }
  return null;
}

List<String> _parseProfileList(String value) {
  return value
      .split(RegExp(r'[,，、\n]'))
      .map((item) => item.trim())
      .where((item) => item.isNotEmpty)
      .toSet()
      .toList(growable: false);
}

/// Cron rows rendered by the schedule preview (baseline §3.18/§4.5).
List<(String, String)> _cronRows(
  ReadingSchedule schedule,
  NewsStrings strings,
) {
  if (!schedule.enabled) return const [];
  final rows = <(String, String)>[
    for (final slot in schedule.daily)
      if (slot.enabled)
        (
          strings.text('assistant.daily'),
          '${slot.minute} ${slot.hour} * * *',
        ),
  ];
  if (schedule.weekly.enabled && schedule.weekly.weekdays.isNotEmpty) {
    final days = [...schedule.weekly.weekdays]..sort();
    final cronDays =
        days.map((day) => day == DateTime.sunday ? 0 : day).join(',');
    rows.add((
      strings.text('assistant.weekly'),
      '${schedule.weekly.minute} ${schedule.weekly.hour} * * $cronDays',
    ));
  }
  if (schedule.monthly.enabled) {
    rows.add((
      strings.text('assistant.monthly'),
      '${schedule.monthly.minute} ${schedule.monthly.hour} '
          '${schedule.monthly.day} * *',
    ));
  }
  return rows;
}

class _TimeRow extends StatelessWidget {
  const _TimeRow({
    required this.label,
    required this.time,
    required this.onTap,
    this.onDelete,
  });

  final String label;
  final TimeOfDay time;
  final VoidCallback onTap;
  final VoidCallback? onDelete;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: const Icon(Icons.schedule_outlined),
      title: Text(label),
      trailing: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          TextButton(onPressed: onTap, child: Text(time.format(context))),
          if (onDelete != null)
            IconButton(
              tooltip: '删除时段',
              onPressed: onDelete,
              icon: const Icon(Icons.close_rounded, size: 18),
            ),
        ],
      ),
      onTap: onTap,
    );
  }
}

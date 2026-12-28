import 'package:flutter/material.dart'; // ignore: deprecated_member_use
import 'package:sdkwork_news_flutter_mobile_commons/sdkwork_news_flutter_mobile_commons.dart';

import '../controllers/ai_store_controller.dart';
import '../models/ai_store_entry.dart';
import 'ai_store_detail_page.dart';

class AiStorePage extends StatefulWidget {
  const AiStorePage({
    super.key,
    required this.controller,
    this.onSecondaryPageChanged,
  });

  final AiStoreController controller;
  final ValueChanged<bool>? onSecondaryPageChanged;

  @override
  State<AiStorePage> createState() => _AiStorePageState();
}

class _AiStorePageState extends State<AiStorePage> {
  final _scrollController = ScrollController();
  final _searchController = TextEditingController();
  final _searchFocus = FocusNode();
  AiStoreEntry? _selectedEntry;
  bool _searchOpen = false;

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_handleScroll);
    widget.controller.initialize();
  }

  void _handleScroll() {
    if (_scrollController.position.extentAfter < 240) {
      widget.controller.loadMore();
    }
  }

  void _openEntry(AiStoreEntry entry) {
    setState(() => _selectedEntry = entry);
    widget.onSecondaryPageChanged?.call(true);
  }

  void _closeEntry() {
    setState(() => _selectedEntry = null);
    widget.onSecondaryPageChanged?.call(false);
  }

  @override
  void dispose() {
    _scrollController.removeListener(_handleScroll);
    _scrollController.dispose();
    _searchController.dispose();
    _searchFocus.dispose();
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
    setState(() => _searchOpen = false);
    _searchFocus.unfocus();
    await widget.controller.search(value.isEmpty ? null : value);
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: widget.controller,
      builder: (context, _) {
        final strings = NewsStrings.of(context);
        final controller = widget.controller;
        Widget page;
        if (_selectedEntry != null) {
          final entry = controller.entries.firstWhere(
            (item) => item.id == _selectedEntry!.id,
            orElse: () => _selectedEntry!,
          );
          page = AiStoreDetailPage(
            entry: entry,
            installed: controller.installedIds.contains(entry.id),
            busy: controller.busyIds.contains(entry.id),
            errorMessage: controller.errorMessage,
            onBack: _closeEntry,
            onOpenSkill: () => controller.openSkillInstaller(entry),
            onToggle: () => controller.toggleInstalled(entry.id),
          );
        } else {
          page = SafeArea(
            bottom: false,
            child: ColoredBox(
              color: NewsPalette.bg,
              child: Column(
                children: [
                  _StoreHeader(
                    onToggleSearch: _toggleSearch,
                    searchOpen: _searchOpen,
                    strings: strings,
                  ),
                  if (_searchOpen)
                    _StoreSearchForm(
                      controller: _searchController,
                      focusNode: _searchFocus,
                      onSubmit: _submitSearch,
                      strings: strings,
                    ),
                  _StoreKindBar(controller: controller, strings: strings),
                  Expanded(
                    child: ListView(
                      controller: _scrollController,
                      key: const PageStorageKey('ai-store'),
                      padding: EdgeInsets.fromLTRB(
                        14,
                        12,
                        14,
                        28 + MediaQuery.paddingOf(context).bottom,
                      ),
                      children: [
                        _StoreSectionHeader(
                          count: controller.entries.length,
                          strings: strings,
                          title: controller.query == null
                              ? strings
                                  .text('store.${_kindKey(controller.kind)}')
                              : strings.format(
                                  'store.queryResults',
                                  {'query': controller.query!},
                                ),
                        ),
                        if (controller.isLoading && controller.entries.isEmpty)
                          _StoreState(
                            title: strings.text('store.state.loading'),
                            loading: true,
                          )
                        else if (controller.errorMessage != null &&
                            controller.entries.isEmpty)
                          _StoreState(
                            title: strings.text('store.state.unavailable'),
                            icon: Icons.wifi_off_rounded,
                            actionLabel: strings.text('common.retry'),
                            onAction: controller.retry,
                            liveRegion: true,
                          )
                        else if (controller.entries.isEmpty)
                          _StoreState(
                            title: strings.text('store.state.empty'),
                            icon: Icons.search_rounded,
                          )
                        else
                          for (final entry in controller.entries)
                            _StoreEntryRow(
                              entry: entry,
                              installed:
                                  controller.installedIds.contains(entry.id),
                              busy: controller.busyIds.contains(entry.id),
                              onToggle: () =>
                                  controller.toggleInstalled(entry.id),
                              onOpenSkill: () =>
                                  controller.openSkillInstaller(entry),
                              onOpen: () => _openEntry(entry),
                              strings: strings,
                            ),
                        if (controller.entries.isNotEmpty)
                          Center(
                            child: controller.isLoadingMore
                                ? Padding(
                                    padding: const EdgeInsets.only(top: 18),
                                    child: SizedBox(
                                      width: 18,
                                      height: 18,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                        color: NewsPalette.muted,
                                      ),
                                    ),
                                  )
                                : controller.hasMore
                                    ? OutlinedButton(
                                        key: const ValueKey('store.loadMore'),
                                        onPressed: controller.loadMore,
                                        style: OutlinedButton.styleFrom(
                                          minimumSize: const Size(126, 34),
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 14,
                                          ),
                                          side: BorderSide(
                                            color: NewsPalette.lineStrong,
                                          ),
                                          foregroundColor: NewsPalette.accent,
                                          shape: RoundedRectangleBorder(
                                            borderRadius: BorderRadius.circular(
                                              NewsRadii.sm,
                                            ),
                                          ),
                                          textStyle: TextStyle(fontSize: 10),
                                        ),
                                        child: Text(
                                          strings.text('store.loadMore'),
                                        ),
                                      )
                                    : const SizedBox.shrink(),
                          ),
                        if (controller.errorMessage != null &&
                            controller.entries.isNotEmpty)
                          Padding(
                            padding: const EdgeInsets.only(top: 12),
                            child: Semantics(
                              liveRegion: true,
                              child: Text(
                                strings.text('store.actionFailed'),
                                textAlign: TextAlign.center,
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
                ],
              ),
            ),
          );
        }
        if (controller.skillInstallerEntry == null) {
          return page;
        }
        return Stack(
          fit: StackFit.expand,
          children: [
            page,
            _SkillInstallerSheet(controller: controller, strings: strings),
          ],
        );
      },
    );
  }
}

String _kindKey(AiStoreKind kind) => switch (kind) {
      AiStoreKind.product => 'products',
      AiStoreKind.skill => 'skills',
      AiStoreKind.mcp => 'mcp',
    };

class _StoreHeader extends StatelessWidget {
  const _StoreHeader({
    required this.onToggleSearch,
    required this.searchOpen,
    required this.strings,
  });

  final VoidCallback onToggleSearch;
  final bool searchOpen;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: const BoxConstraints(minHeight: 70),
      padding: const EdgeInsets.symmetric(horizontal: 16),
      decoration: BoxDecoration(
        color: NewsPalette.surface,
        border: Border(bottom: BorderSide(color: NewsPalette.line)),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  strings.text('store.title'),
                  style: NewsTypography.pageTitle(22),
                ),
                Text(
                  strings.text('store.subtitle'),
                  style: TextStyle(color: NewsPalette.muted, fontSize: 10),
                ),
              ],
            ),
          ),
          Semantics(
            button: true,
            expanded: searchOpen,
            label: searchOpen
                ? strings.text('store.searchClose')
                : strings.text('store.search'),
            child: SizedBox(
              width: 38,
              height: 38,
              child: IconButton(
                key: const ValueKey('store.search.open'),
                padding: EdgeInsets.zero,
                style: IconButton.styleFrom(
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(NewsRadii.sm),
                  ),
                ),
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

class _StoreSearchForm extends StatelessWidget {
  const _StoreSearchForm({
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
      height: 48,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
      decoration: BoxDecoration(
        color: NewsPalette.surface,
        border: Border(bottom: BorderSide(color: NewsPalette.line)),
      ),
      child: Row(
        children: [
          Expanded(
            child: TextField(
              key: const ValueKey('store.search.input'),
              controller: controller,
              focusNode: focusNode,
              textInputAction: TextInputAction.search,
              onSubmitted: (_) => onSubmit(),
              style: TextStyle(color: NewsPalette.ink, fontSize: 12),
              decoration: InputDecoration(
                isDense: true,
                filled: false,
                border: InputBorder.none,
                enabledBorder: InputBorder.none,
                focusedBorder: InputBorder.none,
                contentPadding: EdgeInsets.zero,
                hintText: strings.text('store.searchHint'),
                hintStyle: TextStyle(color: NewsPalette.faint, fontSize: 12),
              ),
            ),
          ),
          SizedBox(
            height: 32,
            child: TextButton(
              key: const ValueKey('store.search.submit'),
              onPressed: onSubmit,
              style: TextButton.styleFrom(
                backgroundColor: NewsPalette.accentSolid,
                foregroundColor: NewsPalette.onAccent,
                minimumSize: const Size(0, 32),
                padding: const EdgeInsets.symmetric(horizontal: 12),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(NewsRadii.xs),
                ),
                textStyle: TextStyle(fontSize: 11),
              ),
              child: Text(strings.text('store.searchAction')),
            ),
          ),
        ],
      ),
    );
  }
}

class _StoreKindBar extends StatelessWidget {
  const _StoreKindBar({required this.controller, required this.strings});

  final AiStoreController controller;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: strings.text('store.categoryLabel'),
      child: Container(
        height: 44,
        padding: const EdgeInsets.symmetric(horizontal: 12),
        decoration: BoxDecoration(
          color: NewsPalette.surface,
          border: Border(bottom: BorderSide(color: NewsPalette.line)),
        ),
        child: Row(
          children: [
            Expanded(
              child: _StoreKindItem(
                icon: Icons.widgets_outlined,
                label: strings.text('store.products'),
                selected: controller.kind == AiStoreKind.product,
                onTap: () => controller.selectKind(AiStoreKind.product),
              ),
            ),
            Expanded(
              child: _StoreKindItem(
                icon: Icons.build_outlined,
                label: strings.text('store.skills'),
                selected: controller.kind == AiStoreKind.skill,
                onTap: () => controller.selectKind(AiStoreKind.skill),
              ),
            ),
            Expanded(
              child: _StoreKindItem(
                icon: Icons.cable_rounded,
                label: strings.text('store.mcp'),
                selected: controller.kind == AiStoreKind.mcp,
                onTap: () => controller.selectKind(AiStoreKind.mcp),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _StoreKindItem extends StatelessWidget {
  const _StoreKindItem({
    required this.icon,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      selected: selected,
      child: InkWell(
        onTap: onTap,
        child: Container(
          decoration: BoxDecoration(
            border: Border(
              bottom: BorderSide(
                color: selected ? NewsPalette.accent : Colors.transparent,
                width: 2,
              ),
            ),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                size: 16,
                color: selected ? NewsPalette.accent : NewsPalette.ink2,
              ),
              const SizedBox(width: 5),
              Text(
                label,
                style: TextStyle(
                  color: selected ? NewsPalette.accent : NewsPalette.ink2,
                  fontSize: 11,
                  fontWeight: selected ? FontWeight.w700 : FontWeight.w400,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StoreSectionHeader extends StatelessWidget {
  const _StoreSectionHeader({
    required this.count,
    required this.strings,
    required this.title,
  });

  final int count;
  final NewsStrings strings;
  final String title;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: const BoxConstraints(minHeight: 44),
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: NewsPalette.line)),
      ),
      child: Row(
        children: [
          Expanded(
            child: Text(
              title,
              style: TextStyle(
                color: NewsPalette.ink,
                fontSize: 14,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
          Text(
            strings.format('store.itemCount', {'count': count}),
            style: TextStyle(color: NewsPalette.muted, fontSize: 9),
          ),
        ],
      ),
    );
  }
}

class _StoreEntryRow extends StatelessWidget {
  const _StoreEntryRow({
    required this.entry,
    required this.installed,
    required this.busy,
    required this.onToggle,
    required this.onOpenSkill,
    required this.onOpen,
    required this.strings,
  });

  final AiStoreEntry entry;
  final bool installed;
  final bool busy;
  final VoidCallback onToggle;
  final VoidCallback onOpenSkill;
  final VoidCallback onOpen;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    final iconBackground = switch (entry.kind) {
      AiStoreKind.product || AiStoreKind.skill => NewsPalette.accentSolid,
      AiStoreKind.mcp => NewsPalette.deep3,
    };
    final meta = <String>[
      if (entry.userCount != null) entry.userCount!,
      if (entry.rating != null) '★ ${entry.rating}',
      'v${entry.version}',
    ];
    return Container(
      constraints: const BoxConstraints(minHeight: 122),
      padding: const EdgeInsets.symmetric(horizontal: 3, vertical: 15),
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: NewsPalette.line)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Semantics(
              button: true,
              label: strings.format('store.openEntry', {'name': entry.name}),
              child: InkWell(
                onTap: onOpen,
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      width: 45,
                      height: 45,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: iconBackground,
                        borderRadius: BorderRadius.circular(NewsRadii.panel),
                      ),
                      child: Text(
                        entry.monogram,
                        style: TextStyle(
                          color: NewsPalette.onAccent,
                          fontSize: 13,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                    const SizedBox(width: 11),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const SizedBox(height: 1),
                          Row(
                            children: [
                              Flexible(
                                child: Text(
                                  entry.name,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    color: NewsPalette.ink,
                                    fontSize: 13,
                                  ),
                                ),
                              ),
                              if (entry.verified) ...[
                                const SizedBox(width: 4),
                                Icon(
                                  Icons.verified_user_outlined,
                                  size: 13,
                                  color: NewsPalette.accent,
                                ),
                              ],
                            ],
                          ),
                          const SizedBox(height: 3),
                          Text(
                            strings.text('store.kind.${entry.kind.name}'),
                            style: TextStyle(
                              color: NewsPalette.muted,
                              fontSize: 8,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            entry.description.isEmpty
                                ? strings.text('store.noDescription')
                                : entry.description,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              color: NewsPalette.ink2,
                              fontSize: 10,
                              height: 1.5,
                            ),
                          ),
                          const SizedBox(height: 5),
                          Wrap(
                            spacing: 7,
                            runSpacing: 3,
                            children: [
                              for (final item in meta)
                                Text(
                                  item,
                                  style: TextStyle(
                                    color: NewsPalette.muted,
                                    fontSize: 8,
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
          const SizedBox(width: 8),
          _StoreActionButton(
            busy: busy,
            entry: entry,
            installed: installed,
            onOpenSkill: onOpenSkill,
            onToggle: onToggle,
            strings: strings,
          ),
        ],
      ),
    );
  }
}

class _StoreActionButton extends StatelessWidget {
  const _StoreActionButton({
    required this.busy,
    required this.entry,
    required this.installed,
    required this.onOpenSkill,
    required this.onToggle,
    required this.strings,
  });

  final bool busy;
  final AiStoreEntry entry;
  final bool installed;
  final VoidCallback onOpenSkill;
  final VoidCallback onToggle;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    if (!entry.installable) {
      return Container(
        constraints: const BoxConstraints(minWidth: 42, minHeight: 28),
        alignment: Alignment.center,
        child: Text(
          strings.text('store.viewOnly'),
          style: TextStyle(color: NewsPalette.ink2, fontSize: 9),
        ),
      );
    }
    if (busy) {
      return Container(
        constraints: const BoxConstraints(minWidth: 48, minHeight: 28),
        alignment: Alignment.center,
        child: SizedBox(
          width: 13,
          height: 13,
          child: CircularProgressIndicator(
            strokeWidth: 2,
            color: NewsPalette.muted,
          ),
        ),
      );
    }
    if (entry.kind == AiStoreKind.skill) {
      if (installed) {
        return Container(
          key: ValueKey('store.skill.installed.${entry.id}'),
          constraints: const BoxConstraints(minWidth: 48, minHeight: 28),
          alignment: Alignment.center,
          child: Text(
            strings.text('store.installed'),
            style: TextStyle(color: NewsPalette.muted, fontSize: 9),
          ),
        );
      }
      return SizedBox(
        height: 28,
        child: TextButton(
          key: ValueKey('store.skill.selectVersion.${entry.id}'),
          onPressed: onOpenSkill,
          style: TextButton.styleFrom(
            minimumSize: const Size(48, 28),
            padding: const EdgeInsets.symmetric(horizontal: 8),
            backgroundColor: NewsPalette.accentSoft,
            foregroundColor: NewsPalette.accent,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(NewsRadii.sm),
            ),
            textStyle: TextStyle(
              fontSize: 9,
              color: NewsPalette.accent,
            ),
          ),
          child: Text(strings.text('store.selectSkillVersion')),
        ),
      );
    }
    final label = installed ? 'store.uninstall' : 'store.install';
    return SizedBox(
      height: 28,
      child: TextButton(
        onPressed: onToggle,
        style: TextButton.styleFrom(
          minimumSize: const Size(48, 28),
          padding: const EdgeInsets.symmetric(horizontal: 8),
          backgroundColor:
              installed ? NewsPalette.accentSoft : NewsPalette.accentSolid,
          foregroundColor:
              installed ? NewsPalette.accent : NewsPalette.onAccent,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(NewsRadii.sm),
          ),
          textStyle: TextStyle(
            fontSize: 9,
            color: installed ? NewsPalette.accent : NewsPalette.onAccent,
          ),
        ),
        child: Text(strings.text(label)),
      ),
    );
  }
}

class _SkillInstallerSheet extends StatelessWidget {
  const _SkillInstallerSheet({
    required this.controller,
    required this.strings,
  });

  final AiStoreController controller;
  final NewsStrings strings;

  @override
  Widget build(BuildContext context) {
    final entry = controller.skillInstallerEntry;
    if (entry == null) {
      return const SizedBox.shrink();
    }
    final status = controller.skillInstallerStatus;
    final installing = status == AiStoreSkillInstallerStatus.installing;
    return ColoredBox(
      key: const ValueKey('store.skillSheet'),
      color: const Color(0x6B101828),
      child: SafeArea(
        top: false,
        child: Align(
          alignment: Alignment.bottomCenter,
          child: Material(
            color: NewsPalette.surface,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(18)),
            child: ConstrainedBox(
              constraints: BoxConstraints(
                maxHeight: MediaQuery.sizeOf(context).height * 0.72,
              ),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                strings.text('store.skillSheetTitle'),
                                style: Theme.of(context)
                                    .textTheme
                                    .titleMedium
                                    ?.copyWith(fontWeight: FontWeight.w800),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                entry.name,
                                style: TextStyle(
                                  color: NewsPalette.muted,
                                  fontSize: 12,
                                ),
                              ),
                            ],
                          ),
                        ),
                        SizedBox(
                          width: 36,
                          height: 36,
                          child: IconButton(
                            key: const ValueKey('store.skillSheet.close'),
                            padding: EdgeInsets.zero,
                            tooltip: strings.text('store.skillSheetClose'),
                            onPressed: controller.closeSkillInstaller,
                            icon: const Icon(Icons.close_rounded, size: 18),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    if (status == AiStoreSkillInstallerStatus.loading)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 28),
                        child: Center(
                          child: Column(
                            children: [
                              const SizedBox(
                                width: 20,
                                height: 20,
                                child:
                                    CircularProgressIndicator(strokeWidth: 2),
                              ),
                              const SizedBox(height: 10),
                              Text(
                                strings.text('store.skillSheetLoading'),
                                style: TextStyle(
                                  color: NewsPalette.muted,
                                  fontSize: 12,
                                ),
                              ),
                            ],
                          ),
                        ),
                      )
                    else if (status == AiStoreSkillInstallerStatus.error)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 28),
                        child: Center(
                          child: Text(
                            strings.text('store.skillSheetError'),
                            style: TextStyle(
                              color: NewsPalette.muted,
                              fontSize: 12,
                            ),
                          ),
                        ),
                      )
                    else if (controller.skillArtifacts.isEmpty)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 28),
                        child: Center(
                          child: Text(
                            strings.text('store.skillSheetEmpty'),
                            style: TextStyle(
                              color: NewsPalette.muted,
                              fontSize: 12,
                            ),
                          ),
                        ),
                      )
                    else
                      Flexible(
                        child: ListView.separated(
                          shrinkWrap: true,
                          padding: EdgeInsets.zero,
                          itemCount: controller.skillArtifacts.length,
                          separatorBuilder: (_, __) =>
                              const SizedBox(height: 8),
                          itemBuilder: (context, index) {
                            final artifact = controller.skillArtifacts[index];
                            final enabled = artifact.published && !installing;
                            final busyArtifact = installing &&
                                controller.installingArtifactId == artifact.id;
                            return SizedBox(
                              height: 52,
                              child: OutlinedButton(
                                key: ValueKey(
                                  'store.skillSheet.artifact.${artifact.id}',
                                ),
                                onPressed: enabled
                                    ? () => controller
                                        .installSkillArtifact(artifact)
                                    : null,
                                style: OutlinedButton.styleFrom(
                                  alignment: Alignment.centerLeft,
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 12,
                                  ),
                                  side: BorderSide(
                                    color: NewsPalette.lineStrong,
                                  ),
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(
                                      NewsRadii.sm,
                                    ),
                                  ),
                                ),
                                child: Row(
                                  children: [
                                    Expanded(
                                      child: Column(
                                        mainAxisAlignment:
                                            MainAxisAlignment.center,
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            artifact.version,
                                            style: const TextStyle(
                                              fontSize: 14,
                                              fontWeight: FontWeight.w700,
                                            ),
                                          ),
                                          Text(
                                            artifact.invocationKind,
                                            style: TextStyle(
                                              color: NewsPalette.muted,
                                              fontSize: 10,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    if (busyArtifact)
                                      const SizedBox(
                                        width: 14,
                                        height: 14,
                                        child: CircularProgressIndicator(
                                          strokeWidth: 2,
                                        ),
                                      )
                                    else
                                      Text(
                                        artifact.published
                                            ? strings.text('store.install')
                                            : artifact.status,
                                        style: TextStyle(
                                          color: artifact.published
                                              ? NewsPalette.accent
                                              : NewsPalette.muted,
                                          fontSize: 11,
                                          fontWeight: FontWeight.w700,
                                        ),
                                      ),
                                  ],
                                ),
                              ),
                            );
                          },
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _StoreState extends StatelessWidget {
  const _StoreState({
    required this.title,
    this.icon,
    this.loading = false,
    this.actionLabel,
    this.onAction,
    this.liveRegion = false,
  });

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
        constraints: const BoxConstraints(minHeight: 310),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 42),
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

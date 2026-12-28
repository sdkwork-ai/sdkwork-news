import 'package:flutter/material.dart'; // ignore: deprecated_member_use
import 'package:flutter/services.dart';
import 'package:sdkwork_news_flutter_mobile_commons/sdkwork_news_flutter_mobile_commons.dart';
import 'package:sdkwork_settings_flutter/sdkwork_settings_flutter.dart';

/// Barrier behind the settings choice sheet.
///
/// Baseline §3.25 fixes it at `rgba(16,24,40,.42)` for both themes, so it is
/// intentionally not derived from [NewsPalette].
const Color _settingsSheetBackdrop = Color(0x6B101828);

/// News-owned rendering of the shared settings contract.
///
/// Keeps [SdkworkSettingsController] as the single source of state (draft
/// values, dirty tracking, validation, auto/manual save) and replaces the
/// shared Material screen with the H5 mobile settings center (baseline §3.25):
/// 56px header with a 40px circular back button, 40px search box, 12px-radius
/// group cards, 34px icon badges, 44×26 switches, a full-height choice sheet,
/// and the manual-save bar.
class NewsSettingsScreen extends StatefulWidget {
  const NewsSettingsScreen({
    super.key,
    required this.controller,
    this.strings = const SdkworkSettingsStrings(),
    this.slots,
    this.onAction,
    this.onBack,
    this.initialSectionId,
    this.showSearch = true,
    this.headerActions,
  });

  final SdkworkSettingsController controller;
  final SdkworkSettingsStrings strings;
  final SdkworkSettingsSlotRegistry? slots;
  final SdkworkSettingsActionHandler? onAction;
  final VoidCallback? onBack;
  final String? initialSectionId;
  final bool showSearch;
  final List<Widget>? headerActions;

  @override
  State<NewsSettingsScreen> createState() => _NewsSettingsScreenState();
}

class _NewsSettingsScreenState extends State<NewsSettingsScreen> {
  late SdkworkSettingsSlotRegistry _slots;
  late final TextEditingController _searchController = TextEditingController();
  late final FocusNode _searchFocus = FocusNode();
  bool _detail = false;
  String? _sectionId;

  SdkworkSettingsController get _controller => widget.controller;
  SdkworkSettingsCatalog get _catalog => _controller.catalog;
  SdkworkSettingsStrings get _strings => widget.strings;

  @override
  void initState() {
    super.initState();
    _slots = widget.slots ??
        SdkworkSettingsSlotRegistry(const <SdkworkSettingsSlotDefinition>[]);
    _sectionId = widget.initialSectionId ??
        _controller.activeSectionId ??
        _catalog.defaultSectionId;
    if (widget.initialSectionId != null) {
      _detail = true;
      _controller.setActiveSectionId(widget.initialSectionId);
    }
    _controller.addListener(_onControllerChanged);
    _searchFocus.addListener(_onSearchFocusChanged);
  }

  @override
  void didUpdateWidget(covariant NewsSettingsScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.controller != widget.controller) {
      oldWidget.controller.removeListener(_onControllerChanged);
      widget.controller.addListener(_onControllerChanged);
    }
    if (oldWidget.slots != widget.slots) {
      _slots = widget.slots ??
          SdkworkSettingsSlotRegistry(const <SdkworkSettingsSlotDefinition>[]);
    }
  }

  @override
  void dispose() {
    _controller.removeListener(_onControllerChanged);
    _searchFocus.removeListener(_onSearchFocusChanged);
    _searchFocus.dispose();
    _searchController.dispose();
    super.dispose();
  }

  void _onControllerChanged() {
    if (mounted) {
      setState(() {});
    }
  }

  void _onSearchFocusChanged() {
    if (mounted) {
      setState(() {});
    }
  }

  SdkworkSettingsSlotContext _slotContext({
    SdkworkSettingsSection? section,
    SdkworkSettingDefinition? setting,
  }) {
    return SdkworkSettingsSlotContext(
      catalog: _catalog,
      values: _controller.values,
      platform: SdkworkSettingsPlatform.flutter,
      activeSectionId: _controller.activeSectionId,
      section: section,
      setting: setting,
      readOnly: _controller.status == SdkworkSettingsStatus.saving,
      query: _controller.searchQuery,
    );
  }

  Widget? _slot(
    BuildContext context,
    String name,
    SdkworkSettingsSlotContext slotContext, {
    Widget? fallback,
  }) {
    return _slots.render(context, name, slotContext, fallback: fallback);
  }

  @override
  Widget build(BuildContext context) {
    final section =
        _sectionId == null ? null : _catalog.sectionById[_sectionId];
    final body = switch (_controller.status) {
      SdkworkSettingsStatus.error => _buildState(
          context,
          title: _strings.errorTitle,
          description: _strings.errorDescription,
          alert: true,
          action: _PrimaryButton(
            label: _strings.retry,
            onTap: () => _controller.load(),
          ),
        ),
      SdkworkSettingsStatus.loading
          when _controller.visibleSections().isEmpty =>
        _buildState(context, title: _strings.loading, liveRegion: true),
      _ when _detail && section != null => _buildDetail(context, section),
      _ => _buildList(context),
    };

    final slotContext = _slotContext(section: _detail ? section : null);
    final centerBefore = _slot(
      context,
      SdkworkSettingsSlots.centerBefore,
      slotContext,
    );
    final centerAfter = _slot(
      context,
      SdkworkSettingsSlots.centerAfter,
      slotContext,
    );
    final overlay = _slot(
      context,
      SdkworkSettingsSlots.overlay,
      slotContext,
    );

    return ColoredBox(
      color: NewsPalette.bg,
      child: Column(
        children: <Widget>[
          if (centerBefore != null) centerBefore,
          _buildHeader(context, section: _detail ? section : null),
          Expanded(child: body),
          if (_manualDirtySettingIds().isNotEmpty)
            _buildSaveBar(context, _manualDirtySettingIds()),
          if (centerAfter != null) centerAfter,
          if (overlay != null) overlay,
        ],
      ),
    );
  }

  List<String> _manualDirtySettingIds() {
    return _controller.dirtySettingIds.where((settingId) {
      final setting = _catalog.settingById[settingId];
      if (setting == null) {
        return false;
      }
      final section = _catalog.sectionById[setting.sectionId];
      return (setting.saveMode ??
              section?.saveMode ??
              SdkworkSettingsSaveMode.manual) ==
          SdkworkSettingsSaveMode.manual;
    }).toList(growable: false);
  }

  // Header ------------------------------------------------------------------

  Widget _buildHeader(
    BuildContext context, {
    required SdkworkSettingsSection? section,
  }) {
    final topInset = MediaQuery.paddingOf(context).top;
    final slotContext = _slotContext(section: section);
    final title = section?.title ?? _strings.title;
    final description = section?.description ?? _strings.description;

    final titleSlot = _slot(
      context,
      SdkworkSettingsSlots.headerTitle,
      slotContext,
      fallback: Text(
        title,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: NewsTypography.settingsHeaderTitle(),
      ),
    );
    final descriptionSlot = _slot(
      context,
      SdkworkSettingsSlots.headerDescription,
      slotContext,
      fallback: description.isEmpty
          ? null
          : Text(
              description,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: NewsTypography.settingsHeaderDescription(),
            ),
    );
    final actionsSlot =
        _slot(context, SdkworkSettingsSlots.headerActions, slotContext);
    final showBack = _detail || widget.onBack != null;

    return Container(
      constraints: const BoxConstraints(minHeight: 56),
      padding: EdgeInsets.fromLTRB(12, topInset + 8, 12, 8),
      decoration: BoxDecoration(
        color: NewsPalette.surface,
        border: Border(bottom: BorderSide(color: NewsPalette.lineSoft)),
      ),
      child: Row(
        children: <Widget>[
          if (showBack) ...<Widget>[
            _BackButton(
              key: const ValueKey<String>('settings.back'),
              label: _strings.back,
              onTap: _handleBack,
            ),
            const SizedBox(width: 8),
          ],
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                if (titleSlot != null) titleSlot,
                if (descriptionSlot != null) ...<Widget>[
                  const SizedBox(height: 2),
                  descriptionSlot,
                ],
              ],
            ),
          ),
          if (widget.headerActions != null || actionsSlot != null) ...<Widget>[
            const SizedBox(width: 8),
            Row(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                for (final action
                    in widget.headerActions ?? const <Widget>[]) ...<Widget>[
                  action,
                  const SizedBox(width: 4),
                ],
                if (actionsSlot != null) actionsSlot,
              ],
            ),
          ],
        ],
      ),
    );
  }

  void _handleBack() {
    if (_detail) {
      setState(() => _detail = false);
      return;
    }
    widget.onBack?.call();
  }

  // List view ---------------------------------------------------------------

  Widget _buildList(BuildContext context) {
    final slotContext = _slotContext();
    final visible = _controller.visibleSections().toSet();
    final groups =
        <({SdkworkSettingsGroup group, List<SdkworkSettingsSection> sections})>[
      for (final entry in _catalog.navigation)
        (
          group: entry.group,
          sections:
              entry.sections.where(visible.contains).toList(growable: false),
        ),
    ].where((entry) => entry.sections.isNotEmpty).toList(growable: false);

    final navigationHeader =
        _slot(context, SdkworkSettingsSlots.navigationHeader, slotContext);
    final navigationBefore =
        _slot(context, SdkworkSettingsSlots.navigationBefore, slotContext);
    final navigationAfter =
        _slot(context, SdkworkSettingsSlots.navigationAfter, slotContext);
    final navigationFooter =
        _slot(context, SdkworkSettingsSlots.navigationFooter, slotContext);

    final children = <Widget>[
      if (navigationHeader != null) navigationHeader,
      if (navigationBefore != null) navigationBefore,
      if (widget.showSearch)
        Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: _slot(
            context,
            SdkworkSettingsSlots.search,
            slotContext,
            fallback: _buildSearch(context),
          ),
        ),
      if (groups.isEmpty)
        _buildState(
          context,
          title: _strings.emptyTitle,
          description: _strings.emptyDescription,
        ),
      if (groups.isNotEmpty)
        for (var index = 0; index < groups.length; index += 1) ...<Widget>[
          if (index > 0) const SizedBox(height: 18),
          _buildGroup(context, groups[index].group, groups[index].sections),
        ],
      if (navigationAfter != null) navigationAfter,
      if (navigationFooter != null) navigationFooter,
    ];

    return ListView(
      padding: const EdgeInsets.fromLTRB(12, 12, 12, 28),
      children: children,
    );
  }

  Widget _buildSearch(BuildContext context) {
    final focused = _searchFocus.hasFocus;
    return Container(
      height: 40,
      padding: const EdgeInsets.symmetric(horizontal: 12),
      decoration: BoxDecoration(
        color: NewsPalette.surface,
        borderRadius: BorderRadius.circular(NewsRadii.card),
        border: Border.all(
          color: focused ? NewsPalette.accent : NewsPalette.line,
        ),
      ),
      child: Row(
        children: <Widget>[
          Icon(Icons.search, size: 17, color: NewsPalette.muted),
          const SizedBox(width: 8),
          Expanded(
            child: TextField(
              key: const ValueKey<String>('settings.search.field'),
              controller: _searchController,
              focusNode: _searchFocus,
              onChanged: _controller.setSearchQuery,
              textAlignVertical: TextAlignVertical.center,
              style: TextStyle(color: NewsPalette.ink, fontSize: 15),
              cursorColor: NewsPalette.accent,
              decoration: InputDecoration(
                isCollapsed: true,
                border: InputBorder.none,
                hintText: _strings.searchPlaceholder,
                hintStyle: TextStyle(color: NewsPalette.muted, fontSize: 15),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildGroup(
    BuildContext context,
    SdkworkSettingsGroup group,
    List<SdkworkSettingsSection> sections,
  ) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        Padding(
          padding: const EdgeInsets.fromLTRB(4, 0, 4, 6),
          child: Text(
            group.title,
            style: NewsTypography.settingsGroupTitle(),
          ),
        ),
        Material(
          color: NewsPalette.surface,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(NewsRadii.frame),
          ),
          clipBehavior: Clip.antiAlias,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              for (var index = 0; index < sections.length; index += 1)
                _buildSectionLink(
                  context,
                  sections[index],
                  showDivider: index < sections.length - 1,
                ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildSectionLink(
    BuildContext context,
    SdkworkSettingsSection section, {
    required bool showDivider,
  }) {
    final slotContext = _slotContext(section: section);
    final before =
        _slot(context, SdkworkSettingsSlots.navigationItemBefore, slotContext);
    final after =
        _slot(context, SdkworkSettingsSlots.navigationItemAfter, slotContext);
    final badge = _slot(context, SdkworkSettingsSlots.badge, slotContext);
    final dirty = (_catalog.sectionSettings[section.id] ??
            const <SdkworkSettingDefinition>[])
        .any((setting) => _controller.dirtySettingIds.contains(setting.id));

    final link = Ink(
      decoration: BoxDecoration(
        border: showDivider
            ? Border(bottom: BorderSide(color: NewsPalette.lineSoft))
            : null,
      ),
      child: InkWell(
        key: ValueKey<String>('settings.section.${section.id}'),
        onTap: () => _openSection(section.id),
        highlightColor: NewsPalette.surfaceHover,
        splashFactory: NoSplash.splashFactory,
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 56),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            child: Row(
              children: <Widget>[
                Container(
                  width: 34,
                  height: 34,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: NewsPalette.accentSoft,
                    borderRadius: BorderRadius.circular(NewsRadii.composer),
                  ),
                  child: Icon(
                    sdkworkSettingsIconFor(section.icon),
                    size: 19,
                    color: NewsPalette.accent,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Row(
                        children: <Widget>[
                          Flexible(
                            child: Text(
                              section.title,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: NewsTypography.settingsRowTitle(),
                            ),
                          ),
                          if (dirty) ...<Widget>[
                            const SizedBox(width: 6),
                            Semantics(
                              label: _strings.unsaved,
                              child: Container(
                                width: 6,
                                height: 6,
                                decoration: BoxDecoration(
                                  color: NewsPalette.accent,
                                  shape: BoxShape.circle,
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                      if (section.description != null &&
                          section.description!.isNotEmpty) ...<Widget>[
                        const SizedBox(height: 2),
                        Text(
                          section.description!,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: NewsTypography.settingsRowDescription(
                            color: NewsPalette.ink2,
                          ),
                        ),
                      ],
                      if (badge != null) badge,
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Text(
                  '›',
                  style: TextStyle(
                    color: NewsPalette.muted,
                    fontSize: 22,
                    height: 1,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );

    if (before == null && after == null) {
      return link;
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: <Widget>[
        if (before != null) before,
        link,
        if (after != null) after,
      ],
    );
  }

  void _openSection(String sectionId) {
    _controller.setActiveSectionId(sectionId);
    _controller.setSearchQuery('');
    _searchController.clear();
    setState(() {
      _sectionId = sectionId;
      _detail = true;
    });
  }

  // Detail view -------------------------------------------------------------

  Widget _buildDetail(BuildContext context, SdkworkSettingsSection section) {
    final slotContext = _slotContext(section: section);
    final rows = _controller.rowsForSection(section.id);
    final sectionBefore =
        _slot(context, SdkworkSettingsSlots.sectionBefore, slotContext);
    final sectionHeader =
        _slot(context, SdkworkSettingsSlots.sectionHeader, slotContext);
    final sectionFooter =
        _slot(context, SdkworkSettingsSlots.sectionFooter, slotContext);
    final sectionAfter =
        _slot(context, SdkworkSettingsSlots.sectionAfter, slotContext);

    return ListView(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 28),
      children: <Widget>[
        if (sectionBefore != null) sectionBefore,
        if (sectionHeader != null) sectionHeader,
        Material(
          color: NewsPalette.surface,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(NewsRadii.frame),
          ),
          clipBehavior: Clip.antiAlias,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              for (var index = 0; index < rows.length; index += 1)
                _buildSettingRow(
                  context,
                  section,
                  rows[index],
                  showDivider: index < rows.length - 1,
                ),
            ],
          ),
        ),
        if (sectionFooter != null) sectionFooter,
        if (sectionAfter != null) sectionAfter,
      ],
    );
  }

  Widget _buildSettingRow(
    BuildContext context,
    SdkworkSettingsSection section,
    SdkworkSettingsRowData row, {
    required bool showDivider,
  }) {
    final slotContext = _slotContext(section: section, setting: row.setting);
    final before = _slot(context, SdkworkSettingsSlots.rowBefore, slotContext);
    final after = _slot(context, SdkworkSettingsSlots.rowAfter, slotContext);
    final readOnly = _controller.status == SdkworkSettingsStatus.saving;
    final destructive = row.setting.destructive;

    Widget title = Row(
      children: <Widget>[
        Flexible(
          child: Text(
            row.title,
            style: NewsTypography.settingsRowTitle(
              color: destructive ? NewsPalette.dangerStrong : NewsPalette.ink,
            ),
          ),
        ),
        if (row.setting.requiresRestart) ...<Widget>[
          const SizedBox(width: 6),
          _RestartBadge(text: _strings.restartRequired),
        ],
      ],
    );
    final description = row.description == null
        ? null
        : Padding(
            padding: const EdgeInsets.only(top: 2),
            child: Text(
              row.description!,
              style: NewsTypography.settingsRowDescription(
                color: NewsPalette.ink2,
              ),
            ),
          );
    final error = row.validationMessages.isEmpty
        ? null
        : Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Text(
              row.validationMessages.join(' '),
              style: TextStyle(
                color: NewsPalette.dangerStrong,
                fontSize: 12,
              ),
            ),
          );

    final copy = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        title,
        if (description != null) description,
        if (error != null) error,
      ],
    );

    final controlled = _slot(
      context,
      SdkworkSettingsSlots.rowControl,
      slotContext,
    );

    Widget buildRow(Widget? control) {
      return LayoutBuilder(
        builder: (context, constraints) {
          final controlMaxWidth = constraints.maxWidth * 0.55;
          return Ink(
            decoration: BoxDecoration(
              gradient: row.dirty
                  ? LinearGradient(
                      colors: <Color>[
                        NewsPalette.accentSoft,
                        NewsPalette.accentSoft.withValues(alpha: 0),
                      ],
                      stops: const <double>[0, 0.55],
                    )
                  : null,
              border: showDivider
                  ? Border(bottom: BorderSide(color: NewsPalette.lineSoft))
                  : null,
            ),
            child: ConstrainedBox(
              constraints: const BoxConstraints(minHeight: 54),
              child: Padding(
                padding:
                    const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                child: Row(
                  children: <Widget>[
                    Expanded(child: copy),
                    if (control != null) ...<Widget>[
                      const SizedBox(width: 10),
                      ConstrainedBox(
                        constraints: BoxConstraints(maxWidth: controlMaxWidth),
                        child: control,
                      ),
                    ],
                  ],
                ),
              ),
            ),
          );
        },
      );
    }

    final kind = row.setting.kind;
    if (kind == SdkworkSettingKind.action) {
      final actionRow = InkWell(
        onTap: readOnly
            ? null
            : () =>
                widget.onAction?.call(row.setting.id, row.setting, slotContext),
        highlightColor: NewsPalette.surfaceHover,
        splashFactory: NoSplash.splashFactory,
        child: Ink(
          decoration: BoxDecoration(
            border: showDivider
                ? Border(bottom: BorderSide(color: NewsPalette.lineSoft))
                : null,
          ),
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 54),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              child: Row(
                children: <Widget>[
                  Expanded(child: copy),
                  const SizedBox(width: 10),
                  Text(
                    '›',
                    style: TextStyle(
                      color: destructive
                          ? NewsPalette.dangerStrong
                          : NewsPalette.muted,
                      fontSize: 22,
                      height: 1,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
      return _withSlots(actionRow, before, after);
    }

    if (kind == SdkworkSettingKind.toggle) {
      if (controlled != null) {
        return _withSlots(buildRow(controlled), before, after);
      }
      final value = row.value == true;
      final toggleRow = Semantics(
        key: ValueKey<String>(row.setting.id),
        container: true,
        excludeSemantics: true,
        button: true,
        enabled: !readOnly,
        toggled: value,
        label: row.title,
        onTap:
            readOnly ? null : () => _controller.update(row.setting.id, !value),
        child: InkWell(
          onTap: readOnly
              ? null
              : () => _controller.update(row.setting.id, !value),
          highlightColor: NewsPalette.surfaceHover,
          splashFactory: NoSplash.splashFactory,
          child: Ink(
            decoration: BoxDecoration(
              gradient: row.dirty
                  ? LinearGradient(
                      colors: <Color>[
                        NewsPalette.accentSoft,
                        NewsPalette.accentSoft.withValues(alpha: 0),
                      ],
                      stops: const <double>[0, 0.55],
                    )
                  : null,
              border: showDivider
                  ? Border(bottom: BorderSide(color: NewsPalette.lineSoft))
                  : null,
            ),
            child: ConstrainedBox(
              constraints: const BoxConstraints(minHeight: 54),
              child: Padding(
                padding:
                    const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                child: Row(
                  children: <Widget>[
                    Expanded(child: copy),
                    const SizedBox(width: 10),
                    ConstrainedBox(
                      constraints: BoxConstraints(
                        maxWidth: MediaQuery.sizeOf(context).width * 0.55,
                      ),
                      child: ExcludeSemantics(
                        child: NewsSettingsToggle(value: value),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
      return _withSlots(toggleRow, before, after);
    }

    if (kind == SdkworkSettingKind.select || kind == SdkworkSettingKind.radio) {
      if (controlled != null) {
        return _withSlots(buildRow(controlled), before, after);
      }
      final selected = row.options
          .where((option) => option.value == row.value)
          .map((option) => option.label)
          .firstOrNull;
      final value = selected ?? _strings.notSet;
      final selectRow = InkWell(
        onTap: readOnly ? null : () => _openChoiceSheet(context, row),
        highlightColor: NewsPalette.surfaceHover,
        splashFactory: NoSplash.splashFactory,
        child: Ink(
          decoration: BoxDecoration(
            gradient: row.dirty
                ? LinearGradient(
                    colors: <Color>[
                      NewsPalette.accentSoft,
                      NewsPalette.accentSoft.withValues(alpha: 0),
                    ],
                    stops: const <double>[0, 0.55],
                  )
                : null,
            border: showDivider
                ? Border(bottom: BorderSide(color: NewsPalette.lineSoft))
                : null,
          ),
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 54),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              child: Row(
                children: <Widget>[
                  Expanded(child: copy),
                  const SizedBox(width: 10),
                  ConstrainedBox(
                    constraints: BoxConstraints(
                      maxWidth: MediaQuery.sizeOf(context).width * 0.55,
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: <Widget>[
                        Flexible(
                          child: Text(
                            value,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: NewsTypography.settingsValue(),
                          ),
                        ),
                        const SizedBox(width: 2),
                        Icon(
                          Icons.chevron_right_rounded,
                          size: 20,
                          color: NewsPalette.ink2,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
      return _withSlots(selectRow, before, after);
    }

    if (kind == SdkworkSettingKind.info) {
      final value = (row.value == null || row.value == '')
          ? _strings.notSet
          : '${row.value}';
      return _withSlots(
        buildRow(
          ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 180),
            child: Text(
              value,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              textAlign: TextAlign.right,
              style: NewsTypography.settingsValue(),
            ),
          ),
        ),
        before,
        after,
      );
    }

    if (kind == SdkworkSettingKind.text || kind == SdkworkSettingKind.number) {
      return _withSlots(
        buildRow(
          _InlineTextControl(
            row: row,
            readOnly: readOnly,
            onChanged: (value) => _controller.update(row.setting.id, value),
          ),
        ),
        before,
        after,
      );
    }

    if (kind == SdkworkSettingKind.slider) {
      final value = (row.value as num?)?.toDouble() ?? 0;
      return _withSlots(
        buildRow(
          Row(
            mainAxisSize: MainAxisSize.min,
            children: <Widget>[
              SizedBox(
                width: 120,
                child: SliderTheme(
                  data: SliderTheme.of(context).copyWith(
                    activeTrackColor: NewsPalette.accent,
                    inactiveTrackColor: NewsPalette.surfaceActive,
                    thumbColor: NewsPalette.accent,
                    overlayColor: NewsPalette.accentGlowSoft,
                    trackHeight: 2,
                  ),
                  child: Slider(
                    value: value,
                    min: (row.setting.min ?? 0).toDouble(),
                    max: (row.setting.max ?? 100).toDouble(),
                    divisions: row.setting.step == null
                        ? null
                        : (((row.setting.max ?? 100) -
                                    (row.setting.min ?? 0)) ~/
                                row.setting.step!)
                            .abs(),
                    onChanged: readOnly
                        ? null
                        : (next) => _controller.update(
                              row.setting.id,
                              next.round(),
                            ),
                  ),
                ),
              ),
              Text(
                '$value${row.setting.unit ?? ''}',
                style: NewsTypography.settingsValue(),
              ),
            ],
          ),
        ),
        before,
        after,
      );
    }

    return _withSlots(
      buildRow(
        controlled ??
            Text(
              '${row.value ?? ''}',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: NewsTypography.settingsValue(),
            ),
      ),
      before,
      after,
    );
  }

  Widget _withSlots(Widget row, Widget? before, Widget? after) {
    if (before == null && after == null) {
      return row;
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: <Widget>[
        if (before != null) before,
        row,
        if (after != null) after,
      ],
    );
  }

  Future<void> _openChoiceSheet(
    BuildContext context,
    SdkworkSettingsRowData row,
  ) async {
    final selected = await showGeneralDialog<Object>(
      context: context,
      barrierDismissible: true,
      barrierLabel: _strings.close,
      barrierColor: _settingsSheetBackdrop,
      transitionDuration: const Duration(milliseconds: 180),
      pageBuilder: (context, animation, secondaryAnimation) {
        return NewsSettingsChoiceSheet(
          strings: _strings,
          row: row,
        );
      },
      transitionBuilder: (context, animation, secondaryAnimation, child) {
        final position = Tween<Offset>(
          begin: const Offset(0, 0.12),
          end: Offset.zero,
        ).chain(CurveTween(curve: Curves.easeOut));
        return SlideTransition(
            position: position.animate(animation), child: child);
      },
    );
    if (!mounted || selected == null) {
      return;
    }
    _controller.update(row.setting.id, selected);
  }

  // Manual save bar ---------------------------------------------------------

  Widget _buildSaveBar(BuildContext context, List<String> dirty) {
    final saving = _controller.status == SdkworkSettingsStatus.saving;
    final bottomInset = MediaQuery.paddingOf(context).bottom;
    return Semantics(
      liveRegion: true,
      container: true,
      child: Container(
        padding: EdgeInsets.fromLTRB(12, 10, 12, bottomInset + 10),
        decoration: BoxDecoration(
          color: NewsPalette.surface,
          border: Border(top: BorderSide(color: NewsPalette.line)),
        ),
        child: Row(
          children: <Widget>[
            Expanded(
              child: Text(
                _strings.dirtyTitle,
                style: NewsTypography.settingsNote(),
              ),
            ),
            _BarButton(
              key: const ValueKey<String>('settings.discard'),
              label: _strings.discard,
              enabled: !saving,
              onTap: () => _controller.discard(settingIds: dirty),
            ),
            const SizedBox(width: 8),
            _BarButton(
              key: const ValueKey<String>('settings.save'),
              label: saving ? _strings.saving : _strings.save,
              primary: true,
              enabled: !saving,
              onTap: () =>
                  _controller.save(settingIds: _controller.dirtySettingIds),
            ),
          ],
        ),
      ),
    );
  }

  // States ------------------------------------------------------------------

  Widget _buildState(
    BuildContext context, {
    required String title,
    String? description,
    Widget? action,
    bool alert = false,
    bool liveRegion = false,
  }) {
    final minHeight = MediaQuery.sizeOf(context).height * 0.5;
    final content = ConstrainedBox(
      constraints: BoxConstraints(minHeight: minHeight),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: <Widget>[
            Text(
              title,
              textAlign: TextAlign.center,
              style: TextStyle(
                color: alert ? NewsPalette.ink : NewsPalette.ink2,
                fontSize: alert ? 15 : 13,
                fontWeight: alert ? FontWeight.w700 : FontWeight.w400,
              ),
            ),
            if (description != null) ...<Widget>[
              const SizedBox(height: 8),
              Text(
                description,
                textAlign: TextAlign.center,
                style: NewsTypography.settingsNote(),
              ),
            ],
            if (action != null) ...<Widget>[
              const SizedBox(height: 16),
              action,
            ],
          ],
        ),
      ),
    );
    if (!alert && !liveRegion) {
      return content;
    }
    return Semantics(
      liveRegion: true,
      container: true,
      child: content,
    );
  }
}

class _BackButton extends StatelessWidget {
  const _BackButton({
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
      label: label,
      child: SizedBox(
        width: 40,
        height: 40,
        child: Material(
          color: Colors.transparent,
          shape: const CircleBorder(),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: onTap,
            customBorder: const CircleBorder(),
            highlightColor: NewsPalette.surfaceHover,
            splashFactory: NoSplash.splashFactory,
            child: Center(
              child: Icon(
                Icons.chevron_left_rounded,
                size: 22,
                color: NewsPalette.ink,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// H5 settings switch: 44×26 px, 3px padding, 20px thumb, 18px travel.
class NewsSettingsToggle extends StatelessWidget {
  const NewsSettingsToggle({super.key, required this.value});

  final bool value;

  @override
  Widget build(BuildContext context) {
    final duration = MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : const Duration(milliseconds: 150);
    return AnimatedContainer(
      duration: duration,
      curve: Curves.ease,
      width: 44,
      height: 26,
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(
        color: value ? NewsPalette.accent : NewsPalette.line,
        borderRadius: BorderRadius.circular(NewsRadii.full),
      ),
      child: AnimatedAlign(
        duration: duration,
        curve: Curves.ease,
        alignment: value ? Alignment.centerRight : Alignment.centerLeft,
        child: Container(
          width: 20,
          height: 20,
          decoration: BoxDecoration(
            color: NewsPalette.onAccent,
            shape: BoxShape.circle,
          ),
        ),
      ),
    );
  }
}

class _RestartBadge extends StatelessWidget {
  const _RestartBadge({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        color: NewsPalette.warningSoft,
        borderRadius: BorderRadius.circular(NewsRadii.full),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
        child: Text(
          text,
          style: TextStyle(
            color: NewsPalette.warning,
            fontSize: 10,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
    );
  }
}

class _BarButton extends StatelessWidget {
  const _BarButton({
    super.key,
    required this.label,
    required this.onTap,
    this.primary = false,
    this.enabled = true,
  });

  final String label;
  final VoidCallback onTap;
  final bool primary;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    final background = primary ? NewsPalette.accent : NewsPalette.surface;
    final foreground = primary ? NewsPalette.onAccent : NewsPalette.ink;
    return Opacity(
      opacity: enabled ? 1 : 0.6,
      child: Semantics(
        button: true,
        enabled: enabled,
        child: Material(
          color: background,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(NewsRadii.composer),
            side:
                primary ? BorderSide.none : BorderSide(color: NewsPalette.line),
          ),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: enabled ? onTap : null,
            highlightColor: primary
                ? NewsPalette.accentSolidHover
                : NewsPalette.surfaceHover,
            splashFactory: NoSplash.splashFactory,
            child: ConstrainedBox(
              constraints: const BoxConstraints(minHeight: 42),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Center(
                  widthFactor: 1,
                  heightFactor: 1,
                  child: Text(
                    label,
                    maxLines: 1,
                    style: NewsTypography.settingsAction(color: foreground),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _PrimaryButton extends StatelessWidget {
  const _PrimaryButton({required this.label, required this.onTap});

  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 42,
      child: Material(
        color: NewsPalette.accent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(NewsRadii.composer),
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          highlightColor: NewsPalette.accentSolidHover,
          splashFactory: NoSplash.splashFactory,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Center(
              child: Text(
                label,
                style: NewsTypography.settingsAction(
                  color: NewsPalette.onAccent,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Full-screen choice sheet from baseline §3.25 (z-index 60, 18px top corners,
/// 72vh max height, 52px options, accent check for the selected value).
class NewsSettingsChoiceSheet extends StatelessWidget {
  const NewsSettingsChoiceSheet({
    super.key,
    required this.strings,
    required this.row,
  });

  final SdkworkSettingsStrings strings;
  final SdkworkSettingsRowData row;

  @override
  Widget build(BuildContext context) {
    final maxHeight = MediaQuery.sizeOf(context).height * 0.72;
    final bottomInset = MediaQuery.paddingOf(context).bottom;
    return Align(
      alignment: Alignment.bottomCenter,
      child: Focus(
        autofocus: true,
        onKeyEvent: (node, event) {
          if (event is KeyDownEvent &&
              event.logicalKey == LogicalKeyboardKey.escape) {
            Navigator.of(context).pop();
            return KeyEventResult.handled;
          }
          return KeyEventResult.ignored;
        },
        child: ConstrainedBox(
          constraints: BoxConstraints(maxHeight: maxHeight),
          child: Material(
            color: NewsPalette.surface,
            shape: const RoundedRectangleBorder(
              borderRadius: NewsRadii.settingsSheetTop,
            ),
            clipBehavior: Clip.antiAlias,
            child: Padding(
              padding: EdgeInsets.only(top: 8, bottom: bottomInset + 12),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: <Widget>[
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 10),
                    child: Row(
                      children: <Widget>[
                        Expanded(
                          child: Text(
                            row.title,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: NewsTypography.settingsSheetTitle(),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Semantics(
                          button: true,
                          label: strings.close,
                          child: Material(
                            color: NewsPalette.surfaceHover,
                            shape: const CircleBorder(),
                            clipBehavior: Clip.antiAlias,
                            child: InkWell(
                              onTap: () => Navigator.of(context).pop(),
                              customBorder: const CircleBorder(),
                              splashFactory: NoSplash.splashFactory,
                              child: SizedBox(
                                width: 32,
                                height: 32,
                                child: Icon(
                                  Icons.close_rounded,
                                  size: 18,
                                  color: NewsPalette.ink2,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  Flexible(
                    child: SingleChildScrollView(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        mainAxisSize: MainAxisSize.min,
                        children: <Widget>[
                          for (final option in row.options)
                            _buildOption(context, option),
                        ],
                      ),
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

  Widget _buildOption(BuildContext context, SdkworkSettingOption option) {
    final checked = option.value == row.value;
    final disabled = option.disabled;
    return Semantics(
      container: true,
      inMutuallyExclusiveGroup: true,
      checked: checked,
      enabled: !disabled,
      child: Ink(
        decoration: BoxDecoration(
          border: Border(top: BorderSide(color: NewsPalette.lineSoft)),
        ),
        child: InkWell(
          onTap:
              disabled ? null : () => Navigator.of(context).pop(option.value),
          highlightColor: NewsPalette.surfaceHover,
          splashFactory: NoSplash.splashFactory,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 52),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 18),
              child: Row(
                children: <Widget>[
                  Expanded(
                    child: Text(
                      option.label,
                      style: TextStyle(
                        color: checked ? NewsPalette.accent : NewsPalette.ink,
                        fontSize: 15,
                        fontWeight: checked ? FontWeight.w600 : FontWeight.w400,
                      ),
                    ),
                  ),
                  if (checked)
                    Icon(
                      Icons.check_rounded,
                      size: 20,
                      color: NewsPalette.accent,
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

class _InlineTextControl extends StatefulWidget {
  const _InlineTextControl({
    required this.row,
    required this.readOnly,
    required this.onChanged,
  });

  final SdkworkSettingsRowData row;
  final bool readOnly;
  final ValueChanged<Object?> onChanged;

  @override
  State<_InlineTextControl> createState() => _InlineTextControlState();
}

class _InlineTextControlState extends State<_InlineTextControl> {
  late final TextEditingController _controller =
      TextEditingController(text: '${widget.row.value ?? ''}');

  @override
  void didUpdateWidget(covariant _InlineTextControl oldWidget) {
    super.didUpdateWidget(oldWidget);
    final next = '${widget.row.value ?? ''}';
    if (widget.row.value != oldWidget.row.value && _controller.text != next) {
      _controller.text = next;
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isNumber = widget.row.setting.kind == SdkworkSettingKind.number;
    return SizedBox(
      width: isNumber ? 92 : 150,
      height: 40,
      child: TextField(
        controller: _controller,
        enabled: !widget.readOnly,
        keyboardType: isNumber
            ? const TextInputType.numberWithOptions(decimal: true)
            : TextInputType.text,
        style: TextStyle(color: NewsPalette.ink, fontSize: 14),
        cursorColor: NewsPalette.accent,
        decoration: InputDecoration(
          isDense: true,
          filled: true,
          fillColor: NewsPalette.surfaceHover,
          hintText: widget.row.setting.placeholder,
          contentPadding:
              const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(NewsRadii.mark),
            borderSide: BorderSide(color: NewsPalette.line),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(NewsRadii.mark),
            borderSide: BorderSide(color: NewsPalette.line),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(NewsRadii.mark),
            borderSide: BorderSide(color: NewsPalette.accent),
          ),
        ),
        onChanged: (value) =>
            widget.onChanged(isNumber ? num.tryParse(value) : value),
      ),
    );
  }
}

extension _FirstOrNull<T> on Iterable<T> {
  T? get firstOrNull {
    final iterator = this.iterator;
    if (!iterator.moveNext()) {
      return null;
    }
    return iterator.current;
  }
}

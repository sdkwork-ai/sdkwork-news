import 'dart:ui';

import 'package:flutter/material.dart'; // ignore: deprecated_member_use
import 'package:sdkwork_news_flutter_mobile_commons/sdkwork_news_flutter_mobile_commons.dart';

import '../controllers/news_shell_controller.dart';

/// The four-tab shell used by every primary page (baseline §3.1).
///
/// The bar keeps the Material [NavigationBar] semantics (tab role, selected
/// state, labels) while inheriting the H5 visual contract: 58px content plus
/// the bottom safe area, glass background with a 1px top line, 10px labels,
/// filled selected icons and a 5px accent dot. The Material indicator pill is
/// disabled because H5 has none.
class NewsMobileShell extends StatelessWidget {
  const NewsMobileShell({
    super.key,
    required this.controller,
    required this.assistant,
    required this.news,
    required this.store,
    required this.account,
  });

  final NewsShellController controller;
  final Widget assistant;
  final Widget news;
  final Widget store;
  final Widget account;

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: controller,
      builder: (context, _) {
        final strings = NewsStrings.of(context);
        final index = controller.activeTab.index;
        return Scaffold(
          backgroundColor: NewsPalette.bg,
          body: IndexedStack(
            index: index,
            children: [news, assistant, store, account],
          ),
          bottomNavigationBar: controller.isSecondaryPage
              ? null
              : _NewsTabBar(
                  strings: strings,
                  index: index,
                  onSelected: (value) =>
                      controller.select(NewsShellTab.values[value]),
                ),
        );
      },
    );
  }
}

class _NewsTabBar extends StatelessWidget {
  const _NewsTabBar({
    required this.strings,
    required this.index,
    required this.onSelected,
  });

  final NewsStrings strings;
  final int index;
  final ValueChanged<int> onSelected;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        border: Border(top: BorderSide(color: NewsPalette.line)),
      ),
      child: ClipRect(
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
          child: NavigationBar(
            selectedIndex: index,
            onDestinationSelected: onSelected,
            destinations: [
              NavigationDestination(
                icon: const _TabIcon(icon: Icons.home_outlined),
                selectedIcon: const _TabIcon(
                  icon: Icons.home_rounded,
                  selected: true,
                ),
                label: strings.text('nav.home'),
              ),
              NavigationDestination(
                icon: const _TabIcon(icon: Icons.smart_toy_outlined),
                selectedIcon: const _TabIcon(
                  icon: Icons.smart_toy_rounded,
                  selected: true,
                ),
                label: strings.text('nav.assistant'),
              ),
              NavigationDestination(
                icon: const _TabIcon(icon: Icons.explore_outlined),
                selectedIcon: const _TabIcon(
                  icon: Icons.explore_rounded,
                  selected: true,
                ),
                label: strings.text('nav.store'),
              ),
              NavigationDestination(
                icon: const _TabIcon(icon: Icons.person_outline_rounded),
                selectedIcon: const _TabIcon(
                  icon: Icons.person_rounded,
                  selected: true,
                ),
                label: strings.text('nav.account'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// 26×24 icon box with the H5 selected-state dot at `top:-4 right:-5`.
///
/// Selected state carries three signals in H5 (color + filled glyph + dot);
/// Flutter keeps color and the filled glyph, and renders the dot when the
/// platform allows it to overflow the icon box.
class _TabIcon extends StatelessWidget {
  const _TabIcon({required this.icon, this.selected = false});

  final IconData icon;
  final bool selected;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 26,
      height: 24,
      child: Stack(
        clipBehavior: Clip.none,
        alignment: Alignment.center,
        children: [
          Icon(icon, size: 20),
          if (selected)
            Positioned(
              top: -4,
              right: -5,
              child: Container(
                width: 5,
                height: 5,
                decoration: BoxDecoration(
                  color: NewsPalette.accentBright,
                  shape: BoxShape.circle,
                  boxShadow: NewsShadows.tabDot,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

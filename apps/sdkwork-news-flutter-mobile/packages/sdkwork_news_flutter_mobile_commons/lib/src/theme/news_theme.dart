import 'package:flutter/material.dart'; // ignore: deprecated_member_use

/// Accent palettes shared with the H5 baseline (`data-news-accent`).
enum NewsAccent { blue, cyan, violet, emerald, amber }

/// Resolves an accent id from persisted preferences or the settings catalog.
NewsAccent newsAccentFromId(String? id) => switch (id) {
      'cyan' => NewsAccent.cyan,
      'violet' => NewsAccent.violet,
      'emerald' => NewsAccent.emerald,
      'amber' => NewsAccent.amber,
      _ => NewsAccent.blue,
    };

/// Accent token family for one accent swatch. The values are copied verbatim
/// from the H5 `theme.css` accent blocks (baseline §1.3).
class _NewsAccentSet {
  const _NewsAccentSet({
    required this.accent,
    required this.accentBright,
    required this.accentSolid,
    required this.accentSoft,
    required this.accentLine,
    required this.accentDeep,
    required this.accentOnDeep,
    required this.accentGlow,
    required this.accentGlowSoft,
  });

  final Color accent;
  final Color accentBright;
  final Color accentSolid;
  final Color accentSoft;
  final Color accentLine;
  final Color accentDeep;
  final Color accentOnDeep;
  final Color accentGlow;
  final Color accentGlowSoft;
}

const Map<NewsAccent, _NewsAccentSet> _lightAccents =
    <NewsAccent, _NewsAccentSet>{
  NewsAccent.blue: _NewsAccentSet(
    accent: Color(0xFF1D4ED8),
    accentBright: Color(0xFF2563EB),
    accentSolid: Color(0xFF2563EB),
    accentSoft: Color(0xFFE8F0FF),
    accentLine: Color(0xFFC3D7FF),
    accentDeep: Color(0xFF0D2A5C),
    accentOnDeep: Color(0xFF8DB8FF),
    accentGlow: Color.fromARGB(77, 37, 99, 235),
    accentGlowSoft: Color.fromARGB(31, 37, 99, 235),
  ),
  NewsAccent.cyan: _NewsAccentSet(
    accent: Color(0xFF0E7490),
    accentBright: Color(0xFF0891B2),
    accentSolid: Color(0xFF0891B2),
    accentSoft: Color(0xFFE0F7FB),
    accentLine: Color(0xFFB5E8F2),
    accentDeep: Color(0xFF083A47),
    accentOnDeep: Color(0xFF63DBEE),
    accentGlow: Color.fromARGB(77, 8, 145, 178),
    accentGlowSoft: Color.fromARGB(31, 8, 145, 178),
  ),
  NewsAccent.violet: _NewsAccentSet(
    accent: Color(0xFF6D28D9),
    accentBright: Color(0xFF7C3AED),
    accentSolid: Color(0xFF7C3AED),
    accentSoft: Color(0xFFF1EAFF),
    accentLine: Color(0xFFDED0FF),
    accentDeep: Color(0xFF2A1358),
    accentOnDeep: Color(0xFFB79AFF),
    accentGlow: Color.fromARGB(77, 124, 58, 237),
    accentGlowSoft: Color.fromARGB(31, 124, 58, 237),
  ),
  NewsAccent.emerald: _NewsAccentSet(
    accent: Color(0xFF0B7A55),
    accentBright: Color(0xFF0F9F6E),
    accentSolid: Color(0xFF0F9F6E),
    accentSoft: Color(0xFFE3F8F0),
    accentLine: Color(0xFFB8EBD9),
    accentDeep: Color(0xFF083B2A),
    accentOnDeep: Color(0xFF6FE0B5),
    accentGlow: Color.fromARGB(71, 15, 159, 110),
    accentGlowSoft: Color.fromARGB(28, 15, 159, 110),
  ),
  NewsAccent.amber: _NewsAccentSet(
    accent: Color(0xFFB45309),
    accentBright: Color(0xFFD97706),
    accentSolid: Color(0xFFD97706),
    accentSoft: Color(0xFFFDF1DC),
    accentLine: Color(0xFFF2D6A2),
    accentDeep: Color(0xFF4A2A05),
    accentOnDeep: Color(0xFFF7C166),
    accentGlow: Color.fromARGB(71, 217, 119, 6),
    accentGlowSoft: Color.fromARGB(28, 217, 119, 6),
  ),
};

const Map<NewsAccent, _NewsAccentSet> _darkAccents =
    <NewsAccent, _NewsAccentSet>{
  NewsAccent.blue: _NewsAccentSet(
    accent: Color(0xFF7FB1FF),
    accentBright: Color(0xFFA9C8FF),
    accentSolid: Color(0xFF2F6BFF),
    accentSoft: Color.fromARGB(41, 79, 141, 255),
    accentLine: Color.fromARGB(87, 79, 141, 255),
    accentDeep: Color(0xFF0D2350),
    accentOnDeep: Color(0xFF9CC2FF),
    accentGlow: Color.fromARGB(82, 79, 141, 255),
    accentGlowSoft: Color.fromARGB(36, 79, 141, 255),
  ),
  NewsAccent.cyan: _NewsAccentSet(
    accent: Color(0xFF4FD6E8),
    accentBright: Color(0xFF8AE8F5),
    accentSolid: Color(0xFF0891B2),
    accentSoft: Color.fromARGB(46, 8, 145, 178),
    accentLine: Color.fromARGB(89, 34, 211, 238),
    accentDeep: Color(0xFF062F3B),
    accentOnDeep: Color(0xFF7FE6F4),
    accentGlow: Color.fromARGB(82, 34, 211, 238),
    accentGlowSoft: Color.fromARGB(36, 34, 211, 238),
  ),
  NewsAccent.violet: _NewsAccentSet(
    accent: Color(0xFFB79AFF),
    accentBright: Color(0xFFD3C4FF),
    accentSolid: Color(0xFF7C3AED),
    accentSoft: Color.fromARGB(46, 124, 58, 237),
    accentLine: Color.fromARGB(89, 167, 139, 250),
    accentDeep: Color(0xFF24104D),
    accentOnDeep: Color(0xFFC9B2FF),
    accentGlow: Color.fromARGB(82, 167, 139, 250),
    accentGlowSoft: Color.fromARGB(36, 167, 139, 250),
  ),
  NewsAccent.emerald: _NewsAccentSet(
    accent: Color(0xFF4AD6A6),
    accentBright: Color(0xFF86EFC4),
    accentSolid: Color(0xFF0F9F6E),
    accentSoft: Color.fromARGB(41, 15, 159, 110),
    accentLine: Color.fromARGB(82, 52, 211, 153),
    accentDeep: Color(0xFF072F22),
    accentOnDeep: Color(0xFF7CE9C0),
    accentGlow: Color.fromARGB(77, 52, 211, 153),
    accentGlowSoft: Color.fromARGB(33, 52, 211, 153),
  ),
  NewsAccent.amber: _NewsAccentSet(
    accent: Color(0xFFF3B34D),
    accentBright: Color(0xFFFBD38D),
    accentSolid: Color(0xFFD97706),
    accentSoft: Color.fromARGB(41, 217, 119, 6),
    accentLine: Color.fromARGB(82, 251, 191, 36),
    accentDeep: Color(0xFF3D2305),
    accentOnDeep: Color(0xFFF8C97A),
    accentGlow: Color.fromARGB(77, 251, 191, 36),
    accentGlowSoft: Color.fromARGB(33, 251, 191, 36),
  ),
};

/// H5 `--nw-*` design tokens as Flutter colors (baseline §1.2–§1.3).
///
/// Widgets read the active token set through these static getters; the active
/// brightness and accent are applied by the application shell so switching
/// theme or accent repaints immediately.
abstract final class NewsPalette {
  static Brightness _brightness = Brightness.light;
  static NewsAccent _accent = NewsAccent.blue;

  /// Applies the active brightness and accent token set.
  static void apply({
    required Brightness brightness,
    required NewsAccent accent,
  }) {
    _brightness = brightness;
    _accent = accent;
  }

  static Brightness get brightness => _brightness;
  static NewsAccent get accentName => _accent;
  static bool get isDark => _brightness == Brightness.dark;

  static _NewsAccentSet get _a =>
      (isDark ? _darkAccents : _lightAccents)[_accent]!;

  // Accent family ------------------------------------------------------------
  static Color get accent => _a.accent;
  static Color get accentBright => _a.accentBright;
  static Color get accentSolid => _a.accentSolid;
  static Color get accentSolidHover =>
      isDark ? const Color(0xFF4F8DFF) : const Color(0xFF1D4ED8);
  static Color get accentSoft => _a.accentSoft;
  static Color get accentLine => _a.accentLine;
  static Color get accentDeep => _a.accentDeep;
  static Color get accentOnDeep => _a.accentOnDeep;
  static Color get accentGlow => _a.accentGlow;
  static Color get accentGlowSoft => _a.accentGlowSoft;
  static Color get onAccent => const Color(0xFFFFFFFF);

  // Surfaces ----------------------------------------------------------------
  static Color get bg =>
      isDark ? const Color(0xFF151517) : const Color(0xFFF3F6FC);
  static Color get surface =>
      isDark ? const Color(0xFF1C1C1F) : const Color(0xFFFFFFFF);
  static Color get surfaceSoft =>
      isDark ? const Color(0xFF202024) : const Color(0xFFF8FAFD);
  static Color get surfaceSunken =>
      isDark ? const Color(0xFF111113) : const Color(0xFFEEF3FA);
  static Color get surfaceHover =>
      isDark ? const Color(0xFF26262B) : const Color(0xFFEFF4FB);
  static Color get surfaceActive =>
      isDark ? const Color(0xFF2D2D33) : const Color(0xFFE6EEF9);
  static Color get surfaceGlass => isDark
      ? const Color.fromARGB(240, 21, 21, 23)
      : const Color.fromARGB(245, 255, 255, 255);

  // Lines -------------------------------------------------------------------
  static Color get lineSoft =>
      isDark ? const Color(0xFF242428) : const Color(0xFFEEF2F8);
  static Color get line =>
      isDark ? const Color(0xFF2F2F35) : const Color(0xFFE1E8F2);
  static Color get lineStrong =>
      isDark ? const Color(0xFF3F3F47) : const Color(0xFFCBD7E7);

  // Text --------------------------------------------------------------------
  static Color get ink =>
      isDark ? const Color(0xFFF3F3F5) : const Color(0xFF0E1A2C);
  static Color get ink2 =>
      isDark ? const Color(0xFFC9C9D0) : const Color(0xFF35445C);
  static Color get muted =>
      isDark ? const Color(0xFF9A9AA3) : const Color(0xFF65758C);
  static Color get faint =>
      isDark ? const Color(0xFF7C7F88) : const Color(0xFF8B99AC);
  static Color get subtle =>
      isDark ? const Color(0xFF61646D) : const Color(0xFFA7B4C4);

  // Deep surfaces -----------------------------------------------------------
  static Color get deep =>
      isDark ? const Color(0xFF0E0E10) : const Color(0xFF07182F);
  static Color get deep2 =>
      isDark ? const Color(0xFF151517) : const Color(0xFF0D2444);
  static Color get deep3 =>
      isDark ? const Color(0xFF1C1C1F) : const Color(0xFF16345C);
  static Color get onDeep =>
      isDark ? const Color(0xFFF5F5F7) : const Color(0xFFFFFFFF);
  static Color get onDeep2 =>
      isDark ? const Color(0xFFD2D2D8) : const Color(0xFFD3E0F2);
  static Color get onDeep3 =>
      isDark ? const Color(0xFF9C9CA6) : const Color(0xFF93A9C6);

  // Semantic ----------------------------------------------------------------
  static Color get success =>
      isDark ? const Color(0xFF34D399) : const Color(0xFF0F9F6E);
  static Color get successSoft =>
      isDark ? const Color.fromARGB(36, 52, 211, 153) : const Color(0xFFE3F8EF);
  static Color get warning =>
      isDark ? const Color(0xFFF0B34F) : const Color(0xFFB7791F);
  static Color get warningSoft =>
      isDark ? const Color.fromARGB(36, 240, 179, 79) : const Color(0xFFFDF3E1);
  static Color get danger =>
      isDark ? const Color(0xFFFF7B7B) : const Color(0xFFD14343);
  static Color get dangerStrong =>
      isDark ? const Color(0xFFFF9B9B) : const Color(0xFFB42318);
  static Color get dangerSoft => isDark
      ? const Color.fromARGB(33, 255, 123, 123)
      : const Color(0xFFFDECEC);
  static Color get dangerLine => isDark
      ? const Color.fromARGB(87, 255, 123, 123)
      : const Color(0xFFF3C2C0);

  // Overlays and shadows ----------------------------------------------------
  static Color get overlay => isDark
      ? const Color.fromARGB(189, 6, 6, 8)
      : const Color.fromARGB(148, 4, 13, 29);
  static Color get heroOverlay => isDark
      ? const Color.fromARGB(240, 6, 6, 7)
      : const Color.fromARGB(235, 4, 12, 26);
  static Color get shadowColor => isDark
      ? const Color.fromARGB(117, 0, 0, 0)
      : const Color.fromARGB(26, 15, 39, 80);
  static Color get shadowColorSoft => isDark
      ? const Color.fromARGB(77, 0, 0, 0)
      : const Color.fromARGB(15, 15, 39, 80);
  static Color get shadowColorStrong => isDark
      ? const Color.fromARGB(168, 0, 0, 0)
      : const Color.fromARGB(82, 5, 18, 40);

  // Only-these-white overlays allowed by baseline §0 rule 1.
  static Color get whiteOverlay => const Color(0xC4FFFFFF);
  static Color get whiteOverlaySoft => const Color(0x9EFFFFFF);
  static Color get whiteOverlayLine => const Color(0x21FFFFFF);
  static Color get whiteOverlayFill => const Color(0x12FFFFFF);

  // Gradients ---------------------------------------------------------------
  /// `linear-gradient(135deg, accent-solid, accent-deep)` — brand mark,
  /// avatars and text thumbnails.
  static LinearGradient get accentGradient => LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [accentSolid, accentDeep],
      );

  /// `linear-gradient(135deg, accent-soft, surface)` — AI summary card.
  static LinearGradient get summaryGradient => LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [accentSoft, surface],
      );

  /// `linear-gradient(180deg, overlay 25%, hero-overlay 100%)` — hero scrim.
  static LinearGradient get heroScrimGradient => LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [overlay, heroOverlay],
        stops: const [0.25, 1.0],
      );
}

/// Corner radii used by H5 (baseline §3.0): 3, 4, 5, 6, 7, 8, 9, 10, 12 and the
/// pill family 14/17/18.
abstract final class NewsRadii {
  static const double micro = 3;
  static const double xs = 4;
  static const double sm = 5;
  static const double input = 6;
  static const double panel = 7;
  static const double mark = 8;
  static const double composer = 9;
  static const double card = 10;
  static const double frame = 12;
  static const double pill = 14;
  static const double pillButton = 17;
  static const double search = 18;
  static const double full = 999;

  static BorderRadius get microAll => BorderRadius.circular(micro);
  static BorderRadius get xsAll => BorderRadius.circular(xs);
  static BorderRadius get smAll => BorderRadius.circular(sm);
  static BorderRadius get inputAll => BorderRadius.circular(input);
  static BorderRadius get panelAll => BorderRadius.circular(panel);
  static BorderRadius get cardAll => BorderRadius.circular(card);
  static BorderRadius get pillAll => BorderRadius.circular(pill);
  static BorderRadius get fullAll => BorderRadius.circular(full);

  /// `8 8 0 0` bottom sheet top corners.
  static const BorderRadius sheetTop = BorderRadius.vertical(
    top: Radius.circular(mark),
  );

  /// `18 18 0 0` settings choice-sheet top corners (baseline §3.25).
  static const BorderRadius settingsSheetTop = BorderRadius.vertical(
    top: Radius.circular(search),
  );
}

/// The five shadows allowed by the H5 baseline (baseline §3.0).
abstract final class NewsShadows {
  static List<BoxShadow> get mark => [
        BoxShadow(
          color: NewsPalette.accentGlow,
          blurRadius: 12,
          offset: const Offset(0, 5),
        ),
      ];

  static List<BoxShadow> get focusRing => [
        BoxShadow(color: NewsPalette.accentGlowSoft, spreadRadius: 3),
      ];

  static List<BoxShadow> get tabDot => [
        BoxShadow(color: NewsPalette.accentGlow, blurRadius: 8),
      ];

  static List<BoxShadow> get sheet => [
        BoxShadow(
          color: NewsPalette.accentGlowSoft,
          blurRadius: 32,
          offset: const Offset(0, -10),
        ),
      ];

  static List<BoxShadow> get skillSheet => [
        BoxShadow(
          color: NewsPalette.accentGlow,
          blurRadius: 44,
          offset: const Offset(0, -16),
        ),
      ];

  static List<BoxShadow> get frame => [
        BoxShadow(
          color: NewsPalette.shadowColorStrong,
          blurRadius: 52,
          offset: const Offset(0, 18),
        ),
      ];
}

/// Type scale from the H5 baseline §2.2. Colors default to the active ink token
/// and can be overridden per usage.
abstract final class NewsTypography {
  static const FontWeight _w600 = FontWeight.w600;
  static const FontWeight _w700 = FontWeight.w700;
  static const FontWeight _w800 = FontWeight.w800;

  /// 详情 H1: 25/800/1.38/-0.6px.
  static TextStyle detailTitle({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink,
        fontSize: 25,
        fontWeight: _w800,
        height: 1.38,
        letterSpacing: -0.6,
      );

  /// Hero H1: 21/800/1.36/-0.4px.
  static TextStyle heroTitle({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink,
        fontSize: 21,
        fontWeight: _w800,
        height: 1.36,
        letterSpacing: -0.4,
      );

  /// 页面 H1: 助手 23 / 精选 22 / 我的 22.
  static TextStyle pageTitle(double size, {Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink,
        fontSize: size,
        fontWeight: _w800,
        height: 1.28,
        letterSpacing: -0.3,
      );

  /// 分区 H2: 17/800/-0.3px.
  static TextStyle sectionTitle({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink,
        fontSize: 17,
        fontWeight: _w800,
        height: 1.3,
        letterSpacing: -0.3,
      );

  /// 评论 H2: 16/800.
  static TextStyle commentsTitle({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink,
        fontSize: 16,
        fontWeight: _w800,
      );

  /// 卡片 H3: 15/700/1.46/-0.2px.
  static TextStyle cardTitle({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink,
        fontSize: 15,
        fontWeight: _w700,
        height: 1.46,
        letterSpacing: -0.2,
      );

  /// 正文: 16/400/1.92.
  static TextStyle body({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink,
        fontSize: 16,
        height: 1.92,
      );

  /// 大字号正文: 18/2.
  static TextStyle bodyLarge({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink,
        fontSize: 18,
        height: 2,
      );

  /// AI 摘要正文: 13/600/1.72.
  static TextStyle aiSummary({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink,
        fontSize: 13,
        fontWeight: _w600,
        height: 1.72,
      );

  /// 评论正文: 13/400/1.7.
  static TextStyle commentBody({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink,
        fontSize: 13,
        height: 1.7,
      );

  /// 卡片摘要: 11/400/1.55.
  static TextStyle cardSummary({Color? color}) => TextStyle(
        color: color ?? NewsPalette.muted,
        fontSize: 11,
        height: 1.55,
      );

  /// 列表标题: 热榜 13/650/1.45.
  static TextStyle listTitle({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink,
        fontSize: 13,
        fontWeight: FontWeight.w600,
        height: 1.45,
      );

  /// 说明文字: 12.
  static TextStyle note({Color? color}) => TextStyle(
        color: color ?? NewsPalette.muted,
        fontSize: 12,
        height: 1.55,
      );

  /// Meta 行: 常规 9～10.
  static TextStyle meta({Color? color, double size = 10}) => TextStyle(
        color: color ?? NewsPalette.faint,
        fontSize: size,
      );

  /// Tab 标签: 10/行高 15.
  static TextStyle tabLabel({Color? color}) => TextStyle(
        color: color ?? NewsPalette.faint,
        fontSize: 10,
        height: 1.5,
        letterSpacing: 0,
      );

  /// 中文强调标签 (chip / badge): 11.
  static TextStyle chip({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink,
        fontSize: 11,
      );

  /// 粗体小标签 10/700 — kicker、角标。
  static TextStyle kicker({Color? color}) => TextStyle(
        color: color ?? NewsPalette.faint,
        fontSize: 10,
        fontWeight: _w700,
      );

  /// 按钮文字 11/700。
  static TextStyle buttonSmall({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink,
        fontSize: 11,
        fontWeight: _w700,
      );

  /// 设置中心行标题 15/600。
  static TextStyle settingsRowTitle({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink,
        fontSize: 15,
        fontWeight: _w600,
        height: 1.35,
      );

  /// 设置中心行描述 12。
  static TextStyle settingsRowDescription({Color? color}) => TextStyle(
        color: color ?? NewsPalette.muted,
        fontSize: 12,
        height: 1.4,
      );

  /// 设置中心头部标题 18/700/1.25（baseline §3.25）。
  static TextStyle settingsHeaderTitle({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink,
        fontSize: 18,
        fontWeight: _w700,
        height: 1.25,
      );

  /// 设置中心头部副行 12/1.35。
  static TextStyle settingsHeaderDescription({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink2,
        fontSize: 12,
        height: 1.35,
      );

  /// 设置中心分组标题 12/600。
  static TextStyle settingsGroupTitle({Color? color}) => TextStyle(
        color: color ?? NewsPalette.muted,
        fontSize: 12,
        fontWeight: _w600,
      );

  /// 设置中心选择行值 14。
  static TextStyle settingsValue({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink2,
        fontSize: 14,
      );

  /// 设置中心说明 / 保存条文案 12。
  static TextStyle settingsNote({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink2,
        fontSize: 12,
      );

  /// 设置中心弹层标题 16/700。
  static TextStyle settingsSheetTitle({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink,
        fontSize: 16,
        fontWeight: _w700,
      );

  /// 设置中心选项 / 按钮文案 14/600。
  static TextStyle settingsAction({Color? color}) => TextStyle(
        color: color ?? NewsPalette.ink,
        fontSize: 14,
        fontWeight: _w600,
      );
}

/// Material theme assembled from the H5 tokens.
abstract final class NewsTheme {
  static const List<String> _fontFallback = <String>[
    'Inter',
    'PingFang SC',
    'Microsoft YaHei',
    'system-ui',
    'sans-serif',
  ];

  static ThemeData light([NewsAccent accent = NewsAccent.blue]) =>
      _for(Brightness.light, accent);

  static ThemeData dark([NewsAccent accent = NewsAccent.blue]) =>
      _for(Brightness.dark, accent);

  static ThemeData _for(Brightness brightness, NewsAccent accent) {
    final previousBrightness = NewsPalette.brightness;
    final previousAccent = NewsPalette.accentName;
    NewsPalette.apply(brightness: brightness, accent: accent);
    try {
      return _build(brightness);
    } finally {
      NewsPalette.apply(
        brightness: previousBrightness,
        accent: previousAccent,
      );
    }
  }

  static ThemeData _build(Brightness brightness) {
    final scheme = ColorScheme(
      brightness: brightness,
      primary: NewsPalette.accent,
      onPrimary: NewsPalette.onAccent,
      primaryContainer: NewsPalette.accentSoft,
      onPrimaryContainer: NewsPalette.accentDeep,
      secondary: NewsPalette.accentSolid,
      onSecondary: NewsPalette.onAccent,
      secondaryContainer: NewsPalette.accentSoft,
      onSecondaryContainer: NewsPalette.accent,
      tertiary: NewsPalette.accentBright,
      onTertiary: NewsPalette.onAccent,
      error: NewsPalette.danger,
      onError: NewsPalette.onAccent,
      errorContainer: NewsPalette.dangerSoft,
      onErrorContainer: NewsPalette.dangerStrong,
      surface: NewsPalette.surface,
      onSurface: NewsPalette.ink,
      surfaceContainerHighest: NewsPalette.surfaceSoft,
      onSurfaceVariant: NewsPalette.ink2,
      outline: NewsPalette.line,
      outlineVariant: NewsPalette.lineSoft,
      shadow: NewsPalette.shadowColor,
      scrim: NewsPalette.overlay,
      inverseSurface: NewsPalette.deep2,
      onInverseSurface: NewsPalette.onDeep,
    );

    final base = ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: scheme,
      scaffoldBackgroundColor: NewsPalette.bg,
      canvasColor: NewsPalette.surface,
      dividerColor: NewsPalette.line,
      fontFamilyFallback: _fontFallback,
      visualDensity: VisualDensity.standard,
    );

    final textTheme = base.textTheme.copyWith(
      headlineSmall: NewsTypography.pageTitle(22),
      headlineMedium: NewsTypography.pageTitle(23),
      titleLarge: NewsTypography.pageTitle(17),
      titleMedium: NewsTypography.sectionTitle(),
      titleSmall: NewsTypography.cardTitle(),
      bodyLarge: NewsTypography.body(),
      bodyMedium: TextStyle(
        color: NewsPalette.ink,
        fontSize: 13,
        height: 1.6,
      ),
      bodySmall: NewsTypography.note(),
      labelLarge: NewsTypography.buttonSmall(),
      labelMedium: TextStyle(color: NewsPalette.ink2, fontSize: 11),
      labelSmall: NewsTypography.meta(size: 10),
    );

    return base.copyWith(
      textTheme: textTheme,
      appBarTheme: AppBarTheme(
        backgroundColor: NewsPalette.surface,
        foregroundColor: NewsPalette.ink,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
        centerTitle: false,
        titleTextStyle: NewsTypography.pageTitle(17),
      ),
      cardTheme: CardThemeData(
        color: NewsPalette.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: NewsRadii.cardAll,
          side: BorderSide(color: NewsPalette.line),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        height: 58,
        elevation: 0,
        backgroundColor: NewsPalette.surfaceGlass,
        surfaceTintColor: Colors.transparent,
        shadowColor: Colors.transparent,
        indicatorColor: Colors.transparent,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        iconTheme: WidgetStateProperty.resolveWith(
          (states) => IconThemeData(
            size: 20,
            color: states.contains(WidgetState.selected)
                ? NewsPalette.accent
                : NewsPalette.faint,
          ),
        ),
        labelTextStyle: WidgetStateProperty.resolveWith(
          (states) => NewsTypography.tabLabel(
            color: states.contains(WidgetState.selected)
                ? NewsPalette.accent
                : NewsPalette.faint,
          ),
        ),
      ),
      dividerTheme: DividerThemeData(
        color: NewsPalette.line,
        thickness: 1,
        space: 1,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: NewsPalette.surface,
        isDense: true,
        contentPadding:
            const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
        hintStyle: TextStyle(color: NewsPalette.faint, fontSize: 13),
        labelStyle: TextStyle(color: NewsPalette.muted, fontSize: 13),
        border: OutlineInputBorder(
          borderRadius: NewsRadii.inputAll,
          borderSide: BorderSide(color: NewsPalette.line),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: NewsRadii.inputAll,
          borderSide: BorderSide(color: NewsPalette.line),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: NewsRadii.inputAll,
          borderSide: BorderSide(color: NewsPalette.accent),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: NewsRadii.inputAll,
          borderSide: BorderSide(color: NewsPalette.danger),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: NewsRadii.inputAll,
          borderSide: BorderSide(color: NewsPalette.danger),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: NewsPalette.accentSolid,
          foregroundColor: NewsPalette.onAccent,
          disabledBackgroundColor: NewsPalette.surfaceActive,
          disabledForegroundColor: NewsPalette.faint,
          minimumSize: const Size(48, 40),
          textStyle: NewsTypography.buttonSmall(color: NewsPalette.onAccent),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(NewsRadii.input),
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: NewsPalette.ink2,
          side: BorderSide(color: NewsPalette.line),
          minimumSize: const Size(48, 38),
          textStyle: NewsTypography.buttonSmall(color: NewsPalette.ink2),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(NewsRadii.input),
          ),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: NewsPalette.accent,
          minimumSize: const Size(40, 36),
          padding: const EdgeInsets.symmetric(horizontal: 8),
          textStyle: NewsTypography.chip(color: NewsPalette.accent),
        ),
      ),
      iconButtonTheme: IconButtonThemeData(
        style: IconButton.styleFrom(minimumSize: const Size(40, 40)),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: NewsPalette.surface,
        side: BorderSide(color: NewsPalette.line),
        labelStyle: NewsTypography.chip(),
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
        shape: RoundedRectangleBorder(borderRadius: NewsRadii.pillAll),
      ),
      switchTheme: SwitchThemeData(
        thumbColor: WidgetStateProperty.resolveWith(
          (states) => states.contains(WidgetState.selected)
              ? NewsPalette.onAccent
              : NewsPalette.surface,
        ),
        trackColor: WidgetStateProperty.resolveWith(
          (states) => states.contains(WidgetState.selected)
              ? NewsPalette.accent
              : NewsPalette.line,
        ),
        trackOutlineColor: WidgetStateProperty.all(Colors.transparent),
      ),
      progressIndicatorTheme: ProgressIndicatorThemeData(
        color: NewsPalette.accent,
        linearTrackColor: NewsPalette.surfaceActive,
        circularTrackColor: NewsPalette.surfaceActive,
      ),
      bottomSheetTheme: BottomSheetThemeData(
        backgroundColor: NewsPalette.surface,
        surfaceTintColor: Colors.transparent,
        modalBackgroundColor: NewsPalette.surface,
        modalBarrierColor: NewsPalette.overlay,
        shape: const RoundedRectangleBorder(borderRadius: NewsRadii.sheetTop),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: NewsPalette.deep2,
        contentTextStyle: TextStyle(color: NewsPalette.onDeep, fontSize: 12),
        behavior: SnackBarBehavior.floating,
      ),
      tooltipTheme: TooltipThemeData(
        decoration: BoxDecoration(
          color: NewsPalette.deep2,
          borderRadius: NewsRadii.xsAll,
        ),
        textStyle: TextStyle(color: NewsPalette.onDeep, fontSize: 11),
      ),
      listTileTheme: ListTileThemeData(
        iconColor: NewsPalette.muted,
        textColor: NewsPalette.ink,
        titleTextStyle: NewsTypography.listTitle(),
        subtitleTextStyle: NewsTypography.note(),
      ),
    );
  }
}

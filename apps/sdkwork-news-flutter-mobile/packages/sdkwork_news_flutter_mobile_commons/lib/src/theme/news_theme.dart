import 'package:flutter/material.dart';

abstract final class NewsPalette {
  static Brightness _brightness = Brightness.light;

  /// Applies the active theme brightness so every widget that reads the
  /// palette paints the light or dark token set.
  static void applyBrightness(Brightness value) {
    _brightness = value;
  }

  static bool get isDark => _brightness == Brightness.dark;

  static Color get ink =>
      isDark ? const Color(0xFFF3F3F5) : const Color(0xFF171B18);
  static Color get muted =>
      isDark ? const Color(0xFF9A9AA3) : const Color(0xFF7A827C);
  static Color get canvas =>
      isDark ? const Color(0xFF151517) : const Color(0xFFF4F5F2);
  static Color get surface =>
      isDark ? const Color(0xFF1C1C1F) : const Color(0xFFFFFFFF);
  static Color get line =>
      isDark ? const Color(0xFF3A3A42) : const Color(0xFFE7EBE6);
  static Color get primary =>
      isDark ? const Color(0xFFFF8A7E) : const Color(0xFFE63B2E);
  static Color get primaryDark =>
      isDark ? const Color(0xFFFFB4AC) : const Color(0xFF7A1F18);
  static Color get primarySoft =>
      isDark ? const Color(0xFF3A211E) : const Color(0xFFFFF0EE);
  static Color get danger =>
      isDark ? const Color(0xFFFF9B9B) : const Color(0xFFC44F48);
  static Color get warning =>
      isDark ? const Color(0xFFF0B34F) : const Color(0xFFA36C21);
  static const blue = Color(0xFF286EA6);
  static const plum = Color(0xFF83536C);
}

abstract final class NewsTheme {
  static ThemeData light() {
    final scheme = ColorScheme.fromSeed(
      seedColor: NewsPalette.primary,
      brightness: Brightness.light,
      surface: NewsPalette.surface,
    );
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme.copyWith(
        primary: NewsPalette.primary,
        onPrimary: Colors.white,
        surface: NewsPalette.surface,
        onSurface: NewsPalette.ink,
        outline: NewsPalette.line,
      ),
      scaffoldBackgroundColor: NewsPalette.canvas,
      fontFamilyFallback: const [
        'PingFang SC',
        'Microsoft YaHei',
        'sans-serif',
      ],
      appBarTheme: const AppBarTheme(
        backgroundColor: NewsPalette.surface,
        foregroundColor: NewsPalette.ink,
        elevation: 0,
        surfaceTintColor: Colors.transparent,
        centerTitle: false,
        titleTextStyle: TextStyle(
          color: NewsPalette.ink,
          fontSize: 20,
          fontWeight: FontWeight.w700,
        ),
      ),
      cardTheme: const CardThemeData(
        color: NewsPalette.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(6)),
          side: BorderSide(color: NewsPalette.line),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        height: 66,
        backgroundColor: NewsPalette.surface,
        indicatorColor: NewsPalette.primarySoft,
        surfaceTintColor: Colors.transparent,
        labelTextStyle: WidgetStateProperty.resolveWith(
          (states) => TextStyle(
            fontSize: 11,
            fontWeight:
                states.contains(WidgetState.selected) ? FontWeight.w700 : null,
            color: states.contains(WidgetState.selected)
                ? NewsPalette.primary
                : NewsPalette.muted,
          ),
        ),
      ),
      dividerTheme: const DividerThemeData(
        color: NewsPalette.line,
        thickness: 1,
        space: 1,
      ),
      inputDecorationTheme: const InputDecorationTheme(
        filled: true,
        fillColor: NewsPalette.surface,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.all(Radius.circular(6)),
          borderSide: BorderSide(color: NewsPalette.line),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.all(Radius.circular(6)),
          borderSide: BorderSide(color: NewsPalette.line),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.all(Radius.circular(6)),
          borderSide: BorderSide(color: NewsPalette.primary, width: 1.4),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(48, 44),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
        ),
      ),
      iconButtonTheme: IconButtonThemeData(
        style: IconButton.styleFrom(minimumSize: const Size(44, 44)),
      ),
    );
  }

  static ThemeData dark() {
    final scheme = ColorScheme.fromSeed(
      seedColor: const Color(0xFFFF8A7E),
      brightness: Brightness.dark,
      surface: const Color(0xFF1C1C1F),
    );
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme.copyWith(
        primary: const Color(0xFFFF8A7E),
        onPrimary: const Color(0xFF4A0F0A),
        surface: const Color(0xFF1C1C1F),
        onSurface: const Color(0xFFECECEF),
        outline: const Color(0xFF3A3A42),
      ),
      scaffoldBackgroundColor: const Color(0xFF151517),
      fontFamilyFallback: const [
        'PingFang SC',
        'Microsoft YaHei',
        'sans-serif',
      ],
      appBarTheme: const AppBarTheme(
        backgroundColor: Color(0xFF1C1C1F),
        foregroundColor: Color(0xFFECECEF),
        elevation: 0,
        surfaceTintColor: Colors.transparent,
      ),
      cardTheme: const CardThemeData(
        color: Color(0xFF1C1C1F),
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(6)),
          side: BorderSide(color: Color(0xFF3A3A42)),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        height: 66,
        backgroundColor: const Color(0xFF1C1C1F),
        indicatorColor: const Color(0xFF3A211E),
        surfaceTintColor: Colors.transparent,
        labelTextStyle: WidgetStateProperty.resolveWith(
          (states) => TextStyle(
            fontSize: 11,
            fontWeight:
                states.contains(WidgetState.selected) ? FontWeight.w700 : null,
            color: states.contains(WidgetState.selected)
                ? const Color(0xFFFF8A7E)
                : const Color(0xFF9A9AA3),
          ),
        ),
      ),
      dividerTheme: const DividerThemeData(
        color: Color(0xFF3A3A42),
        thickness: 1,
        space: 1,
      ),
      inputDecorationTheme: const InputDecorationTheme(
        filled: true,
        fillColor: Color(0xFF1F1F23),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.all(Radius.circular(6)),
          borderSide: BorderSide(color: Color(0xFF3A3A42)),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.all(Radius.circular(6)),
          borderSide: BorderSide(color: Color(0xFF3A3A42)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.all(Radius.circular(6)),
          borderSide: BorderSide(color: Color(0xFFFF8A7E), width: 1.4),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(48, 44),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
        ),
      ),
      iconButtonTheme: IconButtonThemeData(
        style: IconButton.styleFrom(minimumSize: const Size(44, 44)),
      ),
    );
  }
}

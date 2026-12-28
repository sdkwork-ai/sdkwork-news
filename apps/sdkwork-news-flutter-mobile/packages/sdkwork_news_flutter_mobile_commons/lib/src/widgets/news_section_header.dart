import 'package:flutter/material.dart'; // ignore: deprecated_member_use

import '../theme/news_theme.dart';

/// Section heading used by News surfaces that need the H5 §3.7 rhythm without
/// the live-update dot (the feed composes its own heading with the dot).
class NewsSectionHeader extends StatelessWidget {
  const NewsSectionHeader({
    super.key,
    required this.title,
    this.trailing,
  });

  final String title;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        Expanded(child: Text(title, style: NewsTypography.sectionTitle())),
        if (trailing != null) trailing!,
      ],
    );
  }
}

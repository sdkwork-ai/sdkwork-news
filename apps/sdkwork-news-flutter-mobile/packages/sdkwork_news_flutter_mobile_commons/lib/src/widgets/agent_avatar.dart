import 'package:flutter/material.dart'; // ignore: deprecated_member_use

import '../theme/news_theme.dart';

/// Square initial avatar used by assistant rows and message bubbles.
///
/// H5 uses radius 8 for 44px rows and radius 6 for the 30–34px conversation
/// header and bubble avatars, so the radius is a parameter.
class AgentAvatar extends StatelessWidget {
  const AgentAvatar({
    super.key,
    required this.initial,
    required this.color,
    this.size = 44,
    this.radius = NewsRadii.mark,
  });

  final String initial;
  final Color color;
  final double size;
  final double radius;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      image: true,
      label: initial,
      child: Container(
        width: size,
        height: size,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: color,
          borderRadius: BorderRadius.circular(radius),
        ),
        child: Text(
          initial,
          style: TextStyle(
            color: Colors.white,
            fontSize: size * 0.34,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
    );
  }
}

# @sdkwork/news-settings

News-owned composition of the appbase settings center.

## Responsibility

This package owns the parts that are specific to SDKWork News and must stay
identical across every renderer:

- the News settings catalog (baseline appbase catalog + News groups, sections,
  and settings ids);
- News copy for both supported locales;
- the local-first store port that persists values and seeds the first snapshot
  from legacy News account preferences;
- the theme bridge that turns `appearance.theme` / `appearance.accent` into a
  `NewsSettingsTheme`;
- one runtime factory consumed by PC, H5, Flutter, and mini-program adapters.

It does not own markup, SDK clients, HTTP, or React. Platform packages render
the shared catalog through `@sdkwork/settings-pc-react`,
`@sdkwork/settings-mobile-react`, `@sdkwork/settings-mini-program`, or
`sdkwork_settings_flutter`.

## Composition

```ts
import { createNewsSettingsRuntime } from "@sdkwork/news-settings";

const settings = createNewsSettingsRuntime({
  platform: "mobile-react",
  storage: window.localStorage,
  locale: "zh-CN",
  onThemeChange: ({ appearance, accent }) => applyTheme(appearance, accent),
});

<SdkworkMobileSettingsProvider
  catalog={settings.catalog}
  messages={settings.messages}
  runtime={settings.runtime}
>
  <SdkworkSettingsMobile />
</SdkworkMobileSettingsProvider>;
```

## Verification

- `pnpm --filter @sdkwork/news-settings typecheck`
- `pnpm --filter @sdkwork/news-settings test`

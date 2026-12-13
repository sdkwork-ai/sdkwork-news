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
- the adaptive browser locale runtime: locale vocabulary, OS/browser
  detection, explicit-pick persistence, and the `<html lang>`/`dir` sync.

It does not own markup, SDK clients, HTTP, or React. Platform packages render
the shared catalog through `@sdkwork/settings-pc-react`,
`@sdkwork/settings-mobile-react`, `@sdkwork/settings-mini-program`, or
`sdkwork_settings_flutter`.

## Locale selection

Feature packages never read `navigator` themselves (I18N_SPEC section 7). The
browser roots call this package's runtime and inject the resolved locale:

```ts
import {
  createNewsLocaleRuntime,
  resolveNewsInitialLocale,
} from "@sdkwork/news-settings";

// Applies the locale to <html lang>, dir, and data-news-locale.
const initial = resolveNewsInitialLocale({
  search: window.location.search,
  storage: window.localStorage,
});

// Registry used by the shell; follows OS/browser language changes until the
// visitor explicitly picks one.
const localeRuntime = createNewsLocaleRuntime({
  initialLocale: initial.locale,
  search: window.location.search,
  storage: window.localStorage,
});
```

Resolution order: explicit pick → `?locale=`/`?lang=` preview override →
browser `navigator.languages` → OS `Intl` locale hint → OS time-zone region
hint → `zh-CN` default. Chinese variants collapse to `zh-CN`, English variants
to `en-US`; unsupported languages fall through instead of being guessed.

An explicit pick lives in `sdkwork.news.locale.preference.v1`. The
`language.locale` settings value is runtime-derived: the settings store never
persists it, so an auto-detected language cannot freeze after the first
settings save.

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

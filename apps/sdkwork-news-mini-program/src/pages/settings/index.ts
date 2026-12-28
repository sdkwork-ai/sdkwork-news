import {
  createNewsSettingsRuntime,
  type NewsSettingsRuntimeBundle,
} from "@sdkwork/news-settings";
import {
  createSdkworkMiniProgramSettingsBinding,
  type SdkworkMiniProgramSettingsBinding,
  type SdkworkMiniProgramSettingsModel,
  type SdkworkMiniProgramSettingsRow,
} from "@sdkwork/settings-mini-program";

import {
  applyNewsMiniProgramTheme,
  applyNewsThemeInput,
  clearNewsMiniProgramCaches,
  createNewsMiniProgramSettingsStorage,
  releaseNewsMiniProgramTheme,
} from "../../bootstrap/chrome.js";
import { getNewsMiniProgramRuntime } from "../../bootstrap/runtime.js";

interface SettingsRowView extends SdkworkMiniProgramSettingsRow {
  readonly optionIndex: number;
}

interface SettingsSectionView
  extends Omit<NonNullable<SdkworkMiniProgramSettingsModel["activeSection"]>, "rows"> {
  readonly rows: readonly SettingsRowView[];
}

interface SettingsPageData
  extends Omit<SdkworkMiniProgramSettingsModel, "activeSection"> {
  activeSection: SettingsSectionView | null;
  accentClass: string;
  statusBarHeight: number;
  themeClass: string;
}

interface SettingsPageContext {
  data: SettingsPageData;
  setData(data: Partial<SettingsPageData>): void;
}

interface SettingsEvent {
  currentTarget?: { dataset?: Record<string, string | undefined> };
  detail?: { value?: unknown };
}

interface SettingsPageConfig {
  data: SettingsPageData;
  onLoad(this: SettingsPageContext): void;
  onShow(this: SettingsPageContext): void;
  onUnload(this: SettingsPageContext): void;
  onAction(this: SettingsPageContext, event: SettingsEvent): void;
  onBack(this: SettingsPageContext): void;
  onChoice(this: SettingsPageContext, event: SettingsEvent): void;
  onDiscard(this: SettingsPageContext): void;
  onRetry(this: SettingsPageContext): void;
  onSave(this: SettingsPageContext): void;
  onSearch(this: SettingsPageContext, event: SettingsEvent): void;
  onSelectSection(this: SettingsPageContext, event: SettingsEvent): void;
  onToggle(this: SettingsPageContext, event: SettingsEvent): void;
}

type SettingsModelView = Omit<SdkworkMiniProgramSettingsModel, "activeSection"> & {
  activeSection: SettingsSectionView | null;
};

const EMPTY_MODEL: SettingsModelView = {
  activeSection: null,
  activeSectionId: "",
  dirtyCount: 0,
  navigation: [],
  query: "",
  readOnly: false,
  savebarVisible: false,
  status: "idle",
  view: "list",
};

/**
 * Sections and action rows that need a workflow the mini-program does not ship
 * (IAM account pages, subscription, device sessions, speech, offline downloads,
 * legal pages) are hidden instead of showing a dead row. Cache clearing and
 * reset-to-default are real local workflows and stay visible.
 */
const HIDDEN_GROUP_IDS: ReadonlySet<string> = new Set(["account"]);
const HIDDEN_SECTION_IDS: ReadonlySet<string> = new Set([
  "account-security",
  "news-membership",
  "voice",
]);
const SUPPORTED_ACTION_SETTING_IDS: ReadonlySet<string> = new Set([
  "storage.clear-cache",
  "advanced.reset",
]);

let bundle: NewsSettingsRuntimeBundle | undefined;
let binding: SdkworkMiniProgramSettingsBinding | undefined;

function projectVisibleModel(
  model: SdkworkMiniProgramSettingsModel,
): SettingsModelView {
  const navigation = model.navigation
    .filter((group) => !HIDDEN_GROUP_IDS.has(group.id))
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !HIDDEN_SECTION_IDS.has(item.id)),
    }))
    .filter((group) => group.items.length > 0);
  const rawSection = model.activeSection
    && !HIDDEN_SECTION_IDS.has(model.activeSection.id)
    ? model.activeSection
    : null;
  const activeSection = rawSection
    ? {
        ...rawSection,
        rows: rawSection.rows
          .filter(
            (row) =>
              row.kind !== "action"
              || SUPPORTED_ACTION_SETTING_IDS.has(row.settingId),
          )
          .map((row) => ({
            ...row,
            optionIndex: Math.max(
              0,
              row.options.findIndex((option) => option.value === row.value),
            ),
          })),
      }
    : null;
  return {
    activeSection,
    activeSectionId: activeSection?.id ?? "",
    dirtyCount: model.dirtyCount,
    navigation,
    query: model.query,
    readOnly: model.readOnly,
    savebarVisible: model.savebarVisible,
    status: model.status,
    view: activeSection ? model.view : "list",
  };
}

function findRow(
  model: SdkworkMiniProgramSettingsModel,
  settingId: string,
): SdkworkMiniProgramSettingsRow | undefined {
  return model.activeSection?.rows.find((row) => row.settingId === settingId);
}

Page<SettingsPageConfig>({
  data: {
    ...EMPTY_MODEL,
    accentClass: "nw-accent-blue",
    statusBarHeight: 24,
    themeClass: "nw-theme-light",
  },

  onLoad() {
    this.setData({
      statusBarHeight: getNewsMiniProgramRuntime().host.statusBarHeight(),
    });
    applyNewsMiniProgramTheme(this);
    const settings = createNewsSettingsRuntime({
      locale: "zh-CN",
      onThemeChange: (theme) => {
        applyNewsThemeInput(this, theme);
      },
      platform: "mini-program",
      storage: createNewsMiniProgramSettingsStorage(),
    });
    bundle = settings;
    binding = createSdkworkMiniProgramSettingsBinding(settings.runtime, {
      catalog: settings.catalog,
      locale: "zh-CN",
      messages: settings.messages,
    });
    binding.attach((model) => {
      this.setData(projectVisibleModel(model));
    });
  },

  onShow() {
    applyNewsMiniProgramTheme(this);
  },

  onUnload() {
    binding?.detach();
    bundle?.dispose();
    binding = undefined;
    bundle = undefined;
    releaseNewsMiniProgramTheme(this);
  },

  onAction(event) {
    const settingId = event.currentTarget?.dataset?.settingId;
    if (!settingId) {
      return;
    }
    const runtime = getNewsMiniProgramRuntime();
    if (settingId === "storage.clear-cache") {
      clearNewsMiniProgramCaches();
      void runtime.host.showToast("缓存已清空");
      return;
    }
    if (settingId === "advanced.reset" && bundle) {
      void bundle.runtime.reset().then(
        () => runtime.host.showToast("已恢复默认设置"),
        () => runtime.host.showToast("恢复默认设置失败"),
      );
    }
  },

  onBack() {
    if (this.data.view === "detail") {
      binding?.onBack();
      return;
    }
    void getNewsMiniProgramRuntime().host.navigateBack();
  },

  onChoice(event) {
    const settingId = event.currentTarget?.dataset?.settingId;
    if (!settingId || !binding) {
      return;
    }
    const row = findRow(binding.getData(), settingId);
    const index = Number(event.detail?.value);
    const option = row?.options[index];
    if (option) {
      binding.onChoice(settingId, option.value);
    }
  },

  onDiscard() {
    binding?.onDiscard();
  },

  onRetry() {
    void bundle?.runtime.load().catch(() => undefined);
  },

  onSave() {
    binding?.onSave();
  },

  onSearch(event) {
    const value = event.detail?.value;
    if (typeof value === "string") {
      binding?.onSearch(value);
    }
  },

  onSelectSection(event) {
    const sectionId = event.currentTarget?.dataset?.sectionId;
    if (sectionId) {
      binding?.onSelectSection(sectionId);
    }
  },

  onToggle(event) {
    const settingId = event.currentTarget?.dataset?.settingId;
    if (!settingId || !binding) {
      return;
    }
    const row = findRow(binding.getData(), settingId);
    if (row) {
      binding.onToggle(settingId, row.value !== true);
    }
  },
});

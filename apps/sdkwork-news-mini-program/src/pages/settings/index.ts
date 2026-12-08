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
  createNewsMiniProgramSettingsStorage,
  releaseNewsMiniProgramTheme,
} from "../../bootstrap/chrome.js";
import { getNewsMiniProgramRuntime } from "../../bootstrap/runtime.js";

interface SettingsPageData extends SdkworkMiniProgramSettingsModel {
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

const EMPTY_MODEL: SdkworkMiniProgramSettingsModel = {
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
 * Sections that need a workflow the mini-program does not ship (IAM account
 * pages, subscription, device sessions, speech) are hidden instead of showing a
 * row that only toasts. H5 renders real pages for these (`§3.25`); the mini
 * program has no such routes, so the honest projection omits them.
 */
const HIDDEN_GROUP_IDS: ReadonlySet<string> = new Set(["account"]);
const HIDDEN_SECTION_IDS: ReadonlySet<string> = new Set([
  "account-security",
  "news-membership",
  "voice",
]);

let bundle: NewsSettingsRuntimeBundle | undefined;
let binding: SdkworkMiniProgramSettingsBinding | undefined;

function projectVisibleModel(
  model: SdkworkMiniProgramSettingsModel,
): SdkworkMiniProgramSettingsModel {
  const navigation = model.navigation
    .filter((group) => !HIDDEN_GROUP_IDS.has(group.id))
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !HIDDEN_SECTION_IDS.has(item.id)),
    }))
    .filter((group) => group.items.length > 0);
  const activeSection = model.activeSection
    && !HIDDEN_SECTION_IDS.has(model.activeSection.id)
    ? model.activeSection
    : null;
  return {
    ...model,
    activeSection,
    activeSectionId: activeSection?.id ?? "",
    navigation,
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

  onAction(_event) {
    void getNewsMiniProgramRuntime().host.showToast("该设置将在正式版本开放");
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

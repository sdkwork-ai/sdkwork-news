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

interface SettingsPageData extends SdkworkMiniProgramSettingsModel {
  statusBarHeight: number;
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
  onUnload(this: SettingsPageContext): void;
  onAction(this: SettingsPageContext, event: SettingsEvent): void;
  onBack(this: SettingsPageContext): void;
  onChoice(this: SettingsPageContext, event: SettingsEvent): void;
  onDiscard(this: SettingsPageContext): void;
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

let bundle: NewsSettingsRuntimeBundle | undefined;
let binding: SdkworkMiniProgramSettingsBinding | undefined;

function settingsBundle(): NewsSettingsRuntimeBundle {
  if (!bundle) {
    bundle = createNewsSettingsRuntime({
      locale: "zh-CN",
      platform: "mini-program",
      storage: {
        getItem: (key) => {
          const value = wx.getStorageSync(key);
          return typeof value === "string" ? value : null;
        },
        removeItem: (key) => {
          wx.removeStorageSync(key);
        },
        setItem: (key, value) => {
          wx.setStorageSync(key, value);
        },
      },
    });
  }
  return bundle;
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
    statusBarHeight: 24,
  },

  onLoad() {
    const settings = settingsBundle();
    binding = createSdkworkMiniProgramSettingsBinding(settings.runtime, {
      catalog: settings.catalog,
      locale: "zh-CN",
      messages: settings.messages,
    });
    binding.attach((model) => {
      this.setData(model);
    });
    void settings.runtime.load();
  },

  onUnload() {
    binding?.detach();
  },

  onAction(_event) {
    wx.showToast({ icon: "none", title: "该设置将在正式版本开放" });
  },

  onBack() {
    binding?.onBack();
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
    if (settingId) {
      binding?.onToggle(settingId, event.detail?.value === true);
    }
  },
});

'use strict';

const { app } = require('electron');
const fs = require('fs');
const path = require('path');

// 旧版默认快捷键，用于升级时自动迁移到新默认值
const LEGACY_CAPTURE = 'Ctrl+Alt+A';
const LEGACY_HISTORY = 'Ctrl+Alt+H';

const SHORTCUT_KEYS = [
  'capture',
  'pinClipboard',
  'history',
  'historyDir',
  'recordGif',
  'captureSticker',
  'collectClipboard',
  'panel',
];

const NEW_DEFAULT_SHORTCUTS = {
  captureSticker: 'Alt+F3',
  collectClipboard: 'Alt+F1',
  panel: 'Alt+F2',
  recordGif: 'Ctrl+F1',
};

// 0.2.0 使用过的旧默认值，v6 升级到 Alt+F1/F2/F3
const OLD_STICKER_DEFAULT_SHORTCUTS = {
  captureSticker: 'Ctrl+Alt+X',
  collectClipboard: 'Ctrl+Alt+S',
  panel: 'Ctrl+Shift+E',
};

const DEFAULTS = {
  version: 8,
  shortcuts: {
    capture: 'F1',
    pinClipboard: 'F3',
    history: 'F2',
    historyDir: 'Ctrl+Alt+D',
    recordGif: 'Ctrl+F1',
    captureSticker: 'Alt+F3',
    collectClipboard: 'Alt+F1',
    panel: 'Alt+F2',
  },
  autoStart: false,
  explorerMenu: true,
  clipboardToast: true,
  historyLimit: 200,
  historyOnTop: true,
  captureDelay: 0,
  afterCapture: 'save-copy',
  imageFormat: 'png',
  imageQuality: 90,
  fileNameTemplate: 'screenshot_{yyyy}{MM}{dd}_{HH}{mm}{ss}',
  scrollNotches: 3,
  scrollDelayMs: 400,
  beautify: {
    enabled: false,
    background: 'gradient',
    gradient: 'ocean',
    color: '#1f2937',
    padding: 24,
    radius: 12,
    shadow: true,
    watermark: '',
  },
  lastRegion: null,
};

const BEAUTIFY_BACKGROUNDS = new Set(['transparent', 'solid', 'gradient']);
const GRADIENTS = new Set(['ocean', 'sunset', 'forest', 'grape', 'graphite']);

function normalizeBeautify(raw, base) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const fallback = base || DEFAULTS.beautify;
  return {
    enabled: typeof source.enabled === 'boolean' ? source.enabled : fallback.enabled,
    background: BEAUTIFY_BACKGROUNDS.has(source.background)
      ? source.background
      : fallback.background,
    gradient: GRADIENTS.has(source.gradient) ? source.gradient : fallback.gradient,
    color: typeof source.color === 'string' ? source.color : fallback.color,
    padding: Number.isFinite(source.padding)
      ? Math.min(200, Math.max(0, Math.round(source.padding)))
      : fallback.padding,
    radius: Number.isFinite(source.radius)
      ? Math.min(64, Math.max(0, Math.round(source.radius)))
      : fallback.radius,
    shadow: typeof source.shadow === 'boolean' ? source.shadow : fallback.shadow,
    watermark:
      typeof source.watermark === 'string'
        ? source.watermark.slice(0, 80)
        : fallback.watermark,
  };
}

const AFTER_CAPTURE = new Set(['save-copy', 'save', 'copy', 'pin']);
const IMAGE_FORMATS = new Set(['png', 'jpeg', 'webp']);

let cache = null;

function settingsPath() {
  return path.join(app.getPath('userData'), 'settings.json');
}

function defaultSaveDir() {
  let base;
  try {
    base = app.getPath('pictures');
  } catch (err) {
    base = app.getPath('home');
  }
  return path.join(base, 'Cutting');
}

function defaults() {
  return {
    ...DEFAULTS,
    shortcuts: { ...DEFAULTS.shortcuts },
    saveDir: defaultSaveDir(),
  };
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalize(raw) {
  const base = defaults();
  if (!raw || typeof raw !== 'object') return base;

  const out = { ...base };

  const rawShortcuts =
    raw.shortcuts && typeof raw.shortcuts === 'object' ? raw.shortcuts : {};
  out.shortcuts = {};
  for (const key of SHORTCUT_KEYS) {
    out.shortcuts[key] =
      typeof rawShortcuts[key] === 'string' ? rawShortcuts[key] : base.shortcuts[key];
  }

  // 升级迁移：仍为旧默认值的配置切换到新默认快捷键
  if (
    raw.shortcuts &&
    typeof raw.shortcuts === 'object' &&
    !Object.prototype.hasOwnProperty.call(raw.shortcuts, 'pinClipboard') &&
    out.shortcuts.capture === LEGACY_CAPTURE &&
    out.shortcuts.history === LEGACY_HISTORY
  ) {
    out.shortcuts.capture = base.shortcuts.capture;
    out.shortcuts.pinClipboard = base.shortcuts.pinClipboard;
  }

  // v4：历史窗口默认快捷键由 Ctrl+Alt+H 改为 F2（仅迁移旧版本配置，
  // 若 F2 已被其他功能占用则保持原快捷键，避免冲突）
  if ((raw.version || 0) < 4 && out.shortcuts.history === LEGACY_HISTORY) {
    const occupied = [
      out.shortcuts.capture,
      out.shortcuts.pinClipboard,
      out.shortcuts.historyDir,
    ].filter(Boolean);
    if (!occupied.includes('F2')) {
      out.shortcuts.history = base.shortcuts.history;
    }
  }

  // 新增功能（表情包、录屏等）相关快捷键：仅在旧配置缺少这些字段时补默认值，
  // 若默认键已被其它功能占用则留空，避免升级后出现重复冲突
  for (const [key, defaultValue] of Object.entries(NEW_DEFAULT_SHORTCUTS)) {
    if (Object.prototype.hasOwnProperty.call(rawShortcuts, key)) continue;
    const occupied = SHORTCUT_KEYS.filter((name) => name !== key)
      .map((name) => out.shortcuts[name])
      .filter(Boolean);
    out.shortcuts[key] = occupied.includes(defaultValue) ? '' : defaultValue;
  }

  // v6：表情包相关默认快捷键调整为 Alt+F3 / Alt+F1 / Alt+F2。
  // 仅迁移仍使用旧默认值的配置；用户自定义过的快捷键保持不变，新默认键被占用时也不迁移。
  if ((raw.version || 0) < 6) {
    for (const [key, oldDefault] of Object.entries(OLD_STICKER_DEFAULT_SHORTCUTS)) {
      if (out.shortcuts[key] !== oldDefault) continue;
      const newDefault = NEW_DEFAULT_SHORTCUTS[key];
      const occupied = SHORTCUT_KEYS.filter((name) => name !== key)
        .map((name) => out.shortcuts[name])
        .filter(Boolean);
      if (!occupied.includes(newDefault)) {
        out.shortcuts[key] = newDefault;
      }
    }
  }
  if (typeof raw.saveDir === 'string' && raw.saveDir.trim()) {
    out.saveDir = raw.saveDir.trim();
  }
  out.autoStart = !!raw.autoStart;
  out.explorerMenu =
    typeof raw.explorerMenu === 'boolean' ? raw.explorerMenu : DEFAULTS.explorerMenu;
  out.clipboardToast =
    typeof raw.clipboardToast === 'boolean' ? raw.clipboardToast : DEFAULTS.clipboardToast;
  if (Number.isFinite(raw.historyLimit)) {
    out.historyLimit = Math.min(2000, Math.max(10, Math.round(raw.historyLimit)));
  }
  if (typeof raw.historyOnTop === 'boolean') {
    out.historyOnTop = raw.historyOnTop;
  }

  if (Number.isFinite(raw.captureDelay)) {
    out.captureDelay = Math.min(30, Math.max(0, Math.round(raw.captureDelay)));
  }
  if (AFTER_CAPTURE.has(raw.afterCapture)) {
    out.afterCapture = raw.afterCapture;
  }
  if (IMAGE_FORMATS.has(raw.imageFormat)) {
    out.imageFormat = raw.imageFormat;
  }
  if (Number.isFinite(raw.imageQuality)) {
    out.imageQuality = Math.min(100, Math.max(30, Math.round(raw.imageQuality)));
  }
  if (typeof raw.fileNameTemplate === 'string' && raw.fileNameTemplate.trim()) {
    out.fileNameTemplate = raw.fileNameTemplate.trim().slice(0, 120);
  }
  if (Number.isFinite(raw.scrollNotches)) {
    out.scrollNotches = Math.min(10, Math.max(1, Math.round(raw.scrollNotches)));
  }
  if (Number.isFinite(raw.scrollDelayMs)) {
    out.scrollDelayMs = Math.min(3000, Math.max(150, Math.round(raw.scrollDelayMs)));
  }
  out.beautify = normalizeBeautify(raw.beautify, base.beautify);
  if (
    raw.lastRegion &&
    typeof raw.lastRegion === 'object' &&
    Number.isFinite(raw.lastRegion.displayId) &&
    raw.lastRegion.rect &&
    ['x', 'y', 'w', 'h'].every((key) => Number.isFinite(raw.lastRegion.rect[key]))
  ) {
    out.lastRegion = {
      displayId: raw.lastRegion.displayId,
      rect: {
        x: raw.lastRegion.rect.x,
        y: raw.lastRegion.rect.y,
        w: raw.lastRegion.rect.w,
        h: raw.lastRegion.rect.h,
      },
    };
  }

  out.version = DEFAULTS.version;
  return out;
}

function load() {
  if (cache) return cache;
  let raw = null;
  try {
    raw = JSON.parse(fs.readFileSync(settingsPath(), 'utf8'));
  } catch (err) {
    raw = null;
  }
  cache = normalize(raw);

  // 旧配置（缺少新字段/旧版默认快捷键）迁移后写回磁盘
  const needsMigration =
    raw &&
    (raw.version !== DEFAULTS.version ||
      !raw.shortcuts ||
      SHORTCUT_KEYS.some((key) => !Object.prototype.hasOwnProperty.call(raw.shortcuts, key)) ||
      typeof raw.explorerMenu !== 'boolean' ||
      typeof raw.clipboardToast !== 'boolean');
  if (needsMigration) {
    try {
      persist(cache);
    } catch (err) {
      console.error('[settings] 迁移写回失败:', err);
    }
  }

  return cache;
}

function get() {
  return clone(load());
}

function persist(data) {
  const target = settingsPath();
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const tmp = `${target}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, target);
}

function save(patch) {
  const current = load();
  const merged = clone(current);

  if (patch && typeof patch === 'object') {
    if (patch.shortcuts && typeof patch.shortcuts === 'object') {
      merged.shortcuts = { ...current.shortcuts };
      for (const key of SHORTCUT_KEYS) {
        if (typeof patch.shortcuts[key] === 'string') {
          merged.shortcuts[key] = patch.shortcuts[key].trim();
        }
      }
    }
    if (typeof patch.saveDir === 'string' && patch.saveDir.trim()) {
      merged.saveDir = patch.saveDir.trim();
    }
    if (typeof patch.autoStart === 'boolean') {
      merged.autoStart = patch.autoStart;
    }
    if (typeof patch.explorerMenu === 'boolean') {
      merged.explorerMenu = patch.explorerMenu;
    }
    if (typeof patch.clipboardToast === 'boolean') {
      merged.clipboardToast = patch.clipboardToast;
    }
    if (Number.isFinite(patch.historyLimit)) {
      merged.historyLimit = patch.historyLimit;
    }
    if (typeof patch.historyOnTop === 'boolean') {
      merged.historyOnTop = patch.historyOnTop;
    }
    if (Number.isFinite(patch.captureDelay)) {
      merged.captureDelay = patch.captureDelay;
    }
    if (typeof patch.afterCapture === 'string') {
      merged.afterCapture = patch.afterCapture;
    }
    if (typeof patch.imageFormat === 'string') {
      merged.imageFormat = patch.imageFormat;
    }
    if (Number.isFinite(patch.imageQuality)) {
      merged.imageQuality = patch.imageQuality;
    }
    if (typeof patch.fileNameTemplate === 'string') {
      merged.fileNameTemplate = patch.fileNameTemplate;
    }
    if (Number.isFinite(patch.scrollNotches)) {
      merged.scrollNotches = patch.scrollNotches;
    }
    if (Number.isFinite(patch.scrollDelayMs)) {
      merged.scrollDelayMs = patch.scrollDelayMs;
    }
    if (patch.beautify && typeof patch.beautify === 'object') {
      merged.beautify = normalizeBeautify(patch.beautify, merged.beautify);
    }
    if (patch.lastRegion === null) {
      merged.lastRegion = null;
    } else if (patch.lastRegion && typeof patch.lastRegion === 'object') {
      merged.lastRegion = patch.lastRegion;
    }
  }

  cache = normalize(merged);
  persist(cache);
  return get();
}

function exists() {
  return fs.existsSync(settingsPath());
}

module.exports = {
  load,
  get,
  save,
  normalizeBeautify,
  exists,
  normalize,
  defaultSaveDir,
  settingsPath,
  SHORTCUT_KEYS,
};

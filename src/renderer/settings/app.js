'use strict';

const captureInput = document.getElementById('capture-shortcut');
const pinClipboardInput = document.getElementById('pin-clipboard-shortcut');
const historyInput = document.getElementById('history-shortcut');
const historyDirInput = document.getElementById('history-dir-shortcut');
const recordGifInput = document.getElementById('record-gif-shortcut');
const panelInput = document.getElementById('panel-shortcut');
const captureStickerInput = document.getElementById('capture-sticker-shortcut');
const collectClipboardInput = document.getElementById('collect-clipboard-shortcut');
const stickerDirInput = document.getElementById('sticker-dir');
const explorerMenuInput = document.getElementById('explorer-menu');
const clipboardToastInput = document.getElementById('clipboard-toast');
const saveDirInput = document.getElementById('save-dir');
const historyLimitInput = document.getElementById('history-limit');
const autoStartInput = document.getElementById('auto-start');
const historyOnTopInput = document.getElementById('history-on-top');
const captureDelaySelect = document.getElementById('capture-delay');
const afterCaptureSelect = document.getElementById('after-capture');
const imageFormatSelect = document.getElementById('image-format');
const imageQualityInput = document.getElementById('image-quality');
const fileTemplateInput = document.getElementById('file-template');
const scrollNotchesSelect = document.getElementById('scroll-notches');
const scrollDelaySelect = document.getElementById('scroll-delay');
const beautifyEnabledInput = document.getElementById('beautify-enabled');
const beautifyBackgroundSelect = document.getElementById('beautify-background');
const beautifyGradientSelect = document.getElementById('beautify-gradient');
const beautifyColorInput = document.getElementById('beautify-color');
const beautifyPaddingInput = document.getElementById('beautify-padding');
const beautifyRadiusInput = document.getElementById('beautify-radius');
const beautifyShadowInput = document.getElementById('beautify-shadow');
const beautifyWatermarkInput = document.getElementById('beautify-watermark');
const statusEl = document.getElementById('status');

const SHORTCUT_INPUTS = {
  capture: captureInput,
  pinClipboard: pinClipboardInput,
  history: historyInput,
  historyDir: historyDirInput,
  recordGif: recordGifInput,
  panel: panelInput,
  captureSticker: captureStickerInput,
  collectClipboard: collectClipboardInput,
};

const MODIFIER_KEYS = new Set(['Control', 'Shift', 'Alt', 'Meta', 'AltGraph']);

const NAMED_KEYS = {
  ' ': 'Space',
  Spacebar: 'Space',
  Enter: 'Enter',
  Tab: 'Tab',
  Backspace: 'Backspace',
  Delete: 'Delete',
  Insert: 'Insert',
  ArrowUp: 'Up',
  ArrowDown: 'Down',
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
  Home: 'Home',
  End: 'End',
  PageUp: 'PageUp',
  PageDown: 'PageDown',
  PrintScreen: 'PrintScreen',
};

const PUNCTUATION = {
  '-': '-',
  '=': '=',
  ',': ',',
  '.': '.',
  '/': '/',
  ';': ';',
  "'": "'",
  '[': '[',
  ']': ']',
  '\\': '\\',
  '`': '`',
};

function keyName(event) {
  const key = event.key;
  if (!key) return null;
  if (key.length === 1) {
    if (/^[a-zA-Z]$/.test(key)) return key.toUpperCase();
    if (/^[0-9]$/.test(key)) return key;
    return PUNCTUATION[key] || null;
  }
  if (/^F([1-9]|1[0-9]|2[0-4])$/.test(key)) return key;
  return NAMED_KEYS[key] || null;
}

function setStatus(message, isError) {
  statusEl.textContent = message || '';
  statusEl.classList.toggle('error', !!isError);
}

function displayValue(value) {
  return value || '未设置';
}

function setRecorderValue(input, value) {
  input.dataset.value = value || '';
  input.value = displayValue(value || '');
}

function updateShortcutInputs(shortcuts) {
  if (!shortcuts) return;
  for (const [name, input] of Object.entries(SHORTCUT_INPUTS)) {
    if (Object.prototype.hasOwnProperty.call(shortcuts, name)) {
      setRecorderValue(input, shortcuts[name]);
    }
  }
}

function beginRecording(input) {
  if (input.dataset.recording) return;
  input.dataset.value = input.dataset.value || '';
  input.dataset.recording = '1';
  input.classList.add('recording');
  input.value = '请按下快捷键…';
  input.focus();
  // 录制期间由主进程暂时挂起全局快捷键，保证已占用的组合键也能被输入框接收到
  window.api.settings.beginShortcutRecord().catch(() => {});
  setStatus('按下新的组合键（立即生效）；Esc 取消，Backspace 清除');
}

function stopRecording(input, restore) {
  const wasRecording = !!input.dataset.recording;
  delete input.dataset.recording;
  input.classList.remove('recording');
  if (restore) {
    input.value = displayValue(input.dataset.value || '');
    if (wasRecording) {
      window.api.settings.cancelShortcutRecord().catch(() => {});
    }
  }
}

/**
 * 记录到新组合键后立即提交主进程：先注册，成功了才保存；
 * 冲突/被占用时主进程会自动回滚原有快捷键，这里同步恢复输入框显示。
 */
async function commitShortcut(input, accelerator) {
  const name = input.dataset.name;
  const previous = input.dataset.value || '';
  delete input.dataset.recording;
  input.classList.remove('recording');
  input.classList.add('saving');
  input.dataset.value = accelerator;
  input.value = displayValue(accelerator);
  setStatus('正在应用快捷键…');

  let result = null;
  try {
    result = await window.api.settings.setShortcut(name, accelerator);
  } catch (err) {
    result = { ok: false, error: (err && err.message) || '设置失败' };
  }
  input.classList.remove('saving');

  if (!result || !result.ok) {
    window.api.settings.cancelShortcutRecord().catch(() => {});
    input.dataset.value = previous;
    input.value = displayValue(previous);
    setStatus(
      `${(result && result.error) || '快捷键应用失败'}，已恢复为 ${displayValue(previous)}`,
      true
    );
    return;
  }

  updateShortcutInputs(result.shortcuts || { [name]: accelerator });
  setStatus(accelerator ? `快捷键已生效：${accelerator}` : '已清除该快捷键');
}

function setupRecorder(input, name) {
  input.readOnly = true;
  input.dataset.name = name;
  input.dataset.value = '';

  input.addEventListener('click', () => {
    beginRecording(input);
  });

  input.addEventListener('blur', () => {
    if (input.dataset.recording) stopRecording(input, true);
  });

  input.addEventListener('keydown', (event) => {
    if (!input.dataset.recording) return;
    event.preventDefault();
    event.stopPropagation();

    if (event.key === 'Escape') {
      stopRecording(input, true);
      setStatus('已取消录制');
      return;
    }

    if (event.key === 'Backspace' || event.key === 'Delete') {
      commitShortcut(input, '');
      return;
    }

    if (MODIFIER_KEYS.has(event.key)) return;

    const baseKey = keyName(event);
    if (!baseKey) return;

    const modifiers = [];
    if (event.ctrlKey) modifiers.push('Ctrl');
    if (event.altKey) modifiers.push('Alt');
    if (event.shiftKey) modifiers.push('Shift');
    if (event.metaKey) modifiers.push('Super');

    const isFunctionKey = /^F([1-9]|1[0-9]|2[0-4])$/.test(baseKey);
    if (!modifiers.length && !isFunctionKey) {
      setStatus('快捷键至少需要包含 Ctrl / Alt / Shift 中的一个', true);
      return;
    }

    const accelerator = [...modifiers, baseKey].join('+');
    commitShortcut(input, accelerator);
  });
}

async function load() {
  let result = null;
  try {
    result = await window.api.settings.get();
  } catch (err) {
    setStatus('读取设置失败', true);
    return;
  }

  const settings = result.settings;
  updateShortcutInputs(settings.shortcuts || {});
  stickerDirInput.value = result.stickerDir || '';
  stickerDirInput.title = result.stickerDir || '';
  explorerMenuInput.checked = settings.explorerMenu !== false;
  clipboardToastInput.checked = settings.clipboardToast !== false;
  saveDirInput.value = settings.saveDir || '';
  historyLimitInput.value = settings.historyLimit || 200;
  autoStartInput.checked = !!settings.autoStart;
  autoStartInput.disabled = !result.isPackaged;
  historyOnTopInput.checked = !!settings.historyOnTop;
  captureDelaySelect.value = String(settings.captureDelay || 0);
  afterCaptureSelect.value = settings.afterCapture || 'save-copy';
  imageFormatSelect.value = settings.imageFormat || 'png';
  imageQualityInput.value = settings.imageQuality || 90;
  fileTemplateInput.value = settings.fileNameTemplate || 'screenshot_{yyyy}{MM}{dd}_{HH}{mm}{ss}';
  scrollNotchesSelect.value = String(settings.scrollNotches || 3);
  scrollDelaySelect.value = String(settings.scrollDelayMs || 400);
  applyBeautify(settings.beautify || {});
  updateQualityState();
  updateBeautifyState();
}

function applyBeautify(beautify) {
  beautifyEnabledInput.checked = !!beautify.enabled;
  beautifyBackgroundSelect.value = beautify.background || 'gradient';
  beautifyGradientSelect.value = beautify.gradient || 'ocean';
  beautifyColorInput.value = beautify.color || '#1f2937';
  beautifyPaddingInput.value = Number.isFinite(beautify.padding) ? beautify.padding : 24;
  beautifyRadiusInput.value = Number.isFinite(beautify.radius) ? beautify.radius : 12;
  beautifyShadowInput.checked = beautify.shadow !== false;
  beautifyWatermarkInput.value = beautify.watermark || '';
}

function updateBeautifyState() {
  const enabled = beautifyEnabledInput.checked;
  const background = beautifyBackgroundSelect.value;
  beautifyGradientSelect.disabled = !enabled || background !== 'gradient';
  beautifyColorInput.disabled = !enabled || background !== 'solid';
  beautifyPaddingInput.disabled = !enabled;
  beautifyRadiusInput.disabled = !enabled;
  beautifyShadowInput.disabled = !enabled || background === 'transparent';
  beautifyWatermarkInput.disabled = !enabled;
}

function collectBeautify() {
  return {
    enabled: beautifyEnabledInput.checked,
    background: beautifyBackgroundSelect.value,
    gradient: beautifyGradientSelect.value,
    color: beautifyColorInput.value,
    padding: Number(beautifyPaddingInput.value) || 0,
    radius: Number(beautifyRadiusInput.value) || 0,
    shadow: beautifyShadowInput.checked,
    watermark: beautifyWatermarkInput.value || '',
  };
}

function updateQualityState() {
  const format = imageFormatSelect.value;
  imageQualityInput.disabled = format === 'png';
}

async function save() {
  const limit = Number(historyLimitInput.value);
  if (!Number.isFinite(limit) || limit < 10 || limit > 2000) {
    setStatus('历史记录上限需在 10 - 2000 之间', true);
    return;
  }

  const quality = Number(imageQualityInput.value);
  if (!Number.isFinite(quality) || quality < 30 || quality > 100) {
    setStatus('压缩质量需在 30 - 100 之间', true);
    return;
  }

  if (!fileTemplateInput.value.trim()) {
    setStatus('文件名模板不能为空', true);
    return;
  }

  setStatus('保存中…');

  let result = null;
  try {
    // 快捷键在录制时已即时生效并保存，这里只需保存其余设置
    result = await window.api.settings.save({
      saveDir: saveDirInput.value,
      autoStart: autoStartInput.checked,
      explorerMenu: explorerMenuInput.checked,
      clipboardToast: clipboardToastInput.checked,
      historyLimit: Math.round(limit),
      historyOnTop: historyOnTopInput.checked,
      captureDelay: Number(captureDelaySelect.value),
      afterCapture: afterCaptureSelect.value,
      imageFormat: imageFormatSelect.value,
      imageQuality: Math.round(quality),
      fileNameTemplate: fileTemplateInput.value,
      scrollNotches: Number(scrollNotchesSelect.value),
      scrollDelayMs: Number(scrollDelaySelect.value),
      beautify: collectBeautify(),
    });
  } catch (err) {
    setStatus(`保存失败：${err && err.message ? err.message : err}`, true);
    return;
  }

  if (!result || !result.ok) {
    setStatus((result && result.error) || '保存失败', true);
    // 右键菜单等设置可能保存失败，重新读取一次真实状态
    if (result && /右键菜单/.test(result.error || '')) load();
    return;
  }

  const settings = result.settings;
  updateShortcutInputs(settings.shortcuts);
  explorerMenuInput.checked = settings.explorerMenu !== false;
  clipboardToastInput.checked = settings.clipboardToast !== false;
  saveDirInput.value = settings.saveDir;
  if (result.stickerDir) {
    stickerDirInput.value = result.stickerDir;
    stickerDirInput.title = result.stickerDir;
  }
  historyLimitInput.value = settings.historyLimit;
  historyOnTopInput.checked = !!settings.historyOnTop;
  captureDelaySelect.value = String(settings.captureDelay || 0);
  afterCaptureSelect.value = settings.afterCapture || 'save-copy';
  imageFormatSelect.value = settings.imageFormat || 'png';
  imageQualityInput.value = settings.imageQuality || 90;
  fileTemplateInput.value = settings.fileNameTemplate;
  scrollNotchesSelect.value = String(settings.scrollNotches || 3);
  scrollDelaySelect.value = String(settings.scrollDelayMs || 400);
  applyBeautify(settings.beautify || {});
  updateQualityState();
  updateBeautifyState();
  if (result.stickerMigration) {
    setStatus(`已保存，并迁移 ${result.stickerMigration.count} 张表情到新的表情包目录`);
  } else {
    setStatus('已保存');
  }
}

document.getElementById('btn-browse').addEventListener('click', async () => {
  const result = await window.api.settings.chooseDir();
  if (result && result.ok) {
    saveDirInput.value = result.path;
    setStatus('已选择目录，点击"保存设置"生效');
  }
});

document.getElementById('btn-open-dir').addEventListener('click', async () => {
  const result = await window.api.app.openSaveDir();
  if (result && !result.ok) setStatus(result.error || '无法打开目录', true);
});

document.getElementById('btn-open-sticker-dir').addEventListener('click', async () => {
  const result = await window.api.stickers.openDir();
  if (result && !result.ok) setStatus(result.error || '无法打开表情包数据目录', true);
});

document.getElementById('btn-save').addEventListener('click', save);

imageFormatSelect.addEventListener('change', updateQualityState);
beautifyEnabledInput.addEventListener('change', updateBeautifyState);
beautifyBackgroundSelect.addEventListener('change', updateBeautifyState);

// 窗口重新聚焦 / 托盘切换设置后同步；正在录制或提交快捷键时不打断
window.api.settings.onReload(() => {
  if (document.querySelector('.shortcut-input.recording, .shortcut-input.saving')) return;
  load();
});

for (const [name, input] of Object.entries(SHORTCUT_INPUTS)) {
  setupRecorder(input, name);
}
load();

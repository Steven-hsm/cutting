'use strict';

const { nativeImage, dialog, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const stickerStore = require('./stickerStore');
const clipboardHelper = require('./clipboard');
const panelWindow = require('./panelWindow');
const toastWindow = require('./toastWindow');
const settings = require('./settings');

const MAX_FILE_BYTES = 50 * 1024 * 1024;
let toastBusy = false;

function timeStamp(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function thumbnailDataUrl(image, width = 96) {
  try {
    if (!image || image.isEmpty()) return '';
    const resized = image.resize({ width, quality: 'good' });
    return resized.toDataURL();
  } catch (err) {
    return '';
  }
}

function showSuccessToast(title, message, duration = 2000) {
  toastWindow.show({ mode: 'success', title, message: message || '' }, duration);
}

function showInfoToast(title, message, duration = 2200) {
  toastWindow.show({ mode: 'info', title, message: message || '' }, duration);
}

function showErrorToast(title, message, duration = 3200) {
  toastWindow.show({ mode: 'error', title, message: message || '' }, duration);
}

/**
 * 把若干本地图片文件加入表情包（供资源管理器右键菜单、面板“添加”按钮调用）。
 * 自动过滤非图片 / 不存在 / 超过 50MB 的文件，并汇总去重结果给出提示。
 */
async function addFiles(filePaths, options = {}) {
  stickerStore.init();
  const paths = (Array.isArray(filePaths) ? filePaths : [filePaths])
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean);

  const summary = { ok: true, added: 0, duplicates: 0, skipped: 0, errors: [] };
  for (const filePath of paths) {
    let stat = null;
    try {
      stat = await fs.promises.stat(filePath);
    } catch (err) {
      summary.skipped += 1;
      summary.errors.push(`${path.basename(filePath)}：文件不存在`);
      continue;
    }
    if (!stat.isFile()) {
      summary.skipped += 1;
      summary.errors.push(`${path.basename(filePath)}：不是文件`);
      continue;
    }
    if (stat.size > MAX_FILE_BYTES) {
      summary.skipped += 1;
      summary.errors.push(`${path.basename(filePath)}：超过 50MB`);
      continue;
    }
    const ext = stickerStore.extensionOf(filePath);
    if (!ext) {
      summary.skipped += 1;
      summary.errors.push(`${path.basename(filePath)}：不支持的图片格式`);
      continue;
    }
    let buffer = null;
    try {
      buffer = await fs.promises.readFile(filePath);
    } catch (err) {
      summary.skipped += 1;
      summary.errors.push(`${path.basename(filePath)}：读取失败`);
      continue;
    }
    const result = stickerStore.addBuffer({
      buffer,
      ext,
      name: path.basename(filePath),
    });
    if (!result.ok) {
      summary.skipped += 1;
      summary.errors.push(`${path.basename(filePath)}：${result.error || '无法识别'}`);
      continue;
    }
    if (result.duplicate) summary.duplicates += 1;
    else summary.added += 1;
  }

  if (paths.length === 0) {
    summary.ok = false;
    summary.error = '没有可添加的图片文件';
  }

  if (options.showToast !== false) {
    if (summary.added > 0) {
      const extras = [];
      if (summary.duplicates) extras.push(`${summary.duplicates} 张重复已跳过`);
      if (summary.skipped) extras.push(`${summary.skipped} 张无法添加`);
      showSuccessToast(`已收藏 ${summary.added} 张表情`, extras.join(' · '), 2200);
    } else if (summary.duplicates > 0 && summary.skipped === 0) {
      showInfoToast('这些图片已在表情包中', '同图自动去重，没有重复占用空间');
    } else if (summary.errors.length > 0) {
      showErrorToast('没有添加图片', summary.errors[0]);
    }
  }

  // 让面板刷新（即使只有部分文件成功也刷新）
  panelWindow.send('stickers:changed');
  return summary;
}

async function chooseFiles(parentWindow) {
  const result = await dialog.showOpenDialog(parentWindow || undefined, {
    title: '添加图片到表情包',
    properties: ['openFile', 'multiSelections'],
    filters: [
      {
        name: '图片文件',
        extensions: stickerStore.ALLOWED_EXTENSIONS.slice(),
      },
    ],
  });
  if (result.canceled || !result.filePaths.length) {
    return { ok: false, canceled: true };
  }
  return addFiles(result.filePaths);
}

/** 把剪贴板中的图片收藏到默认分组 */
async function collectFromClipboard() {
  stickerStore.init();
  const info = await clipboardHelper.readClipboardImage();
  if (!info) {
    if (toastWindow.isVisible()) {
      showErrorToast('剪贴板里没有图片', '请先在聊天或网页中右键复制一张图片');
    } else {
      showErrorToast('剪贴板里没有图片', '请先复制一张图片，再按快捷键收藏', 2600);
    }
    return { ok: false, error: '剪贴板中没有图片' };
  }
  const name = `剪贴板_${timeStamp()}.png`;
  const result = stickerStore.addBuffer({
    buffer: info.buffer,
    ext: 'png',
    name,
    width: info.width,
    height: info.height,
  });
  if (!result.ok) {
    showErrorToast('收藏失败', result.error || '未知错误');
    return result;
  }
  if (result.duplicate) {
    showInfoToast('这张图已在表情包中', '同图自动去重，没有重复占用空间');
    return { ok: true, duplicate: true, sticker: result.sticker };
  }
  showSuccessToast('已收藏到表情包', `${info.width} × ${info.height} · 已放入默认分组`);
  panelWindow.send('stickers:changed');
  return { ok: true, duplicate: false, sticker: result.sticker };
}

/** 剪贴板监听发现新图片时，在屏幕底部弹出可点击的收藏提示 */
function showClipboardPrompt(info) {
  stickerStore.init();
  const shortcut = (settings.get().shortcuts || {}).collectClipboard || '';
  toastWindow.show(
    {
      mode: 'prompt',
      title: '发现一张图片',
      message: '点击收藏到表情包',
      thumb: thumbnailDataUrl(info.image, 96),
      hint: shortcut ? `或按 ${shortcut}` : '',
    },
    6000
  );
}

/**
 * 复制一张表情到剪贴板。
 * - GIF：复制文件本身（CF_HDROP），粘贴到聊天保留动画
 * - PNG/JPG：直接写入剪贴板；WebP/BMP 由面板渲染层转成 PNG 后通过 pngDataUrl 传入
 */
async function copySticker(id, pngDataUrl) {
  stickerStore.init();
  const info = stickerStore.getStickerFile(id);
  if (!info || !fs.existsSync(info.filePath)) {
    return { ok: false, error: '表情文件不存在或已被移动' };
  }
  const sticker = info.sticker;
  if (sticker.ext === 'gif' || sticker.animated) {
    const ok = await clipboardHelper.writeFileToClipboard(info.filePath);
    return ok
      ? { ok: true, kind: 'file' }
      : { ok: false, error: '复制 GIF 文件失败' };
  }

  try {
    if (typeof pngDataUrl === 'string' && pngDataUrl) {
      const match = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(pngDataUrl);
      if (!match) return { ok: false, error: '图片数据无效' };
      const buffer = Buffer.from(match[1], 'base64');
      const image = nativeImage.createFromBuffer(buffer);
      if (!image || image.isEmpty()) return { ok: false, error: '图片数据无效' };
      await clipboardHelper.writeImageBuffer(buffer, 'image/png');
      return { ok: true, kind: 'image' };
    }

    if (sticker.ext === 'png') {
      const buffer = await fs.promises.readFile(info.filePath);
      await clipboardHelper.writeImageBuffer(buffer, 'image/png');
      return { ok: true, kind: 'image' };
    }
    if (sticker.ext === 'jpg' || sticker.ext === 'jpeg') {
      const image = stickerStore.getStickerNativeImage(id);
      if (!image) return { ok: false, error: '图片读取失败' };
      await clipboardHelper.writeImageBuffer(image.toPNG(), 'image/png');
      return { ok: true, kind: 'image' };
    }
    // BMP / WebP：nativeImage 无法解码，需要面板用 canvas 转成 PNG
    return { ok: false, needsEncode: true, error: '需要转换图片格式' };
  } catch (err) {
    return { ok: false, error: err.message || '复制失败' };
  }
}

async function handleToastClick() {
  const current = toastWindow.getCurrent();
  if (!current) {
    toastWindow.hide();
    return;
  }
  if (current.mode !== 'prompt') {
    toastWindow.hide();
    return;
  }
  if (toastBusy) return;
  toastBusy = true;
  try {
    await collectFromClipboard();
  } finally {
    toastBusy = false;
  }
}

async function openDataDir() {
  const dir = stickerStore.getDir();
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch (err) {
    // ignore
  }
  const error = await shell.openPath(dir);
  return error ? { ok: false, error } : { ok: true };
}

module.exports = {
  addFiles,
  chooseFiles,
  collectFromClipboard,
  showClipboardPrompt,
  copySticker,
  handleToastClick,
  openDataDir,
  showSuccessToast,
  showInfoToast,
  showErrorToast,
};

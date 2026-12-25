'use strict';

const { ipcMain, dialog, shell, app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
const pin = require('./pin');
const recording = require('./recording');
const scrollCapture = require('./scrollCapture');
const ocr = require('./ocr');
const ocrWindow = require('./ocrWindow');
const contextMenu = require('./contextMenu');
const clipboardWatcher = require('./clipboardWatcher');
const stickerStore = require('./stickerStore');
const stickerService = require('./stickerService');
const panelWindow = require('./panelWindow');
const toastWindow = require('./toastWindow');
const startup = require('./startup');

function register(deps) {
  const {
    settings,
    historyStore,
    overlay,
    shortcuts,
    historyWindow,
    settingsWindow,
    notify,
    capture,
    refreshTray,
  } = deps;

  historyStore.onChanged(() => historyWindow.send('history:changed'));
  stickerStore.onChanged(() => panelWindow.send('stickers:changed'));

  // ---------- 截图覆盖窗 ----------
  ipcMain.handle('overlay:get-init', (event) => overlay.getInit(event.sender));

  ipcMain.handle('overlay:ready', (event) => {
    overlay.ready(event.sender);
    return { ok: true };
  });

  ipcMain.handle('overlay:confirm', async (event, payload) => {
    const result = await overlay.confirm(payload, event.sender);
    if (result && result.ok) {
      notify('截图完成', result.actionLabel || (result.filePath ? '已保存' : '已复制'));
    } else if (result) {
      notify('截图保存失败', result.error || '未知错误');
    }
    return result;
  });

  ipcMain.handle('overlay:pin', (event, payload) => overlay.pin(payload, event.sender));
  ipcMain.handle('overlay:start-gif', (event, payload) => {
    const result = overlay.startGif(payload, event.sender);
    if (result && result.ok) {
      notify('开始录制 GIF', '按控制条上的「停止」或 Esc 结束');
    } else if (result) {
      notify('无法开始录制', result.error || '未知错误');
    }
    return result;
  });
  ipcMain.handle('overlay:prepare-gif', (event, payload) => overlay.prepareGif(payload, event.sender));
  ipcMain.handle('overlay:start-scroll', (event, payload) => {
    try {
      const result = overlay.startScroll(payload, event.sender);
      if (result && !result.ok) {
        notify('无法开始滚动截图', result.error || '未知错误');
      }
      return result;
    } catch (err) {
      console.error('[scroll] ipc error:', err);
      return { ok: false, error: err.message || '滚动截图启动失败' };
    }
  });
  ipcMain.handle('overlay:sticker', (event, payload) => {
    const result = overlay.collectSticker(payload, event.sender);
    if (result && result.ok) {
      if (result.duplicate) {
        stickerService.showInfoToast('这张图已在表情包中', '同图自动去重，没有重复占用空间');
      } else {
        stickerService.showSuccessToast(
          '已收藏到表情包',
          `${result.width} × ${result.height} · 已放入默认分组`
        );
      }
    } else if (result) {
      stickerService.showErrorToast('收藏失败', result.error || '未知错误');
    }
    return result;
  });

  ipcMain.on('overlay:cancel', () => overlay.cancel());
  ipcMain.on('overlay:activate', (event) => overlay.activate(event.sender));

  // ---------- GIF 录制 ----------
  ipcMain.handle('recorder:get-init', (event) => recording.getInit(event.sender));
  ipcMain.handle('recorder:cancel', () => {
    recording.close();
    return { ok: true };
  });
  ipcMain.handle('recorder:finish', async (event, payload) => {
    const result = await recording.saveGif(payload);
    if (result && result.ok) {
      notify(
        'GIF 已保存',
        result.copied
          ? `${result.frames} 帧 · 已复制到剪贴板，按 F3 可贴图`
          : `${result.frames} 帧 · ${result.filePath}`
      );
    } else if (result) {
      notify('GIF 保存失败', result.error || '未知错误');
    }
    return result;
  });

  // ---------- 滚动截图 ----------
  ipcMain.handle('scroll:stop', () => scrollCapture.abort());

  // ---------- OCR 文字识别 ----------
  // 截图/贴图界面拿到行坐标后直接在原图上叠加文字层，因此这里不打开结果窗口
  ipcMain.handle('ocr:recognize', async (event, dataUrl) => ocr.recognizeDataUrl(dataUrl));
  ipcMain.handle('ocr:get-init', () => ocrWindow.getInit());
  ipcMain.handle('ocr:close', () => ocrWindow.close());

  ipcMain.handle('history:ocr', async (event, id) => {
    const entry = historyStore.find(id);
    if (!entry) return { ok: false, error: '记录不存在' };
    if (entry.type === 'gif') return { ok: false, error: 'GIF 记录暂不支持识图' };
    if (!entry.filePath || !fs.existsSync(entry.filePath)) {
      return { ok: false, error: '原图已被移动或删除' };
    }
    const result = await ocr.recognizeFile(entry.filePath);
    if (result && result.ok) {
      ocrWindow.show({ text: result.text, language: result.language, source: '历史截图' });
    }
    return result;
  });

  // ---------- 历史记录 ----------
  ipcMain.handle('history:hide', () => {
    historyWindow.hide();
    return { ok: true };
  });
  ipcMain.handle('history:list', () => historyStore.list());
  ipcMain.handle('history:copy', (event, id) => historyStore.copy(id));
  ipcMain.handle('history:pin', (event, id) => {
    const entry = historyStore.find(id);
    if (!entry) return { ok: false, error: '记录不存在' };
    if (!entry.filePath || !fs.existsSync(entry.filePath)) {
      return { ok: false, error: '原图已被移动或删除' };
    }
    if (entry.type === 'gif') {
      return pin.pinGifFile(entry.filePath, entry.width, entry.height, entry.region);
    }
    return pin.pinFromFile(entry.filePath);
  });
  ipcMain.handle('history:remove', (event, id) => historyStore.remove(id));
  ipcMain.handle('history:set-favorite', (event, payload) => {
    const id = payload && payload.id;
    if (typeof id !== 'string') return { ok: false, error: '参数无效' };
    return historyStore.setFavorite(id, !!(payload && payload.favorite));
  });
  ipcMain.handle('history:reveal', (event, id) => historyStore.reveal(id));

  // ---------- 贴图窗口 ----------
  ipcMain.handle('pin:get-init', (event) => pin.getInit(event.sender));
  ipcMain.handle('pin:copy', (event) => pin.copyFromWindow(event.sender));
  ipcMain.handle('pin:ocr', async (event) => {
    const result = await pin.ocrFromWindow(event.sender);
    if (result && result.ok) {
      notify('文字识别完成', '结果已在识别窗口中显示');
    } else if (result) {
      notify('文字识别失败', result.error || '未知错误');
    }
    return result;
  });
  ipcMain.handle('pin:close', (event) => pin.closeWindow(event.sender));
  ipcMain.handle('pin:begin-drag', (event) => pin.beginDrag(event.sender));
  ipcMain.handle('pin:move', (event, payload) => {
    const x = Number(payload && payload.x);
    const y = Number(payload && payload.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return { ok: false };
    return pin.moveWindow(event.sender, x, y);
  });
  ipcMain.handle('pin:zoom', (event, factor) => pin.zoomWindow(event.sender, factor));
  ipcMain.handle('pin:rotate', (event) => pin.rotateWindow(event.sender));
  ipcMain.handle('pin:toggle-thumbnail', (event) => pin.toggleThumbnail(event.sender));
  ipcMain.handle('pin:set-opacity', (event, opacity) => pin.setOpacity(event.sender, opacity));
  ipcMain.handle('pin:set-mouse-through', (event, ignore) =>
    pin.setMouseThrough(event.sender, ignore)
  );
  ipcMain.handle('pin:from-clipboard', () => pin.fromClipboard());
  ipcMain.on('pin:ready', (event) => pin.ready(event.sender));

  // ---------- 设置 ----------
  ipcMain.handle('settings:get', () => ({
    settings: settings.get(),
    isPackaged: app.isPackaged,
    stickerDir: stickerStore.getDir(),
  }));

  ipcMain.handle('settings:save', async (event, patch) => {
    const current = settings.get();
    const incoming = patch && typeof patch === 'object' ? patch : {};
    const incomingSaveDir =
      typeof incoming.saveDir === 'string' && incoming.saveDir.trim()
        ? incoming.saveDir.trim()
        : current.saveDir;
    const saveDirChanged =
      path.resolve(incomingSaveDir).toLowerCase() !== path.resolve(current.saveDir).toLowerCase();
    let dirMigration = null;
    const incomingShortcuts =
      incoming.shortcuts && typeof incoming.shortcuts === 'object' ? incoming.shortcuts : {};

    const candidateShortcuts = { ...current.shortcuts };
    if (incoming.shortcuts && typeof incoming.shortcuts === 'object') {
      for (const key of settings.SHORTCUT_KEYS || Object.keys(candidateShortcuts)) {
        if (typeof incomingShortcuts[key] === 'string') {
          candidateShortcuts[key] = incomingShortcuts[key].trim();
        }
      }
    }
    const values = Object.values(candidateShortcuts).filter(Boolean);
    if (new Set(values).size !== values.length) {
      return { ok: false, error: '不同功能的快捷键不能相同' };
    }

    const explorerMenu =
      typeof incoming.explorerMenu === 'boolean' ? incoming.explorerMenu : current.explorerMenu;
    if (explorerMenu !== current.explorerMenu) {
      const menuResult = await contextMenu.setEnabled(explorerMenu);
      if (!menuResult.ok) {
        return {
          ok: false,
          error: `设置资源管理器右键菜单失败：${menuResult.error || '未知错误'}`,
        };
      }
    }

    const candidate = {
      shortcuts: candidateShortcuts,
      saveDir: incomingSaveDir,
      autoStart: typeof incoming.autoStart === 'boolean' ? incoming.autoStart : current.autoStart,
      explorerMenu,
      clipboardToast:
        typeof incoming.clipboardToast === 'boolean'
          ? incoming.clipboardToast
          : current.clipboardToast,
      historyLimit: Number.isFinite(incoming.historyLimit)
        ? incoming.historyLimit
        : current.historyLimit,
      historyOnTop:
        typeof incoming.historyOnTop === 'boolean' ? incoming.historyOnTop : current.historyOnTop,
      captureDelay: Number.isFinite(incoming.captureDelay)
        ? incoming.captureDelay
        : current.captureDelay,
      afterCapture:
        typeof incoming.afterCapture === 'string' ? incoming.afterCapture : current.afterCapture,
      imageFormat:
        typeof incoming.imageFormat === 'string' ? incoming.imageFormat : current.imageFormat,
      imageQuality: Number.isFinite(incoming.imageQuality)
        ? incoming.imageQuality
        : current.imageQuality,
      fileNameTemplate:
        typeof incoming.fileNameTemplate === 'string'
          ? incoming.fileNameTemplate
          : current.fileNameTemplate,
      scrollNotches: Number.isFinite(incoming.scrollNotches)
        ? incoming.scrollNotches
        : current.scrollNotches,
      scrollDelayMs: Number.isFinite(incoming.scrollDelayMs)
        ? incoming.scrollDelayMs
        : current.scrollDelayMs,
      beautify:
        incoming.beautify && typeof incoming.beautify === 'object'
          ? settings.normalizeBeautify(incoming.beautify, current.beautify)
          : current.beautify,
    };

    // 仅在快捷键变化时重新注册，避免修改保存目录等设置时受快捷键占用影响
    const shortcutsChanged =
      JSON.stringify(candidate.shortcuts) !== JSON.stringify(current.shortcuts);
    if (shortcutsChanged) {
      const registration = shortcuts.applyAll(candidate.shortcuts);
      if (!registration.ok) {
        if (explorerMenu !== current.explorerMenu) {
          contextMenu.setEnabled(current.explorerMenu).catch(() => {});
        }
        return { ok: false, error: registration.error };
      }
    }

    // 截图保存目录变化时，表情包目录跟随为 <截图目录>/stickers，自动迁移全部表情并删除旧数据
    if (saveDirChanged) {
      const newStickerDir = path.join(path.resolve(incomingSaveDir), 'stickers');
      try {
        dirMigration = await stickerStore.migrateTo(newStickerDir);
      } catch (err) {
        dirMigration = { ok: false, error: err.message || String(err) };
      }
      if (!dirMigration || !dirMigration.ok) {
        if (shortcutsChanged) {
          try {
            shortcuts.applyAll(current.shortcuts);
          } catch (rollbackErr) {
            // ignore
          }
        }
        if (explorerMenu !== current.explorerMenu) {
          contextMenu.setEnabled(current.explorerMenu).catch(() => {});
        }
        return {
          ok: false,
          error:
            dirMigration && dirMigration.error
              ? /^迁移表情包数据失败/.test(dirMigration.error)
                ? dirMigration.error
                : `迁移表情包数据失败：${dirMigration.error}`
              : '迁移表情包数据失败：未知错误',
        };
      }
    }

    let saved = null;
    try {
      saved = settings.save(candidate);
    } catch (err) {
      if (dirMigration && !dirMigration.unchanged && dirMigration.from) {
        stickerStore.rollbackDirectory(dirMigration.from);
      }
      if (shortcutsChanged) {
        try {
          shortcuts.applyAll(current.shortcuts);
        } catch (rollbackErr) {
          // ignore
        }
      }
      if (explorerMenu !== current.explorerMenu) {
        contextMenu.setEnabled(current.explorerMenu).catch(() => {});
      }
      return { ok: false, error: `保存设置失败：${err.message || err}` };
    }

    if (dirMigration && !dirMigration.unchanged && dirMigration.from) {
      const cleaned = stickerStore.cleanupOldDir(dirMigration.from);
      if (!cleaned.ok) {
        console.error('[stickers] 清理旧表情包目录失败:', cleaned.error);
      }
      panelWindow.send('stickers:changed');
    }

    // 调低上限后立即清理多余的历史记录
    historyStore.applyLimit();

    startup.setAutoStart(!!saved.autoStart);

    historyWindow.applySettings();
    clipboardWatcher.setEnabled(!!saved.clipboardToast);
    if (refreshTray) refreshTray();
    return {
      ok: true,
      settings: saved,
      stickerDir: stickerStore.getDir(),
      stickerMigration:
        dirMigration && !dirMigration.unchanged
          ? {
              mode: dirMigration.mode,
              count: dirMigration.count,
              copiedFiles: dirMigration.copiedFiles,
            }
          : null,
    };
  });

  ipcMain.handle('shortcuts:set', (event, payload) => {
    const name = payload && payload.name;
    const allowed = settings.SHORTCUT_KEYS || [
      'capture',
      'history',
      'pinClipboard',
      'historyDir',
      'captureSticker',
      'collectClipboard',
      'panel',
    ];
    if (!allowed.includes(name)) {
      shortcuts.resume();
      return { ok: false, error: '未知的快捷键名称' };
    }
    const accelerator = typeof payload.accelerator === 'string' ? payload.accelerator.trim() : '';
    const next = { ...settings.get().shortcuts, [name]: accelerator };
    const values = Object.values(next).filter(Boolean);
    if (new Set(values).size !== values.length) {
      shortcuts.resume();
      return { ok: false, error: '不同功能的快捷键不能相同' };
    }
    const registration = shortcuts.applyAll(next, { required: [name] });
    if (!registration.ok) {
      shortcuts.resume();
      return { ok: false, error: registration.error };
    }
    try {
      settings.save({ shortcuts: next });
    } catch (err) {
      shortcuts.applyAll(settings.get().shortcuts);
      return { ok: false, error: `保存快捷键失败：${err.message || err}` };
    }
    if (refreshTray) refreshTray();
    return { ok: true, shortcuts: next, accelerator };
  });

  ipcMain.handle('shortcuts:begin-record', () => {
    shortcuts.suspend();
    return { ok: true };
  });

  ipcMain.handle('shortcuts:cancel-record', () => {
    shortcuts.resume();
    return { ok: true };
  });

  // ---------- 表情包 ----------
  ipcMain.handle('stickers:list', () => stickerStore.list());

  ipcMain.handle('stickers:add-files', async (event, paths) => {
    if (!Array.isArray(paths)) return { ok: false, error: '参数无效' };
    const clean = paths.filter((item) => typeof item === 'string' && item.trim());
    if (!clean.length) return { ok: false, error: '没有可添加的文件' };
    return stickerService.addFiles(clean);
  });

  ipcMain.handle('stickers:choose-files', async (event) => {
    const release = panelWindow.suspendBlur();
    try {
      const parent = BrowserWindow.fromWebContents(event.sender);
      return await stickerService.chooseFiles(parent);
    } finally {
      release();
    }
  });

  ipcMain.handle('stickers:add-clipboard', () => stickerService.collectFromClipboard());

  ipcMain.handle('stickers:copy', (event, payload) => {
    const id = payload && payload.id;
    if (typeof id !== 'string' || !id) return { ok: false, error: '参数无效' };
    return stickerService.copySticker(id, payload && payload.pngDataUrl);
  });

  ipcMain.handle('stickers:read-data-url', async (event, id) => {
    if (typeof id !== 'string' || !id) return { ok: false, error: '参数无效' };
    const info = stickerStore.getStickerFile(id);
    if (!info) return { ok: false, error: '表情不存在' };
    try {
      const buffer = await fs.promises.readFile(info.filePath);
      return {
        ok: true,
        dataUrl: `data:${info.mime};base64,${buffer.toString('base64')}`,
        mime: info.mime,
      };
    } catch (err) {
      return { ok: false, error: '读取表情文件失败' };
    }
  });

  ipcMain.handle('stickers:remove', (event, id) => {
    if (typeof id !== 'string' || !id) return { ok: false, error: '参数无效' };
    return stickerStore.remove(id);
  });

  ipcMain.handle('stickers:create-group', (event, name) => stickerStore.createGroup(name));

  ipcMain.handle('stickers:rename-group', (event, payload) => {
    if (!payload || typeof payload.id !== 'string') return { ok: false, error: '参数无效' };
    return stickerStore.renameGroup(payload.id, payload.name);
  });

  ipcMain.handle('stickers:delete-group', (event, id) => {
    if (typeof id !== 'string' || !id) return { ok: false, error: '参数无效' };
    return stickerStore.deleteGroup(id);
  });

  ipcMain.handle('stickers:move', (event, payload) => {
    if (!payload || typeof payload.id !== 'string' || typeof payload.groupId !== 'string') {
      return { ok: false, error: '参数无效' };
    }
    return stickerStore.moveSticker(payload.id, payload.groupId);
  });

  ipcMain.handle('stickers:open-dir', () => stickerService.openDataDir());

  ipcMain.handle('stickers:reveal', (event, id) => {
    if (typeof id !== 'string' || !id) return { ok: false, error: '参数无效' };
    const info = stickerStore.getStickerFile(id);
    if (!info) return { ok: false, error: '表情不存在' };
    try {
      if (!fs.existsSync(info.filePath)) return { ok: false, error: '表情文件不存在' };
      shell.showItemInFolder(info.filePath);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message || '打开失败' };
    }
  });

  // ---------- 表情面板 / 底部提示 ----------
  ipcMain.handle('panel:hide', async () => {
    await panelWindow.hide();
    return { ok: true };
  });

  ipcMain.handle('toast:click', () => stickerService.handleToastClick());
  ipcMain.handle('toast:hover', (event, value) => {
    toastWindow.setHovered(!!value);
    return { ok: true };
  });

  ipcMain.handle('settings:choose-dir', async (event) => {
    const parent = BrowserWindow.fromWebContents(event.sender);
    const result = await dialog.showOpenDialog(parent || undefined, {
      title: '选择截图保存目录',
      defaultPath: settings.get().saveDir,
      properties: ['openDirectory', 'createDirectory'],
    });
    if (result.canceled || !result.filePaths.length) {
      return { ok: false };
    }
    return { ok: true, path: result.filePaths[0] };
  });

  // ---------- 应用 ----------
  ipcMain.handle('app:open-save-dir', async () => {
    const dir = settings.get().saveDir;
    try {
      fs.mkdirSync(dir, { recursive: true });
    } catch (err) {
      return { ok: false, error: err.message || '目录不存在且无法创建' };
    }
    const error = await shell.openPath(dir);
    return error ? { ok: false, error } : { ok: true };
  });

  ipcMain.handle('app:open-settings', () => {
    settingsWindow.open();
    return { ok: true };
  });

  ipcMain.handle('app:copy-text', async (event, text) => {
    if (typeof text !== 'string' || text.length > 1000) {
      return { ok: false, error: '文本无效' };
    }
    try {
      await require('electron').clipboard.writeText(text);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message || '复制失败' };
    }
  });

  ipcMain.handle('app:capture', (event, mode) => {
    if (typeof capture === 'function') capture(mode || 'region');
    return { ok: true };
  });

  ipcMain.handle('app:overlay-state', () => overlay.debugState());
  ipcMain.handle('app:edit-image-file', (event, filePath) => overlay.openImageFile(filePath));
  ipcMain.handle('app:edit-clipboard-image', () => overlay.openClipboardImage());

  ipcMain.handle('app:quit', () => {
    app.quit();
    return { ok: true };
  });
}

module.exports = { register };

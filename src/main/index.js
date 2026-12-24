'use strict';

const { app, Menu, globalShortcut, shell } = require('electron');
const fs = require('fs');
const path = require('path');

// 确保开发模式与正式版本使用同一个数据目录（%APPDATA%\Cutting），
// 避免开发模式下回落到公共的 %APPDATA%\Electron 目录。
app.setName('Cutting');
app.setAppUserModelId('com.cutting.screenshot');

// 可选：通过环境变量指定独立的数据目录（便携/测试用）
if (process.env.CUTTING_USER_DATA) {
  app.setPath('userData', process.env.CUTTING_USER_DATA);
}

const STICKER_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp']);

/**
 * 解析命令行中的 --add-sticker 文件列表（可多个）。
 * Electron 的 second-instance argv 会夹带 --allow-file-access-from-files 等开关，
 * 因此这里按图片扩展名挑出文件参数，而不是简单地遇到 "--" 就停止。
 */
function extractStickerFiles(argv, baseDir) {
  const list = Array.isArray(argv) ? argv : [];
  const start = list.indexOf('--add-sticker');
  if (start < 0) return [];
  const files = [];
  for (let i = start + 1; i < list.length; i += 1) {
    const token = list[i];
    if (typeof token !== 'string' || !token.trim()) continue;
    if (token.startsWith('-')) continue;
    if (!STICKER_EXTENSIONS.has(path.extname(token).toLowerCase())) continue;
    const resolved = path.isAbsolute(token)
      ? token
      : path.resolve(baseDir || process.cwd(), token);
    if (!files.includes(resolved)) files.push(resolved);
  }
  return files;
}

const pendingStickerFiles = extractStickerFiles(process.argv, process.cwd());
let scheduleStickerFlush = null;

function queueStickerFiles(files) {
  if (!files || !files.length) return;
  pendingStickerFiles.push(...files);
  if (scheduleStickerFlush) scheduleStickerFlush();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (event, argv, workingDirectory) => {
    if (process.env.CUTTING_DEBUG) {
      console.log('[cutting] second-instance argv:', JSON.stringify(argv));
    }
    const files = extractStickerFiles(argv, workingDirectory);
    if (files.length) {
      queueStickerFiles(files);
      return;
    }
    // 已在托盘常驻时不弹窗，只做轻提示
    try {
      const settings = require('./settings').get();
      require('./tray').notify(
        'Cutting 已在运行',
        `表情面板 ${settings.shortcuts.panel || '未设置'} · 截图 ${settings.shortcuts.capture} · 历史 ${settings.shortcuts.history}`
      );
    } catch (err) {
      // ignore
    }
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);

    const settings = require('./settings');
    const historyStore = require('./historyStore');
    const overlay = require('./overlay');
    const shortcuts = require('./shortcuts');
    const historyWindow = require('./historyWindow');
    const settingsWindow = require('./settingsWindow');
    const pinWindow = require('./pin');
    const tray = require('./tray');
    const ipc = require('./ipc');
    const clipboardHelper = require('./clipboard');
    const stickerStore = require('./stickerStore');
    const stickerService = require('./stickerService');
    const panelWindow = require('./panelWindow');
    const clipboardWatcher = require('./clipboardWatcher');
    const contextMenu = require('./contextMenu');
    const startup = require('./startup');

    historyStore.init();
    stickerStore.init();

    let stickerFlushTimer = 0;
    scheduleStickerFlush = () => {
      if (stickerFlushTimer) clearTimeout(stickerFlushTimer);
      stickerFlushTimer = setTimeout(async () => {
        stickerFlushTimer = 0;
        const files = pendingStickerFiles.splice(0);
        if (!files.length) return;
        try {
          await stickerService.addFiles(files);
        } catch (err) {
          console.error('[cutting] 添加表情包文件失败:', err);
        }
      }, 160);
    };
    if (pendingStickerFiles.length) scheduleStickerFlush();
    if (process.env.CUTTING_DEBUG) {
      console.log('[cutting] pending sticker files:', JSON.stringify(pendingStickerFiles));
    }

    // F3 连按状态：上一次贴出的历史记录 id + 当时的剪贴板指纹。
    // 剪贴板不变时继续往前贴更早的截图；剪贴板变化则重新从对应内容开始。
    let lastPinFingerprint = '';
    let lastPinHistoryId = '';

    historyStore.onChanged(() => {
      // 新增/删除历史后重新开始倒序，避免按旧索引贴错
      lastPinFingerprint = '';
      lastPinHistoryId = '';
    });

    const openSaveDir = async () => {
      const dir = settings.get().saveDir;
      try {
        fs.mkdirSync(dir, { recursive: true });
      } catch (err) {
        // ignore
      }
      try {
        await shell.openPath(dir);
      } catch (err) {
        // ignore
      }
    };

    const startCapture = async (requestedMode = 'region') => {
      if (overlay.isOpen()) return;

      const current = settings.get();
      const mode = requestedMode === 'delayed' ? 'region' : requestedMode;
      const delay = current.captureDelay || 0;
      const applyDelay =
        delay > 0 && mode !== 'window' && mode !== 'sticker' && mode !== 'gif';

      if (applyDelay) {
        tray.notify('延时截图', `${delay} 秒后开始截图`);
        await new Promise((resolve) => setTimeout(resolve, delay * 1000));
      }

      const result = await overlay.open(mode);
      if (result && !result.ok) {
        tray.notify('截图失败', result.error || '未知错误');
      }
    };

    const pinHistoryEntry = (entry) => {
      if (!entry || !entry.fileExists) return { ok: false, error: '原图已被移动或删除' };
      return entry.type === 'gif'
        ? pinWindow.pinGifFile(entry.filePath, entry.width, entry.height, entry.region)
        : pinWindow.pinFromFile(entry.filePath);
    };

    const listHistory = () => historyStore.list().filter((entry) => entry.fileExists);

    /** 从 fromId 之后继续往前贴，贴到最旧一张后回到最新一张循环 */
    const pinNextOlder = (list, fromId) => {
      if (!list.length) return null;
      let index = list.findIndex((entry) => entry.id === fromId);
      if (index < 0) index = -1;
      for (let step = 1; step <= list.length; step += 1) {
        const entry = list[(index + step) % list.length];
        const result = pinHistoryEntry(entry);
        if (result && result.ok) {
          lastPinHistoryId = entry.id;
          return result;
        }
      }
      return null;
    };

    const pinClipboard = async () => {
      const list = listHistory();
      const fingerprint = await clipboardHelper.readFingerprint();
      const signature = `${fingerprint.type}:${fingerprint.hash}`;
      // 剪贴板中的图片若与某条历史截图一致，说明是刚截的图或从历史复制的图
      let ownedEntry =
        fingerprint.type === 'image'
          ? list.find((entry) => entry.imageHash && entry.imageHash === fingerprint.hash)
          : null;

      // 兼容升级前保存的历史记录：按需补算最近几条的图片指纹
      if (fingerprint.type === 'image' && !ownedEntry) {
        const candidates = list.filter((entry) => !entry.imageHash).slice(0, 5);
        for (const candidate of candidates) {
          if (historyStore.ensureImageHash(candidate.id) === fingerprint.hash) {
            ownedEntry = candidate;
            break;
          }
        }
      }

      // 1) 连续按 F3 且剪贴板内容没变：接着往前贴更早的一张
      if (signature === lastPinFingerprint && lastPinHistoryId && list.length) {
        const result = pinNextOlder(list, lastPinHistoryId);
        if (result) return;
      }

      // 2) 刚录完 GIF（8 秒内）时，优先贴这条最新 GIF：
      // 避免剪贴板尚未来得及更新或被其他内容占用时贴出旧内容
      const latest = historyStore.list()[0];
      if (
        latest &&
        latest.type === 'gif' &&
        latest.fileExists &&
        Date.now() - latest.createdAt < 8000
      ) {
        const result = pinWindow.pinGifFile(
          latest.filePath,
          latest.width,
          latest.height,
          latest.region
        );
        if (result && result.ok) {
          lastPinFingerprint = signature;
          lastPinHistoryId = latest.id;
          return;
        }
      }

      // 3) 剪贴板里的截图对应某条历史记录：从这张开始，下一次继续往前
      if (ownedEntry) {
        const result = pinHistoryEntry(ownedEntry);
        if (result && result.ok) {
          lastPinFingerprint = signature;
          lastPinHistoryId = ownedEntry.id;
          return;
        }
      }

      // 4) 普通剪贴板内容（外部图片 / 文字 / 颜色 / 文件）
      let result = await pinWindow.fromClipboard();

      // 5) 剪贴板暂无可用内容时，回退到最近一条历史记录。
      // 这一路径覆盖「刚保存 GIF/截图后立刻按 F3」的场景：即使剪贴板写入/读取
      // 出现延迟或被其他程序占用，也能贴出最新一张。
      if (!result || !result.ok) {
        const recent = list[0];
        if (recent) {
          const pinned = pinHistoryEntry(recent);
          if (pinned && pinned.ok) {
            lastPinFingerprint = signature;
            lastPinHistoryId = recent.id;
            return;
          }
          result = pinned || result;
        }
      }

      if (result && result.ok) {
        // 外部剪贴板内容：重复按 F3 仍贴剪贴板，不进入历史倒序
        lastPinFingerprint = signature;
        lastPinHistoryId = '';
        return;
      }

      if (result && !result.ok) {
        tray.notify('贴图失败', result.error || '剪贴板中没有可贴的内容');
      }
    };

    const openHistoryDir = async () => {
      const dir = historyStore.getDir();
      try {
        fs.mkdirSync(dir, { recursive: true });
      } catch (err) {
        // ignore
      }
      const error = await shell.openPath(dir);
      if (error) {
        tray.notify('无法打开历史目录', error);
      }
    };

    shortcuts.init({
      capture: () => {
        startCapture('region');
      },
      pinClipboard: () => {
        pinClipboard();
      },
      history: () => historyWindow.toggle(),
      historyDir: () => {
        openHistoryDir();
      },
      recordGif: () => {
        startCapture('gif');
      },
      captureSticker: () => {
        startCapture('sticker');
      },
      collectClipboard: () => {
        stickerService.collectFromClipboard();
      },
      panel: () => panelWindow.toggle(),
    });

    const applyAutoStart = (enabled) => {
      startup.setAutoStart(enabled);
    };

    const refreshTray = () => tray.refresh(trayActions);

    const toggleExplorerMenu = async () => {
      const next = !settings.get().explorerMenu;
      const result = await contextMenu.setEnabled(next);
      if (!result.ok) {
        tray.notify('设置资源管理器右键菜单失败', result.error || '未知错误');
        refreshTray();
        return;
      }
      settings.save({ explorerMenu: next });
      refreshTray();
      settingsWindow.sendReload();
    };

    const toggleClipboardToast = () => {
      const next = !settings.get().clipboardToast;
      settings.save({ clipboardToast: next });
      clipboardWatcher.setEnabled(next);
      refreshTray();
      settingsWindow.sendReload();
    };

    const toggleAutoStart = () => {
      const next = !settings.get().autoStart;
      settings.save({ autoStart: next });
      applyAutoStart(next);
      refreshTray();
      settingsWindow.sendReload();
      if (!app.isPackaged) {
        tray.notify('开机自启', '安装正式版后生效，当前为开发模式');
      }
    };

    const trayActions = {
      panel: () => panelWindow.toggle(),
      recordGif: () => {
        startCapture('gif');
      },
      captureSticker: () => {
        startCapture('sticker');
      },
      collectClipboard: () => {
        stickerService.collectFromClipboard();
      },
      addStickerFiles: () => {
        stickerService.chooseFiles(null).catch((err) => {
          tray.notify('添加图片失败', (err && err.message) || '未知错误');
        });
      },
      openStickerDir: () => {
        stickerService.openDataDir().then((result) => {
          if (result && !result.ok) tray.notify('无法打开表情包目录', result.error || '未知错误');
        });
      },
      toggleExplorerMenu,
      toggleClipboardToast,
      toggleAutoStart,
      isExplorerMenu: () => !!settings.get().explorerMenu,
      isClipboardToast: () => !!settings.get().clipboardToast,
      isAutoStart: () => !!settings.get().autoStart,
      capture: (mode) => {
        startCapture(mode || 'region');
      },
      history: () => historyWindow.toggle(),
      pinClipboard,
      settings: () => settingsWindow.open(),
      openSaveDir,
      openHistoryDir,
      devTools: app.isPackaged ? null : () => overlay.openDevTools(),
      quit: () => app.quit(),
      // 菜单右侧展示的快捷键与当前延时
      acceleratorFor: (name) => settings.get().shortcuts[name],
      getDelay: () => settings.get().captureDelay,
    };

    ipc.register({
      settings,
      historyStore,
      overlay,
      shortcuts,
      historyWindow,
      settingsWindow,
      notify: tray.notify,
      capture: startCapture,
      refreshTray,
    });

    tray.create(trayActions);

    // 剪贴板监听：复制图片后在屏幕底部弹出可点击的收藏提示
    clipboardWatcher.setHandler((info) => {
      if (!settings.get().clipboardToast) return;
      if (panelWindow.isVisible()) return;
      stickerService.showClipboardPrompt(info);
    });
    clipboardWatcher.setEnabled(!!settings.get().clipboardToast);

    // 同步资源管理器右键菜单（失败不阻塞启动）
    if (settings.get().explorerMenu) {
      contextMenu
        .setEnabled(true)
        .then((result) => {
          if (!result.ok) console.error('[cutting] 注册右键菜单失败:', result.error);
        })
        .catch((err) => console.error('[cutting] 注册右键菜单失败:', err));
    }

    // 开发期验证托盘菜单排版：设置 CUTTING_DEBUG_MENU=1 启动后自动弹出菜单
    if (process.env.CUTTING_DEBUG_MENU) {
      setTimeout(() => tray.popupForDebug(), 900);
    }

    const registration = shortcuts.applyBestEffort(settings.get().shortcuts);
    if (!registration.ok) {
      console.error('[cutting] 快捷键注册失败:', registration.error);
      tray.notify('快捷键注册失败', `${registration.error}，请在设置中修改`);
    } else {
      console.log('[cutting] 快捷键已注册:', JSON.stringify(shortcuts.getRegistered()));
    }

    applyAutoStart(!!settings.get().autoStart);

    // 启动后静默驻留托盘，不打开任何窗口，快捷键即可直接使用
    if (process.env.CUTTING_DEBUG_PANEL) {
      setTimeout(() => panelWindow.show(), 900);
    }
  });

  // 关闭所有窗口后仍保持托盘常驻
  app.on('window-all-closed', () => {});

  app.on('will-quit', () => {
    try {
      require('./clipboardWatcher').stop();
    } catch (err) {
      // ignore
    }
    try {
      globalShortcut.unregisterAll();
    } catch (err) {
      // ignore
    }
  });
}

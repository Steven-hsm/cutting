'use strict';

const { app, BrowserWindow, screen, session, desktopCapturer, nativeImage, globalShortcut } = require('electron');
const fs = require('fs');
const path = require('path');
const settings = require('./settings');
const historyStore = require('./historyStore');
const naming = require('./naming');
const selectionFrame = require('./selectionFrame');
const clipboardHelper = require('./clipboard');

let win = null;
let frameHandle = null;
let state = null;
let mediaHandlerInstalled = false;
let escRegistered = false;
let controlShown = false;

function preloadPath() {
  return path.join(__dirname, '..', 'preload', 'index.js');
}

/**
 * 允许录制窗口通过 getDisplayMedia 获取屏幕流，并自动选择目标显示器。
 * 必须在首次 getDisplayMedia 之前安装。
 */
function ensureMediaHandler() {
  if (mediaHandlerInstalled) return;
  mediaHandlerInstalled = true;

  session.defaultSession.setDisplayMediaRequestHandler(
    async (request, callback) => {
      try {
        const sources = await desktopCapturer.getSources({
          types: ['screen'],
          thumbnailSize: { width: 1, height: 1 },
        });
        const target =
          (state && state.displayId
            ? sources.find((source) => String(source.display_id) === String(state.displayId))
            : null) || (sources.length === 1 ? sources[0] : null);
        if (target) callback({ video: target });
        else callback({});
      } catch (err) {
        callback({});
      }
    },
    { useSystemPicker: false }
  );
}

/**
 * 录制期间的选区边框（含顶部 REC 标记与顶边线）。
 * 边框全部位于录制区域外侧，不会进入录屏画面。
 */
function createFrameWindows({ rect, displayX, displayY }) {
  if (frameHandle) {
    frameHandle.update({
      left: displayX + rect.x,
      top: displayY + rect.y,
      width: rect.w,
      height: rect.h,
    });
    frameHandle.show();
    return;
  }
  frameHandle = selectionFrame.create({
    left: displayX + rect.x,
    top: displayY + rect.y,
    width: rect.w,
    height: rect.h,
    label: 'REC',
    tone: 'red',
    hidden: false,
  });
}

/** 提前创建隐藏的 REC 边框窗口，避免选区确定后再临时加载 4 个窗口造成停顿 */
function prewarmFrames() {
  if (frameHandle) return { ok: true };
  frameHandle = selectionFrame.create({
    left: 0,
    top: 0,
    width: 2,
    height: 2,
    label: 'REC',
    tone: 'red',
    hidden: true,
  });
  return { ok: true };
}

function releaseFrames() {
  destroyFrameWindows();
}

function destroyFrameWindows() {
  if (frameHandle) {
    frameHandle.destroy();
    frameHandle = null;
  }
}

/**
 * 控制条位置：避开选区外侧 40px 的边框窗口，优先放在选区下方，
 * 其次上方/左右侧，最后兜底放在选区内部右下角。
 */
function barPosition(rect, displayBounds, displayX, displayY, barWidth, barHeight) {
  const gap = 8;
  const edge = 8;
  const left = displayX + rect.x;
  const top = displayY + rect.y;
  const w = rect.w;
  const h = rect.h;
  const right = left + w;
  const bottom = top + h;

  const minX = displayBounds.x + edge;
  const maxX = displayBounds.x + displayBounds.width - barWidth - edge;
  const minY = displayBounds.y + edge;
  const maxY = displayBounds.y + displayBounds.height - barHeight - edge;
  const centerX = Math.min(Math.max(left + (w - barWidth) / 2, minX), maxX);
  const centerY = Math.min(Math.max(top + (h - barHeight) / 2, minY), maxY);

  const candidate = (x, y) => ({ x, y, overlap: false });

  // 紧贴选区正下方居中；下方空间不足时依次尝试上方、右侧、左侧
  if (bottom + gap + barHeight <= maxY + barHeight) {
    return candidate(centerX, Math.min(bottom + gap, maxY));
  }
  if (top - barHeight - gap >= minY) {
    return candidate(centerX, top - barHeight - gap);
  }
  if (right + gap + barWidth <= maxX + barWidth) {
    return candidate(right + gap, centerY);
  }
  if (left - gap - barWidth >= minX) {
    return candidate(left - gap - barWidth, centerY);
  }

  // 全屏等极端情况：控制条会覆盖选区，交给全局 Esc 停止录制
  return { x: centerX, y: maxY, overlap: true };
}

function registerEsc() {
  if (escRegistered) return true;
  try {
    escRegistered = globalShortcut.register('Escape', () => {
      if (win && !win.isDestroyed()) win.webContents.send('recorder:stop');
    });
  } catch (err) {
    escRegistered = false;
  }
  return escRegistered;
}

function unregisterEsc() {
  if (!escRegistered) return;
  escRegistered = false;
  try {
    globalShortcut.unregister('Escape');
  } catch (err) {
    // ignore
  }
}

/** 确保控制条位于边框窗口之上 */
function raiseControlBar() {
  if (!win || win.isDestroyed()) return;
  try {
    win.setAlwaysOnTop(true, 'screen-saver');
    win.moveTop();
  } catch (err) {
    // ignore
  }
  // 边框窗口可能稍后才显示，延迟再抬一次
  setTimeout(() => {
    if (!win || win.isDestroyed()) return;
    try {
      win.moveTop();
    } catch (err) {
      // ignore
    }
  }, 350);
}

function openWindow({ rect, displayBounds, displayX, displayY, width, height, forceShow, focusBar, hidden }) {
  const barWidth = 214;
  const barHeight = 46;
  const placement = barPosition(rect, displayBounds, displayX, displayY, barWidth, barHeight);
  const pos = { x: placement.x, y: placement.y };

  win = new BrowserWindow({
    x: pos.x,
    y: pos.y,
    width: barWidth,
    height: barHeight,
    frame: false,
    resizable: false,
    movable: true,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: true,
    show: false,
    backgroundColor: '#1f2127',
    webPreferences: {
      preload: preloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // 控制条隐藏时仍要按正常帧率录制
      backgroundThrottling: false,
    },
  });

  // 控制条位于录制区域之外，本身不会进入录屏画面；
  // 不启用内容保护，避免部分显卡/远程环境下窗口被 DWM 隐藏
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setMenuBarVisibility(false);
  win.__cuttingReady = false;
  win.__cuttingShowOnReady = false;
  win.__cuttingFocusBar = false;

  win.once('ready-to-show', () => {
    if (!win || win.isDestroyed()) return;
    win.__cuttingReady = true;
    if (win.__cuttingShowOnReady) {
      win.__cuttingShowOnReady = false;
      if (win.__cuttingFocusBar) {
        win.show();
        win.focus();
      } else {
        win.showInactive();
      }
      controlShown = true;
      raiseControlBar();
    } else {
      controlShown = false;
    }
  });

  win.on('closed', () => {
    win = null;
    state = null;
    controlShown = false;
    unregisterEsc();
  });

  win.loadFile(path.join(__dirname, '..', 'renderer', 'recorder', 'index.html'));
  return { ok: true, barPosition: placement };
}

/**
 * 开始 GIF 录制。region 为相对显示器左上角的 DIP 矩形。
 */
function start({ rect, displayBounds, displayId, displayX, displayY }) {
  if (!rect || !(rect.w > 0) || !(rect.h > 0)) {
    return { ok: false, error: '选区无效' };
  }

  ensureMediaHandler();

  if (win && state) {
    if (state.recording) return { ok: false, error: '正在录制中' };
    // 已经预热过捕获流：只更新选区，等 overlay 关闭后再真正开始采帧
    state.region = { ...rect };
    state.displayBounds = { ...displayBounds };
    state.displayId = displayId;
    state.displayX = displayX;
    state.displayY = displayY;
    state.starting = true;
    return { ok: true, prepared: true };
  }

  state = buildState({ rect, displayBounds, displayId, displayX, displayY });
  state.starting = true;
  openWindow({
    rect,
    displayBounds,
    displayX,
    displayY,
    width: rect.w,
    height: rect.h,
    hidden: true,
  });
  return { ok: true };
}

function buildState({ rect, displayBounds, displayId, displayX, displayY }) {
  return {
    region: { ...rect },
    displayBounds: { ...displayBounds },
    displayId,
    displayX,
    displayY,
    fps: 15,
    maxSeconds: 60,
    prepared: true,
    starting: false,
    recording: false,
  };
}

/**
 * 选区确定后先预热录屏窗口与屏幕捕获流（在倒计时期间完成 getDisplayMedia），
 * 倒计时结束时只需发送 begin 即可立刻开始采帧。
 */
function prepare({ rect, displayBounds, displayId, displayX, displayY }) {
  if (!rect || !(rect.w > 0) || !(rect.h > 0)) return { ok: false, error: '选区无效' };
  if (win && state) {
    if (state.recording || state.starting) return { ok: true, already: true };
    if (String(state.displayId) !== String(displayId)) {
      // 预热的捕获源在另一块屏幕：关闭旧窗口，按实际选区所在屏幕重新预热
      closeRecorderWindow(true);
    } else {
      state.region = { ...rect };
      state.displayBounds = { ...displayBounds };
      state.displayId = displayId;
      state.displayX = displayX;
      state.displayY = displayY;
      return { ok: true, prepared: true };
    }
  }
  ensureMediaHandler();
  state = buildState({ rect, displayBounds, displayId, displayX, displayY });
  openWindow({
    rect,
    displayBounds,
    displayX,
    displayY,
    width: rect.w,
    height: rect.h,
    hidden: true,
  });
  return { ok: true, prepared: true };
}

/**
 * overlay 关闭后真正开始录制：显示选区边框与控制条，通知录屏窗口开始采帧。
 */
function begin() {
  if (!win || !state || win.isDestroyed()) return { ok: false, error: '录制窗口已关闭' };
  if (state.recording) return { ok: true };
  state.recording = true;
  state.starting = false;

  // 选区边框位于录制区域外侧，不会进入录制画面
  createFrameWindows({ rect: state.region, displayX: state.displayX, displayY: state.displayY });

  // 全局 Esc 停止：控制条被隐藏/未聚焦时也能结束录制
  const escOk = registerEsc();
  const placement = barPosition(
    state.region,
    state.displayBounds,
    state.displayX,
    state.displayY,
    214,
    46
  );
  try {
    win.setBounds({
      x: Math.round(placement.x),
      y: Math.round(placement.y),
      width: 214,
      height: 46,
    });
    if (!placement.overlap || !escOk) {
      if (win.__cuttingReady || !win.webContents.isLoading()) {
        win.__cuttingReady = true;
        if (!escOk) {
          win.show();
          win.focus();
        } else {
          win.showInactive();
        }
        controlShown = true;
        raiseControlBar();
      } else {
        win.__cuttingShowOnReady = true;
        win.__cuttingFocusBar = !escOk;
      }
    }
  } catch (err) {
    // ignore
  }

  win.webContents.send('recorder:begin', {
    region: state.region,
    displayBounds: state.displayBounds,
  });

  if (placement && placement.overlap) {
    if (escOk) {
      require('./tray').notify('GIF 录制中', '按 Esc 停止并保存');
    } else {
      require('./tray').notify('GIF 录制中', '控制条无法避开选区，请点击控制条停止');
    }
  }
  return { ok: true };
}

function getInit(sender) {
  if (!win || win.webContents.id !== sender.id || !state) return null;
  return {
    region: state.region,
    displayBounds: state.displayBounds,
    fps: state.fps,
    maxSeconds: state.maxSeconds,
    startNow: !!state.recording,
  };
}

function current() {
  return {
    active: !!win,
    prepared: !!(win && state && state.prepared && !state.recording),
    recording: !!(win && state && state.recording),
  };
}

function isPrepared() {
  return !!(win && state && state.prepared && !state.starting && !state.recording);
}

function isBusy() {
  return !!(win && state && (state.recording || state.starting));
}

function closeRecorderWindow(preserveFrames) {
  unregisterEsc();
  if (!preserveFrames) destroyFrameWindows();
  if (!win) {
    state = null;
    return;
  }
  const target = win;
  win = null;
  state = null;
  controlShown = false;
  try {
    target.destroy();
  } catch (err) {
    // ignore
  }
}

function close() {
  closeRecorderWindow(false);
}

async function saveGif(payload) {
  if (!state) return { ok: false, error: '录制会话已结束' };

  let buffer = null;
  try {
    buffer = Buffer.from(payload.gif);
  } catch (err) {
    buffer = null;
  }
  if (!buffer || buffer.length < 32) {
    return { ok: false, error: 'GIF 数据无效' };
  }
  // 上限 300MB，避免异常数据写盘
  if (buffer.length > 300 * 1024 * 1024) {
    return { ok: false, error: 'GIF 过大' };
  }

  const currentSettings = settings.get();
  const targetDirs = [];
  if (currentSettings.saveDir) targetDirs.push(currentSettings.saveDir);
  targetDirs.push(path.join(app.getPath('userData'), 'pictures'));

  let filePath = '';
  let lastError = null;
  for (const targetDir of targetDirs) {
    try {
      const base = naming.buildBaseName(currentSettings.fileNameTemplate, 'gif');
      filePath = naming.writeUnique(targetDir, base, 'gif', buffer);
      break;
    } catch (err) {
      lastError = err;
      filePath = '';
    }
  }

  if (!filePath) {
    return {
      ok: false,
      error: `无法写入保存目录：${lastError && lastError.message ? lastError.message : '未知错误'}`,
    };
  }

  let thumbImage = null;
  try {
    if (payload.thumb) thumbImage = nativeImage.createFromDataURL(payload.thumb);
  } catch (err) {
    thumbImage = null;
  }

  if (thumbImage && !thumbImage.isEmpty()) {
    try {
      historyStore.add({
        image: thumbImage,
        filePath,
        width: payload.width,
        height: payload.height,
        scaleFactor: state.displayBounds ? 1 : 1,
        type: 'gif',
        note: 'GIF',
        // 记录录制区域（屏幕 DIP 坐标），F3 贴图时贴回原位置
        region: state
          ? {
              x: state.displayX + state.region.x,
              y: state.displayY + state.region.y,
              w: state.region.w,
              h: state.region.h,
            }
          : null,
      });
    } catch (err) {
      console.error('[recording] 写入历史失败:', err);
    }
  }

  // 把 GIF 文件写入剪贴板，按 F3 可直接贴出最新录制的动画
  let copied = false;
  try {
    copied = await clipboardHelper.writeFileToClipboard(filePath);
  } catch (err) {
    copied = false;
  }

  close();
  return { ok: true, filePath, frames: payload.frames || 0, copied };
}

module.exports = {
  start,
  prepare,
  begin,
  prewarmFrames,
  releaseFrames,
  isPrepared,
  isBusy,
  getInit,
  current,
  close,
  saveGif,
};

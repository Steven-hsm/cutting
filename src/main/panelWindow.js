'use strict';

const { BrowserWindow, screen } = require('electron');
const path = require('path');
const foreground = require('./foreground');

const WIDTH = 620;
const HEIGHT = 560;

let win = null;
let showSeq = 0;
let readyPromise = null;
let ignoreBlurUntil = 0;
let suppressBlur = 0;
let previousForeground = 0;
let hiding = false;

function preloadPath() {
  return path.join(__dirname, '..', 'preload', 'index.js');
}

function panelHtml() {
  return path.join(__dirname, '..', 'renderer', 'stickers', 'index.html');
}

function positionOnCursorDisplay() {
  if (!win) return;
  const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  const area = display.workArea || display.bounds;
  const width = Math.min(WIDTH, area.width - 16);
  const height = Math.min(HEIGHT, area.height - 16);
  const x = Math.round(area.x + (area.width - width) / 2);
  const y = Math.round(area.y + (area.height - height) / 2);
  win.setBounds({ x, y, width, height });
}

function create() {
  win = new BrowserWindow({
    width: WIDTH,
    height: HEIGHT,
    frame: false,
    show: false,
    resizable: false,
    movable: true,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: true,
    backgroundColor: '#1a1b20',
    title: '表情包',
    webPreferences: {
      preload: preloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  win.setMenuBarVisibility(false);
  win.setAlwaysOnTop(true, 'floating');

  readyPromise = new Promise((resolve) => {
    win.webContents.once('did-finish-load', () => resolve());
  });
  win.loadFile(panelHtml());

  win.on('blur', () => {
    if (!win || win.isDestroyed()) return;
    if (hiding) return;
    if (suppressBlur > 0) return;
    if (Date.now() < ignoreBlurUntil) return;
    if (win.webContents.isDevToolsOpened()) return;
    // 用户主动点到其它窗口：不抢回焦点
    hide({ restoreFocus: false });
  });

  win.on('closed', () => {
    win = null;
    readyPromise = null;
  });
}

function send(channel, payload) {
  if (win && !win.isDestroyed()) {
    win.webContents.send(channel, payload);
  }
}

async function show() {
  if (!win) create();
  const target = win;
  const seq = ++showSeq;
  // 在面板抢走焦点之前记住前台窗口，点击表情后恢复它，方便直接 Ctrl+V 粘贴
  try {
    previousForeground = await foreground.getForegroundWindow();
  } catch (err) {
    previousForeground = 0;
  }
  try {
    await readyPromise;
  } catch (err) {
    return;
  }
  if (!win || win !== target || win.isDestroyed() || seq !== showSeq) return;
  positionOnCursorDisplay();
  ignoreBlurUntil = Date.now() + 250;
  win.setAlwaysOnTop(true, 'floating');
  win.show();
  win.moveTop();
  win.focus();
  send('panel:shown');
}

async function hide(options) {
  const opts = options || {};
  const shouldRestore = opts.restoreFocus !== false;
  showSeq += 1;
  if (!win || win.isDestroyed() || !win.isVisible()) {
    previousForeground = 0;
    return;
  }
  hiding = true;
  try {
    const target = previousForeground;
    previousForeground = 0;
    if (shouldRestore && target) {
      // 先在面板仍可见时把焦点交回原窗口，再隐藏面板，避免焦点落到桌面/任务栏
      await foreground.restoreForeground(target);
    }
    if (win && !win.isDestroyed()) {
      win.hide();
    }
  } finally {
    hiding = false;
  }
}

function toggle() {
  if (win && !win.isDestroyed() && win.isVisible()) hide();
  else show();
}

function isVisible() {
  return !!(win && !win.isDestroyed() && win.isVisible());
}

/** 在打开系统文件选择框等会抢走焦点的操作期间，暂时不要因失焦而隐藏面板 */
function suspendBlur() {
  suppressBlur += 1;
  return () => {
    suppressBlur = Math.max(0, suppressBlur - 1);
  };
}

function openDevTools() {
  if (win && !win.isDestroyed()) {
    win.webContents.openDevTools({ mode: 'detach' });
    return true;
  }
  return false;
}

module.exports = {
  show,
  hide,
  toggle,
  isVisible,
  send,
  suspendBlur,
  openDevTools,
};

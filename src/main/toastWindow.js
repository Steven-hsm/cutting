'use strict';

const { BrowserWindow, screen } = require('electron');
const path = require('path');

const WIDTH = 380;
const HEIGHT = 88;
const BOTTOM_MARGIN = 24;

let win = null;
let readyPromise = null;
let showSeq = 0;
let hideTimer = 0;
let hovered = false;
let current = null;

function preloadPath() {
  return path.join(__dirname, '..', 'preload', 'index.js');
}

function toastHtml() {
  return path.join(__dirname, '..', 'renderer', 'toast', 'index.html');
}

function create() {
  win = new BrowserWindow({
    width: WIDTH,
    height: HEIGHT,
    frame: false,
    transparent: true,
    show: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    focusable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    title: '表情包提示',
    webPreferences: {
      preload: preloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  win.setAlwaysOnTop(true, 'floating');
  win.setMenuBarVisibility(false);
  win.setIgnoreMouseEvents(false);
  readyPromise = new Promise((resolve) => {
    win.webContents.once('did-finish-load', () => resolve());
  });
  win.loadFile(toastHtml());
  win.on('closed', () => {
    win = null;
    readyPromise = null;
  });
}

function position() {
  if (!win) return;
  const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  const area = display.workArea || display.bounds;
  const x = Math.round(area.x + (area.width - WIDTH) / 2);
  const y = Math.round(area.y + area.height - HEIGHT - BOTTOM_MARGIN);
  win.setBounds({ x, y, width: WIDTH, height: HEIGHT });
}

function clearHideTimer() {
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = 0;
  }
}

function scheduleHide(duration) {
  clearHideTimer();
  const delay = Number.isFinite(duration) && duration > 0 ? duration : 3000;
  hideTimer = setTimeout(() => {
    hideTimer = 0;
    if (hovered) {
      // 鼠标停在提示上时先不消失，移开以后再隐藏
      hideTimer = setTimeout(() => {
        hideTimer = 0;
        if (!hovered) hide();
      }, 1500);
      return;
    }
    hide();
  }, delay);
}

async function show(payload, duration) {
  if (!win) create();
  const target = win;
  const seq = ++showSeq;
  current = payload || {};
  hovered = false;
  try {
    await readyPromise;
  } catch (err) {
    return;
  }
  if (!win || win !== target || win.isDestroyed() || seq !== showSeq) return;
  position();
  win.setAlwaysOnTop(true, 'floating');
  win.webContents.send('toast:update', current);
  if (!win.isVisible()) win.showInactive();
  clearHideTimer();
  scheduleHide(duration);
}

function hide() {
  showSeq += 1;
  clearHideTimer();
  hovered = false;
  current = null;
  if (win && !win.isDestroyed() && win.isVisible()) {
    win.hide();
  }
}

function setHovered(value) {
  // 只有“发现图片”的收藏提示需要悬停暂停；结果提示不因鼠标停留而常驻
  if (!current || current.mode !== 'prompt') {
    hovered = false;
    return;
  }
  hovered = !!value;
  if (hovered) {
    clearHideTimer();
  } else if (win && win.isVisible()) {
    scheduleHide(1800);
  }
}

function getCurrent() {
  return current;
}

function isVisible() {
  return !!(win && !win.isDestroyed() && win.isVisible());
}

module.exports = { show, hide, setHovered, getCurrent, isVisible };

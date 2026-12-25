'use strict';

const { BrowserWindow } = require('electron');
const path = require('path');

/**
 * 在选区「外侧」绘制一圈边框，用于 GIF 录制与滚动截图期间标示范围。
 * 边框窗口全部不覆盖录制区域，因此不会出现在截图或录屏画面里。
 * 支持 hidden 预创建：先隐藏加载好窗口，真正开始时 update() + show() 立刻出现。
 */
function create({ left, top, width, height, label = 'REC', tone = 'red', hidden = false }) {
  const edgeSize = 40;
  const wins = [];
  const handle = {
    shown: !hidden,
    destroyed: false,
  };

  function buildSpecs(l, t, w, h) {
    const x = Math.round(l);
    const y = Math.round(t);
    const widthPx = Math.max(20, Math.round(w));
    const heightPx = Math.max(20, Math.round(h));
    return [
      { x, y: y - edgeSize, width: Math.max(edgeSize, widthPx), height: edgeSize, variant: 'top', len: widthPx },
      { x, y: y + heightPx, width: Math.max(edgeSize, widthPx), height: edgeSize, variant: 'bottom', len: widthPx },
      { x: x - edgeSize, y, width: edgeSize, height: Math.max(edgeSize, heightPx), variant: 'left', len: heightPx },
      { x: x + widthPx, y, width: edgeSize, height: Math.max(edgeSize, heightPx), variant: 'right', len: heightPx },
    ];
  }

  function createWindow(spec) {
    const win = new BrowserWindow({
      x: spec.x,
      y: spec.y,
      width: spec.width,
      height: spec.height,
      frame: false,
      transparent: true,
      resizable: false,
      movable: false,
      focusable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      hasShadow: false,
      show: false,
      backgroundColor: '#00000000',
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    win.setIgnoreMouseEvents(true);
    win.setAlwaysOnTop(true, 'screen-saver');
    win.__frameLen = spec.len;
    win.loadFile(path.join(__dirname, '..', 'renderer', 'frame', 'index.html'), {
      hash: spec.variant,
      query: { label, tone, len: String(spec.len) },
    });
    win.once('ready-to-show', () => {
      if (win.isDestroyed()) return;
      if (handle.shown) win.showInactive();
    });
    win.webContents.once('did-finish-load', () => {
      if (!win.isDestroyed()) {
        win.webContents
          .executeJavaScript(`window.setFrameLength && window.setFrameLength(${Number(win.__frameLen) || 0})`)
          .catch(() => {});
      }
    });
    return win;
  }

  const initialSpecs = buildSpecs(left, top, width, height);
  for (const spec of initialSpecs) {
    wins.push({ win: createWindow(spec), variant: spec.variant });
  }

  return {
    update(next) {
      if (handle.destroyed || !next) return;
      const specs = buildSpecs(next.left, next.top, next.width, next.height);
      for (let i = 0; i < wins.length && i < specs.length; i += 1) {
        const { win } = wins[i];
        if (win.isDestroyed()) continue;
        win.__frameLen = specs[i].len;
        try {
          win.setBounds({
            x: specs[i].x,
            y: specs[i].y,
            width: specs[i].width,
            height: specs[i].height,
          });
        } catch (err) {
          // ignore
        }
        if (!win.webContents.isLoading()) {
          win.webContents
            .executeJavaScript(`window.setFrameLength && window.setFrameLength(${Number(specs[i].len) || 0})`)
            .catch(() => {});
        }
      }
    },
    show() {
      if (handle.destroyed) return;
      handle.shown = true;
      for (const { win } of wins) {
        if (win.isDestroyed()) continue;
        try {
          win.showInactive();
        } catch (err) {
          // ignore
        }
      }
    },
    destroy() {
      handle.destroyed = true;
      for (const { win } of wins) {
        try {
          if (!win.isDestroyed()) win.destroy();
        } catch (err) {
          // ignore
        }
      }
      wins.length = 0;
    },
  };
}

module.exports = { create };

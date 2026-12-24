'use strict';

const { app } = require('electron');
const fs = require('fs');

/**
 * 设置开机自启（仅打包后的正式版本生效）。
 * 便携版每次运行会解压到临时目录，因此注册表启动项要指向用户启动的便携 exe。
 */
function setAutoStart(enabled) {
  if (!app.isPackaged) return;
  const options = { openAtLogin: !!enabled };
  const portableExe = process.env.PORTABLE_EXECUTABLE_FILE;
  if (portableExe && fs.existsSync(portableExe)) {
    options.path = portableExe;
    options.args = [];
  }
  try {
    app.setLoginItemSettings(options);
  } catch (err) {
    console.error('[cutting] 设置开机自启失败:', err);
  }
}

module.exports = { setAutoStart };

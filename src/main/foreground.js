'use strict';

const { app } = require('electron');
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');

let warnedMissing = false;

function helperPath() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'app.asar.unpacked', 'assets', 'win-helper.exe');
  }
  return path.join(__dirname, '..', '..', 'assets', 'win-helper.exe');
}

function runHelper(args, timeout = 1500) {
  return new Promise((resolve) => {
    const exe = helperPath();
    if (!exe || !fs.existsSync(exe)) {
      if (!warnedMissing) {
        warnedMissing = true;
        console.error('[foreground] 未找到 win-helper.exe，跳过焦点恢复');
      }
      resolve('');
      return;
    }
    execFile(exe, args, { timeout, windowsHide: true }, (error, stdout) => {
      if (error) {
        resolve('');
        return;
      }
      resolve(String(stdout || '').trim());
    });
  });
}

/** 读取当前前台窗口句柄；失败返回 0 */
async function getForegroundWindow() {
  try {
    const output = await runHelper(['get']);
    const value = Number(output);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch (err) {
    return 0;
  }
}

/** 将指定窗口切回前台；成功返回 true */
async function restoreForeground(hwnd) {
  if (!hwnd) return false;
  try {
    const output = await runHelper(['set', String(hwnd)]);
    return output === 'OK';
  } catch (err) {
    return false;
  }
}

module.exports = { helperPath, getForegroundWindow, restoreForeground };

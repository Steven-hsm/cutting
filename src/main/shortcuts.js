'use strict';

const { globalShortcut } = require('electron');

let handlers = {};
let current = {};
// 设置页录制快捷键期间暂时挂起全局快捷键，避免已注册的组合键被拦截后
// 输入框收不到 keydown（导致无法录制当前已占用的快捷键）
let suspended = null;

function init(handlerMap) {
  handlers = handlerMap || {};
}

function unregister(name) {
  if (current[name]) {
    try {
      globalShortcut.unregister(current[name]);
    } catch (err) {
      // ignore
    }
    delete current[name];
  }
}

function restore(snapshot) {
  for (const name of Object.keys(current)) unregister(name);
  for (const [name, accelerator] of Object.entries(snapshot)) {
    const handler = handlers[name];
    if (!handler) continue;
    try {
      if (globalShortcut.register(accelerator, handler)) {
        current[name] = accelerator;
      }
    } catch (err) {
      // ignore
    }
  }
}

/**
 * 注册一组快捷键。
 * 先整体注销再统一注册：这样支持两个快捷键互换；任何一步失败都会回滚到之前的注册状态。
 */
function applyAll(accelerators, options) {
  const accels = accelerators || {};
  const required =
    options && Array.isArray(options.required) ? new Set(options.required) : null;

  const seen = new Map();
  for (const name of Object.keys(handlers)) {
    const raw = accels[name];
    const accelerator = typeof raw === 'string' ? raw.trim() : '';
    if (!accelerator) continue;
    if (seen.has(accelerator)) {
      return { ok: false, error: `快捷键 ${accelerator} 重复，请为不同功能设置不同按键` };
    }
    seen.set(accelerator, name);
  }

  // 若此时处于“录制挂起”状态，回滚目标应是挂起前的快捷键
  const snapshot = suspended ? { ...suspended } : { ...current };
  suspended = null;
  for (const name of Object.keys(current)) unregister(name);

  const failed = [];
  for (const name of Object.keys(handlers)) {
    const raw = accels[name];
    const accelerator = typeof raw === 'string' ? raw.trim() : '';
    if (!accelerator) continue;

    const handler = handlers[name];
    let registered = false;
    try {
      registered = globalShortcut.register(accelerator, handler);
    } catch (err) {
      registered = false;
    }

    if (!registered) {
      const error = `无法注册 ${accelerator}（可能已被其他程序占用）`;
      // 用户本次刚修改的快捷键，以及修改前本来可用的快捷键必须成功；
      // 启动时就因外部占用而未能注册的其它快捷键不应阻塞本次修改。
      const mustSucceed =
        !required ||
        required.has(name) ||
        Object.prototype.hasOwnProperty.call(snapshot, name);
      if (mustSucceed) {
        restore(snapshot);
        return { ok: false, error };
      }
      failed.push({ name, accelerator, error });
      continue;
    }
    current[name] = accelerator;
  }

  return failed.length ? { ok: true, warnings: failed } : { ok: true };
}

/**
 * 尽力注册一组快捷键（用于启动时）：某个按键被其它程序占用时只跳过该功能，
 * 其余快捷键仍正常生效，避免一个冲突导致全部快捷键不可用。
 */
function applyBestEffort(accelerators) {
  const accels = accelerators || {};
  const snapshot = { ...current };
  for (const name of Object.keys(current)) unregister(name);

  const used = new Map();
  const failed = [];
  for (const name of Object.keys(handlers)) {
    const raw = accels[name];
    const accelerator = typeof raw === 'string' ? raw.trim() : '';
    if (!accelerator) continue;
    if (used.has(accelerator)) {
      failed.push({ name, accelerator, error: `快捷键 ${accelerator} 重复` });
      continue;
    }
    let registered = false;
    try {
      registered = globalShortcut.register(accelerator, handlers[name]);
    } catch (err) {
      registered = false;
    }
    if (!registered) {
      failed.push({ name, accelerator, error: `无法注册 ${accelerator}（可能已被其他程序占用）` });
      continue;
    }
    used.set(accelerator, name);
    current[name] = accelerator;
  }

  if (failed.length === 0) return { ok: true, failed: [] };
  return {
    ok: false,
    error: failed[0].error,
    failed,
    restoredFrom: snapshot,
  };
}

function unregisterAll() {
  try {
    globalShortcut.unregisterAll();
  } catch (err) {
    // ignore
  }
  current = {};
  suspended = null;
}

/** 录制快捷键前暂时注销全部全局快捷键 */
function suspend() {
  if (suspended) return;
  suspended = { ...current };
  for (const name of Object.keys(current)) unregister(name);
}

/** 取消录制（未提交新快捷键）时恢复挂起前的快捷键 */
function resume() {
  if (!suspended) return;
  const snapshot = suspended;
  suspended = null;
  restore(snapshot);
}

function getRegistered() {
  return { ...current };
}

module.exports = {
  init,
  applyAll,
  applyBestEffort,
  unregisterAll,
  suspend,
  resume,
  getRegistered,
  isSuspended: () => !!suspended,
};

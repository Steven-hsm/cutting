'use strict';

const { clipboard, nativeImage } = require('electron');
const crypto = require('crypto');
const clipboardHelper = require('./clipboard');
const stickerStore = require('./stickerStore');

const IDLE_DELAY = 700;
const IMAGE_DELAY = 1200;

let enabled = false;
let timer = 0;
let generation = 0;
let lastRawHash = '';
let handler = null;

function setHandler(fn) {
  handler = typeof fn === 'function' ? fn : null;
}

function sha1(buffer) {
  return crypto.createHash('sha1').update(buffer).digest('hex');
}

/** 读取剪贴板中优先级最高的一张图片（优先 image/png），不做解码 */
async function rawImageFromClipboard() {
  try {
    const items = await clipboard.read();
    for (const item of items || []) {
      const types = Array.isArray(item.types) ? item.types : [];
      const pngTypes = types.filter((type) => type === 'image/png');
      const otherTypes = types.filter((type) => type !== 'image/png' && type.startsWith('image/'));
      for (const type of [...pngTypes, ...otherTypes]) {
        try {
          const blob = await item.getType(type);
          if (!blob || typeof blob.arrayBuffer !== 'function') continue;
          const buffer = Buffer.from(await blob.arrayBuffer());
          if (!buffer.length) continue;
          return { type, buffer, hash: sha1(buffer) };
        } catch (err) {
          // 换下一种类型
        }
      }
    }
  } catch (err) {
    // ignore
  }
  return null;
}

async function tick(token) {
  if (!enabled || token !== generation) return;
  let delay = IDLE_DELAY;
  try {
    const raw = await rawImageFromClipboard();
    if (!enabled || token !== generation) return;
    if (!raw) {
      lastRawHash = '';
    } else if (raw.hash === lastRawHash) {
      delay = IMAGE_DELAY;
    } else {
      lastRawHash = raw.hash;
      const image = nativeImage.createFromBuffer(raw.buffer);
      if (image && !image.isEmpty()) {
        const fingerprint = clipboardHelper.fingerprintImage(image);
        const own =
          clipboardHelper.isOwnImageFingerprint(fingerprint) ||
          clipboardHelper.wasOwnImageWrittenWithin(1500);
        if (!own) {
          const hash = stickerStore.staticHash(image);
          const duplicate = stickerStore.findByHash(hash);
          if (!duplicate && handler) {
            const size = image.getSize();
            const buffer = raw.type === 'image/png' ? raw.buffer : image.toPNG();
            const result = handler({
              buffer,
              image,
              width: size.width,
              height: size.height,
              fingerprint,
              hash,
            });
            if (result && typeof result.catch === 'function') result.catch(() => {});
          }
        }
      }
    }
  } catch (err) {
    // ignore
  }
  if (enabled && token === generation) {
    timer = setTimeout(() => tick(token), delay);
  }
}

async function start() {
  if (enabled) return;
  enabled = true;
  const token = ++generation;
  // 启动时以剪贴板当前内容为基线，避免把之前复制的旧图片立刻弹出来
  try {
    const raw = await rawImageFromClipboard();
    lastRawHash = raw ? raw.hash : '';
  } catch (err) {
    lastRawHash = '';
  }
  if (!enabled || token !== generation) return;
  timer = setTimeout(() => tick(token), IDLE_DELAY);
}

function stop() {
  enabled = false;
  generation += 1;
  if (timer) {
    clearTimeout(timer);
    timer = 0;
  }
  lastRawHash = '';
}

function setEnabled(value) {
  if (value) start();
  else stop();
}

module.exports = { setHandler, setEnabled, start, stop };

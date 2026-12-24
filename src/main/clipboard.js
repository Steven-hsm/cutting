'use strict';

const { clipboard, ClipboardItem, nativeImage } = require('electron');
const crypto = require('crypto');
const { execFile } = require('child_process');

// 记录本程序自己写入剪贴板的图片指纹，剪贴板监听据此避免给自己“复制图片”弹提示
const ownImageHashes = new Map();
let lastOwnImageAt = 0;

function rememberOwnImage(image) {
  const hash = fingerprintImage(image);
  if (hash) ownImageHashes.set(hash, Date.now());
  lastOwnImageAt = Date.now();
  return hash;
}

function isOwnImageFingerprint(hash) {
  if (!hash) return false;
  const now = Date.now();
  for (const [key, ts] of ownImageHashes) {
    if (now - ts > 10000) ownImageHashes.delete(key);
  }
  return ownImageHashes.has(hash);
}

function wasOwnImageWrittenWithin(ms) {
  return Date.now() - lastOwnImageAt <= (Number.isFinite(ms) ? ms : 0);
}

/**
 * 生成图片的轻量指纹（32×32 归一化后取 SHA-1）。
 * 用于判断剪贴板中的图片对应哪一条历史截图，以及在连按 F3 时判断剪贴板是否变化。
 */
function fingerprintImage(image) {
  if (!image || image.isEmpty()) return '';
  try {
    const small = image.resize({ width: 32, height: 32, quality: 'good' });
    return crypto.createHash('sha1').update(small.toBitmap()).digest('hex');
  } catch (err) {
    return '';
  }
}

/**
 * 读取当前剪贴板内容指纹。
 * Electron 44 的剪贴板读取是异步 API（clipboard.read()/readText()）。
 * 返回 { type: 'image' | 'text' | 'empty', hash }。
 */
async function readFingerprint() {
  try {
    const items = await clipboard.read();
    for (const item of items || []) {
      const types = Array.isArray(item.types) ? item.types : [];
      for (const imageType of types.filter((type) => type.startsWith('image/'))) {
        try {
          const blob = await item.getType(imageType);
          if (!blob || typeof blob.arrayBuffer !== 'function') continue;
          const buffer = Buffer.from(await blob.arrayBuffer());
          const hash = fingerprintImage(nativeImage.createFromBuffer(buffer));
          if (hash) return { type: 'image', hash };
        } catch (err) {
          // 换下一个 MIME 类型
        }
      }
    }
  } catch (err) {
    // ignore
  }

  let text = '';
  try {
    text = (await clipboard.readText()) || '';
  } catch (err) {
    text = '';
  }
  if (text) {
    return { type: 'text', hash: crypto.createHash('sha1').update(text).digest('hex') };
  }
  return { type: 'empty', hash: '' };
}

/**
 * 读取剪贴板中的图片。
 * 返回 { buffer, mime: 'image/png', ext: 'png', image, width, height, fingerprint }，没有图片时返回 null。
 */
async function readClipboardImage() {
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
          const raw = Buffer.from(await blob.arrayBuffer());
          if (!raw.length) continue;
          const image = nativeImage.createFromBuffer(raw);
          if (!image || image.isEmpty()) continue;
          const size = image.getSize();
          if (!size.width || !size.height) continue;
          // 统一落盘为 PNG：PNG 保留原始透明像素，其它格式转成 PNG 后再保存
          const buffer = type === 'image/png' ? raw : image.toPNG();
          return {
            buffer,
            mime: 'image/png',
            ext: 'png',
            image,
            width: size.width,
            height: size.height,
            fingerprint: fingerprintImage(image),
          };
        } catch (err) {
          // 尝试下一种 MIME 类型
        }
      }
    }
  } catch (err) {
    // ignore
  }
  return null;
}

/**
 * Electron 44 起剪贴板改为异步 ClipboardItem API。
 */
async function writeImageBuffer(buffer, mime = 'image/png') {
  try {
    const image = nativeImage.createFromBuffer(buffer);
    if (image && !image.isEmpty()) rememberOwnImage(image);
    else lastOwnImageAt = Date.now();
  } catch (err) {
    lastOwnImageAt = Date.now();
  }
  const blob = new Blob([buffer], { type: mime });
  await clipboard.write([new ClipboardItem({ [mime]: blob })]);
}

async function writeNativeImage(image, mime = 'image/png') {
  return writeImageBuffer(image.toPNG(), mime);
}

/**
 * 把文件本身写入剪贴板（CF_HDROP），可直接粘贴到资源管理器、微信等支持文件的应用。
 * 用于 GIF 这类无法作为静态图片复制的文件。
 */
function writeFileToClipboard(filePath) {
  return new Promise((resolve) => {
    const safePath = String(filePath || '').replace(/'/g, "''");
    const script = `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
$files = New-Object System.Collections.Specialized.StringCollection
$files.Add('${safePath}')
[System.Windows.Forms.Clipboard]::SetFileDropList($files)
`;
    let attempt = 0;
    const run = () => {
      attempt += 1;
      execFile(
        'powershell.exe',
        [
          '-NoProfile',
          '-STA',
          '-NonInteractive',
          '-ExecutionPolicy',
          'Bypass',
          '-Command',
          script,
        ],
        { timeout: 8000, windowsHide: true },
        (error, stdout, stderr) => {
          if (!error) {
            resolve(true);
            return;
          }
          if (process.env.CUTTING_DEBUG_CLIPBOARD) {
            console.log(
              '[clipboard] write files failed:',
              error.message,
              String(stderr || '').slice(0, 300)
            );
          }
          // 剪贴板偶尔被其他程序短暂占用，稍等重试一次
          if (attempt < 2) {
            setTimeout(run, 180);
            return;
          }
          resolve(false);
        }
      );
    };
    run();
  });
}

/**
 * 读取剪贴板中的文件列表（CF_HDROP），返回绝对路径数组。
 */
function readFilePathsFromClipboard() {
  return new Promise((resolve) => {
    const script = `
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
Add-Type -AssemblyName System.Windows.Forms
$list = [System.Windows.Forms.Clipboard]::GetFileDropList()
if ($null -ne $list) { foreach ($p in $list) { Write-Output $p } }
`;
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
      { timeout: 8000, windowsHide: true },
      (error, stdout, stderr) => {
        if (error || !stdout) {
          if (process.env.CUTTING_DEBUG_CLIPBOARD) {
            console.log('[clipboard] read files failed:', error && error.message, String(stderr || '').slice(0, 300));
          }
          resolve([]);
          return;
        }
        const paths = String(stdout)
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean);
        resolve(paths);
      }
    );
  });
}

module.exports = {
  fingerprintImage,
  readFingerprint,
  readClipboardImage,
  writeImageBuffer,
  writeNativeImage,
  writeFileToClipboard,
  readFilePathsFromClipboard,
  isOwnImageFingerprint,
  wasOwnImageWrittenWithin,
};

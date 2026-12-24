'use strict';

const { app, nativeImage } = require('electron');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const settings = require('./settings');

const ALLOWED_EXTENSIONS = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp'];
const MIME_BY_EXT = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  bmp: 'image/bmp',
  webp: 'image/webp',
};

const DEFAULT_GROUP_ID = 'default';
const DEFAULT_GROUP_NAME = '默认分组';
const MAX_GROUP_NAME = 24;
const MAX_FILE_BYTES = 50 * 1024 * 1024;

let dir = '';
let filesDir = '';
let indexPath = '';
let index = emptyIndex();
let listeners = [];
let loaded = false;

function emptyIndex() {
  return {
    version: 1,
    groups: [],
    stickers: [],
  };
}

function newId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
}

function normalizeExtension(ext) {
  const value = String(ext || '').replace(/^\./, '').toLowerCase();
  return ALLOWED_EXTENSIONS.includes(value) ? value : '';
}

function extensionOf(filePath) {
  return normalizeExtension(path.extname(String(filePath || '')));
}

function mimeForExtension(ext) {
  return MIME_BY_EXT[normalizeExtension(ext)] || 'application/octet-stream';
}

function getDir() {
  return dir;
}

function getFilesDir() {
  return filesDir;
}

function ensureDefaultGroupOn(targetIndex) {
  let group = targetIndex.groups.find((item) => item.id === DEFAULT_GROUP_ID);
  if (!group) {
    group = {
      id: DEFAULT_GROUP_ID,
      name: DEFAULT_GROUP_NAME,
      builtin: true,
      createdAt: Date.now(),
    };
    targetIndex.groups.unshift(group);
  }
  group.builtin = true;
  if (!group.name) group.name = DEFAULT_GROUP_NAME;
  return group;
}

function ensureDefaultGroup() {
  return ensureDefaultGroupOn(index);
}

function normalizeIndex(raw) {
  const out = emptyIndex();
  if (!raw || typeof raw !== 'object') return out;

  const seenGroups = new Set();
  if (Array.isArray(raw.groups)) {
    for (const item of raw.groups) {
      if (!item || typeof item !== 'object') continue;
      const id = typeof item.id === 'string' ? item.id.trim() : '';
      if (!id || seenGroups.has(id)) continue;
      if (id === DEFAULT_GROUP_ID) continue;
      const name =
        typeof item.name === 'string' && item.name.trim()
          ? item.name.trim().slice(0, MAX_GROUP_NAME)
          : '未命名分组';
      seenGroups.add(id);
      out.groups.push({
        id,
        name,
        builtin: false,
        createdAt: Number.isFinite(item.createdAt) ? item.createdAt : Date.now(),
      });
    }
  }
  out.groups.unshift({
    id: DEFAULT_GROUP_ID,
    name: DEFAULT_GROUP_NAME,
    builtin: true,
    createdAt: Date.now(),
  });

  const groupIds = new Set(out.groups.map((group) => group.id));
  const seenStickers = new Set();
  if (Array.isArray(raw.stickers)) {
    for (const item of raw.stickers) {
      if (!item || typeof item !== 'object') continue;
      const id = typeof item.id === 'string' ? item.id.trim() : '';
      const ext = normalizeExtension(item.ext);
      const file = typeof item.file === 'string' ? item.file : '';
      if (!id || seenStickers.has(id) || !ext || !file) continue;
      const fileName = path.basename(file);
      if (!fileName || fileName !== file || fileName.includes('..')) continue;
      seenStickers.add(id);
      const groupId = groupIds.has(item.groupId) ? item.groupId : DEFAULT_GROUP_ID;
      out.stickers.push({
        id,
        groupId,
        file: fileName,
        name:
          typeof item.name === 'string' && item.name.trim()
            ? item.name.trim().slice(0, 120)
            : `${id}.${ext}`,
        ext,
        hash: typeof item.hash === 'string' ? item.hash : '',
        width: Number.isFinite(item.width) && item.width > 0 ? Math.round(item.width) : 0,
        height: Number.isFinite(item.height) && item.height > 0 ? Math.round(item.height) : 0,
        bytes: Number.isFinite(item.bytes) && item.bytes > 0 ? Math.round(item.bytes) : 0,
        animated: ext === 'gif' || item.animated === true,
        createdAt: Number.isFinite(item.createdAt) ? item.createdAt : Date.now(),
      });
    }
  }
  return out;
}

function loadIndex() {
  let raw = null;
  let corrupt = false;
  try {
    raw = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  } catch (err) {
    if (err.code !== 'ENOENT') corrupt = true;
  }
  if (corrupt) {
    try {
      fs.renameSync(indexPath, `${indexPath}.bak`);
    } catch (err) {
      // ignore
    }
  }
  index = normalizeIndex(raw);
  ensureDefaultGroup();
}

function init() {
  if (loaded) return;
  let saveDir = '';
  try {
    saveDir = settings.get().saveDir || '';
  } catch (err) {
    saveDir = '';
  }
  if (!saveDir) {
    saveDir = path.join(app.getPath('pictures') || app.getPath('home'), 'Cutting');
  }
  let targetDir = path.resolve(path.join(saveDir, 'stickers'));
  const legacyDir = path.resolve(path.join(app.getPath('userData'), 'stickers'));
  let migratedLegacy = false;

  // 旧版本把表情包放在 %APPDATA%\Cutting\stickers；升级后自动迁移到截图目录下的 stickers
  if (
    !samePath(targetDir, legacyDir) &&
    fs.existsSync(path.join(legacyDir, 'index.json'))
  ) {
    try {
      const legacyRaw = JSON.parse(fs.readFileSync(path.join(legacyDir, 'index.json'), 'utf8'));
      const legacyIndex = normalizeIndex(legacyRaw);
      ensureDefaultGroupOn(legacyIndex);
      mergeLibraryInto(legacyDir, legacyIndex, targetDir);
      migratedLegacy = true;
    } catch (err) {
      console.error('[stickerStore] 迁移旧表情包目录失败:', err);
      if (!fs.existsSync(path.join(targetDir, 'index.json'))) {
        // 迁移失败时退回到旧目录，至少保证已有表情仍可使用
        targetDir = legacyDir;
      }
    }
  }

  switchToDir(targetDir);
  fs.mkdirSync(filesDir, { recursive: true });
  loadIndex();
  if (migratedLegacy) {
    const cleaned = cleanupOldDir(legacyDir);
    if (!cleaned.ok) {
      console.error('[stickerStore] 清理旧表情包目录失败:', cleaned.error);
    }
  }
  loaded = true;
}

function samePath(a, b) {
  return path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();
}

/** child 是否位于 parent 目录内部（不含 parent 本身） */
function isNested(parent, child) {
  const rel = path.relative(path.resolve(parent), path.resolve(child));
  return !!rel && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function switchToDir(target) {
  dir = target;
  filesDir = path.join(target, 'files');
  indexPath = path.join(target, 'index.json');
}

/**
 * 把 sourceIndex 指向的表情（files 在 sourceDir）合并复制到 targetDir。
 * 目标目录已有表情包索引时按像素/文件哈希去重、按分组 id 或同名合并分组；
 * 目标目录没有索引时等同于完整迁移。返回前不删除源目录数据。
 */
function mergeLibraryInto(sourceDir, sourceIndex, targetDir) {
  const targetFiles = path.join(targetDir, 'files');
  const targetIndexPath = path.join(targetDir, 'index.json');
  fs.mkdirSync(targetFiles, { recursive: true });

  let targetRaw = null;
  let hadTargetData = false;
  if (fs.existsSync(targetIndexPath)) {
    try {
      targetRaw = JSON.parse(fs.readFileSync(targetIndexPath, 'utf8'));
    } catch (err) {
      throw new Error('目标目录中的 index.json 无法识别，已保留原目录数据');
    }
    if (
      !targetRaw ||
      typeof targetRaw !== 'object' ||
      !Array.isArray(targetRaw.stickers) ||
      !Array.isArray(targetRaw.groups)
    ) {
      throw new Error('目标目录中的 index.json 无法识别，已保留原目录数据');
    }
    hadTargetData = true;
  }

  const target = targetRaw ? normalizeIndex(targetRaw) : emptyIndex();
  ensureDefaultGroupOn(target);
  const source =
    sourceIndex && Array.isArray(sourceIndex.groups) && Array.isArray(sourceIndex.stickers)
      ? JSON.parse(JSON.stringify(sourceIndex))
      : emptyIndex();
  ensureDefaultGroupOn(source);

  const groupIdMap = { [DEFAULT_GROUP_ID]: DEFAULT_GROUP_ID };
  for (const group of source.groups) {
    if (group.id === DEFAULT_GROUP_ID) continue;
    const match =
      target.groups.find((item) => item.id === group.id) ||
      target.groups.find((item) => !item.builtin && item.name === group.name);
    if (match) {
      groupIdMap[group.id] = match.id;
      continue;
    }
    const copy = { ...group, builtin: false };
    while (target.groups.some((item) => item.id === copy.id)) {
      copy.id = newId('g');
    }
    target.groups.push(copy);
    groupIdMap[group.id] = copy.id;
  }

  const sourceFiles = path.join(sourceDir, 'files');
  const existingHashes = new Set(target.stickers.map((item) => item.hash).filter(Boolean));
  const existingIds = new Set(target.stickers.map((item) => item.id));
  let copiedFiles = 0;

  const copyFile = (fileName) => {
    const from = path.join(sourceFiles, fileName);
    const to = path.join(targetFiles, fileName);
    if (fs.existsSync(from) && !fs.existsSync(to)) {
      fs.copyFileSync(from, to);
      copiedFiles += 1;
    }
  };

  for (const sticker of source.stickers) {
    if (sticker.hash && existingHashes.has(sticker.hash)) continue;
    let id = sticker.id;
    while (existingIds.has(id)) id = newId('s');
    copyFile(sticker.file);
    const groupId = groupIdMap[sticker.groupId] || DEFAULT_GROUP_ID;
    target.stickers.push({ ...sticker, id, groupId });
    existingIds.add(id);
    if (sticker.hash) existingHashes.add(sticker.hash);
  }

  // 源目录中未被索引引用的文件也一并保留，避免迁移后丢失
  if (fs.existsSync(sourceFiles)) {
    for (const entry of fs.readdirSync(sourceFiles, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const from = path.join(sourceFiles, entry.name);
      const to = path.join(targetFiles, entry.name);
      if (!fs.existsSync(to)) {
        fs.copyFileSync(from, to);
        copiedFiles += 1;
      }
    }
  }

  const tmp = `${targetIndexPath}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(target, null, 2), 'utf8');
  fs.renameSync(tmp, targetIndexPath);
  return { hadTargetData, copiedFiles, stickerCount: target.stickers.length };
}

/**
 * 迁移表情包数据到新的目录（用于截图保存目录变更）。
 * 复制/合并并切换运行时目录；本函数本身不删除旧目录数据，
 * 调用方在设置保存成功后再调用 cleanupOldDir 删除旧数据，失败时可用 rollbackDirectory 回滚。
 */
async function migrateTo(targetDir) {
  init();
  if (typeof targetDir !== 'string' || !targetDir.trim()) {
    return { ok: false, error: '目标目录无效' };
  }
  const target = path.resolve(targetDir.trim());
  const from = dir;
  if (samePath(from, target)) return { ok: true, unchanged: true, dir: from };
  if (isNested(from, target) || isNested(target, from)) {
    return { ok: false, error: '新的表情包目录不能与当前目录互相嵌套' };
  }
  if (path.parse(target).root === target) {
    return { ok: false, error: '表情包目录不能是磁盘根目录' };
  }
  try {
    if (fs.existsSync(target) && !fs.statSync(target).isDirectory()) {
      return { ok: false, error: '目标路径不是文件夹' };
    }
    const merged = mergeLibraryInto(from, index, target);
    switchToDir(target);
    loadIndex();
    emitChange();
    return {
      ok: true,
      mode: merged.hadTargetData ? 'merged' : 'migrated',
      from,
      dir: target,
      count: index.stickers.length,
      copiedFiles: merged.copiedFiles,
    };
  } catch (err) {
    switchToDir(from);
    try {
      loadIndex();
    } catch (loadErr) {
      // ignore
    }
    return { ok: false, error: `迁移表情包数据失败：${err.message || err}` };
  }
}

/** 保存设置失败时回滚到旧数据目录（旧目录在迁移后尚未清理） */
function rollbackDirectory(fromDir) {
  if (!fromDir) return;
  switchToDir(path.resolve(fromDir));
  try {
    loadIndex();
  } catch (err) {
    // ignore
  }
  emitChange();
}

/** 迁移并保存设置成功后清理旧目录中的表情包数据（仅清理 index.json 与 files） */
function cleanupOldDir(oldDir) {
  if (!oldDir) return { ok: false, error: '目录无效' };
  const old = path.resolve(oldDir);
  if (samePath(old, dir)) return { ok: false, error: '当前目录不能清理' };
  try {
    const oldIndex = path.join(old, 'index.json');
    const oldFiles = path.join(old, 'files');
    if (fs.existsSync(oldIndex)) fs.unlinkSync(oldIndex);
    if (fs.existsSync(oldFiles)) fs.rmSync(oldFiles, { recursive: true, force: true });
    try {
      if (fs.readdirSync(old).length === 0) fs.rmdirSync(old);
    } catch (err) {
      // 非空目录或已删除，忽略
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
}

function persist() {
  fs.mkdirSync(dir, { recursive: true });
  const target = indexPath;
  const tmp = `${target}.tmp`;
  const data = JSON.stringify(index, null, 2);
  fs.writeFileSync(tmp, data, 'utf8');
  fs.renameSync(tmp, target);
}

function emitChange() {
  for (const listener of [...listeners]) {
    try {
      listener();
    } catch (err) {
      // ignore
    }
  }
}

function onChanged(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((item) => item !== listener);
  };
}

function imageFile(sticker) {
  if (!sticker || !sticker.file) return '';
  return path.join(filesDir, sticker.file);
}

function publicSticker(sticker) {
  const filePath = imageFile(sticker);
  let exists = false;
  let bytes = sticker.bytes || 0;
  try {
    const stat = fs.statSync(filePath);
    exists = stat.isFile();
    bytes = stat.size;
  } catch (err) {
    exists = false;
  }
  return {
    id: sticker.id,
    groupId: sticker.groupId,
    name: sticker.name,
    ext: sticker.ext,
    animated: !!sticker.animated,
    width: sticker.width,
    height: sticker.height,
    bytes,
    createdAt: sticker.createdAt,
    fileExists: exists,
    url: exists ? pathToFileURL(filePath).href : '',
  };
}

function list() {
  const groups = index.groups.map((group) => ({
    ...group,
    count: index.stickers.filter(
      (sticker) => sticker.groupId === group.id && fileExists(sticker)
    ).length,
  }));
  const stickers = index.stickers.map(publicSticker);
  return { groups, stickers };
}

function fileExists(sticker) {
  try {
    return fs.statSync(imageFile(sticker)).isFile();
  } catch (err) {
    return false;
  }
}

function find(id) {
  return index.stickers.find((item) => item.id === id) || null;
}

function findByHash(hash) {
  if (!hash) return null;
  return index.stickers.find((item) => item.hash === hash) || null;
}

function findGroup(id) {
  return index.groups.find((group) => group.id === id) || null;
}

function getStickerFile(id) {
  const sticker = find(id);
  if (!sticker) return null;
  return {
    sticker,
    filePath: imageFile(sticker),
    mime: mimeForExtension(sticker.ext),
  };
}

function staticHash(image) {
  try {
    const size = image.getSize();
    const bitmap = image.toBitmap();
    const hash = crypto
      .createHash('sha256')
      .update(`${size.width}x${size.height}:`)
      .update(bitmap)
      .digest('hex');
    return `px:${hash}`;
  } catch (err) {
    return '';
  }
}

function rawHash(buffer) {
  return `raw:${crypto.createHash('sha256').update(buffer).digest('hex')}`;
}

function decodeNative(buffer) {
  try {
    const image = nativeImage.createFromBuffer(buffer);
    if (image && !image.isEmpty()) {
      return image;
    }
  } catch (err) {
    // ignore
  }
  return null;
}

/** 读取 GIF / BMP / WebP 文件头中的宽高（nativeImage 不能解码这三种格式） */
function probeDimensions(buffer, ext) {
  try {
    if (ext === 'gif') {
      if (buffer.length < 10) return null;
      const header = buffer.toString('ascii', 0, 6);
      if (header !== 'GIF87a' && header !== 'GIF89a') return null;
      const width = buffer.readUInt16LE(6);
      const height = buffer.readUInt16LE(8);
      return width > 0 && height > 0 ? { width, height } : null;
    }

    if (ext === 'bmp') {
      if (buffer.length < 26 || buffer.toString('ascii', 0, 2) !== 'BM') return null;
      const headerSize = buffer.readUInt32LE(14);
      if (headerSize === 12) {
        const width = buffer.readUInt16LE(18);
        const height = buffer.readUInt16LE(20);
        return width > 0 && height > 0 ? { width, height } : null;
      }
      if (headerSize < 40 || buffer.length < 26) return null;
      const width = buffer.readInt32LE(18);
      const height = Math.abs(buffer.readInt32LE(22));
      return width > 0 && height > 0 ? { width, height } : null;
    }

    if (ext === 'webp') {
      if (buffer.length < 30) return null;
      if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') {
        return null;
      }
      let offset = 12;
      while (offset + 8 <= buffer.length) {
        const fourcc = buffer.toString('ascii', offset, offset + 4);
        const size = buffer.readUInt32LE(offset + 4);
        const data = offset + 8;
        if (data + size > buffer.length) break;
        if (fourcc === 'VP8X' && size >= 10) {
          const width = 1 + buffer.readUIntLE(data + 4, 3);
          const height = 1 + buffer.readUIntLE(data + 7, 3);
          return { width, height };
        }
        if (fourcc === 'VP8 ' && size >= 10) {
          if (buffer[data + 3] !== 0x9d || buffer[data + 4] !== 0x01 || buffer[data + 5] !== 0x2a) {
            return null;
          }
          const width = buffer.readUInt16LE(data + 6) & 0x3fff;
          const height = buffer.readUInt16LE(data + 8) & 0x3fff;
          return width > 0 && height > 0 ? { width, height } : null;
        }
        if (fourcc === 'VP8L' && size >= 5) {
          if (buffer[data] !== 0x2f) return null;
          const bits = buffer.readUInt32LE(data + 1);
          const width = (bits & 0x3fff) + 1;
          const height = ((bits >> 14) & 0x3fff) + 1;
          return { width, height };
        }
        offset = data + size + (size % 2);
      }
      return null;
    }
  } catch (err) {
    return null;
  }
  return null;
}

function normalizeGroupId(groupId) {
  return groupId && findGroup(groupId) ? groupId : DEFAULT_GROUP_ID;
}

/**
 * 添加一张图片到表情包。
 * 支持外部传入已解析的 width/height（BMP/WebP 由渲染层解码得到），
 * 相同内容按哈希去重，不重复占用磁盘空间。
 */
function addBuffer(options) {
  init();
  const opts = options || {};
  const buffer = Buffer.isBuffer(opts.buffer) ? opts.buffer : null;
  const ext = normalizeExtension(opts.ext);
  if (!buffer || !buffer.length) return { ok: false, error: '图片数据为空' };
  if (!ext) return { ok: false, error: '仅支持 png / jpg / jpeg / gif / bmp / webp 图片' };
  if (buffer.length > MAX_FILE_BYTES) return { ok: false, error: '图片文件超过 50MB，未添加' };

  const native = decodeNative(buffer);
  let width = Number.isFinite(opts.width) && opts.width > 0 ? Math.round(opts.width) : 0;
  let height = Number.isFinite(opts.height) && opts.height > 0 ? Math.round(opts.height) : 0;

  if (ext === 'gif' || ext === 'bmp' || ext === 'webp') {
    // nativeImage 不能解码 GIF / BMP / WebP，这里直接解析文件头中的宽高
    const probed = probeDimensions(buffer, ext);
    if (!probed) return { ok: false, error: '无法识别该图片文件' };
    width = width || probed.width;
    height = height || probed.height;
  } else {
    if (!native) return { ok: false, error: '无法识别该图片文件' };
    const size = native.getSize();
    width = width || size.width;
    height = height || size.height;
  }

  const hash =
    ext === 'gif'
      ? rawHash(buffer)
      : native
        ? staticHash(native)
        : rawHash(buffer);

  const existing = findByHash(hash);
  if (existing && fileExists(existing)) {
    return {
      ok: true,
      duplicate: true,
      sticker: publicSticker(existing),
      groupId: existing.groupId,
    };
  }
  if (existing) {
    // 索引里存在但文件已丢失：清掉残留记录后按新图保存
    index.stickers = index.stickers.filter((item) => item.id !== existing.id);
  }

  const targetGroupId = normalizeGroupId(opts.groupId);
  const digest = hash.split(':')[1] || crypto.createHash('sha256').update(buffer).digest('hex');
  const fileName = `${digest}.${ext}`;
  const filePath = path.join(filesDir, fileName);
  try {
    fs.mkdirSync(filesDir, { recursive: true });
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, buffer);
    }
  } catch (err) {
    return { ok: false, error: `保存图片失败：${err.message || err}` };
  }

  const sticker = {
    id: newId('s'),
    groupId: targetGroupId,
    file: fileName,
    name:
      typeof opts.name === 'string' && opts.name.trim()
        ? opts.name.trim().slice(0, 120)
        : `表情_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.${ext}`,
    ext,
    hash,
    width,
    height,
    bytes: buffer.length,
    animated: ext === 'gif',
    createdAt: Date.now(),
  };

  index.stickers.unshift(sticker);
  try {
    persist();
  } catch (err) {
    index.stickers = index.stickers.filter((item) => item.id !== sticker.id);
    return { ok: false, error: `写入索引失败：${err.message || err}` };
  }
  emitChange();
  return { ok: true, duplicate: false, sticker: publicSticker(sticker), groupId: targetGroupId };
}

function addBufferSync(buffer, ext, name, extra) {
  return addBuffer({ buffer, ext, name, ...(extra || {}) });
}

function createGroup(name) {
  init();
  const clean = String(name == null ? '' : name).trim();
  if (!clean) return { ok: false, error: '分组名称不能为空' };
  if (clean.length > MAX_GROUP_NAME) return { ok: false, error: `分组名称不能超过 ${MAX_GROUP_NAME} 个字符` };
  if (index.groups.some((group) => group.name.toLowerCase() === clean.toLowerCase())) {
    return { ok: false, error: '已存在同名分组' };
  }
  const group = {
    id: newId('g'),
    name: clean,
    builtin: false,
    createdAt: Date.now(),
  };
  index.groups.push(group);
  try {
    persist();
  } catch (err) {
    index.groups = index.groups.filter((item) => item.id !== group.id);
    return { ok: false, error: `写入索引失败：${err.message || err}` };
  }
  emitChange();
  return { ok: true, group: { ...group, count: 0 } };
}

function renameGroup(id, name) {
  init();
  if (id === DEFAULT_GROUP_ID) return { ok: false, error: '默认分组受保护，不能重命名' };
  const group = findGroup(id);
  if (!group) return { ok: false, error: '分组不存在' };
  const clean = String(name == null ? '' : name).trim();
  if (!clean) return { ok: false, error: '分组名称不能为空' };
  if (clean.length > MAX_GROUP_NAME) return { ok: false, error: `分组名称不能超过 ${MAX_GROUP_NAME} 个字符` };
  if (
    index.groups.some(
      (item) => item.id !== id && item.name.toLowerCase() === clean.toLowerCase()
    )
  ) {
    return { ok: false, error: '已存在同名分组' };
  }
  const previous = group.name;
  group.name = clean;
  try {
    persist();
  } catch (err) {
    group.name = previous;
    return { ok: false, error: `写入索引失败：${err.message || err}` };
  }
  emitChange();
  return { ok: true, group: { ...group, count: list().stickers.filter((s) => s.groupId === id).length } };
}

function deleteGroup(id) {
  init();
  if (id === DEFAULT_GROUP_ID) return { ok: false, error: '默认分组受保护，不能删除' };
  const group = findGroup(id);
  if (!group) return { ok: false, error: '分组不存在' };
  let moved = 0;
  for (const sticker of index.stickers) {
    if (sticker.groupId === id) {
      sticker.groupId = DEFAULT_GROUP_ID;
      moved += 1;
    }
  }
  index.groups = index.groups.filter((item) => item.id !== id);
  try {
    persist();
  } catch (err) {
    return { ok: false, error: `写入索引失败：${err.message || err}` };
  }
  emitChange();
  return { ok: true, moved };
}

function moveSticker(id, groupId) {
  init();
  const sticker = find(id);
  if (!sticker) return { ok: false, error: '表情不存在' };
  const group = findGroup(groupId);
  if (!group) return { ok: false, error: '分组不存在' };
  if (sticker.groupId === group.id) return { ok: true, unchanged: true };
  const previous = sticker.groupId;
  sticker.groupId = group.id;
  try {
    persist();
  } catch (err) {
    sticker.groupId = previous;
    return { ok: false, error: `写入索引失败：${err.message || err}` };
  }
  emitChange();
  return { ok: true, groupId: group.id };
}

function remove(id) {
  init();
  const sticker = find(id);
  if (!sticker) return { ok: false, error: '表情不存在' };
  const previous = index.stickers;
  index.stickers = index.stickers.filter((item) => item.id !== id);
  try {
    persist();
  } catch (err) {
    index.stickers = previous;
    return { ok: false, error: `写入索引失败：${err.message || err}` };
  }
  const stillUsed = index.stickers.some((item) => item.file === sticker.file);
  if (!stillUsed) {
    try {
      fs.unlinkSync(imageFile(sticker));
    } catch (err) {
      // ignore
    }
  }
  emitChange();
  return { ok: true };
}

function getSticker(id) {
  init();
  const sticker = find(id);
  if (!sticker) return null;
  return publicSticker(sticker);
}

function getStickerNativeImage(id) {
  const found = getStickerFile(id);
  if (!found || !fs.existsSync(found.filePath)) return null;
  try {
    const image = nativeImage.createFromPath(found.filePath);
    return image && !image.isEmpty() ? image : null;
  } catch (err) {
    return null;
  }
}

function getStickerBuffer(id) {
  const found = getStickerFile(id);
  if (!found) return null;
  try {
    return { ...found, buffer: fs.readFileSync(found.filePath) };
  } catch (err) {
    return null;
  }
}

module.exports = {
  ALLOWED_EXTENSIONS,
  MIME_BY_EXT,
  DEFAULT_GROUP_ID,
  DEFAULT_GROUP_NAME,
  init,
  getDir,
  getFilesDir,
  migrateTo,
  rollbackDirectory,
  cleanupOldDir,
  extensionOf,
  mimeForExtension,
  onChanged,
  list,
  getSticker,
  getStickerFile,
  getStickerNativeImage,
  getStickerBuffer,
  addBuffer,
  addBufferSync,
  addFileBuffer: addBuffer,
  createGroup,
  renameGroup,
  deleteGroup,
  moveSticker,
  remove,
  find,
  findGroup,
  findByHash,
  staticHash,
  rawHash,
  decodeNative,
  probeDimensions,
};

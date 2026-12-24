'use strict';

const els = {
  countLabel: document.getElementById('count-label'),
  btnAdd: document.getElementById('btn-add'),
  btnSettings: document.getElementById('btn-settings'),
  tabs: document.getElementById('tabs'),
  gridWrap: document.getElementById('grid-wrap'),
  grid: document.getElementById('grid'),
  empty: document.getElementById('empty'),
  emptyTitle: document.getElementById('empty-title'),
  emptyText: document.getElementById('empty-text'),
  emptyAdd: document.getElementById('empty-add'),
  hint: document.getElementById('hint'),
  statusToast: document.getElementById('status-toast'),
  ctx: document.getElementById('ctx-menu'),
  modal: document.getElementById('modal'),
  modalTitle: document.getElementById('modal-title'),
  modalMessage: document.getElementById('modal-message'),
  modalInput: document.getElementById('modal-input'),
  modalError: document.getElementById('modal-error'),
  modalCancel: document.getElementById('modal-cancel'),
  modalConfirm: document.getElementById('modal-confirm'),
};

const state = {
  groups: [],
  stickers: [],
  activeGroupId: 'default',
  copying: false,
  draggingId: '',
  refreshTimer: 0,
  statusTimer: 0,
  modal: null,
};

const DEFAULT_HINT = '单击复制并关闭 · 拖拽到分组标签移动 · 右键管理';

function formatBytes(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function showStatus(message, isError) {
  els.statusToast.textContent = message || '';
  els.statusToast.classList.toggle('error', !!isError);
  els.statusToast.classList.toggle('show', !!message);
  if (state.statusTimer) clearTimeout(state.statusTimer);
  state.statusTimer = 0;
  if (message) {
    state.statusTimer = setTimeout(() => {
      state.statusTimer = 0;
      els.statusToast.classList.remove('show');
    }, 2400);
  }
}

function renderHeader() {
  const total = state.stickers.filter((sticker) => sticker.fileExists).length;
  els.countLabel.textContent = `共 ${total} 张表情 · ${state.groups.length} 个分组`;
}

function clearDropTargets() {
  for (const tab of els.tabs.querySelectorAll('.tab.drop-target')) {
    tab.classList.remove('drop-target');
  }
}

async function moveStickerToGroup(stickerId, groupId) {
  const target = state.groups.find((group) => group.id === groupId);
  const sticker = state.stickers.find((item) => item.id === stickerId);
  if (!target || !sticker || sticker.groupId === groupId) return;
  let result = null;
  try {
    result = await window.api.stickers.move(stickerId, groupId);
  } catch (err) {
    result = { ok: false, error: err && err.message };
  }
  if (!result || !result.ok) {
    showStatus((result && result.error) || '移动失败', true);
    return;
  }
  showStatus(`已移动到「${target.name}」`);
  await refresh();
}

function renderTabs() {
  const fragment = document.createDocumentFragment();
  for (const group of state.groups) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = `tab${group.id === state.activeGroupId ? ' active' : ''}`;
    tab.dataset.groupId = group.id;
    tab.title = group.builtin ? '默认分组（受保护，不能重命名或删除）' : `${group.name}（右键管理）`;

    const name = document.createElement('span');
    name.className = 'tab-name';
    name.textContent = group.name;
    const count = document.createElement('span');
    count.className = 'tab-count';
    count.textContent = String(group.count);
    tab.append(name, count);

    tab.addEventListener('click', () => {
      if (state.activeGroupId === group.id) return;
      state.activeGroupId = group.id;
      closeContextMenu();
      els.gridWrap.scrollTop = 0;
      renderTabs();
      renderGrid();
    });
    tab.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      event.stopPropagation();
      openGroupMenu(group, event);
    });
    tab.addEventListener('dragover', (event) => {
      const types = Array.from((event.dataTransfer && event.dataTransfer.types) || []);
      if (!types.includes('application/x-sticker-id')) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      tab.classList.add('drop-target');
    });
    tab.addEventListener('dragleave', () => {
      tab.classList.remove('drop-target');
    });
    tab.addEventListener('drop', (event) => {
      const types = Array.from((event.dataTransfer && event.dataTransfer.types) || []);
      if (!types.includes('application/x-sticker-id')) return;
      event.preventDefault();
      event.stopPropagation();
      tab.classList.remove('drop-target');
      const id = event.dataTransfer.getData('application/x-sticker-id');
      state.draggingId = '';
      if (id) moveStickerToGroup(id, group.id);
    });
    fragment.append(tab);
  }

  const addButton = document.createElement('button');
  addButton.id = 'tab-add';
  addButton.type = 'button';
  addButton.className = 'tab-add';
  addButton.title = '新建分组';
  addButton.textContent = '+';
  addButton.addEventListener('click', openNewGroupDialog);
  fragment.append(addButton);

  els.tabs.replaceChildren(fragment);
}

function renderGrid() {
  const list = state.stickers.filter((sticker) => sticker.groupId === state.activeGroupId);
  const fragment = document.createDocumentFragment();

  for (const sticker of list) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.dataset.id = sticker.id;
    cell.dataset.groupId = sticker.groupId;
    cell.title = `${sticker.name}\n${sticker.width || '?'} × ${sticker.height || '?'} · ${formatBytes(
      sticker.bytes
    )}${sticker.animated ? ' · GIF 动画' : ''}`;

    if (sticker.fileExists && sticker.url) {
      cell.draggable = true;
      const img = document.createElement('img');
      img.src = sticker.url;
      img.alt = sticker.name;
      img.draggable = false;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.addEventListener('error', () => {
        img.remove();
        cell.classList.add('missing');
        const placeholder = document.createElement('span');
        placeholder.textContent = '图片无法显示';
        cell.insertBefore(placeholder, cell.firstChild);
      });
      cell.append(img);
      if (sticker.animated) {
        const badge = document.createElement('span');
        badge.className = 'gif-badge';
        badge.textContent = 'GIF';
        cell.append(badge);
      }
      cell.addEventListener('click', (event) => {
        if (event.target.closest && event.target.closest('.del')) return;
        copySticker(sticker);
      });
      cell.addEventListener('dragstart', (event) => {
        state.draggingId = sticker.id;
        cell.classList.add('dragging');
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('application/x-sticker-id', sticker.id);
        try {
          event.dataTransfer.setData('text/plain', sticker.name);
        } catch (err) {
          // ignore
        }
        closeContextMenu();
      });
      cell.addEventListener('dragend', () => {
        cell.classList.remove('dragging');
        state.draggingId = '';
        clearDropTargets();
      });
    } else {
      cell.classList.add('missing');
      const placeholder = document.createElement('span');
      placeholder.textContent = '文件丢失';
      cell.append(placeholder);
    }

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'del';
    del.title = '删除表情';
    del.textContent = '×';
    del.addEventListener('click', (event) => {
      event.stopPropagation();
      confirmDeleteSticker(sticker);
    });
    cell.append(del);

    cell.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      event.stopPropagation();
      openStickerMenu(sticker, event);
    });

    fragment.append(cell);
  }

  els.grid.replaceChildren(fragment);

  if (list.length === 0) {
    els.empty.classList.remove('hidden');
    const group = state.groups.find((item) => item.id === state.activeGroupId);
    const isDefault = state.activeGroupId === 'default';
    if (state.stickers.length === 0) {
      els.emptyTitle.textContent = '还没有收藏表情';
      els.emptyText.textContent =
        '右键图片文件选择「添加到表情包」，或复制图片后点击屏幕底部提示收藏；也可以按 Ctrl+Alt+X 框选屏幕上的图片。';
    } else {
      els.emptyTitle.textContent = `「${group ? group.name : ''}」里还没有表情`;
      els.emptyText.textContent = isDefault
        ? '右键图片文件选择「添加到表情包」，或复制图片后点击屏幕底部提示收藏。'
        : '打开其他分组，把表情拖到这个分组标签上即可移入。';
    }
  } else {
    els.empty.classList.add('hidden');
  }
}

async function refresh() {
  let data = null;
  try {
    data = await window.api.stickers.list();
  } catch (err) {
    showStatus('读取表情包失败', true);
    return;
  }
  if (!data || !Array.isArray(data.groups) || !Array.isArray(data.stickers)) return;
  state.groups = data.groups;
  state.stickers = data.stickers;
  if (!state.groups.some((group) => group.id === state.activeGroupId)) {
    state.activeGroupId = 'default';
  }
  if (state.draggingId) state.draggingId = '';
  renderHeader();
  renderTabs();
  renderGrid();
}

function scheduleRefresh() {
  if (state.refreshTimer) clearTimeout(state.refreshTimer);
  state.refreshTimer = setTimeout(() => {
    state.refreshTimer = 0;
    closeContextMenu();
    refresh();
  }, 70);
}

function imageDataUrlToPng(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;
        if (!width || !height) {
          reject(new Error('图片尺寸无效'));
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('图片解码失败'));
    img.src = dataUrl;
  });
}

async function encodeStickerToPng(sticker) {
  const data = await window.api.stickers.readData(sticker.id);
  if (!data || !data.ok || !data.dataUrl) {
    throw new Error((data && data.error) || '读取表情文件失败');
  }
  return imageDataUrlToPng(data.dataUrl);
}

async function copySticker(sticker) {
  if (state.copying) return;
  if (!sticker || !sticker.fileExists) {
    showStatus('表情文件丢失，无法复制', true);
    return;
  }
  state.copying = true;
  closeContextMenu();
  try {
    let result = await window.api.stickers.copy(sticker.id);
    if (result && result.needsEncode) {
      showStatus('正在转换图片格式…');
      const pngDataUrl = await encodeStickerToPng(sticker);
      result = await window.api.stickers.copy(sticker.id, pngDataUrl);
    }
    if (!result || !result.ok) {
      showStatus((result && result.error) || '复制失败', true);
      return;
    }
    await window.api.panel.hide();
  } catch (err) {
    showStatus(`复制失败：${(err && err.message) || err}`, true);
  } finally {
    state.copying = false;
  }
}

function closeContextMenu() {
  els.ctx.classList.add('hidden');
  els.ctx.replaceChildren();
}

function openContextMenu(items, event) {
  closeContextMenu();
  for (const item of items) {
    if (item.separator) {
      const sep = document.createElement('div');
      sep.className = 'ctx-sep';
      els.ctx.append(sep);
      continue;
    }
    if (item.header) {
      const header = document.createElement('div');
      header.className = 'ctx-header';
      header.textContent = item.label;
      els.ctx.append(header);
      continue;
    }
    const row = document.createElement('div');
    row.className = `ctx-item${item.disabled ? ' disabled' : ''}${item.danger ? ' danger' : ''}`;
    row.setAttribute('role', 'menuitem');
    const label = document.createElement('span');
    label.className = 'ctx-label';
    label.textContent = item.label;
    row.append(label);
    if (item.checked) {
      const check = document.createElement('span');
      check.className = 'ctx-check';
      check.textContent = '✓';
      row.append(check);
    }
    row.addEventListener('click', (clickEvent) => {
      clickEvent.stopPropagation();
      if (item.disabled) return;
      closeContextMenu();
      if (item.action) item.action();
    });
    els.ctx.append(row);
  }
  els.ctx.classList.remove('hidden');
  const rect = els.ctx.getBoundingClientRect();
  const pad = 8;
  let x = event.clientX;
  let y = event.clientY;
  if (x + rect.width > window.innerWidth - pad) x = Math.max(pad, window.innerWidth - rect.width - pad);
  if (y + rect.height > window.innerHeight - pad) y = Math.max(pad, window.innerHeight - rect.height - pad);
  els.ctx.style.left = `${x}px`;
  els.ctx.style.top = `${y}px`;
}

function openStickerMenu(sticker, event) {
  const items = [{ header: sticker.name }, { separator: true }, { header: '移动到分组' }];
  for (const group of state.groups) {
    const current = group.id === sticker.groupId;
    items.push({
      label: current ? `${group.name}（当前）` : group.name,
      disabled: current,
      checked: current,
      action: () => moveStickerToGroup(sticker.id, group.id),
    });
  }
  items.push({ separator: true });
  items.push({
    label: '打开所在文件夹',
    action: async () => {
      try {
        const result = await window.api.stickers.reveal(sticker.id);
        if (result && !result.ok) showStatus(result.error || '打开失败', true);
      } catch (err) {
        showStatus('打开失败', true);
      }
    },
  });
  items.push({ label: '删除表情', danger: true, action: () => confirmDeleteSticker(sticker) });
  openContextMenu(items, event);
}

function openGroupMenu(group, event) {
  const items = [{ header: group.name }];
  if (group.builtin) {
    items.push({ label: '默认分组受保护，不能重命名或删除', disabled: true });
  } else {
    items.push({ label: '重命名分组…', action: () => openRenameGroupDialog(group) });
    items.push({ label: '删除分组…', danger: true, action: () => openDeleteGroupDialog(group) });
  }
  items.push({ separator: true });
  items.push({ label: '新建分组…', action: openNewGroupDialog });
  openContextMenu(items, event);
}

function openModal(config) {
  state.modal = config;
  els.modalTitle.textContent = config.title || '';
  els.modalMessage.textContent = config.message || '';
  const hasInput = typeof config.inputValue === 'string';
  els.modalInput.classList.toggle('hidden', !hasInput);
  if (hasInput) {
    els.modalInput.value = config.inputValue;
    els.modalInput.placeholder = config.placeholder || '';
  }
  els.modalConfirm.textContent = config.confirmText || '确定';
  els.modalConfirm.classList.remove('primary', 'danger');
  els.modalConfirm.classList.add(config.danger ? 'danger' : 'primary');
  els.modalConfirm.disabled = false;
  els.modalError.textContent = '';
  els.modal.classList.remove('hidden');
  setTimeout(() => {
    if (hasInput) {
      els.modalInput.focus();
      els.modalInput.select();
    } else {
      els.modalConfirm.focus();
    }
  }, 0);
}

function closeModal() {
  if (state.modal) state.modal = null;
  els.modal.classList.add('hidden');
  els.modalError.textContent = '';
  els.modalInput.value = '';
}

async function submitModal() {
  const config = state.modal;
  if (!config || config.busy) return;
  config.busy = true;
  els.modalConfirm.disabled = true;
  try {
    const result = await config.onSubmit(els.modalInput.value);
    if (result && result.ok === false) {
      els.modalError.textContent = result.error || '操作失败';
      return;
    }
    closeModal();
  } catch (err) {
    els.modalError.textContent = (err && err.message) || '操作失败';
  } finally {
    config.busy = false;
    els.modalConfirm.disabled = false;
  }
}

function openNewGroupDialog() {
  openModal({
    title: '新建分组',
    inputValue: '',
    placeholder: '输入分组名称（最多 24 个字符）',
    confirmText: '创建',
    onSubmit: async (value) => {
      let result = null;
      try {
        result = await window.api.stickers.createGroup(value);
      } catch (err) {
        result = { ok: false, error: err && err.message };
      }
      if (!result || !result.ok) return { ok: false, error: (result && result.error) || '创建失败' };
      state.activeGroupId = result.group.id;
      await refresh();
      showStatus(`已新建分组「${result.group.name}」`);
      return { ok: true };
    },
  });
}

function openRenameGroupDialog(group) {
  openModal({
    title: '重命名分组',
    inputValue: group.name,
    placeholder: '输入新的分组名称（最多 24 个字符）',
    confirmText: '保存',
    onSubmit: async (value) => {
      let result = null;
      try {
        result = await window.api.stickers.renameGroup(group.id, value);
      } catch (err) {
        result = { ok: false, error: err && err.message };
      }
      if (!result || !result.ok) return { ok: false, error: (result && result.error) || '重命名失败' };
      await refresh();
      showStatus(`已重命名为「${result.group.name}」`);
      return { ok: true };
    },
  });
}

function openDeleteGroupDialog(group) {
  openModal({
    title: `删除分组「${group.name}」`,
    message: `分组内的 ${group.count} 张表情会自动移回默认分组，不会被删除。`,
    confirmText: '删除分组',
    danger: true,
    onSubmit: async () => {
      let result = null;
      try {
        result = await window.api.stickers.deleteGroup(group.id);
      } catch (err) {
        result = { ok: false, error: err && err.message };
      }
      if (!result || !result.ok) return { ok: false, error: (result && result.error) || '删除失败' };
      if (state.activeGroupId === group.id) state.activeGroupId = 'default';
      await refresh();
      showStatus(
        result.moved
          ? `分组已删除，${result.moved} 张表情已移回默认分组`
          : '分组已删除'
      );
      return { ok: true };
    },
  });
}

function confirmDeleteSticker(sticker) {
  openModal({
    title: '删除表情',
    message: `确定删除「${sticker.name}」吗？表情文件会一并删除，无法恢复。`,
    confirmText: '删除',
    danger: true,
    onSubmit: async () => {
      let result = null;
      try {
        result = await window.api.stickers.remove(sticker.id);
      } catch (err) {
        result = { ok: false, error: err && err.message };
      }
      if (!result || !result.ok) return { ok: false, error: (result && result.error) || '删除失败' };
      await refresh();
      showStatus('已删除表情');
      return { ok: true };
    },
  });
}

async function handleAddFiles() {
  closeContextMenu();
  let result = null;
  try {
    result = await window.api.stickers.chooseFiles();
  } catch (err) {
    showStatus(`添加失败：${(err && err.message) || err}`, true);
    return;
  }
  await refresh();
  if (!result || result.canceled) return;
  if (result.added > 0) {
    showStatus(`已添加 ${result.added} 张表情${result.duplicates ? `，${result.duplicates} 张重复跳过` : ''}`);
  } else if (result.duplicates > 0) {
    showStatus('这些图片已在表情包中');
  } else if (result.errors && result.errors.length) {
    showStatus(result.errors[0], true);
  }
}

els.btnAdd.addEventListener('click', handleAddFiles);
els.emptyAdd.addEventListener('click', handleAddFiles);
els.btnSettings.addEventListener('click', () => {
  window.api.app.openSettings();
});

els.modalCancel.addEventListener('click', closeModal);
els.modalConfirm.addEventListener('click', submitModal);
els.modal.addEventListener('mousedown', (event) => {
  if (event.target === els.modal) closeModal();
});
els.modalInput.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    closeModal();
    return;
  }
  event.stopPropagation();
  if (event.key === 'Enter') {
    event.preventDefault();
    submitModal();
  }
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    if (!els.modal.classList.contains('hidden')) {
      closeModal();
      return;
    }
    if (!els.ctx.classList.contains('hidden')) {
      closeContextMenu();
      return;
    }
    window.api.panel.hide();
    return;
  }
});

window.addEventListener('click', () => closeContextMenu());
window.addEventListener('contextmenu', (event) => {
  if (event.target.closest && event.target.closest('.cell, .tab')) return;
  event.preventDefault();
  closeContextMenu();
});

// 允许从资源管理器把图片文件直接拖进面板添加
window.addEventListener('dragover', (event) => {
  const types = Array.from((event.dataTransfer && event.dataTransfer.types) || []);
  if (types.includes('Files')) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  }
});
window.addEventListener('drop', async (event) => {
  if (!event.dataTransfer || !event.dataTransfer.files || !event.dataTransfer.files.length) return;
  event.preventDefault();
  const paths = Array.from(event.dataTransfer.files)
    .map((file) => {
      try {
        return window.api.files.getPath(file);
      } catch (err) {
        return '';
      }
    })
    .filter(Boolean);
  if (!paths.length) return;
  const result = await window.api.stickers.addFiles(paths);
  await refresh();
  if (result && result.added > 0) {
    showStatus(`已添加 ${result.added} 张表情`);
  } else if (result && result.errors && result.errors.length) {
    showStatus(result.errors[0], true);
  }
});

window.api.stickers.onChanged(scheduleRefresh);
window.api.panel.onShown(() => {
  closeModal();
  closeContextMenu();
  refresh();
});

refresh();

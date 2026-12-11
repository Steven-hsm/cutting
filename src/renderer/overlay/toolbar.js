'use strict';

(function () {
  const TOOLS = [
    'text',
    'rect',
    'ellipse',
    'arrow',
    'line',
    'pen',
    'highlight',
    'step',
    'mosaic',
    'blur',
  ];

  // 需要显示颜色选项的工具
  const colorTools = new Set(['text', 'rect', 'ellipse', 'arrow', 'line', 'pen', 'highlight', 'step']);
  const shapeTools = new Set(['rect', 'ellipse', 'arrow', 'line', 'pen', 'highlight', 'step']);

  const state = {
    el: null,
    panel: null,
    buttons: {},
    colorGroup: null,
    segShape: null,
    segText: null,
    segBrush: null,
    segBlur: null,
    customColor: null,
  };

  function init() {
    state.el = document.getElementById('toolbar');
    state.panel = document.getElementById('style-panel');
    state.colorGroup = document.getElementById('color-group');
    state.segShape = document.getElementById('seg-shape');
    state.segText = document.getElementById('seg-text');
    state.segBrush = document.getElementById('seg-brush');
    state.segBlur = document.getElementById('seg-blur');
    state.customColor = document.getElementById('custom-color');

    for (const tool of TOOLS) {
      state.buttons[tool] = document.getElementById(`btn-${tool}`);
      state.buttons[tool].addEventListener('click', () => toggleTool(tool));
    }

    state.buttons.undo = document.getElementById('btn-undo');
    state.buttons.redo = document.getElementById('btn-redo');
    state.buttons.ocr = document.getElementById('btn-ocr');
    state.buttons.gif = document.getElementById('btn-gif');
    state.buttons.scroll = document.getElementById('btn-scroll');
    state.buttons.pin = document.getElementById('btn-pin');
    state.buttons.save = document.getElementById('btn-save');
    state.buttons.cancel = document.getElementById('btn-cancel');

    state.buttons.undo.addEventListener('click', () => Editor.undo());
    state.buttons.redo.addEventListener('click', () => Editor.redo());
    state.buttons.ocr.addEventListener('click', () => App.recognizeText());
    state.buttons.gif.addEventListener('click', () => App.startGif());
    state.buttons.scroll.addEventListener('click', () => App.startScroll());
    state.buttons.pin.addEventListener('click', () => App.pin());
    state.buttons.save.addEventListener('click', () => App.confirm());
    state.buttons.cancel.addEventListener('click', () => App.cancelAll());

    // 颜色小圆点在样式面板里（不是工具栏），必须从 panel 里取
    for (const swatch of state.panel.querySelectorAll('#color-group [data-color]')) {
      swatch.addEventListener('click', () => applyColor(swatch.dataset.color));
    }

    state.customColor.addEventListener('input', () => applyColor(state.customColor.value));

    bindSegments(state.segShape, 'width', (value) => Editor.setShapeWidth(Number(value)));
    bindSegments(state.segText, 'font', (value) => Editor.setTextSize(Number(value)));
    bindSegments(state.segBrush, 'brush', (value) => Editor.setBrushSize(Number(value)));
    bindSegments(state.segBlur, 'blur', (value) => Editor.setBlurStrength(Number(value)));
  }

  function bindSegments(group, attr, onPick) {
    for (const button of group.querySelectorAll(`[data-${attr}]`)) {
      button.addEventListener('click', () => {
        onPick(button.dataset[attr]);
        setGroupActive(group, attr, button.dataset[attr]);
      });
    }
  }

  function setGroupActive(group, attr, value) {
    const active = group.querySelector(`[data-${attr}="${value}"]`);
    for (const button of group.querySelectorAll(`[data-${attr}]`)) {
      button.classList.toggle('active', button === active);
    }
  }

  function applyColor(color) {
    Editor.setColor(color);
    syncColor(color);
    const tool = Editor.getTool();
    if (tool && (tool === 'text' || shapeTools.has(tool))) {
      App.setHint(toolHint(tool));
    }
  }

  function syncColor(color) {
    const target = String(color || '').toLowerCase();
    let matched = false;
    for (const swatch of state.colorGroup.querySelectorAll('[data-color]')) {
      const isActive = swatch.dataset.color.toLowerCase() === target;
      swatch.classList.toggle('active', isActive);
      if (isActive) matched = true;
    }
    if (!matched) {
      state.customColor.value = target.startsWith('#') ? target : '#ff3b30';
    }
  }

  function toggleTool(tool) {
    const next = Editor.getTool() === tool ? null : tool;
    // 切换到其它工具前先完成正在输入的文字
    if (next !== 'text' && window.TextBox && TextBox.isOpen()) TextBox.submit();
    setActive(next);
    Editor.setTool(next);
    if (next) App.setHint(toolHint(next));
    Selection.redraw();
    position();
  }

  /** 供快捷键调用：激活指定工具（同工具再次触发则关闭） */
  function activate(tool) {
    if (!TOOLS.includes(tool)) return;
    toggleTool(tool);
  }

  function setActive(tool) {
    for (const name of TOOLS) {
      state.buttons[name].classList.toggle('active', tool === name);
    }

    const showStyle = !!tool;
    state.panel.classList.toggle('hidden', !showStyle);
    if (!showStyle) return;

    // 使用标注工具时收起放大镜，避免遮挡编辑区域
    if (window.Picker) Picker.hide();

    state.colorGroup.classList.toggle('hidden', !colorTools.has(tool));
    state.segShape.classList.toggle('hidden', !shapeTools.has(tool));
    state.segText.classList.toggle('hidden', tool !== 'text');
    state.segBrush.classList.toggle('hidden', tool !== 'mosaic');
    state.segBlur.classList.toggle('hidden', tool !== 'blur');

    syncColor(Editor.getColor());
    position();
  }

  function toolHint(tool) {
    switch (tool) {
      case 'text':
        return '点击选区输入文字 · Ctrl+Enter 完成 · Esc 取消';
      case 'rect':
        return '拖拽绘制矩形 · 滚轮/[ ] 调粗细 · 右键结束';
      case 'ellipse':
        return '拖拽绘制椭圆 · 滚轮/[ ] 调粗细';
      case 'arrow':
        return '拖拽绘制箭头 · Tab 切换直线';
      case 'line':
        return '拖拽绘制直线 · Tab 切换箭头';
      case 'pen':
        return '按住拖动画笔 · Shift 画直线 · 滚轮调笔宽';
      case 'highlight':
        return '按住拖动荧光笔 · Shift 画直线';
      case 'step':
        return '点击放置序号（自动递增）';
      case 'mosaic':
        return '按住拖动涂抹马赛克 · 滚轮调笔刷';
      case 'blur':
        return '拖拽框选模糊区域 · 滚轮调强度';
      default:
        return '可用工具编辑 · Enter 保存 · Esc 重选';
    }
  }

  function refresh() {
    if (state.buttons.undo) state.buttons.undo.disabled = !Editor.canUndo();
    if (state.buttons.redo) state.buttons.redo.disabled = !Editor.canRedo();
  }

  function show() {
    state.el.classList.remove('hidden');
    position();
    refresh();
  }

  function hide() {
    state.el.classList.add('hidden');
  }

  /**
   * 输入文字 / 识图时收起工具栏和样式浮层：
   * 这两类操作会占用整个选区，浮层留在屏幕上仍会挡住可点击/可选择区域。
   * 结束后再恢复，正常选区下浮层本来就在选区外侧。
   */
  let transientHidden = false;

  function setTransientHidden(hidden) {
    if (!state.el || !state.panel) return;
    transientHidden = !!hidden;
    if (hidden) {
      state.el.classList.add('hidden');
      state.panel.classList.add('hidden');
      return;
    }
    if (!App.rect) return;
    state.el.classList.remove('hidden');
    state.panel.classList.toggle('hidden', !Editor.getTool());
    position();
  }

  // 兼容旧调用名
  function setTypingHidden(hidden) {
    setTransientHidden(hidden);
  }

  function isTransientHidden() {
    return transientHidden;
  }

  // 工具栏/样式浮层允许落在选区内的哪些位置。
  // 文字工具会占用整个选区，面板绝不能压在选区内部，否则用户没法在下方输入。
  const TOOLBAR_HEIGHT = 48;
  const PANEL_FALLBACK_WIDTH = 260;

  function estimatePanelSize(tool) {
    if (!state.panel) return { w: 0, h: 0 };
    const wasHidden = state.panel.classList.contains('hidden');
    if (!wasHidden) {
      return { w: state.panel.offsetWidth, h: state.panel.offsetHeight };
    }
    // 隐藏状态 offsetWidth 为 0，用近似尺寸参与布局，避免面板重新出现后遮挡选区
    return {
      w: Math.max(PANEL_FALLBACK_WIDTH, state.el ? state.el.offsetWidth : 0),
      h: tool === 'text' ? 88 : 46,
    };
  }

  function position() {
    const rect = App.rect;
    if (!rect || !state.el) return;

    const tw = state.el.offsetWidth;
    const th = state.el.offsetHeight || TOOLBAR_HEIGHT;
    const tool = Editor.getTool();
    const panelWanted = !!(tool && !state.panel.classList.contains('hidden'));
    const panel = panelWanted ? estimatePanelSize(tool) : { w: 0, h: 0 };
    const margin = 10;
    const gap = 6;
    const screenW = App.dipW;
    const screenH = App.dipH;

    const intersects = (ax, ay, aw, ah, bx, by, bw, bh) =>
      ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
    // 选区四周的控制点/边框拖动带不能被浮层盖住，否则用户无法拖拽调整选区
    const guard = 8;
    const insideRect = (x, y, w, h) =>
      intersects(x, y, w, h, rect.x - guard, rect.y - guard, rect.w + guard * 2, rect.h + guard * 2);
    const clampX = (x, w) => Math.max(margin, Math.min(x, screenW - w - margin));
    const clampY = (y, h) => Math.max(margin, Math.min(y, screenH - h - margin));

    const toolbarCandidates = [];
    const addToolbar = (x, y) => {
      if (x < margin || y < margin || x + tw > screenW - margin || y + th > screenH - margin) return;
      const cx = clampX(x, tw);
      const cy = clampY(y, th);
      if (insideRect(cx, cy, tw, th)) return;
      toolbarCandidates.push({ x: cx, y: cy });
    };

    // 依次尝试：选区下方 → 上方 → 右侧 → 左侧
    addToolbar(rect.x + rect.w - tw, rect.y + rect.h + margin);
    addToolbar(rect.x + rect.w - tw, rect.y - th - margin);
    addToolbar(rect.x + rect.w + margin, rect.y + rect.h - th);
    addToolbar(rect.x + rect.w + margin, rect.y);
    addToolbar(rect.x - tw - margin, rect.y + rect.h - th);
    addToolbar(rect.x - tw - margin, rect.y);

    // 选区几乎占满屏幕（全屏截图）时，上方/下方都没有空间。
    // 此时把工具栏居中放在屏幕底部，尽量让出选区左右两角的控制点。
    if (!toolbarCandidates.length) {
      toolbarCandidates.push({
        x: clampX(rect.x + (rect.w - tw) / 2, tw),
        y: clampY(screenH - th - margin, th),
        fallback: true,
      });
    }

    for (const candidate of toolbarCandidates) {
      let panelPos = null;
      if (panelWanted) {
        panelPos = placePanel(candidate, tw, th, panel, rect, {
          margin,
          gap,
          screenW,
          screenH,
          clampX,
          clampY,
          intersects,
          insideRect,
        });
        if (!panelPos) continue;
      }
      applyPositions(candidate.x, candidate.y, panelPos, candidate.fallback);
      return;
    }

    // 最极端情况：面板也无处可放，仍保证工具栏可用，面板放到离选区最远的一角
    const candidate = toolbarCandidates[0];
    const panelPos = panelWanted
      ? {
          x: clampX(screenW - panel.w - margin, panel.w),
          y: clampY(margin, panel.h),
          arrowTop: false,
        }
      : null;
    applyPositions(candidate.x, candidate.y, panelPos, true);
  }

  function placePanel(candidate, tw, th, panel, rect, ctx) {
    const { margin, gap, screenW, screenH, clampX, clampY, intersects, insideRect } = ctx;
    const test = (px, py, arrowTop) => {
      if (px < margin || py < margin || px + panel.w > screenW - margin || py + panel.h > screenH - margin) {
        return null;
      }
      // 面板不要压在选区里，也不要挡住工具栏
      if (insideRect(px, py, panel.w, panel.h)) return null;
      if (intersects(px, py, panel.w, panel.h, candidate.x, candidate.y, tw, th)) return null;
      return { x: px, y: py, arrowTop };
    };

    // 1) 面板在工具栏靠近选区的一侧（选区下方时面板在工具栏下方；上方时在上方）
    const outwardDown = candidate.y >= rect.y + rect.h;
    if (outwardDown) {
      const pos = test(clampX(candidate.x + tw - panel.w, panel.w), candidate.y + th + gap, true);
      if (pos) return pos;
    } else {
      const pos = test(clampX(candidate.x + tw - panel.w, panel.w), candidate.y - panel.h - gap, false);
      if (pos) return pos;
    }

    // 2) 其他方向
    const options = [
      [candidate.x + tw - panel.w, candidate.y - panel.h - gap, false],
      [candidate.x + tw - panel.w, candidate.y + th + gap, true],
      [candidate.x + tw + gap, candidate.y, true],
      [candidate.x - panel.w - gap, candidate.y, true],
    ];
    for (const [rawX, rawY, arrowTop] of options) {
      const pos = test(clampX(rawX, panel.w), clampY(rawY, panel.h), arrowTop);
      if (pos) return pos;
    }

    // 3) 全屏兜底：放到屏幕顶部/底部另一端
    if (outwardDown) {
      const pos = test(
        clampX(candidate.x + tw - panel.w, panel.w),
        clampY(margin, panel.h),
        false
      );
      if (pos) return pos;
    } else {
      const pos = test(
        clampX(candidate.x + tw - panel.w, panel.w),
        clampY(screenH - panel.h - margin, panel.h),
        true
      );
      if (pos) return pos;
    }
    return null;
  }

  function rectIntersects(a, b) {
    return !!a && !!b && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function applyPositions(left, top, panelPos, fallback) {
    const rect = App.rect;
    state.el.style.left = `${left}px`;
    state.el.style.top = `${top}px`;
    // 与选区重叠时背景不拦截鼠标，避免挡住下方的截图/标注区域
    state.el.classList.toggle(
      'floating-overlap',
      !!rect && rectIntersects({ x: left, y: top, w: state.el.offsetWidth, h: state.el.offsetHeight }, rect)
    );

    if (!panelPos) {
      state.panel.classList.remove('floating-overlap');
      return;
    }
    const pw = state.panel.offsetWidth || panelPos.panelWidth || 0;
    state.panel.style.left = `${panelPos.x}px`;
    state.panel.style.top = `${panelPos.y}px`;
    state.panel.classList.toggle(
      'floating-overlap',
      !!rect &&
        rectIntersects(
          { x: panelPos.x, y: panelPos.y, w: pw, h: state.panel.offsetHeight },
          rect
        )
    );
    const arrowLeft = Math.min(
      Math.max(0, pw - 20),
      Math.max(14, left + state.el.offsetWidth / 2 - panelPos.x - 4)
    );
    state.panel.style.setProperty('--arrow-left', `${arrowLeft}px`);
    state.panel.classList.toggle('arrow-top', !!panelPos.arrowTop);
    state.el.classList.toggle('toolbar-fallback', !!fallback);
  }

  window.Toolbar = {
    init,
    show,
    hide,
    setTransientHidden,
    setTypingHidden,
    isTransientHidden,
    position,
    refresh,
    setActive,
    activate,
    toolHint,
  };
})();

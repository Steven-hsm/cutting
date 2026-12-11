'use strict';

(function () {
  const state = { el: null, open: false, pos: null, suppressBlur: false, keepFocus: false };

  function init() {
    state.el = document.getElementById('textbox');
    state.el.addEventListener('keydown', onKeyDown);
    state.el.addEventListener('input', autoSize);
    state.el.addEventListener('blur', (event) => {
      if (state.suppressBlur || state.keepFocus) return;
      if (!state.open) return;
      // 点工具栏/样式浮层（改颜色、字号）不结束输入，改完把焦点还回文本框
      const next = event.relatedTarget;
      if (next && next.closest && next.closest('#toolbar, #style-panel')) {
        refocus();
        return;
      }
      submit();
    });

    // 点工具栏/样式浮层（改颜色、字号）时不要提交文字，松开鼠标后把焦点还回文本框
    document.addEventListener(
      'pointerdown',
      (event) => {
        if (!state.open) return;
        if (!event.target.closest || !event.target.closest('#toolbar, #style-panel')) return;
        state.keepFocus = true;
      },
      true
    );
    const releaseFocus = () => {
      if (!state.keepFocus) return;
      state.keepFocus = false;
      if (state.open && document.activeElement !== state.el) state.el.focus();
    };
    document.addEventListener('pointerup', releaseFocus, true);
    document.addEventListener('pointercancel', releaseFocus, true);
  }

  function refocus() {
    setTimeout(() => {
      state.keepFocus = false;
      if (state.open) state.el.focus();
    }, 0);
  }

  /** 把当前工具颜色/字号同步到正在输入的文本框，面板上改字号能即时看到效果 */
  function syncStyle() {
    if (!state.open) return;
    applyStyle();
    autoSize();
  }

  function applyStyle() {
    const style = Editor.getTextStyle();
    state.el.style.color = style.color;
    state.el.style.caretColor = style.color;
    state.el.style.fontSize = `${style.fontSize}px`;
    state.el.style.lineHeight = `${style.lineHeight}px`;
  }

  function autoSize() {
    if (!state.open) return;
    state.el.style.height = 'auto';
    state.el.style.height = `${Math.max(28, state.el.scrollHeight)}px`;

    const minWidth = 220;
    const maxWidth = Math.max(
      minWidth,
      Math.min(900, App.dipW - App.rect.x - state.pos.x - 20)
    );
    state.el.style.width = `${minWidth}px`;
    const needed = state.el.scrollWidth + 10;
    state.el.style.width = `${Math.max(minWidth, Math.min(maxWidth, needed))}px`;
  }

  function openAt(x, y) {
    if (state.open) submit();
    state.open = true;
    state.pos = { x, y };
    state.el.value = '';

    // 跟随工具栏选择的文字颜色与字号
    applyStyle();

    state.el.classList.remove('hidden');
    state.el.style.left = `${App.rect.x + x}px`;
    state.el.style.top = `${App.rect.y + y}px`;
    state.el.style.width = '220px';
    state.el.style.height = '28px';
    autoSize();
    // 工具栏保留在选区外侧，输入过程中仍可切换颜色/字号
    setTimeout(() => state.el.focus(), 0);
  }

  function submit() {
    if (!state.open) return;
    const text = state.el.value.replace(/\r/g, '');
    const pos = state.pos;
    state.open = false;
    state.pos = null;
    state.el.classList.add('hidden');
    state.el.value = '';
    if (text.trim() && pos) {
      const style = Editor.getTextStyle();
      Editor.addOp({
        type: 'text',
        x: pos.x,
        y: pos.y,
        text,
        fontSize: style.fontSize,
        lineHeight: style.lineHeight,
        color: style.color,
      });
    }
    if (window.Toolbar) Toolbar.setTypingHidden(false);
  }

  function cancel() {
    if (!state.open) return;
    state.suppressBlur = true;
    state.open = false;
    state.pos = null;
    state.el.classList.add('hidden');
    state.el.value = '';
    if (window.Toolbar) Toolbar.setTypingHidden(false);
    requestAnimationFrame(() => {
      state.suppressBlur = false;
    });
  }

  function isOpen() {
    return state.open;
  }

  function onKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      cancel();
      return;
    }
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      event.stopPropagation();
      submit();
      return;
    }
    event.stopPropagation();
  }

  window.TextBox = { init, openAt, submit, cancel, isOpen, syncStyle };
})();

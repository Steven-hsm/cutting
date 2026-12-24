'use strict';

const els = {
  card: document.getElementById('card'),
  thumb: document.getElementById('thumb'),
  modeIcon: document.getElementById('mode-icon'),
  title: document.getElementById('title'),
  message: document.getElementById('message'),
  hint: document.getElementById('hint'),
};

const MODE_ICONS = {
  prompt: '＋',
  success: '✓',
  info: 'i',
  error: '!',
};

function render(payload) {
  const data = payload && typeof payload === 'object' ? payload : {};
  const mode = data.mode || 'info';
  els.card.dataset.mode = mode;
  els.title.textContent = data.title || '';
  els.message.textContent = data.message || '';
  els.hint.textContent = data.hint || '';
  els.hint.classList.toggle('hidden', !data.hint);

  if (data.thumb) {
    els.thumb.src = data.thumb;
    els.thumb.classList.remove('hidden');
    els.modeIcon.classList.add('hidden');
  } else {
    els.thumb.removeAttribute('src');
    els.thumb.classList.add('hidden');
    els.modeIcon.classList.remove('hidden');
    els.modeIcon.textContent = MODE_ICONS[mode] || 'i';
  }

  // 重新触发入场动画
  els.card.style.animation = 'none';
  // 强制重排后恢复动画
  void els.card.offsetHeight;
  els.card.style.animation = '';
}

window.api.toast.onUpdate(render);

els.card.addEventListener('click', () => {
  window.api.toast.click();
});
els.card.addEventListener('mouseenter', () => {
  window.api.toast.hover(true);
});
els.card.addEventListener('mouseleave', () => {
  window.api.toast.hover(false);
});

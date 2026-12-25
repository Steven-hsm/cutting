'use strict';

(function () {
  const state = {
    init: null,
    stream: null,
    video: null,
    canvas: null,
    ctx: null,
    writer: null,
    timer: 0,
    frameTimer: 0,
    startedAt: 0,
    elapsed: 0,
    finishing: false,
    thumbDataUrl: null,
    width: 0,
    height: 0,
    skippedFrames: 0,
    streamReadyAt: 0,
    firstFrameAt: 0,
    lastCaptureAt: 0,
    captureIntervals: [],
  };

  const timerEl = document.getElementById('timer');
  const sizeEl = document.getElementById('size');
  const statusEl = document.getElementById('status');
  const stopBtn = document.getElementById('btn-stop');

  function formatDuration(ms) {
    const total = Math.floor(ms / 1000);
    const m = String(Math.floor(total / 60)).padStart(2, '0');
    const s = String(total % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function showStatus(text, isError) {
    statusEl.textContent = text;
    statusEl.classList.toggle('error', !!isError);
    statusEl.classList.remove('hidden');
    stopBtn.disabled = true;
  }

  async function start() {
    try {
      state.init = await window.api.recorder.getInit();
    } catch (err) {
      state.init = null;
    }
    if (!state.init) {
      window.api.recorder.cancel();
      return;
    }

    const { fps, maxSeconds } = state.init;
    const video = document.getElementById('video');
    state.video = video;

    let streamReady = false;
    let captureStarted = false;
    let pendingBegin = state.init.startNow
      ? { region: state.init.region, displayBounds: state.init.displayBounds }
      : null;

    const beginCapture = (payload) => {
      if (captureStarted || state.finishing) return;
      captureStarted = true;
      const region = (payload && payload.region) || state.init.region;
      const displayBounds = (payload && payload.displayBounds) || state.init.displayBounds;

      const scaleX = video.videoWidth / displayBounds.width;
      const scaleY = video.videoHeight / displayBounds.height;

      // 源区域（物理像素）
      const sx = Math.round(region.x * scaleX);
      const sy = Math.round(region.y * scaleY);
      const sw = Math.max(2, Math.round(region.w * scaleX));
      const sh = Math.max(2, Math.round(region.h * scaleY));

      // 限制最大宽度，避免 GIF 过大
      const maxWidth = 1000;
      const ratio = Math.min(1, maxWidth / sw);
      const width = Math.max(2, Math.round((sw * ratio) / 2) * 2);
      const height = Math.max(2, Math.round((sh * ratio) / 2) * 2);

      state.width = width;
      state.height = height;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      state.canvas = canvas;
      state.ctx = canvas.getContext('2d', { willReadFrequently: true });

      sizeEl.textContent = `${width}×${height}`;
      state.writer = new GifEncoder.GifWriter(width, height, { fps });
      state.startedAt = performance.now();
      state.elapsed = 0;
      state.streamReadyAt = state.startedAt;
      state.lastCaptureAt = 0;
      state.firstFrameAt = 0;
      state.captureIntervals = [];

      const frameInterval = 1000 / fps;
      let nextFrameAt = state.startedAt;

      // 时间显示单独用 200ms 更新，避免和采帧循环互相影响
      state.timer = setInterval(() => {
        if (state.finishing) return;
        state.elapsed = performance.now() - state.startedAt;
        timerEl.textContent = formatDuration(state.elapsed);
        if (state.elapsed >= maxSeconds * 1000) {
          finish('达到最长录制时间');
        }
      }, 200);

      const capture = () => {
        if (state.finishing) return;
        const now = performance.now();
        if (now < nextFrameAt) {
          state.frameTimer = setTimeout(capture, Math.max(2, nextFrameAt - now));
          return;
        }
        try {
          state.ctx.drawImage(video, sx, sy, sw, sh, 0, 0, width, height);
          const imageData = state.ctx.getImageData(0, 0, width, height);
          if (!state.thumbDataUrl) {
            state.thumbDataUrl = makeThumb(canvas);
          }
          // 按实际采帧间隔写入帧延迟：即使某帧编码耗时较长，GIF 播放时长也与真实时间一致
          const gap = state.lastCaptureAt ? now - state.lastCaptureAt : 0;
          const delay =
            gap > 0
              ? Math.max(2, Math.min(100, Math.round(gap / 10)))
              : Math.max(2, Math.round(frameInterval / 10));
          if (gap > 0) {
            state.captureIntervals.push(Math.round(gap));
            if (state.captureIntervals.length > 120) state.captureIntervals.shift();
          }
          if (!state.firstFrameAt) state.firstFrameAt = now;
          state.writer.addFrame(GifEncoder.quantize(imageData), delay);
          state.lastCaptureAt = now;
        } catch (err) {
          state.skippedFrames += 1;
        }
        // 固定节拍推进；如果编码耗时超过一帧，立即追下一帧但不会补发 burst
        nextFrameAt += frameInterval;
        if (nextFrameAt < performance.now()) nextFrameAt = performance.now() + 2;
        state.frameTimer = setTimeout(capture, Math.max(2, nextFrameAt - performance.now()));
      };
      // 等选区边框/控制条完成首帧显示后再采第一帧，避免开头丢拍
      state.frameTimer = setTimeout(capture, 100);
    };

    const handleBegin = (payload) => {
      if (captureStarted) return;
      pendingBegin = payload || {
        region: state.init.region,
        displayBounds: state.init.displayBounds,
      };
      if (streamReady) beginCapture(pendingBegin);
    };
    if (window.api.recorder.onBegin) window.api.recorder.onBegin(handleBegin);

    let stream = null;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: Math.min(30, fps + 10) },
        audio: false,
      });
    } catch (err) {
      showStatus(`无法开始屏幕捕获：${err && err.message ? err.message : err}`, true);
      setTimeout(() => window.api.recorder.cancel(), 1800);
      return;
    }

    state.stream = stream;
    video.srcObject = stream;
    await video.play();
    streamReady = true;
    if (pendingBegin) beginCapture(pendingBegin);
  }

  function makeThumb(canvas) {
    const maxWidth = 320;
    const ratio = Math.min(1, maxWidth / canvas.width);
    const thumb = document.createElement('canvas');
    thumb.width = Math.max(1, Math.round(canvas.width * ratio));
    thumb.height = Math.max(1, Math.round(canvas.height * ratio));
    thumb.getContext('2d').drawImage(canvas, 0, 0, thumb.width, thumb.height);
    return thumb.toDataURL('image/png');
  }

  async function finish(reason) {
    if (state.finishing || !state.writer) return;
    state.finishing = true;
    stopBtn.disabled = true;
    clearInterval(state.timer);
    if (state.frameTimer) {
      clearTimeout(state.frameTimer);
      state.frameTimer = 0;
    }
    timerEl.textContent = formatDuration(performance.now() - state.startedAt);
    showStatus(reason || '正在生成 GIF…');

    try {
      if (state.stream) {
        for (const track of state.stream.getTracks()) track.stop();
      }

      if (!state.writer.frameCount) {
        showStatus('没有捕获到画面', true);
        setTimeout(() => window.api.recorder.cancel(), 1500);
        return;
      }

      const blob = state.writer.finish();
      const buffer = await blob.arrayBuffer();

      showStatus(`正在保存 GIF（${state.writer.frameCount} 帧）…`);

      const result = await window.api.recorder.finish({
        gif: buffer,
        thumb: state.thumbDataUrl,
        width: state.width,
        height: state.height,
        durationMs: Math.round(performance.now() - state.startedAt),
        frames: state.writer.frameCount,
      });

      if (!result || !result.ok) {
        showStatus(`保存失败：${(result && result.error) || '未知错误'}`, true);
        setTimeout(() => window.api.recorder.cancel(), 2200);
      }
    } catch (err) {
      showStatus(`生成失败：${err && err.message ? err.message : err}`, true);
      setTimeout(() => window.api.recorder.cancel(), 2200);
    }
  }

  function stop() {
    finish('正在生成 GIF…');
  }

  stopBtn.addEventListener('click', stop);
  // 控制条隐藏时由主进程的全局 Esc 触发停止
  if (window.api.recorder.onStop) window.api.recorder.onStop(stop);
  window.__recorderStats = () => ({
    startedAt: state.startedAt,
    streamReadyAt: state.streamReadyAt,
    firstFrameAt: state.firstFrameAt,
    lastCaptureAt: state.lastCaptureAt,
    frames: state.writer ? state.writer.frameCount : 0,
    skippedFrames: state.skippedFrames,
    captureIntervals: state.captureIntervals.slice(),
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      stop();
    }
  });

  start().catch((err) => {
    showStatus(`录制失败：${err && err.message ? err.message : err}`, true);
    setTimeout(() => window.api.recorder.cancel(), 2000);
  });
})();

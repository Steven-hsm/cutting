'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const featureDir = path.join(__dirname, 'features');
const FPS = 30;
const INTRO = 0.45;
const GAP = 0.28;
const OUTRO = 0.55;

function wavDuration(file) {
  const buf = fs.readFileSync(file);
  let offset = 12;
  let byteRate = 0;
  let dataSize = 0;
  while (offset + 8 <= buf.length) {
    const id = buf.toString('ascii', offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    if (id === 'fmt ') byteRate = buf.readUInt32LE(offset + 16);
    if (id === 'data') {
      dataSize = Math.min(size, buf.length - offset - 8);
      break;
    }
    offset += 8 + size + (size % 2);
  }
  if (!byteRate || !dataSize) throw new Error(`无法读取 WAV 时长: ${file}`);
  return dataSize / byteRate;
}

function displayText(text) {
  return String(text)
    .replace(/G I F/g, 'GIF')
    .replace(/(^|[^A-Za-z])F 一/g, '$1F1')
    .replace(/(^|[^A-Za-z])F 二/g, '$1F2')
    .replace(/(^|[^A-Za-z])F 三/g, '$1F3')
    .replace(/Control/g, 'Ctrl')
    .replace(/Git Hub/g, 'GitHub')
    .replace(/Steven H S M/g, 'Steven-hsm');
}

function stamp(seconds) {
  const ms = Math.round(seconds * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  const pad = (n, len = 2) => String(n).padStart(len, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(r, 3)}`;
}

const files = fs
  .readdirSync(featureDir)
  .filter((name) => name.endsWith('.json'))
  .sort();

const allTimelines = {};
const summary = [];

for (const file of files) {
  const script = JSON.parse(fs.readFileSync(path.join(featureDir, file), 'utf8'));
  const scenes = [];
  let cursor = 0;
  for (const scene of script.scenes) {
    const start = cursor;
    const segments = [];
    let local = INTRO;
    for (let i = 0; i < scene.segments.length; i += 1) {
      const seg = scene.segments[i];
      const text = typeof seg === 'string' ? seg : seg.text;
      const audioFile = `audio/feat-${script.slug}-${scene.id}-${i + 1}.wav`;
      const seconds = wavDuration(path.join(root, 'public', audioFile));
      segments.push({
        text: displayText(text),
        rawText: text,
        file: audioFile,
        start: Number(local.toFixed(3)),
        duration: Number(seconds.toFixed(3)),
      });
      local += seconds + GAP;
    }
    const durationFrames = Math.ceil((local - GAP + OUTRO) * FPS);
    const durationSeconds = durationFrames / FPS;
    const sceneData = { ...(scene.data || {}) };
    sceneData.segmentStarts = segments.map((s) => s.start);
    scenes.push({
      id: scene.id,
      component: scene.component,
      data: sceneData,
      startFrame: Math.round(start * FPS),
      durationFrames,
      start: Number(start.toFixed(3)),
      duration: Number(durationSeconds.toFixed(3)),
      segments,
    });
    cursor += durationSeconds;
  }
  const timeline = {
    slug: script.slug,
    title: script.title,
    episode: script.episode,
    fps: FPS,
    width: 1080,
    height: 1920,
    totalFrames: Math.ceil(cursor * FPS),
    totalSeconds: Number(cursor.toFixed(3)),
    scenes,
  };
  allTimelines[script.slug] = timeline;

  // SRT
  let index = 0;
  const blocks = [];
  for (const scene of scenes) {
    for (const seg of scene.segments) {
      index += 1;
      const start = scene.start + seg.start;
      const end = start + seg.duration;
      blocks.push(`${index}\n${stamp(start)} --> ${stamp(end)}\n${seg.text}\n`);
    }
  }
  const srtDir = path.join(root, 'out', 'features');
  fs.mkdirSync(srtDir, { recursive: true });
  fs.writeFileSync(path.join(srtDir, `${script.slug}.srt`), blocks.join('\n'), 'utf8');

  summary.push({
    slug: script.slug,
    title: script.title,
    totalSeconds: timeline.totalSeconds,
    scenes: scenes.map((s) => ({ id: s.id, duration: s.duration })),
  });
}

fs.writeFileSync(
  path.join(root, 'src', 'feature-timelines.json'),
  JSON.stringify(allTimelines, null, 2),
  'utf8'
);
console.log(JSON.stringify(summary, null, 2));

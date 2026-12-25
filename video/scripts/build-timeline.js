'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const script = JSON.parse(fs.readFileSync(path.join(__dirname, 'script.json'), 'utf8'));
const FPS = 30;
const INTRO = 0.45;
const GAP = 0.28;
const OUTRO = 0.55;

function duration(file) {
  const buf = fs.readFileSync(file);
  // RIFF WAVE：定位 fmt 块取 byteRate，定位 data 块取数据长度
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

const scenes = [];
let cursor = 0;
for (const scene of script.scenes) {
  const start = cursor;
  const segments = [];
  let local = INTRO;
  for (let i = 0; i < scene.segments.length; i += 1) {
    const file = `audio/voice-${scene.id}-${i + 1}.wav`;
    const seconds = duration(path.join(root, 'public', file));
    segments.push({
      text: scene.segments[i],
      file,
      start: Number(local.toFixed(3)),
      duration: Number(seconds.toFixed(3)),
    });
    local += seconds + GAP;
  }
  const durationFrames = Math.ceil((local - GAP + OUTRO) * FPS);
  const durationSeconds = durationFrames / FPS;
  scenes.push({
    id: scene.id,
    startFrame: Math.round(start * FPS),
    durationFrames,
    start: Number(start.toFixed(3)),
    duration: Number(durationSeconds.toFixed(3)),
    segments,
  });
  cursor += durationSeconds;
}
const timeline = {
  fps: FPS,
  width: 1080,
  height: 1920,
  totalFrames: Math.ceil(cursor * FPS),
  totalSeconds: Number(cursor.toFixed(3)),
  scenes,
};
fs.writeFileSync(path.join(root, 'src', 'timeline.json'), JSON.stringify(timeline, null, 2));
console.log(JSON.stringify(timeline.scenes.map((s) => ({ id: s.id, start: s.start, duration: s.duration, segments: s.segments.map((x) => x.duration) })), null, 2));
console.log('TOTAL', timeline.totalSeconds, 'seconds,', timeline.totalFrames, 'frames');

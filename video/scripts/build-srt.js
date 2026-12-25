'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const timeline = JSON.parse(fs.readFileSync(path.join(root, 'src', 'timeline.json'), 'utf8'));

function display(text) {
  return text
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

let index = 0;
const blocks = [];
for (const scene of timeline.scenes) {
  for (const seg of scene.segments) {
    index += 1;
    const start = scene.start + seg.start;
    const end = start + seg.duration;
    blocks.push(`${index}\n${stamp(start)} --> ${stamp(end)}\n${display(seg.text)}\n`);
  }
}
const out = path.join(root, 'out', 'captions.srt');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, blocks.join('\n'), 'utf8');
console.log('wrote', out, index, 'captions');

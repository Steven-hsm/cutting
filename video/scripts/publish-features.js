'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'out', 'features');
const coverDir = path.join(outDir, 'covers');
const distDir = path.join(root, '..', 'dist', 'video', 'features');

const episodes = [
  { slug: 'screenshot', file: '01-截图与标注' },
  { slug: 'record', file: '02-GIF录屏与长截图' },
  { slug: 'collect', file: '03-表情包收藏' },
  { slug: 'panel', file: '04-表情包面板与分组' },
  { slug: 'ocr', file: '05-OCR与贴图' },
  { slug: 'settings', file: '06-截图历史与效率设置' },
];

fs.mkdirSync(coverDir, { recursive: true });
fs.mkdirSync(distDir, { recursive: true });

function run(cmd, args) {
  execFileSync(cmd, args, { stdio: 'inherit' });
}

const manifest = [];
for (const ep of episodes) {
  const src = path.join(outDir, `${ep.slug}.mp4`);
  if (!fs.existsSync(src)) {
    console.warn(`[skip] ${ep.slug}: missing ${src}`);
    continue;
  }
  const mp4 = path.join(distDir, `${ep.file}.mp4`);
  console.log(`[publish] ${ep.slug} -> ${path.basename(mp4)}`);
  // 统一为 yuv420p (tv range) + faststart，兼容抖音/剪辑软件
  run('ffmpeg', [
    '-y',
    '-hide_banner',
    '-loglevel',
    'error',
    '-i',
    src,
    '-vf',
    'scale=out_range=tv,format=yuv420p',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '19',
    '-color_range',
    'tv',
    '-colorspace',
    'bt709',
    '-c:a',
    'copy',
    '-movflags',
    '+faststart',
    mp4,
  ]);
  const cover = path.join(distDir, `${ep.file}-封面.png`);
  run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-ss', '2.2', '-i', src, '-frames:v', '1', cover]);
  fs.copyFileSync(cover, path.join(coverDir, `${ep.slug}.png`));
  const srt = path.join(outDir, `${ep.slug}.srt`);
  if (fs.existsSync(srt)) fs.copyFileSync(srt, path.join(distDir, `${ep.file}.srt`));
  manifest.push({
    episode: ep.file.slice(0, 2),
    slug: ep.slug,
    title: ep.file.slice(3),
    video: `${ep.file}.mp4`,
    cover: `${ep.file}-封面.png`,
    srt: `${ep.file}.srt`,
  });
}

fs.copyFileSync(
  path.join(__dirname, 'features', 'publish-copy.md'),
  path.join(distDir, '发布文案与说明.md')
);
fs.writeFileSync(path.join(distDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
console.log(`[publish] done -> ${distDir}`);

# Cutting 抖音宣传视频

- 成片：`out/cutting-promo.mp4`（1080 × 1920，30 fps，约 54 秒，H.264 + AAC）
- 封面：`out/cover.png`
- 字幕：`out/captions.srt`
- 旁白稿：`scripts/script.json`
- 背景音乐 / 音效：`scripts/make-music.py` 生成（原创合成，无第三方版权素材）
- 画面：Remotion 代码渲染，`src/scenes.tsx` 按场景组织

## 发布文案建议

### 标题 / 文案

**版本一（痛点型）**

> 截图、存表情包，还在来回切窗口？试试这个 Windows 效率神器 Cutting：F1 截图、Ctrl+F1 录屏、Alt+F2 唤出表情面板，点一下自动复制，Ctrl+V 直接粘贴。绿色免安装，数据全在本机。

**版本二（功能型）**

> 一个工具搞定 Windows 截图 + 表情包：框选标注、马赛克、OCR 识字、GIF 录屏、贴图对照、三种方式收藏表情包、拖拽分组、快捷键可视化修改。免费开源，自取 👇

**版本三（短平快）**

> 截图 + 表情包，一个工具全搞定。Windows 免费开源小工具 Cutting，点一下表情就能粘贴，GIF 还能保留动画。

### 话题标签

`#效率工具 #Windows软件 #截图工具 #表情包 #开源软件 #电脑技巧 #办公效率 #软件推荐`

### 评论区置顶

> 项目免费开源：GitHub 搜索 `Steven-hsm/cutting`，Releases 里下载 `Cutting-Portable-0.2.4.exe` 即可，免安装、免管理员权限。觉得好用点个 Star 支持一下 ⭐

## 视频结构

| 时间 | 场景 | 内容 |
| --- | --- | --- |
| 0–7.6s | 痛点 / 亮相 | 截图、存表情包来回切窗口 → Cutting 一个工具全搞定 |
| 7.6–15.6s | 截图 | F1 框选标注、打码、OCR；Ctrl+P 贴屏对照 |
| 15.6–21.4s | 录屏 | Ctrl+F1 框选，1 秒倒计时，GIF 保存并复制 |
| 21.4–30.4s | 表情包收藏 | 右键图片文件 / 复制图片点提示 / Alt+F3 截图入库 |
| 30.4–40.1s | 表情面板 | Alt+F2 唤出，点击自动复制，Ctrl+V 粘贴；透明背景与 GIF 动画保留 |
| 40.1–45.0s | 分组与设置 | 拖拽分组、右键管理、快捷键可视化修改与冲突回退 |
| 45.0–54.4s | 收尾 | 绿色免安装、数据本机、免费开源、GitHub 仓库与 Star |

## 重新生成

```bash
cd video

# 1. 生成旁白（Windows 自带中文语音，首次运行会生成 public/audio/voice-*.wav）
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/make-voice.ps1

# 2. 按旁白时长生成时间线 src/timeline.json
node scripts/build-timeline.js

# 3. 生成背景音乐与音效（需要 Python + numpy）
python scripts/make-music.py 54.6

# 4. 生成字幕
node scripts/build-srt.js

# 5. 渲染成片（使用本机 Chrome）
npx remotion render src/index.ts CuttingPromo out/cutting-promo.mp4 ^
  --codec=h264 --crf=19 --concurrency=4 ^
  --browser-executable="C:\Program Files\Google\Chrome\Application\chrome.exe"

# 6. 渲染封面（第 170 帧）
npx remotion still src/index.ts CuttingPromo out/cover.png --frame=170 ^
  --browser-executable="C:\Program Files\Google\Chrome\Application\chrome.exe"
```

> 修改旁白后重新执行第 1–3 步即可，场景时长和字幕会自动跟随旁白时长调整。

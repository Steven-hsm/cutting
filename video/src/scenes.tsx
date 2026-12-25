import React from 'react';
import {
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { colors, font } from './theme';
import { Cursor, GradientText, KeyCap, Pill, SceneShell } from './components';

const clamp = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const };

const fade = (frame: number, start: number, duration = 12) =>
  interpolate(frame, [start, start + duration], [0, 1], clamp);

const slideUp = (frame: number, start: number, distance = 30, duration = 14) =>
  interpolate(frame, [start, start + duration], [distance, 0], clamp);

const pop = (frame: number, start: number, fps: number) =>
  spring({
    frame: frame - start,
    fps,
    config: { damping: 12, stiffness: 190, mass: 0.7 },
  });

const Chip: React.FC<{ label: string; color?: string; active?: boolean }> = ({
  label,
  color = colors.blue,
  active = false,
}) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 8,
      padding: '12px 22px',
      borderRadius: 16,
      border: `1px solid ${active ? color : 'rgba(255,255,255,0.12)'}`,
      background: active ? `${color}2a` : 'rgba(255,255,255,0.05)',
      color: active ? '#ffffff' : '#cdd4e5',
      fontSize: 30,
      fontWeight: 700,
      fontFamily: font,
      letterSpacing: 0.5,
    }}
  >
    {label}
  </div>
);

const Heading: React.FC<{
  kicker?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ kicker, title, subtitle, style }) => (
  <div
    style={{
      position: 'absolute',
      top: 150,
      left: 70,
      right: 70,
      textAlign: 'center',
      fontFamily: font,
      ...style,
    }}
  >
    {kicker ? (
      <div
        style={{
          display: 'inline-flex',
          padding: '8px 20px',
          borderRadius: 999,
          background: 'rgba(255,255,255,0.07)',
          border: '1px solid rgba(255,255,255,0.12)',
          color: colors.muted,
          fontSize: 26,
          fontWeight: 700,
          letterSpacing: 2,
          marginBottom: 18,
        }}
      >
        {kicker}
      </div>
    ) : null}
    <div
      style={{
        fontSize: 78,
        fontWeight: 900,
        lineHeight: 1.18,
        letterSpacing: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexWrap: 'wrap',
        gap: '0 14px',
      }}
    >
      {title}
    </div>
    {subtitle ? (
      <div
        style={{
          marginTop: 16,
          fontSize: 36,
          fontWeight: 700,
          color: colors.muted,
          lineHeight: 1.4,
        }}
      >
        {subtitle}
      </div>
    ) : null}
  </div>
);

/* ------------------------------------------------------------------ */
/* Scene 1: Hook                                                       */
/* ------------------------------------------------------------------ */
export const HookScene: React.FC<{ durationInFrames: number }> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const phase2Start = Math.round(4.15 * fps);
  const phase2 = fade(frame, phase2Start, 14);
  const phase1 = 1 - phase2;

  const cardA = interpolate(frame, [0, 18], [0, 1], clamp);
  const floatA = Math.sin(frame / 22) * 12;
  const floatB = Math.cos(frame / 25) * 14;

  return (
    <SceneShell durationInFrames={durationInFrames}>
      {/* phase 1: problem */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: phase1,
          transform: `scale(${interpolate(phase1, [0, 1], [1, 0.94])})`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 220,
            left: 70,
            right: 70,
            textAlign: 'center',
            fontFamily: font,
          }}
        >
          <Pill color={colors.coral} style={{ fontSize: 28 }}>
            每天都要用的效率工具
          </Pill>
          <div style={{ marginTop: 34, fontSize: 74, fontWeight: 900, lineHeight: 1.25 }}>
            截图 · 存表情包
          </div>
          <div
            style={{
              marginTop: 14,
              fontSize: 92,
              fontWeight: 900,
              lineHeight: 1.2,
              color: '#fff',
              textShadow: '0 8px 30px rgba(255,122,138,0.28)',
            }}
          >
            还在<span style={{ color: colors.coral }}>来回切窗口</span>？
          </div>
        </div>

        {/* two crossed windows */}
        <div
          style={{
            position: 'absolute',
            left: 110 + (1 - cardA) * -420,
            top: 650 + floatA,
            width: 520,
            height: 360,
            borderRadius: 26,
            background: 'linear-gradient(160deg, #242a3d, #181c29)',
            border: '1px solid rgba(255,255,255,0.13)',
            boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
            padding: 24,
            transform: 'rotate(-6deg)',
            fontFamily: font,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <div style={{ width: 16, height: 16, borderRadius: 8, background: colors.green }} />
            <span style={{ fontSize: 26, fontWeight: 800, color: '#e8ecf6' }}>聊天窗口</span>
            <span style={{ marginLeft: 'auto', fontSize: 20, color: colors.muted }}>微信 / QQ</span>
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            {['这张图好好笑 😂', '表情包发我一份', '快，再来一张！'].map((text, i) => (
              <div
                key={text}
                style={{
                  alignSelf: i % 2 === 0 ? 'flex-start' : 'flex-end',
                  padding: '14px 20px',
                  borderRadius: 18,
                  background: i % 2 === 0 ? '#2b3348' : '#3b6ef5',
                  color: '#fff',
                  fontSize: 26,
                  fontWeight: 600,
                }}
              >
                {text}
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            left: 430 + (1 - cardA) * 420,
            top: 890 + floatB,
            width: 540,
            height: 390,
            borderRadius: 26,
            background: 'linear-gradient(160deg, #2a2233, #1a1624)',
            border: '1px solid rgba(255,122,138,0.35)',
            boxShadow: '0 24px 60px rgba(0,0,0,0.55)',
            padding: 24,
            transform: 'rotate(5deg)',
            fontFamily: font,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <Img src={staticFile('images/icon.png')} style={{ width: 34, height: 34, borderRadius: 9 }} />
            <span style={{ fontSize: 26, fontWeight: 800, color: '#e8ecf6' }}>截图工具</span>
            <span style={{ marginLeft: 'auto', fontSize: 20, color: colors.coral }}>F1</span>
          </div>
          <div
            style={{
              height: 250,
              borderRadius: 16,
              background: 'linear-gradient(135deg, #3a2a44, #252033)',
              border: '2px dashed rgba(255,122,138,0.55)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              gap: 10,
              color: '#f0c9d2',
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            <span style={{ fontSize: 58 }}>✂️</span>
            截图 → 保存 → 复制 → 发送
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            top: 1350,
            left: 0,
            right: 0,
            textAlign: 'center',
            fontFamily: font,
            fontSize: 32,
            fontWeight: 700,
            color: colors.muted,
          }}
        >
          截图、保存、发消息、找表情包……
          <br />
          <span style={{ color: '#fff' }}>每天来回切换，太麻烦了</span>
        </div>
      </div>

      {/* phase 2: solution */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: phase2,
          transform: `translateY(${(1 - phase2) * 40}px) scale(${0.94 + phase2 * 0.06})`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 190,
            left: 0,
            right: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            fontFamily: font,
          }}
        >
          <div
            style={{
              width: 190,
              height: 190,
              borderRadius: 48,
              overflow: 'hidden',
              boxShadow: '0 24px 70px rgba(255,122,138,0.45)',
              border: '1px solid rgba(255,255,255,0.18)',
              transform: `scale(${0.8 + pop(frame, phase2Start, fps) * 0.2})`,
            }}
          >
            <Img src={staticFile('images/icon.png')} style={{ width: '100%', height: '100%' }} />
          </div>
          <div
            style={{
              marginTop: 34,
              fontSize: 172,
              fontWeight: 900,
              lineHeight: 1,
              letterSpacing: 2,
              background: `linear-gradient(110deg, ${colors.orange} 0%, ${colors.coral} 55%, #ff5f8f 100%)`,
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            Cutting
          </div>
          <div style={{ marginTop: 26, fontSize: 70, fontWeight: 900, lineHeight: 1.3 }}>
            截图 + 表情包
          </div>
          <div style={{ marginTop: 8, fontSize: 76, fontWeight: 900, lineHeight: 1.3 }}>
            <GradientText>一个工具全搞定</GradientText>
          </div>

          <div
            style={{
              marginTop: 62,
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: 20,
              maxWidth: 920,
            }}
          >
            {[
              { key: 'F1', label: '随手截图' },
              { key: 'Ctrl+F1', label: 'GIF 录屏' },
              { key: 'Alt+F2', label: '表情面板' },
              { key: 'Alt+F3', label: '截图收藏' },
            ].map((item, i) => (
              <div
                key={item.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  padding: '16px 22px',
                  borderRadius: 18,
                  background: 'rgba(255,255,255,0.055)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  opacity: fade(frame, phase2Start + 16 + i * 5, 12),
                  transform: `translateY(${slideUp(frame, phase2Start + 16 + i * 5, 24)}px)`,
                }}
              >
                <KeyCap size={28}>{item.key}</KeyCap>
                <span style={{ fontSize: 34, fontWeight: 800, color: '#eef2fb' }}>{item.label}</span>
              </div>
            ))}
          </div>

          <div
            style={{
              marginTop: 52,
              fontSize: 30,
              fontWeight: 700,
              color: colors.muted,
              letterSpacing: 2,
            }}
          >
            Windows 10 / 11 · 绿色免安装 · 数据全在本机
          </div>
        </div>
      </div>
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 2: Screenshot                                                 */
/* ------------------------------------------------------------------ */
export const ScreenshotScene: React.FC<{ durationInFrames: number }> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const phase2Start = Math.round(4.15 * fps);
  const phase2 = fade(frame, phase2Start, 14);
  const phase1 = 1 - phase2;

  const draw = spring({
    frame: frame - 8,
    fps,
    config: { damping: 18, stiffness: 120, mass: 0.9 },
  });
  const selW = 420 * draw;
  const selH = 280 * draw;
  const toolbar = fade(frame, 48, 10);
  const pinned = pop(frame, phase2Start + 8, fps);

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <Heading
        kicker="01 · 截图"
        title={
          <>
            <KeyCap size={46}>F1</KeyCap>
            <span>随手截图</span>
          </>
        }
        subtitle="框选 · 标注 · 打码 · 识别文字"
      />

      {/* phase 1: screenshot selection */}
      <div style={{ position: 'absolute', inset: 0, opacity: phase1 }}>
        <div
          style={{
            position: 'absolute',
            left: 70,
            top: 430,
            width: 940,
            height: 660,
            borderRadius: 24,
            background: 'linear-gradient(180deg, #f7f9fd, #e9eef7)',
            boxShadow: '0 28px 70px rgba(0,0,0,0.5)',
            overflow: 'hidden',
            fontFamily: font,
          }}
        >
          {/* window bar */}
          <div
            style={{
              height: 56,
              background: '#ffffff',
              borderBottom: '1px solid #dce3ef',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '0 20px',
            }}
          >
            <span style={{ width: 14, height: 14, borderRadius: 7, background: '#ff5f57' }} />
            <span style={{ width: 14, height: 14, borderRadius: 7, background: '#febc2e' }} />
            <span style={{ width: 14, height: 14, borderRadius: 7, background: '#28c840' }} />
            <span style={{ marginLeft: 14, fontSize: 20, color: '#7a8499', fontWeight: 700 }}>
              项目周报.docx
            </span>
          </div>
          {/* document body */}
          <div style={{ padding: '34px 44px', color: '#26324a' }}>
            <div style={{ fontSize: 34, fontWeight: 900, color: '#18233a' }}>本周项目进展</div>
            <div style={{ marginTop: 8, fontSize: 20, color: '#7b869c' }}>2026 / 12 / 24 · 产品与研发周会</div>
            <div
              style={{
                marginTop: 26,
                display: 'flex',
                gap: 18,
              }}
            >
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  style={{
                    flex: 1,
                    height: 130,
                    borderRadius: 14,
                    background: n === 2 ? '#e8f0ff' : '#f0f3fa',
                    padding: '16px 18px',
                  }}
                >
                  <div style={{ fontSize: 18, color: '#7b869c', fontWeight: 700 }}>指标 {n}</div>
                  <div style={{ fontSize: 38, fontWeight: 900, color: n === 2 ? '#3b6ef5' : '#26324a' }}>
                    {['86%', '12.4k', '+32%'][n - 1]}
                  </div>
                  <div style={{ marginTop: 8, height: 10, borderRadius: 5, background: '#d9e1ef' }}>
                    <div
                      style={{
                        width: ['72%', '58%', '85%'][n - 1],
                        height: '100%',
                        borderRadius: 5,
                        background: ['#4ee0a3', '#5b8dff', '#ffb36b'][n - 1],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
            {[90, 76, 84, 60].map((w, i) => (
              <div
                key={i}
                style={{
                  marginTop: i === 0 ? 28 : 14,
                  height: 14,
                  borderRadius: 7,
                  width: `${w}%`,
                  background: '#dfe6f1',
                }}
              />
            ))}
          </div>

          {/* selection */}
          <div
            style={{
              position: 'absolute',
              left: 250,
              top: 190,
              width: selW,
              height: selH,
              border: '3px solid #3b82f6',
              borderRadius: 4,
              boxShadow: '0 0 0 999px rgba(8,12,22,0.48)',
              background: 'rgba(59,130,246,0.04)',
              opacity: draw > 0.02 ? 1 : 0,
            }}
          >
            {[
              { left: -6, top: -6 },
              { left: '50%', top: -6 },
              { right: -6, top: -6 },
              { left: -6, top: '50%' },
              { right: -6, top: '50%' },
              { left: -6, bottom: -6 },
              { left: '50%', bottom: -6 },
              { right: -6, bottom: -6 },
            ].map((pos, i) => (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  width: 12,
                  height: 12,
                  borderRadius: 3,
                  background: '#ffffff',
                  border: '2px solid #3b82f6',
                  transform: 'translate(-50%, -50%)',
                  ...pos,
                }}
              />
            ))}
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: -46,
                padding: '6px 14px',
                borderRadius: 8,
                background: '#3b82f6',
                color: '#fff',
                fontSize: 22,
                fontWeight: 800,
                whiteSpace: 'nowrap',
              }}
            >
              {Math.round(selW)} × {Math.round(selH)}
            </div>
          </div>
        </div>

        {/* toolbar */}
        <div
          style={{
            position: 'absolute',
            left: 120,
            top: 1122,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '14px 18px',
            borderRadius: 20,
            background: '#20242f',
            border: '1px solid rgba(255,255,255,0.14)',
            boxShadow: '0 18px 40px rgba(0,0,0,0.5)',
            opacity: toolbar,
            transform: `translateY(${slideUp(frame, 48, 20)}px)`,
          }}
        >
          {['T', '□', '○', '↗', '✎', '▦', '◍'].map((icon, i) => (
            <div
              key={i}
              style={{
                width: 58,
                height: 54,
                borderRadius: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: i === 0 ? '#3b6ef5' : 'rgba(255,255,255,0.06)',
                color: i === 0 ? '#fff' : '#cdd4e5',
                fontSize: 30,
                fontWeight: 800,
                fontFamily: font,
              }}
            >
              {icon}
            </div>
          ))}
          <div
            style={{
              marginLeft: 6,
              padding: '10px 18px',
              borderRadius: 12,
              background: 'rgba(79,214,255,0.16)',
              color: colors.cyan,
              fontSize: 26,
              fontWeight: 800,
            }}
          >
            识图
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            top: 1230,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            gap: 16,
            flexWrap: 'wrap',
            padding: '0 60px',
            opacity: fade(frame, 62, 12),
          }}
        >
          <Chip label="文字标注" active />
          <Chip label="马赛克打码" />
          <Chip label="离线 OCR" />
          <Chip label="截图美化" />
        </div>
      </div>

      {/* phase 2: pin to screen */}
      <div style={{ position: 'absolute', inset: 0, opacity: phase2 }}>
        <div
          style={{
            position: 'absolute',
            left: 70,
            top: 430,
            width: 430,
            height: 600,
            borderRadius: 22,
            background: 'linear-gradient(180deg, #f7f9fd, #e9eef7)',
            boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
            padding: '30px 28px',
            color: '#26324a',
            fontFamily: font,
            transform: `translateX(${(1 - phase2) * -60}px) rotate(-2deg)`,
          }}
        >
          <div style={{ fontSize: 26, fontWeight: 900, color: '#18233a' }}>项目周报.docx</div>
          <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[90, 70, 82, 62, 76, 54, 68].map((w, i) => (
              <div
                key={i}
                style={{ height: 13, width: `${w}%`, borderRadius: 7, background: '#dfe6f1' }}
              />
            ))}
          </div>
          <div
            style={{
              marginTop: 26,
              height: 140,
              borderRadius: 14,
              background: '#e8f0ff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 54,
              fontWeight: 900,
              color: '#3b6ef5',
            }}
          >
            86%
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            left: 470,
            top: 500,
            width: 540,
            height: 500,
            borderRadius: 24,
            overflow: 'hidden',
            background: 'linear-gradient(160deg, #2b3247, #1c2130)',
            border: '2px solid rgba(91,141,255,0.65)',
            boxShadow: '0 30px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(91,141,255,0.25)',
            transform: `scale(${0.72 + pinned * 0.28}) rotate(${2 - pinned * 2}deg)`,
            opacity: pinned,
            fontFamily: font,
          }}
        >
          <div
            style={{
              height: 52,
              padding: '0 18px',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              background: '#262d42',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <span style={{ fontSize: 22, color: colors.cyan, fontWeight: 800 }}>📌 贴图中</span>
            <span style={{ marginLeft: 'auto', fontSize: 20, color: colors.muted }}>置顶显示</span>
          </div>
          <div
            style={{
              height: 448,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 150,
            }}
          >
            📊
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            top: 1130,
            left: 0,
            right: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 18,
            fontFamily: font,
            opacity: fade(frame, phase2Start + 12, 12),
          }}
        >
          <KeyCap size={38}>Ctrl</KeyCap>
          <span style={{ fontSize: 44, color: colors.muted, fontWeight: 800 }}>+</span>
          <KeyCap size={38}>P</KeyCap>
          <span style={{ marginLeft: 12, fontSize: 42, fontWeight: 800, color: '#fff' }}>
            贴到屏幕顶层对照
          </span>
        </div>

        <div
          style={{
            position: 'absolute',
            top: 1250,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            gap: 16,
            flexWrap: 'wrap',
            padding: '0 60px',
          }}
        >
          <Chip label="拖动移动" />
          <Chip label="滚轮缩放" />
          <Chip label="Ctrl+滚轮 调透明度" />
          <Chip label="X 鼠标穿透" />
        </div>
      </div>
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 3: GIF record                                                 */
/* ------------------------------------------------------------------ */
export const RecordScene: React.FC<{ durationInFrames: number }> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const recStart = Math.round(2.1 * fps);
  const rec = frame >= recStart;
  const countdown = frame < 1.1 * fps ? 2 : frame < 1.6 * fps ? 1 : 0;
  const seconds = rec ? Math.min(9, Math.floor((frame - recStart) / fps)) : 0;
  const timer = `00:${String(seconds).padStart(2, '0')}`;
  const sel = spring({ frame: frame - 6, fps, config: { damping: 18, stiffness: 120 } });
  const gifSaved = frame > 3.9 * fps;
  const savedPop = pop(frame, Math.round(3.9 * fps), fps);
  const pulse = 0.55 + 0.45 * Math.abs(Math.sin((frame / fps) * Math.PI * 2));

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <Heading
        kicker="02 · 录屏"
        title={
          <>
            <KeyCap size={42}>Ctrl</KeyCap>
            <span style={{ color: colors.muted }}>+</span>
            <KeyCap size={42}>F1</KeyCap>
            <span>一键录屏</span>
          </>
        }
        subtitle="框选区域 · 1 秒倒计时 · 自动开录"
      />

      <div
        style={{
          position: 'absolute',
          left: 70,
          top: 440,
          width: 940,
          height: 640,
          borderRadius: 24,
          overflow: 'hidden',
          background: 'linear-gradient(160deg, #1f2638, #151a28)',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 28px 70px rgba(0,0,0,0.55)',
          fontFamily: font,
        }}
      >
        {/* mock app background */}
        <div style={{ padding: 30, display: 'flex', gap: 24 }}>
          <div
            style={{
              width: 190,
              height: 560,
              borderRadius: 16,
              background: 'rgba(255,255,255,0.045)',
              padding: 16,
            }}
          >
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                style={{
                  height: 44,
                  borderRadius: 10,
                  marginBottom: 14,
                  background: i === 1 ? 'rgba(91,141,255,0.35)' : 'rgba(255,255,255,0.07)',
                }}
              />
            ))}
          </div>
          <div style={{ flex: 1 }}>
            <div
              style={{
                height: 52,
                width: 280,
                borderRadius: 12,
                background: 'rgba(255,255,255,0.08)',
                marginBottom: 24,
              }}
            />
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                style={{
                  height: 86,
                  borderRadius: 16,
                  background: i === 0 ? 'rgba(78,224,163,0.14)' : 'rgba(255,255,255,0.05)',
                  marginBottom: 16,
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 20px',
                  gap: 16,
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: ['#4ee0a3', '#5b8dff', '#ffb36b', '#a78bfa'][i],
                    opacity: 0.75,
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      height: 14,
                      width: `${[70, 55, 80, 45][i]}%`,
                      borderRadius: 7,
                      background: 'rgba(255,255,255,0.18)',
                      marginBottom: 10,
                    }}
                  />
                  <div
                    style={{
                      height: 10,
                      width: `${[45, 70, 50, 60][i]}%`,
                      borderRadius: 5,
                      background: 'rgba(255,255,255,0.09)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* selection + REC */}
        <div
          style={{
            position: 'absolute',
            left: 200,
            top: 130,
            width: 560 * sel,
            height: 330 * sel,
            border: `${rec ? 3 : 2}px solid ${rec ? '#ff5f6d' : '#5b8dff'}`,
            borderRadius: 6,
            boxShadow: '0 0 0 999px rgba(5,8,15,0.52)',
            opacity: sel > 0.02 ? 1 : 0,
          }}
        >
          {rec ? (
            <div
              style={{
                position: 'absolute',
                left: -2,
                top: -46,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '5px 14px',
                borderRadius: '8px 8px 8px 0',
                background: '#ff5f6d',
                color: '#fff',
                fontSize: 22,
                fontWeight: 900,
                letterSpacing: 1,
              }}
            >
              <span
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 6,
                  background: '#fff',
                  opacity: pulse,
                }}
              />
              REC
            </div>
          ) : null}

          {/* countdown */}
          {!rec && countdown > 0 ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column',
                color: '#fff',
                fontFamily: font,
                textShadow: '0 8px 30px rgba(0,0,0,0.6)',
              }}
            >
              <div style={{ fontSize: 150, fontWeight: 900, lineHeight: 1 }}>{countdown}</div>
              <div style={{ marginTop: 12, fontSize: 30, fontWeight: 800, color: colors.muted }}>
                秒后自动开始录制
              </div>
            </div>
          ) : null}

          {/* control bar */}
          {rec ? (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: 330 + 18,
                transform: 'translateX(-50%)',
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '10px 14px 10px 20px',
                borderRadius: 14,
                background: '#1e222d',
                border: '1px solid rgba(255,255,255,0.16)',
                boxShadow: '0 12px 30px rgba(0,0,0,0.5)',
                whiteSpace: 'nowrap',
                fontFamily: font,
              }}
            >
              <span style={{ width: 12, height: 12, borderRadius: 6, background: '#ff5f6d', opacity: pulse }} />
              <span style={{ fontSize: 24, fontWeight: 800, color: '#fff', fontVariantNumeric: 'tabular-nums' }}>
                {timer}
              </span>
              <span style={{ fontSize: 20, color: colors.muted }}>560×330</span>
              <span
                style={{
                  padding: '7px 16px',
                  borderRadius: 9,
                  background: '#ff5f6d',
                  color: '#fff',
                  fontSize: 21,
                  fontWeight: 800,
                }}
              >
                停止
              </span>
            </div>
          ) : null}
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          top: 1150,
          left: 70,
          right: 70,
          display: 'flex',
          justifyContent: 'center',
          gap: 16,
          flexWrap: 'wrap',
          fontFamily: font,
        }}
      >
        <Chip label="框选即录" active={rec} color={colors.coral} />
        <Chip label="1 秒倒计时" />
        <Chip label="GIF 自动保存" />
        <Chip label="可粘贴到聊天" />
      </div>

      {gifSaved ? (
        <div
          style={{
            position: 'absolute',
            top: 1270,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            transform: `scale(${savedPop})`,
            fontFamily: font,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '16px 28px',
              borderRadius: 18,
              background: 'rgba(78,224,163,0.14)',
              border: '1px solid rgba(78,224,163,0.55)',
              color: colors.green,
              fontSize: 34,
              fontWeight: 900,
            }}
          >
            <span style={{ fontSize: 38 }}>✓</span> GIF 已保存并复制
          </div>
        </div>
      ) : null}
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 4: Collect                                                    */
/* ------------------------------------------------------------------ */
export const CollectScene: React.FC<{ durationInFrames: number }> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const seg2Start = Math.round(3.35 * fps);
  const cards = [
    {
      title: '右键图片文件',
      sub: '添加到表情包',
      color: colors.blue,
      icon: '🖼️',
      tag: 'png / jpg / gif / webp',
    },
    {
      title: '复制聊天 / 网页图片',
      sub: '点底部提示即收藏',
      color: colors.coral,
      icon: '💬',
      tag: '微信 / QQ / 浏览器',
    },
    {
      title: '按 Alt + F3',
      sub: '截图直接入库',
      color: colors.green,
      icon: '✂️',
      tag: '屏幕任意图片都能收',
    },
  ];
  const activeIndex = frame >= seg2Start ? Math.min(2, Math.floor((frame - seg2Start) / (1.35 * fps))) : -1;

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <Heading
        kicker="03 · 表情包"
        title={
          <>
            三种方式 <GradientText>随手收藏</GradientText>
          </>
        }
        subtitle="看到好图，一键入库，自动去重不占空间"
      />

      <div
        style={{
          position: 'absolute',
          top: 390,
          left: 70,
          right: 70,
          display: 'flex',
          flexDirection: 'column',
          gap: 26,
          fontFamily: font,
        }}
      >
        {cards.map((card, i) => {
          const appear = pop(frame, 8 + i * 9, fps);
          const active = activeIndex === i;
          return (
            <div
              key={card.title}
              style={{
                height: 250,
                borderRadius: 26,
                border: `2px solid ${active ? card.color : 'rgba(255,255,255,0.10)'}`,
                background: active
                  ? `linear-gradient(120deg, ${card.color}26, rgba(28,32,45,0.92))`
                  : 'rgba(26,30,43,0.9)',
                boxShadow: active
                  ? `0 18px 50px ${card.color}33`
                  : '0 14px 34px rgba(0,0,0,0.32)',
                display: 'flex',
                alignItems: 'center',
                gap: 24,
                padding: '0 30px',
                opacity: appear,
                transform: `translateX(${(1 - appear) * (i % 2 === 0 ? -80 : 80)}px) scale(${
                  active ? 1.02 : 1
                })`,
              }}
            >
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 24,
                  background: `${card.color}22`,
                  border: `1px solid ${card.color}55`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 50,
                  flex: '0 0 auto',
                }}
              >
                {card.icon}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 42, fontWeight: 900, color: '#fff', lineHeight: 1.2 }}>
                  {card.title}
                </div>
                <div style={{ marginTop: 6, fontSize: 34, fontWeight: 800, color: card.color }}>
                  {card.sub}
                </div>
                <div style={{ marginTop: 8, fontSize: 22, color: colors.muted, fontWeight: 600 }}>
                  {card.tag}
                </div>
              </div>
              <div
                style={{
                  flex: '0 0 auto',
                  width: 54,
                  height: 54,
                  borderRadius: 27,
                  background: active ? card.color : 'rgba(255,255,255,0.07)',
                  color: active ? '#0b0d14' : colors.muted,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 30,
                  fontWeight: 900,
                }}
              >
                {active ? '✓' : i + 1}
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          position: 'absolute',
          top: 1235,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          gap: 16,
          flexWrap: 'wrap',
          opacity: fade(frame, 42, 12),
          fontFamily: font,
        }}
      >
        <Chip label="自动进默认分组" active color={colors.blue} />
        <Chip label="同图自动去重" active color={colors.green} />
        <Chip label="支持 6 种格式" />
      </div>
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 5: Panel                                                      */
/* ------------------------------------------------------------------ */
export const PanelScene: React.FC<{ durationInFrames: number }> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const seg2Start = Math.round(4.0 * fps);
  const phase2 = fade(frame, seg2Start, 14);
  const phase1 = 1 - phase2;

  // cursor path: bottom-right -> sticker cell
  const cursorT = interpolate(frame, [22, 72], [0, 1], clamp);
  const cx = interpolate(cursorT, [0, 1], [950, 560]);
  const cy = interpolate(cursorT, [0, 1], [1180, 690]);
  const clickStart = 74;
  const clickT = interpolate(frame, [clickStart, clickStart + 16], [0, 1], clamp);
  const panelPop = pop(frame, 6, fps);
  const pasted = pop(frame, seg2Start + 14, fps);
  const bubble = pop(frame, seg2Start + 30, fps);

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <Heading
        kicker="04 · 使用"
        title={
          <>
            <KeyCap size={42}>Alt</KeyCap>
            <span style={{ color: colors.muted }}>+</span>
            <KeyCap size={42}>F2</KeyCap>
            <span>唤出表情面板</span>
          </>
        }
        subtitle="点一下自动复制 · Ctrl+V 直接粘贴"
      />

      <div style={{ position: 'absolute', inset: 0, opacity: phase1 }}>
        <div
          style={{
            position: 'absolute',
            left: 130,
            top: 400,
            width: 820,
            height: 741,
            borderRadius: 24,
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.16)',
            boxShadow: '0 34px 90px rgba(0,0,0,0.65), 0 0 0 1px rgba(91,141,255,0.18)',
            transform: `scale(${0.86 + panelPop * 0.14})`,
            opacity: panelPop,
            background: '#181a1f',
          }}
        >
          <Img src={staticFile('images/panel.png')} style={{ width: '100%', height: '100%', display: 'block' }} />
          {clickT > 0 ? (
            <div
              style={{
                position: 'absolute',
                left: 365,
                top: 217,
                width: 127,
                height: 127,
                borderRadius: 14,
                border: '4px solid #ffd166',
                boxShadow: '0 0 0 6px rgba(255,209,102,0.25)',
                opacity: 1 - clickT * 0.5,
                transform: `scale(${1 + clickT * 0.12})`,
              }}
            />
          ) : null}
        </div>

        <Cursor x={cx} y={cy} scale={1.15} click={clickT} />

        <div
          style={{
            position: 'absolute',
            top: 1175,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            gap: 16,
            opacity: fade(frame, 60, 12),
            fontFamily: font,
          }}
        >
          <Chip label="顶部切换分组" active color={colors.blue} />
          <Chip label="点击即复制" active color={colors.green} />
          <Chip label="自动隐藏" />
        </div>
      </div>

      <div style={{ position: 'absolute', inset: 0, opacity: phase2 }}>
        {/* chat window */}
        <div
          style={{
            position: 'absolute',
            left: 90,
            top: 400,
            width: 900,
            height: 700,
            borderRadius: 26,
            background: 'linear-gradient(160deg, #202638, #141926)',
            border: '1px solid rgba(255,255,255,0.13)',
            boxShadow: '0 30px 80px rgba(0,0,0,0.55)',
            overflow: 'hidden',
            transform: `translateY(${(1 - phase2) * 40}px) scale(${0.94 + phase2 * 0.06})`,
            fontFamily: font,
          }}
        >
          <div
            style={{
              height: 76,
              padding: '0 26px',
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              borderBottom: '1px solid rgba(255,255,255,0.08)',
              background: 'rgba(255,255,255,0.03)',
            }}
          >
            <div style={{ width: 38, height: 38, borderRadius: 12, background: colors.green, opacity: 0.9 }} />
            <div>
              <div style={{ fontSize: 26, fontWeight: 800, color: '#fff' }}>聊天窗口</div>
              <div style={{ fontSize: 18, color: colors.muted }}>微信 / QQ / 浏览器 / Word / PS</div>
            </div>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
              <span style={{ width: 12, height: 12, borderRadius: 6, background: '#3a4257' }} />
              <span style={{ width: 12, height: 12, borderRadius: 6, background: '#3a4257' }} />
              <span style={{ width: 12, height: 12, borderRadius: 6, background: '#3a4257' }} />
            </div>
          </div>
          <div style={{ padding: '26px 30px', display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div
              style={{
                alignSelf: 'flex-start',
                padding: '14px 22px',
                borderRadius: 18,
                background: '#2a3146',
                color: '#dfe5f2',
                fontSize: 28,
                fontWeight: 600,
              }}
            >
              这张表情包太可爱了，发我一份 😂
            </div>
            <div
              style={{
                alignSelf: 'flex-end',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                gap: 10,
                transform: `scale(${bubble})`,
                opacity: bubble,
              }}
            >
              <div
                style={{
                  width: 300,
                  height: 300,
                  borderRadius: 26,
                  background: `linear-gradient(145deg, ${colors.orange}, ${colors.coral})`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 170,
                  boxShadow: '0 18px 40px rgba(255,122,138,0.35)',
                  border: '3px solid rgba(255,255,255,0.25)',
                }}
              >
                😻
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 16px',
                  borderRadius: 999,
                  background: 'rgba(78,224,163,0.15)',
                  border: '1px solid rgba(78,224,163,0.5)',
                  color: colors.green,
                  fontSize: 24,
                  fontWeight: 800,
                }}
              >
                ✓ 已粘贴 · 保留透明背景 / GIF 动画
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            top: 1160,
            left: 0,
            right: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
            fontFamily: font,
            opacity: fade(frame, seg2Start + 10, 12),
          }}
        >
          <KeyCap size={36}>Ctrl</KeyCap>
          <span style={{ fontSize: 40, color: colors.muted, fontWeight: 800 }}>+</span>
          <KeyCap size={36}>V</KeyCap>
          <span style={{ marginLeft: 10, fontSize: 38, fontWeight: 900, color: '#fff' }}>
            直接粘贴到任意应用
          </span>
        </div>

        <div
          style={{
            position: 'absolute',
            top: 1260,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            gap: 16,
            flexWrap: 'wrap',
            opacity: fade(frame, seg2Start + 20, 12),
            fontFamily: font,
          }}
        >
          <Chip label="PNG 透明背景保留" active color={colors.green} />
          <Chip label="GIF 复制为文件 · 保留动画" active color={colors.coral} />
        </div>
      </div>
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 6: Organize                                                   */
/* ------------------------------------------------------------------ */
export const OrganizeScene: React.FC<{ durationInFrames: number }> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dragT = interpolate(frame, [18, 54], [0, 1], clamp);
  const dragX = interpolate(dragT, [0, 1], [260, 610]);
  const dragY = interpolate(dragT, [0, 1], [600, 330]);
  const dropped = dragT >= 1;
  const moved = pop(frame, 54, fps);
  const settingIn = fade(frame, 60, 14);

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <Heading
        kicker="05 · 整理"
        title={
          <>
            分组管理 <GradientText>超顺手</GradientText>
          </>
        }
        subtitle="拖拽移动 · 右键管理 · 快捷键可视化修改"
      />

      {/* mock panel tabs */}
      <div
        style={{
          position: 'absolute',
          left: 70,
          top: 380,
          width: 940,
          height: 360,
          borderRadius: 26,
          background: 'linear-gradient(160deg, #202536, #171b28)',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
          padding: '24px 26px',
          fontFamily: font,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {[
            { name: '默认分组', count: 7, active: true, lock: true },
            { name: '测试分组', count: dropped ? 2 : 1, active: false, lock: false },
            { name: '新分组 +', count: 0, active: false, lock: false },
          ].map((tab) => (
            <div
              key={tab.name}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 18px',
                borderRadius: 999,
                background: tab.active
                  ? 'rgba(91,141,255,0.22)'
                  : tab.name === '测试分组' && dragT > 0.65
                    ? 'rgba(78,224,163,0.22)'
                    : 'rgba(255,255,255,0.05)',
                border: `1px solid ${
                  tab.active
                    ? 'rgba(91,141,255,0.6)'
                    : tab.name === '测试分组' && dragT > 0.65
                      ? 'rgba(78,224,163,0.7)'
                      : 'transparent'
                }`,
                color: tab.active ? '#dfe9ff' : '#b9c0d2',
                fontSize: 26,
                fontWeight: 800,
              }}
            >
              {tab.lock ? <span style={{ fontSize: 18 }}>🔒</span> : null}
              {tab.name}
              <span
                style={{
                  fontSize: 20,
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: 'rgba(255,255,255,0.1)',
                  color: '#9aa2b8',
                }}
              >
                {tab.count}
              </span>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 26, display: 'flex', gap: 16 }}>
          {['😺', '😻', '🐱', '😹', '😸'].map((emoji, i) => (
            <div
              key={i}
              style={{
                width: 108,
                height: 108,
                borderRadius: 20,
                background: i === 1 ? `linear-gradient(145deg, ${colors.orange}, ${colors.coral})` : '#2b3145',
                border: '1px solid rgba(255,255,255,0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 58,
                opacity: i === 1 && !dropped ? 0.3 : 1,
              }}
            >
              {emoji}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 22, fontSize: 24, color: colors.muted, fontWeight: 600 }}>
          默认分组受保护 · 删除分组时表情自动移回默认分组
        </div>
      </div>

      {/* dragging sticker */}
      {!dropped ? (
        <div
          style={{
            position: 'absolute',
            left: dragX - 48,
            top: dragY - 48,
            width: 96,
            height: 96,
            borderRadius: 20,
            background: `linear-gradient(145deg, ${colors.orange}, ${colors.coral})`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 56,
            boxShadow: '0 16px 36px rgba(0,0,0,0.5)',
            transform: `rotate(${dragT * 8}deg) scale(${1 + Math.sin(dragT * Math.PI) * 0.12})`,
            zIndex: 30,
          }}
        >
          😻
        </div>
      ) : null}

      {dropped ? (
        <div
          style={{
            position: 'absolute',
            left: 620,
            top: 680,
            padding: '8px 18px',
            borderRadius: 12,
            background: 'rgba(78,224,163,0.18)',
            border: '1px solid rgba(78,224,163,0.55)',
            color: colors.green,
            fontSize: 26,
            fontWeight: 800,
            fontFamily: font,
            transform: `scale(${moved})`,
          }}
        >
          已移动到「测试分组」
        </div>
      ) : null}

      {/* settings mock */}
      <div
        style={{
          position: 'absolute',
          left: 70,
          top: 800,
          width: 940,
          height: 460,
          borderRadius: 26,
          background: 'rgba(26,30,43,0.92)',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 20px 50px rgba(0,0,0,0.4)',
          padding: '26px 28px',
          opacity: settingIn,
          transform: `translateY(${slideUp(frame, 60, 30)}px)`,
          fontFamily: font,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 30, fontWeight: 900, color: '#fff' }}>全局快捷键</div>
          <div
            style={{
              padding: '6px 14px',
              borderRadius: 999,
              background: 'rgba(78,224,163,0.14)',
              border: '1px solid rgba(78,224,163,0.45)',
              color: colors.green,
              fontSize: 22,
              fontWeight: 800,
            }}
          >
            点击即改 · 立即生效
          </div>
        </div>
        <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {[
            { label: '表情面板', key: 'Alt + F2', active: false },
            { label: '截图收藏表情', key: 'Alt + F3', active: false },
            { label: '录屏（GIF）', key: 'Ctrl + F1', active: true },
          ].map((row) => (
            <div
              key={row.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                height: 72,
                padding: '0 20px',
                borderRadius: 14,
                background: row.active ? 'rgba(255,179,107,0.10)' : 'rgba(255,255,255,0.035)',
                border: `1px solid ${row.active ? 'rgba(255,179,107,0.55)' : 'rgba(255,255,255,0.06)'}`,
              }}
            >
              <span style={{ fontSize: 28, color: '#c8cfdf', fontWeight: 700, width: 220 }}>
                {row.label}
              </span>
              <span
                style={{
                  flex: 1,
                  padding: '9px 14px',
                  borderRadius: 10,
                  background: '#10121a',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: row.active ? colors.orange : '#e8ecf6',
                  fontSize: 26,
                  fontWeight: 800,
                }}
              >
                {row.active ? '请按下快捷键…' : row.key}
              </span>
              {row.active ? (
                <KeyCap size={24} color={colors.orange}>
                  Ctrl+F1
                </KeyCap>
              ) : (
                <span style={{ color: colors.muted, fontSize: 24 }}>✓</span>
              )}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 16, fontSize: 23, color: colors.muted, fontWeight: 600 }}>
          与其它功能重复或被占用时自动回退，不用担心按坏
        </div>
      </div>
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 7: Outro                                                      */
/* ------------------------------------------------------------------ */
export const OutroScene: React.FC<{ durationInFrames: number }> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const iconPop = pop(frame, 4, fps);
  const repoStart = Math.round(2.7 * fps);
  const repoIn = pop(frame, repoStart, fps);
  const starPulse = 1 + Math.sin((frame / fps) * Math.PI * 2) * 0.04;
  const starGlow = 0.5 + 0.5 * Math.abs(Math.sin((frame / fps) * Math.PI * 2));

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <div
        style={{
          position: 'absolute',
          top: 150,
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          fontFamily: font,
        }}
      >
        <div
          style={{
            width: 180,
            height: 180,
            borderRadius: 46,
            overflow: 'hidden',
            boxShadow: '0 24px 70px rgba(255,122,138,0.45)',
            border: '1px solid rgba(255,255,255,0.18)',
            transform: `scale(${0.8 + iconPop * 0.2})`,
          }}
        >
          <Img src={staticFile('images/icon.png')} style={{ width: '100%', height: '100%' }} />
        </div>
        <div
          style={{
            marginTop: 26,
            fontSize: 164,
            fontWeight: 900,
            lineHeight: 1,
            background: `linear-gradient(110deg, ${colors.orange} 0%, ${colors.coral} 55%, #ff5f8f 100%)`,
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
          }}
        >
          Cutting
        </div>
        <div style={{ marginTop: 22, fontSize: 52, fontWeight: 900, color: '#fff', textAlign: 'center' }}>
          截图 + 表情包，一个工具全搞定
        </div>

        <div
          style={{
            marginTop: 44,
            display: 'flex',
            gap: 14,
            flexWrap: 'wrap',
            justifyContent: 'center',
            padding: '0 60px',
          }}
        >
          <Chip label="绿色免安装" active color={colors.green} />
          <Chip label="免管理员权限" active color={colors.blue} />
          <Chip label="数据全在本机" active color={colors.orange} />
        </div>
      </div>

      {/* repo card */}
      <div
        style={{
          position: 'absolute',
          left: 90,
          top: 850,
          width: 900,
          borderRadius: 28,
          background: 'linear-gradient(160deg, #242a3e, #161a28)',
          border: '1px solid rgba(255,255,255,0.14)',
          boxShadow: '0 28px 70px rgba(0,0,0,0.55)',
          padding: '34px 36px',
          fontFamily: font,
          opacity: Math.min(1, repoIn),
          transform: `translateY(${(1 - repoIn) * 50}px) scale(${0.9 + repoIn * 0.1})`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 18,
              background: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 42,
              color: '#111522',
              fontWeight: 900,
            }}
          >
            ★
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 24, color: colors.muted, fontWeight: 700, letterSpacing: 1 }}>
              GITHUB · 免费开源
            </div>
            <div style={{ marginTop: 4, fontSize: 40, fontWeight: 900, color: '#fff', letterSpacing: 0.5 }}>
              Steven-hsm / cutting
            </div>
          </div>
          <div
            style={{
              padding: '14px 22px',
              borderRadius: 16,
              background: 'rgba(255,209,102,0.14)',
              border: '1px solid rgba(255,209,102,0.55)',
              color: colors.yellow,
              fontSize: 30,
              fontWeight: 900,
              transform: `scale(${starPulse})`,
              boxShadow: `0 0 ${28 * starGlow}px rgba(255,209,102,0.35)`,
              whiteSpace: 'nowrap',
            }}
          >
            ⭐ Star
          </div>
        </div>
        <div
          style={{
            marginTop: 26,
            padding: '18px 22px',
            borderRadius: 16,
            background: 'rgba(0,0,0,0.28)',
            border: '1px solid rgba(255,255,255,0.08)',
            fontSize: 32,
            fontWeight: 800,
            color: colors.cyan,
            letterSpacing: 0.3,
            textAlign: 'center',
          }}
        >
          github.com/Steven-hsm/cutting
        </div>
        <div
          style={{
            marginTop: 22,
            display: 'flex',
            justifyContent: 'center',
            gap: 14,
            flexWrap: 'wrap',
            color: colors.muted,
            fontSize: 26,
            fontWeight: 700,
          }}
        >
          <span>Releases 下载便携版</span>
          <span style={{ color: '#4b546b' }}>·</span>
          <span>Windows 10 / 11</span>
          <span style={{ color: '#4b546b' }}>·</span>
          <span>v0.2.4</span>
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          top: 1320,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          gap: 14,
          flexWrap: 'wrap',
          padding: '0 70px',
          opacity: fade(frame, repoStart + 18, 14),
          fontFamily: font,
        }}
      >
        {['F1 截图', 'Ctrl+F1 录屏', 'Alt+F2 表情面板', 'Alt+F3 截图收藏'].map((text) => (
          <div
            key={text}
            style={{
              padding: '12px 20px',
              borderRadius: 14,
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#d7deee',
              fontSize: 26,
              fontWeight: 700,
            }}
          >
            {text}
          </div>
        ))}
      </div>

      <div
        style={{
          position: 'absolute',
          top: 1430,
          left: 0,
          right: 0,
          textAlign: 'center',
          fontFamily: font,
          fontSize: 34,
          fontWeight: 800,
          color: colors.muted,
          opacity: fade(frame, repoStart + 30, 14),
        }}
      >
        觉得好用，点个 Star 支持一下 ⭐
      </div>
    </SceneShell>
  );
};

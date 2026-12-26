import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { colors, font } from './theme';
import { Cursor, GradientText, KeyCap, SceneShell } from './components';
import {
  Chip,
  ChipRow,
  clamp,
  fade,
  FeatureSceneData,
  KeyRow,
  pop,
  SceneHeading,
  slideUp,
  StatsGrid,
} from './feature-ui';

type SceneProps = { durationInFrames: number; data?: FeatureSceneData };

const useLocal = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return { frame, fps, t: frame / fps };
};

/* ------------------------------------------------------------------ */
/* Hook                                                                */
/* ------------------------------------------------------------------ */
export const HookScene: React.FC<SceneProps> = ({ durationInFrames, data }) => {
  const { frame, fps } = useLocal();
  const d = data || {};
  const titlePop = spring({ frame: frame - 2, fps, config: { damping: 13, stiffness: 170, mass: 0.8 } });
  const iconPop = pop(frame, 6, fps);

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <div
        style={{
          position: 'absolute',
          top: 160,
          left: 60,
          right: 60,
          textAlign: 'center',
          fontFamily: font,
        }}
      >
        {d.kicker ? (
          <div
            style={{
              display: 'inline-flex',
              padding: '9px 22px',
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.14)',
              background: 'rgba(255,255,255,0.06)',
              color: colors.orange,
              fontSize: 27,
              fontWeight: 800,
              letterSpacing: 2,
              opacity: fade(frame, 0, 10),
            }}
          >
            {d.kicker}
          </div>
        ) : null}
        <div
          style={{
            marginTop: 26,
            fontSize: 96,
            fontWeight: 900,
            lineHeight: 1.16,
            color: '#fff',
            transform: `scale(${0.9 + titlePop * 0.1})`,
            opacity: fade(frame, 3, 10),
          }}
        >
          {d.title}
        </div>
        <div
          style={{
            marginTop: 6,
            fontSize: 94,
            fontWeight: 900,
            lineHeight: 1.2,
            opacity: fade(frame, 8, 12),
          }}
        >
          <GradientText>{d.highlight}</GradientText>
        </div>
        {d.subtitle ? (
          <div
            style={{
              marginTop: 22,
              fontSize: 36,
              fontWeight: 700,
              color: colors.muted,
              opacity: fade(frame, 14, 12),
            }}
          >
            {d.subtitle}
          </div>
        ) : null}
      </div>

      {/* pain cards */}
      <div
        style={{
          position: 'absolute',
          top: 700,
          left: 60,
          right: 60,
          display: 'flex',
          justifyContent: 'center',
          gap: 18,
          fontFamily: font,
        }}
      >
        {(d.pains || []).map((pain, i) => {
          const appear = pop(frame, 16 + i * 6, fps);
          return (
            <div
              key={pain.text}
              style={{
                flex: 1,
                maxWidth: 300,
                minHeight: 210,
                padding: '22px 16px',
                borderRadius: 24,
                border: '1px solid rgba(255,122,138,0.28)',
                background: 'linear-gradient(160deg, rgba(56,32,44,0.9), rgba(25,22,32,0.94))',
                boxShadow: '0 16px 34px rgba(0,0,0,0.35)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                opacity: appear,
                transform: `translateY(${(1 - appear) * 30}px) rotate(${i % 2 === 0 ? -2 : 2}deg)`,
              }}
            >
              <div style={{ fontSize: 56 }}>{pain.emoji}</div>
              <div style={{ fontSize: 27, fontWeight: 800, color: '#ffd9df', textAlign: 'center', lineHeight: 1.3 }}>
                {pain.text}
              </div>
            </div>
          );
        })}
      </div>

      {/* brand hero */}
      <div
        style={{
          position: 'absolute',
          top: 1000,
          left: 60,
          right: 60,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 24,
          fontFamily: font,
          opacity: fade(frame, 30, 14),
          transform: `translateY(${slideUp(frame, 30, 26)}px)`,
        }}
      >
        <div
          style={{
            width: 118,
            height: 118,
            borderRadius: 32,
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.2)',
            boxShadow: '0 20px 50px rgba(255,122,138,0.35)',
            transform: `scale(${0.82 + iconPop * 0.18})`,
          }}
        >
          <Img src={staticFile('images/icon.png')} style={{ width: '100%', height: '100%' }} />
        </div>
        <div>
          <div
            style={{
              fontSize: 92,
              fontWeight: 900,
              lineHeight: 1,
              background: `linear-gradient(110deg, ${colors.orange}, ${colors.coral}, #ff5f8f)`,
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            Cutting
          </div>
          <div style={{ marginTop: 8, fontSize: 29, fontWeight: 700, color: colors.muted }}>
            免费开源 · 绿色免安装 · 数据全在本机
          </div>
        </div>
      </div>

      <ChipRow chips={d.chips} top={1200} activeColor={colors.coral} />
      <div
        style={{
          position: 'absolute',
          top: 1370,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          fontFamily: font,
          opacity: fade(frame, 40, 14),
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '14px 28px',
            borderRadius: 999,
            background: 'rgba(16,19,29,0.85)',
            border: '1px solid rgba(255,255,255,0.12)',
            color: colors.muted,
            fontSize: 30,
            fontWeight: 800,
            transform: `translateY(${Math.sin((frame / fps) * Math.PI * 1.4) * 5}px)`,
          }}
        >
          <span style={{ color: colors.orange }}>▶</span> 接下来 1 分钟，手把手教你玩转
        </div>
      </div>
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* Screenshot select / annotate                                        */
/* ------------------------------------------------------------------ */
export const ScreenshotDemo: React.FC<SceneProps> = ({ durationInFrames, data }) => {
  const { frame, fps } = useLocal();
  const d = data || {};
  const annotate = d.variant === 'annotate';
  const sel = spring({ frame: frame - 8, fps, config: { damping: 18, stiffness: 120, mass: 0.9 } });
  const toolbar = fade(frame, 42, 10);
  const selW = 420 * sel;
  const selH = 280 * sel;
  const tools = ['T', '↗', '□', '○', '①', '✎', '▦', '◍'];

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <SceneHeading data={d} />

      {/* document window */}
      <div
        style={{
          position: 'absolute',
          left: 70,
          top: 430,
          width: 940,
          height: 600,
          borderRadius: 24,
          background: 'linear-gradient(180deg, #f7f9fd, #e9eef7)',
          boxShadow: '0 26px 60px rgba(0,0,0,0.48)',
          overflow: 'hidden',
          fontFamily: font,
        }}
      >
        <div
          style={{
            height: 54,
            background: '#ffffff',
            borderBottom: '1px solid #dce3ef',
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            padding: '0 20px',
          }}
        >
          <span style={{ width: 13, height: 13, borderRadius: 7, background: '#ff5f57' }} />
          <span style={{ width: 13, height: 13, borderRadius: 7, background: '#febc2e' }} />
          <span style={{ width: 13, height: 13, borderRadius: 7, background: '#28c840' }} />
          <span style={{ marginLeft: 14, fontSize: 19, color: '#7a8499', fontWeight: 700 }}>
            项目周报.docx
          </span>
        </div>
        <div style={{ padding: '28px 40px', color: '#26324a' }}>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#18233a' }}>本周项目进展</div>
          <div style={{ marginTop: 6, fontSize: 18, color: '#7b869c' }}>2026 / 12 / 25 · 产品与研发周会</div>
          <div style={{ marginTop: 22, display: 'flex', gap: 16 }}>
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                style={{
                  flex: 1,
                  height: 118,
                  borderRadius: 14,
                  background: n === 2 ? '#e8f0ff' : '#f0f3fa',
                  padding: '14px 16px',
                }}
              >
                <div style={{ fontSize: 16, color: '#7b869c', fontWeight: 700 }}>指标 {n}</div>
                <div style={{ fontSize: 34, fontWeight: 900, color: n === 2 ? '#3b6ef5' : '#26324a' }}>
                  {['86%', '12.4k', '+32%'][n - 1]}
                </div>
                <div style={{ marginTop: 6, height: 9, borderRadius: 5, background: '#d9e1ef' }}>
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
          {[92, 78, 86, 64, 74].map((w, i) => (
            <div
              key={i}
              style={{
                marginTop: i === 0 ? 22 : 11,
                height: 12,
                borderRadius: 6,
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
            left: 248,
            top: 170,
            width: annotate ? 440 : selW,
            height: annotate ? 300 : selH,
            border: '3px solid #3b82f6',
            borderRadius: 4,
            boxShadow: '0 0 0 999px rgba(8,12,22,0.48)',
            background: 'rgba(59,130,246,0.04)',
            opacity: annotate || sel > 0.02 ? 1 : 0,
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
                width: 11,
                height: 11,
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
              top: -44,
              padding: '5px 13px',
              borderRadius: 8,
              background: '#3b82f6',
              color: '#fff',
              fontSize: 21,
              fontWeight: 800,
              whiteSpace: 'nowrap',
            }}
          >
            {annotate ? '440 × 300' : `${Math.round(selW)} × ${Math.round(selH)}`}
          </div>

          {annotate ? (
            <>
              <div
                style={{
                  position: 'absolute',
                  left: 26,
                  top: 28,
                  padding: '5px 12px',
                  borderRadius: 8,
                  background: 'rgba(255,59,48,0.92)',
                  color: '#fff',
                  fontSize: 28,
                  fontWeight: 900,
                  transform: `rotate(-4deg) scale(${pop(frame, 60, fps)})`,
                }}
              >
                重点！
              </div>
              <div
                style={{
                  position: 'absolute',
                  left: 28,
                  top: 90,
                  width: 170,
                  height: 118,
                  border: '4px solid #ff3b30',
                  borderRadius: 8,
                  opacity: fade(frame, 66, 10),
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: 150,
                  top: 118,
                  width: 220,
                  height: 6,
                  background: '#ff3b30',
                  borderRadius: 3,
                  transform: 'rotate(22deg)',
                  transformOrigin: 'left center',
                  opacity: fade(frame, 72, 10),
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: 260,
                  top: 170,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, 20px)',
                  gap: 2,
                  opacity: fade(frame, 78, 10),
                }}
              >
                {Array.from({ length: 35 }).map((_, i) => (
                  <div
                    key={i}
                    style={{
                      width: 20,
                      height: 20,
                      background: ['#5b8dff', '#d9e1ef', '#26324a', '#ffb36b'][i % 4],
                      opacity: 0.85,
                    }}
                  />
                ))}
              </div>
              <div
                style={{
                  position: 'absolute',
                  left: 260,
                  top: 230,
                  width: 150,
                  height: 52,
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.55)',
                  filter: 'blur(8px)',
                  opacity: fade(frame, 84, 10),
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: 10,
                  top: 10,
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  background: '#3b6ef5',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 18,
                  fontWeight: 900,
                }}
              >
                1
              </div>
            </>
          ) : null}
        </div>
      </div>

      {/* toolbar */}
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 1060,
          display: 'flex',
          alignItems: 'center',
          gap: 9,
          padding: '12px 16px',
          borderRadius: 20,
          background: '#20242f',
          border: '1px solid rgba(255,255,255,0.14)',
          boxShadow: '0 18px 40px rgba(0,0,0,0.5)',
          opacity: toolbar,
          transform: `translateY(${slideUp(frame, 42, 20)}px)`,
          fontFamily: font,
        }}
      >
        {tools.map((icon, i) => {
          const active = annotate ? i === 0 || i === 1 || i === 6 : i === 0;
          return (
            <div
              key={i}
              style={{
                width: 58,
                height: 54,
                borderRadius: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: active ? '#3b6ef5' : 'rgba(255,255,255,0.06)',
                color: active ? '#fff' : '#cdd4e5',
                fontSize: 29,
                fontWeight: 800,
              }}
            >
              {icon}
            </div>
          );
        })}
        <div
          style={{
            marginLeft: 5,
            padding: '10px 16px',
            borderRadius: 12,
            background: 'rgba(79,214,255,0.16)',
            color: colors.cyan,
            fontSize: 25,
            fontWeight: 800,
          }}
        >
          识图
        </div>
        <div
          style={{
            marginLeft: 4,
            padding: '10px 16px',
            borderRadius: 12,
            background: 'rgba(78,224,163,0.16)',
            color: colors.green,
            fontSize: 25,
            fontWeight: 800,
          }}
        >
          ✓ 完成
        </div>
      </div>

      {/* magnifier for select */}
      {!annotate ? (
        <div
          style={{
            position: 'absolute',
          right: 60,
          top: 760,
            width: 190,
            borderRadius: 18,
            background: '#1b1f2a',
            border: '1px solid rgba(255,255,255,0.16)',
            boxShadow: '0 14px 34px rgba(0,0,0,0.5)',
            padding: 10,
            opacity: fade(frame, 50, 12),
            fontFamily: font,
          }}
        >
          <div
            style={{
              height: 96,
              borderRadius: 10,
              background:
                'linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), #242938',
              backgroundSize: '16px 16px',
              position: 'relative',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 70,
                top: 36,
                width: 24,
                height: 24,
                border: '2px solid #3b82f6',
              }}
            />
          </div>
          <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between', fontSize: 17, color: colors.muted }}>
            <span>#2F80ED</span>
            <span>HEX</span>
          </div>
        </div>
      ) : null}

      <ChipRow chips={d.chips} top={1220} activeColor={annotate ? colors.coral : colors.blue} />
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* Pin window                                                          */
/* ------------------------------------------------------------------ */
export const PinDemo: React.FC<SceneProps> = ({ durationInFrames, data }) => {
  const { frame, fps } = useLocal();
  const d = data || {};
  const variant = d.variant || 'pin';
  const pinned = pop(frame, 18, fps);
  const isOcr = variant === 'ocr';
  const isControls = variant === 'controls';

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <SceneHeading data={d} />

      {/* document */}
      <div
        style={{
          position: 'absolute',
          left: 70,
          top: 440,
          width: 420,
          height: 570,
          borderRadius: 22,
          background: 'linear-gradient(180deg, #f7f9fd, #e9eef7)',
          boxShadow: '0 24px 56px rgba(0,0,0,0.45)',
          padding: '28px 26px',
          color: '#26324a',
          fontFamily: font,
          transform: 'rotate(-2deg)',
        }}
      >
        <div style={{ fontSize: 25, fontWeight: 900, color: '#18233a' }}>项目周报.docx</div>
        <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 11 }}>
          {[92, 72, 84, 64, 78, 56, 70].map((w, i) => (
            <div key={i} style={{ height: 12, width: `${w}%`, borderRadius: 6, background: '#dfe6f1' }} />
          ))}
        </div>
        <div
          style={{
            marginTop: 22,
            height: 130,
            borderRadius: 14,
            background: '#e8f0ff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 52,
            fontWeight: 900,
            color: '#3b6ef5',
          }}
        >
          86%
        </div>
      </div>

      {/* pinned card */}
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
          border: `2px solid ${isOcr ? 'rgba(79,214,255,0.65)' : 'rgba(91,141,255,0.65)'}`,
          boxShadow: '0 30px 80px rgba(0,0,0,0.6)',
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
          <span style={{ fontSize: 22, color: isOcr ? colors.cyan : colors.blue, fontWeight: 800 }}>
            {isOcr ? '🔤 识图中' : '📌 贴图中'}
          </span>
          <span style={{ marginLeft: 'auto', fontSize: 20, color: colors.muted }}>
            {isOcr ? '按 O 选字' : '置顶显示'}
          </span>
        </div>
        {isOcr ? (
          <div style={{ padding: '26px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[
              '本周项目进展',
              '1. 完成截图工具优化',
              '2. 新增表情包收藏',
              '3. 修复录屏边框问题',
              '4. 下周计划：发布 0.2.8',
            ].map((line, i) => (
              <div
                key={line}
                style={{
                  position: 'relative',
                  padding: '10px 14px',
                  borderRadius: 10,
                  fontSize: 25,
                  fontWeight: 700,
                  color: i >= 1 && i <= 3 ? '#eaf2ff' : '#aeb8d0',
                  background: i >= 1 && i <= 3 ? 'rgba(91,141,255,0.28)' : 'rgba(255,255,255,0.04)',
                  border: i >= 1 && i <= 3 ? '1px solid rgba(91,141,255,0.6)' : '1px solid transparent',
                }}
              >
                {line}
              </div>
            ))}
            <div style={{ marginTop: 4, fontSize: 20, color: colors.green, fontWeight: 700 }}>
              ✓ 已选中 3 行 · Ctrl+C 复制
            </div>
          </div>
        ) : (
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
        )}
      </div>

      {variant === 'pin' ? (
        <div style={{ position: 'absolute', top: 1110, left: 0, right: 0 }}>
          <KeyRow keys={['Ctrl', 'P']} label="贴到屏幕顶层对照" />
        </div>
      ) : null}
      {isOcr ? (
        <div style={{ position: 'absolute', top: 1110, left: 0, right: 0 }}>
          <KeyRow keys={['O']} label="贴图窗口原地选字" color={colors.cyan} />
        </div>
      ) : null}
      {isControls ? (
        <div style={{ position: 'absolute', top: 1080, left: 0, right: 0 }}>
          <KeyRow keys={['1-4']} label="旋转 · 5/6 翻转 · 双击关闭" />
        </div>
      ) : null}

      <ChipRow chips={d.chips} top={1220} activeColor={isOcr ? colors.cyan : colors.blue} />
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* Beauty / output                                                     */
/* ------------------------------------------------------------------ */
export const BeautyDemo: React.FC<SceneProps> = ({ durationInFrames, data }) => {
  const { frame, fps } = useLocal();
  const d = data || {};
  const beautified = pop(frame, 22, fps);

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <SceneHeading data={d} />

      <div
        style={{
          position: 'absolute',
          left: 70,
          top: 450,
          width: 420,
          height: 500,
          borderRadius: 22,
          background: '#1d2231',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 24px 56px rgba(0,0,0,0.45)',
          padding: 22,
          fontFamily: font,
          transform: 'rotate(-2deg)',
        }}
      >
        <div style={{ fontSize: 22, color: colors.muted, fontWeight: 700 }}>原始截图</div>
        <div
          style={{
            marginTop: 18,
            height: 390,
            borderRadius: 12,
            background: 'linear-gradient(160deg, #f4f7fc, #dfe7f4)',
            padding: '24px 22px',
            color: '#26324a',
          }}
        >
          <div style={{ fontSize: 26, fontWeight: 900 }}>本周项目进展</div>
          <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
            {[1, 2, 3].map((n) => (
              <div key={n} style={{ flex: 1, height: 78, borderRadius: 10, background: n === 2 ? '#e8f0ff' : '#eef2f9' }} />
            ))}
          </div>
          {[90, 70, 80, 60].map((w, i) => (
            <div key={i} style={{ marginTop: 14, height: 10, width: `${w}%`, borderRadius: 5, background: '#d4dcea' }} />
          ))}
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: 470,
          top: 500,
          width: 540,
          height: 560,
          borderRadius: 26,
          background: 'linear-gradient(145deg, #ff9f6b 0%, #ff7a8a 48%, #8a7bff 100%)',
          boxShadow: '0 28px 70px rgba(255,122,138,0.28)',
          padding: 28,
          transform: `scale(${0.78 + beautified * 0.22}) rotate(${2 - beautified * 2}deg)`,
          opacity: beautified,
          fontFamily: font,
        }}
      >
        <div
          style={{
            height: 430,
            borderRadius: 18,
            background: 'linear-gradient(180deg, #f7f9fd, #e9eef7)',
            boxShadow: '0 18px 34px rgba(0,0,0,0.28)',
            padding: '24px 22px',
            color: '#26324a',
            overflow: 'hidden',
          }}
        >
          <div style={{ fontSize: 26, fontWeight: 900 }}>本周项目进展</div>
          <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
            {[1, 2, 3].map((n) => (
              <div key={n} style={{ flex: 1, height: 78, borderRadius: 10, background: n === 2 ? '#e8f0ff' : '#eef2f9' }} />
            ))}
          </div>
          {[90, 70, 80, 60].map((w, i) => (
            <div key={i} style={{ marginTop: 14, height: 10, width: `${w}%`, borderRadius: 5, background: '#d4dcea' }} />
          ))}
        </div>
        <div style={{ marginTop: 12, textAlign: 'right', color: 'rgba(255,255,255,0.85)', fontSize: 20, fontWeight: 700 }}>
          @Cutting
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          top: 1090,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          gap: 18,
          fontFamily: font,
          opacity: fade(frame, 46, 12),
        }}
      >
        {['PNG 无损', 'JPG 小体积', 'WebP', '圆角投影', '水印'].map((label) => (
          <div
            key={label}
            style={{
              padding: '12px 20px',
              borderRadius: 14,
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
              fontSize: 27,
              fontWeight: 800,
              color: '#dfe6f5',
            }}
          >
            {label}
          </div>
        ))}
      </div>
      <ChipRow chips={d.chips} top={1210} activeColor={colors.orange} />
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* GIF record                                                          */
/* ------------------------------------------------------------------ */
export const RecordDemo: React.FC<SceneProps> = ({ durationInFrames, data }) => {
  const { frame, fps } = useLocal();
  const d = data || {};
  const sel = spring({ frame: frame - 6, fps, config: { damping: 18, stiffness: 120 } });
  const recStart = Math.round(2.0 * fps);
  const rec = frame >= recStart;
  const seconds = rec ? Math.min(9, Math.floor((frame - recStart) / fps)) : 0;
  const timer = `00:${String(seconds).padStart(2, '0')}`;
  const saved = frame > 4.0 * fps;
  const savedPop = pop(frame, Math.round(4.0 * fps), fps);
  const pulse = 0.55 + 0.45 * Math.abs(Math.sin((frame / fps) * Math.PI * 2));

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <SceneHeading data={d} />

      <div
        style={{
          position: 'absolute',
          left: 70,
          top: 430,
          width: 940,
          height: 600,
          borderRadius: 24,
          overflow: 'hidden',
          background: 'linear-gradient(160deg, #1f2638, #151a28)',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 26px 64px rgba(0,0,0,0.52)',
          fontFamily: font,
        }}
      >
        <div style={{ padding: 26, display: 'flex', gap: 22 }}>
          <div style={{ width: 180, height: 530, borderRadius: 16, background: 'rgba(255,255,255,0.045)', padding: 15 }}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                style={{
                  height: 42,
                  borderRadius: 10,
                  marginBottom: 13,
                  background: i === 1 ? 'rgba(91,141,255,0.35)' : 'rgba(255,255,255,0.07)',
                }}
              />
            ))}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ height: 48, width: 280, borderRadius: 12, background: 'rgba(255,255,255,0.08)', marginBottom: 20 }} />
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                style={{
                  height: 82,
                  borderRadius: 16,
                  background: i === 0 ? 'rgba(78,224,163,0.14)' : 'rgba(255,255,255,0.05)',
                  marginBottom: 15,
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 18px',
                  gap: 15,
                }}
              >
                <div style={{ width: 42, height: 42, borderRadius: 12, background: ['#4ee0a3', '#5b8dff', '#ffb36b', '#a78bfa'][i], opacity: 0.75 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ height: 13, width: `${[70, 55, 80, 45][i]}%`, borderRadius: 7, background: 'rgba(255,255,255,0.18)', marginBottom: 9 }} />
                  <div style={{ height: 9, width: `${[45, 70, 50, 60][i]}%`, borderRadius: 5, background: 'rgba(255,255,255,0.09)' }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            left: 190,
            top: 112,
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
              <span style={{ width: 12, height: 12, borderRadius: 6, background: '#fff', opacity: pulse }} />
              REC
            </div>
          ) : null}
          {!rec ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column',
                color: '#fff',
                textShadow: '0 8px 30px rgba(0,0,0,0.6)',
              }}
            >
              <div style={{ fontSize: 92, fontWeight: 900, lineHeight: 1 }}>松开即录</div>
              <div style={{ marginTop: 10, fontSize: 28, fontWeight: 800, color: colors.muted }}>无需倒计时</div>
            </div>
          ) : null}
          {rec ? (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: 330 + 18,
                transform: 'translateX(-50%)',
                display: 'flex',
                alignItems: 'center',
                gap: 15,
                padding: '10px 14px 10px 20px',
                borderRadius: 14,
                background: '#1e222d',
                border: '1px solid rgba(255,255,255,0.16)',
                boxShadow: '0 12px 30px rgba(0,0,0,0.5)',
                whiteSpace: 'nowrap',
              }}
            >
              <span style={{ width: 12, height: 12, borderRadius: 6, background: '#ff5f6d', opacity: pulse }} />
              <span style={{ fontSize: 24, fontWeight: 800, color: '#fff', fontVariantNumeric: 'tabular-nums' }}>{timer}</span>
              <span style={{ fontSize: 20, color: colors.muted }}>560×330</span>
              <span style={{ padding: '7px 16px', borderRadius: 9, background: '#ff5f6d', color: '#fff', fontSize: 21, fontWeight: 800 }}>
                停止
              </span>
            </div>
          ) : null}
        </div>
      </div>

      <div style={{ position: 'absolute', top: 1090, left: 0, right: 0 }}>
        <KeyRow keys={['Ctrl', 'F1']} label="框选松开即录" color={colors.coral} />
      </div>
      {saved ? (
        <div
          style={{
            position: 'absolute',
            top: 1170,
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
              gap: 12,
              padding: '14px 26px',
              borderRadius: 18,
              background: 'rgba(78,224,163,0.14)',
              border: '1px solid rgba(78,224,163,0.55)',
              color: colors.green,
              fontSize: 32,
              fontWeight: 900,
            }}
          >
            ✓ GIF 已保存并复制
          </div>
        </div>
      ) : null}
      <ChipRow chips={d.chips} top={1280} activeColor={colors.coral} />
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* GIF paste                                                           */
/* ------------------------------------------------------------------ */
export const GifPasteDemo: React.FC<SceneProps> = ({ durationInFrames, data }) => {
  const { frame, fps } = useLocal();
  const d = data || {};
  const bubble = pop(frame, 16, fps);
  const pinCard = pop(frame, 64, fps);
  const bounce = 1 + Math.sin((frame / fps) * Math.PI * 2) * 0.05;

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <SceneHeading data={d} />

      <div
        style={{
          position: 'absolute',
          left: 80,
          top: 430,
          width: 920,
          height: 650,
          borderRadius: 26,
          background: 'linear-gradient(160deg, #202638, #141926)',
          border: '1px solid rgba(255,255,255,0.13)',
          boxShadow: '0 28px 70px rgba(0,0,0,0.55)',
          overflow: 'hidden',
          fontFamily: font,
        }}
      >
        <div
          style={{
            height: 72,
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            background: 'rgba(255,255,255,0.03)',
          }}
        >
          <div style={{ width: 36, height: 36, borderRadius: 12, background: colors.green, opacity: 0.9 }} />
          <div>
            <div style={{ fontSize: 25, fontWeight: 800, color: '#fff' }}>聊天窗口</div>
            <div style={{ fontSize: 17, color: colors.muted }}>微信 / QQ / 浏览器 / Word / PS</div>
          </div>
        </div>
        <div style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div
            style={{
              alignSelf: 'flex-start',
              padding: '13px 20px',
              borderRadius: 18,
              background: '#2a3146',
              color: '#dfe5f2',
              fontSize: 26,
              fontWeight: 600,
            }}
          >
            录个 GIF 发我，要能动的 😂
          </div>
          <div
            style={{
              alignSelf: 'flex-end',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: 9,
              transform: `scale(${bubble})`,
              opacity: bubble,
            }}
          >
            <div
              style={{
                width: 300,
                height: 230,
                borderRadius: 22,
                background: `linear-gradient(145deg, ${colors.orange}, ${colors.coral})`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 120,
                boxShadow: '0 18px 40px rgba(255,122,138,0.35)',
                border: '3px solid rgba(255,255,255,0.25)',
                transform: `scale(${bounce})`,
              }}
            >
              😻
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '7px 14px',
                borderRadius: 999,
                background: 'rgba(78,224,163,0.15)',
                border: '1px solid rgba(78,224,163,0.5)',
                color: colors.green,
                fontSize: 22,
                fontWeight: 800,
              }}
            >
              ✓ GIF 文件粘贴 · 动画保留
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: 100,
          top: 790,
          width: 350,
          borderRadius: 22,
          background: 'linear-gradient(160deg, #2b3247, #1c2130)',
          border: '2px solid rgba(91,141,255,0.65)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.55)',
          padding: '20px 22px',
          fontFamily: font,
          transform: `scale(${pinCard})`,
          opacity: pinCard,
        }}
      >
        <div style={{ fontSize: 23, fontWeight: 800, color: colors.blue }}>📌 贴回原位置</div>
        <div style={{ marginTop: 8, fontSize: 21, color: colors.muted }}>保存后 8 秒内按 F3</div>
      </div>

      <div style={{ position: 'absolute', top: 1120, left: 0, right: 0 }}>
        <KeyRow keys={['F3']} label="贴回原位置" color={colors.blue} />
      </div>
      <ChipRow chips={d.chips} top={1230} activeColor={colors.blue} />
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* Scroll capture                                                      */
/* ------------------------------------------------------------------ */
export const ScrollDemo: React.FC<SceneProps> = ({ durationInFrames, data }) => {
  const { frame, fps } = useLocal();
  const d = data || {};
  const scroll = interpolate(frame, [12, 12 + 5 * fps], [0, 260], clamp);
  const done = frame > 6.2 * fps;
  const resultPop = pop(frame, Math.round(6.2 * fps), fps);

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <SceneHeading data={d} />

      <div
        style={{
          position: 'absolute',
          left: 70,
          top: 430,
          width: 500,
          height: 620,
          borderRadius: 22,
          background: 'linear-gradient(180deg, #1e2436, #141a28)',
          border: '2px solid rgba(91,141,255,0.6)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
          overflow: 'hidden',
          fontFamily: font,
        }}
      >
        <div style={{ height: 54, background: 'rgba(255,255,255,0.05)', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', padding: '0 18px', gap: 8 }}>
          <span style={{ width: 11, height: 11, borderRadius: 6, background: '#ff5f57' }} />
          <span style={{ width: 11, height: 11, borderRadius: 6, background: '#febc2e' }} />
          <span style={{ width: 11, height: 11, borderRadius: 6, background: '#28c840' }} />
          <span style={{ marginLeft: 10, fontSize: 18, color: colors.muted }}>长网页</span>
        </div>
        <div style={{ padding: '18px 20px', transform: `translateY(${-scroll}px)` }}>
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} style={{ marginBottom: 18 }}>
              <div style={{ height: 22, width: `${[60, 42, 72, 50, 66, 38][i % 6]}%`, borderRadius: 8, background: i % 3 === 0 ? 'rgba(91,141,255,0.55)' : 'rgba(255,255,255,0.16)' }} />
              <div style={{ marginTop: 10, height: 12, width: '92%', borderRadius: 6, background: 'rgba(255,255,255,0.07)' }} />
              <div style={{ marginTop: 8, height: 12, width: '76%', borderRadius: 6, background: 'rgba(255,255,255,0.06)' }} />
            </div>
          ))}
        </div>
        <div style={{ position: 'absolute', right: 0, top: 54, padding: '5px 12px', borderRadius: '0 0 0 10px', background: '#2f80ed', color: '#fff', fontSize: 19, fontWeight: 900, letterSpacing: 1 }}>
          SCROLL
        </div>
        <div style={{ position: 'absolute', right: 6, top: 80, width: 6, height: 170, borderRadius: 3, background: 'rgba(255,255,255,0.12)' }}>
          <div style={{ width: 6, height: 60, borderRadius: 3, background: '#5b8dff', transform: `translateY(${interpolate(frame, [12, 12 + 5 * fps], [0, 100], clamp)}px)` }} />
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: 630,
          top: 430,
          width: 380,
          height: 660,
          borderRadius: 22,
          background: 'linear-gradient(180deg, #1e2436, #141a28)',
          border: '2px solid rgba(78,224,163,0.6)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
          padding: '18px 18px',
          fontFamily: font,
          transform: `scale(${0.82 + resultPop * 0.18})`,
          opacity: done ? 1 : 0.35,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <span style={{ fontSize: 22, fontWeight: 800, color: colors.green }}>长图已拼接</span>
          <span style={{ fontSize: 17, color: colors.muted }}>16000 px</span>
        </div>
        <div style={{ borderRadius: 12, overflow: 'hidden', background: '#0f1420', height: 590 }}>
          {Array.from({ length: 18 }).map((_, i) => (
            <div key={i} style={{ padding: '8px 12px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ height: 10, width: `${[64, 40, 78, 52, 70, 34][i % 6]}%`, borderRadius: 5, background: i % 4 === 0 ? 'rgba(91,141,255,0.55)' : 'rgba(255,255,255,0.14)' }} />
              <div style={{ marginTop: 6, height: 7, width: '86%', borderRadius: 4, background: 'rgba(255,255,255,0.06)' }} />
            </div>
          ))}
        </div>
      </div>

      <div style={{ position: 'absolute', top: 1120, left: 0, right: 0 }}>
        <KeyRow keys={['F1']} label="框选 → 点滚动 → 自动拼接" color={colors.blue} />
      </div>
      <ChipRow chips={d.chips} top={1230} activeColor={colors.blue} />
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* Collect                                                             */
/* ------------------------------------------------------------------ */
export const CollectDemo: React.FC<SceneProps> = ({ durationInFrames, data }) => {
  const { frame, fps } = useLocal();
  const d = data || {};
  const starts = (d.segmentStarts as number[] | undefined) || [];
  const tNow = frame / fps;
  let active = 0;
  for (let i = 0; i < starts.length; i += 1) {
    if (tNow >= starts[i]) active = i;
  }
  active = Math.min(2, active);
  const cards = [
    { title: '右键图片文件', sub: '添加到表情包', color: colors.blue, icon: '🖼️', tag: 'PNG / JPG / GIF / WebP / BMP · 支持多选' },
    { title: '复制聊天 / 网页图片', sub: '点底部提示即收藏', color: colors.coral, icon: '💬', tag: '微信 / QQ / 浏览器 · 或按 Alt+F1' },
    { title: '按 Alt+F3 截图收藏', sub: '屏幕任意图片都能收', color: colors.green, icon: '✂️', tag: '视频画面 / 受保护图片 · 松开即入库' },
  ];

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <SceneHeading data={d} />

      <div
        style={{
          position: 'absolute',
          top: 390,
          left: 70,
          right: 70,
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
          fontFamily: font,
        }}
      >
        {cards.map((card, i) => {
          const appear = pop(frame, 8 + i * 8, fps);
          const isActive = active === i;
          return (
            <div
              key={card.title}
              style={{
                height: 205,
                borderRadius: 26,
                border: `2px solid ${isActive ? card.color : 'rgba(255,255,255,0.10)'}`,
                background: isActive
                  ? `linear-gradient(120deg, ${card.color}26, rgba(28,32,45,0.92))`
                  : 'rgba(26,30,43,0.9)',
                boxShadow: isActive ? `0 18px 50px ${card.color}33` : '0 14px 34px rgba(0,0,0,0.32)',
                display: 'flex',
                alignItems: 'center',
                gap: 22,
                padding: '0 26px',
                opacity: appear,
                transform: `translateX(${(1 - appear) * (i % 2 === 0 ? -70 : 70)}px) scale(${isActive ? 1.02 : 1})`,
              }}
            >
              <div
                style={{
                  width: 90,
                  height: 90,
                  borderRadius: 22,
                  background: `${card.color}22`,
                  border: `1px solid ${card.color}55`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 46,
                  flex: '0 0 auto',
                }}
              >
                {card.icon}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 39, fontWeight: 900, color: '#fff', lineHeight: 1.2 }}>{card.title}</div>
                <div style={{ marginTop: 5, fontSize: 31, fontWeight: 800, color: card.color }}>{card.sub}</div>
                <div style={{ marginTop: 6, fontSize: 21, color: colors.muted, fontWeight: 600 }}>{card.tag}</div>
              </div>
              <div
                style={{
                  flex: '0 0 auto',
                  width: 50,
                  height: 50,
                  borderRadius: 25,
                  background: isActive ? card.color : 'rgba(255,255,255,0.07)',
                  color: isActive ? '#0b0d14' : colors.muted,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 28,
                  fontWeight: 900,
                }}
              >
                {isActive ? '✓' : i + 1}
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          position: 'absolute',
          top: 1080,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          fontFamily: font,
          opacity: fade(frame, 36, 12),
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            padding: '16px 26px',
            borderRadius: 18,
            background: 'rgba(16,19,29,0.92)',
            border: '1px solid rgba(255,255,255,0.14)',
            boxShadow: '0 16px 40px rgba(0,0,0,0.45)',
          }}
        >
          <div style={{ width: 48, height: 48, borderRadius: 12, background: colors.coral, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26 }}>🖼️</div>
          <div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#fff' }}>发现一张图片</div>
            <div style={{ marginTop: 2, fontSize: 21, color: '#b9c8e8' }}>点击收藏到表情包</div>
          </div>
          <div style={{ marginLeft: 10, padding: '6px 12px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', fontSize: 18, color: colors.muted }}>
            或按 Alt+F1
          </div>
        </div>
      </div>
      <ChipRow chips={d.chips} top={1240} activeColor={colors.green} />
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* Panel / paste                                                       */
/* ------------------------------------------------------------------ */
export const PanelDemo: React.FC<SceneProps> = ({ durationInFrames, data }) => {
  const { frame, fps } = useLocal();
  const d = data || {};
  const pasteMode = d.mode === 'paste';
  const panelPop = pop(frame, 6, fps);
  const clickStart = Math.round(3.6 * fps);
  const hideEnd = clickStart + Math.round(1.6 * fps);
  const clickT = interpolate(frame, [clickStart - 14, clickStart], [0, 1], clamp);
  const hidden = frame >= clickStart && frame < hideEnd;
  const cursorT = interpolate(frame, [12, clickStart - 14], [0, 1], clamp);
  const cx = interpolate(cursorT, [0, 1], [960, 560]);
  const cy = interpolate(cursorT, [0, 1], [1180, 690]);
  const pasted = pop(frame, 18, fps);
  const bubble = pop(frame, 34, fps);
  const panelIn = frame < hideEnd ? panelPop : pop(frame, hideEnd, fps);

  if (pasteMode) {
    return (
      <SceneShell durationInFrames={durationInFrames}>
        <SceneHeading data={d} />
        <div
          style={{
            position: 'absolute',
            left: 80,
            top: 430,
            width: 920,
            height: 660,
            borderRadius: 26,
            background: 'linear-gradient(160deg, #202638, #141926)',
            border: '1px solid rgba(255,255,255,0.13)',
            boxShadow: '0 28px 70px rgba(0,0,0,0.55)',
            overflow: 'hidden',
            fontFamily: font,
          }}
        >
          <div style={{ height: 72, padding: '0 24px', display: 'flex', alignItems: 'center', gap: 14, borderBottom: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)' }}>
            <div style={{ width: 36, height: 36, borderRadius: 12, background: colors.green, opacity: 0.9 }} />
            <div>
              <div style={{ fontSize: 25, fontWeight: 800, color: '#fff' }}>聊天窗口</div>
              <div style={{ fontSize: 17, color: colors.muted }}>微信 / QQ / 浏览器 / Word / PS</div>
            </div>
          </div>
          <div style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ alignSelf: 'flex-start', padding: '13px 20px', borderRadius: 18, background: '#2a3146', color: '#dfe5f2', fontSize: 26, fontWeight: 600 }}>
              这张表情包太可爱了，发我一份 😂
            </div>
            <div style={{ alignSelf: 'flex-end', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 9, transform: `scale(${bubble})`, opacity: bubble }}>
              <div style={{ width: 300, height: 300, borderRadius: 26, background: `linear-gradient(145deg, ${colors.orange}, ${colors.coral})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 170, boxShadow: '0 18px 40px rgba(255,122,138,0.35)', border: '3px solid rgba(255,255,255,0.25)' }}>
                😻
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', borderRadius: 999, background: 'rgba(78,224,163,0.15)', border: '1px solid rgba(78,224,163,0.5)', color: colors.green, fontSize: 23, fontWeight: 800 }}>
                ✓ 已粘贴 · 透明背景 / GIF 动画保留
              </div>
            </div>
          </div>
        </div>
        <div style={{ position: 'absolute', top: 1130, left: 0, right: 0 }}>
          <KeyRow keys={['Ctrl', 'V']} label="直接粘贴到任意应用" color={colors.green} />
        </div>
        <ChipRow chips={d.chips} top={1235} activeColor={colors.green} />
      </SceneShell>
    );
  }

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <SceneHeading data={d} />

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
          boxShadow: '0 30px 80px rgba(0,0,0,0.65)',
          transform: `scale(${0.86 + panelIn * 0.14})`,
          opacity: hidden ? 0 : panelIn,
          background: '#181a1f',
        }}
      >
        <Img src={staticFile('images/panel.png')} style={{ width: '100%', height: '100%', display: 'block' }} />
        {clickT > 0 ? (
          <div
            style={{
              position: 'absolute',
              left: 348,
              top: 160,
              width: 145,
              height: 145,
              borderRadius: 16,
              border: '4px solid #ffd166',
              boxShadow: '0 0 0 6px rgba(255,209,102,0.25)',
              opacity: 1 - clickT * 0.5,
              transform: `scale(${1 + clickT * 0.12})`,
            }}
          />
        ) : null}
      </div>
      {hidden ? (
        <div
          style={{
            position: 'absolute',
            top: 720,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            transform: `scale(${pop(frame, clickStart + 6, fps)})`,
            fontFamily: font,
          }}
        >
          <div style={{ padding: '20px 34px', borderRadius: 22, background: 'rgba(78,224,163,0.14)', border: '1px solid rgba(78,224,163,0.55)', color: colors.green, fontSize: 38, fontWeight: 900 }}>
            ✓ 已复制，面板自动隐藏
          </div>
        </div>
      ) : frame < clickStart ? (
        <Cursor x={cx} y={cy} scale={1.15} click={clickT} />
      ) : null}
      <div style={{ position: 'absolute', top: 1160, left: 0, right: 0 }}>
        <KeyRow keys={['Alt', 'F2']} label="唤出表情面板" color={colors.blue} />
      </div>
      <ChipRow chips={d.chips} top={1260} activeColor={colors.blue} />
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* Organize                                                            */
/* ------------------------------------------------------------------ */
export const OrganizeDemo: React.FC<SceneProps> = ({ durationInFrames, data }) => {
  const { frame, fps } = useLocal();
  const d = data || {};
  const dragT = interpolate(frame, [18, 52], [0, 1], clamp);
  const dragX = interpolate(dragT, [0, 1], [260, 610]);
  const dragY = interpolate(dragT, [0, 1], [600, 330]);
  const dropped = dragT >= 1;
  const moved = pop(frame, 52, fps);
  const menuIn = fade(frame, 70, 12);

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <SceneHeading data={d} />

      <div
        style={{
          position: 'absolute',
          left: 70,
          top: 390,
          width: 940,
          height: 350,
          borderRadius: 26,
          background: 'linear-gradient(160deg, #202536, #171b28)',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
          padding: '22px 24px',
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
                background: tab.active ? 'rgba(91,141,255,0.22)' : tab.name === '测试分组' && dragT > 0.65 ? 'rgba(78,224,163,0.22)' : 'rgba(255,255,255,0.05)',
                border: `1px solid ${tab.active ? 'rgba(91,141,255,0.6)' : tab.name === '测试分组' && dragT > 0.65 ? 'rgba(78,224,163,0.7)' : 'transparent'}`,
                color: tab.active ? '#dfe9ff' : '#b9c0d2',
                fontSize: 25,
                fontWeight: 800,
              }}
            >
              {tab.lock ? <span style={{ fontSize: 17 }}>🔒</span> : null}
              {tab.name}
              <span style={{ fontSize: 19, padding: '2px 8px', borderRadius: 999, background: 'rgba(255,255,255,0.1)', color: '#9aa2b8' }}>{tab.count}</span>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 24, display: 'flex', gap: 15 }}>
          {['😺', '😻', '🐱', '😹', '😸'].map((emoji, i) => (
            <div
              key={i}
              style={{
                width: 102,
                height: 102,
                borderRadius: 20,
                background: i === 1 ? `linear-gradient(145deg, ${colors.orange}, ${colors.coral})` : '#2b3145',
                border: '1px solid rgba(255,255,255,0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 54,
                opacity: i === 1 && !dropped ? 0.3 : 1,
              }}
            >
              {emoji}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 18, fontSize: 22, color: colors.muted, fontWeight: 600 }}>
          默认分组受保护 · 删除分组时表情自动移回默认分组
        </div>
      </div>

      {!dropped ? (
        <div
          style={{
            position: 'absolute',
            left: dragX - 46,
            top: dragY - 46,
            width: 92,
            height: 92,
            borderRadius: 20,
            background: `linear-gradient(145deg, ${colors.orange}, ${colors.coral})`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 54,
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
            top: 660,
            padding: '8px 18px',
            borderRadius: 12,
            background: 'rgba(78,224,163,0.18)',
            border: '1px solid rgba(78,224,163,0.55)',
            color: colors.green,
            fontSize: 25,
            fontWeight: 800,
            fontFamily: font,
            transform: `scale(${moved})`,
          }}
        >
          已移动到「测试分组」
        </div>
      ) : null}

      <div
        style={{
          position: 'absolute',
          left: 90,
          top: 800,
          width: 900,
          borderRadius: 22,
          background: 'rgba(26,30,43,0.95)',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 18px 44px rgba(0,0,0,0.4)',
          padding: '18px 22px',
          opacity: menuIn,
          transform: `translateY(${slideUp(frame, 70, 24)}px)`,
          fontFamily: font,
        }}
      >
        {[
          { label: '移动到分组', sub: '默认分组 / 测试分组' },
          { label: '打开所在文件夹', sub: '在资源管理器中定位' },
          { label: '删除表情', sub: '二次确认 · 同时删除图片文件', danger: true },
        ].map((item) => (
          <div
            key={item.label}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '13px 14px',
              borderRadius: 10,
              color: item.danger ? '#ff9b9b' : '#e3e6ed',
              fontSize: 27,
              fontWeight: 700,
            }}
          >
            <span>{item.label}</span>
            <span style={{ fontSize: 20, color: colors.muted, fontWeight: 600 }}>{item.sub}</span>
          </div>
        ))}
      </div>

      <ChipRow chips={d.chips} top={1240} activeColor={colors.green} />
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* OCR                                                                 */
/* ------------------------------------------------------------------ */
export const OcrDemo: React.FC<SceneProps> = ({ durationInFrames, data }) => {
  const { frame, fps } = useLocal();
  const d = data || {};
  const scan = interpolate(frame, [8, 8 + 1.5 * fps], [0, 100], clamp);
  const lines = [
    '本周项目进展',
    '1. 完成截图工具优化',
    '2. 新增表情包收藏',
    '3. 修复录屏边框问题',
    '4. 下周计划：发布 0.2.8',
    '5. 感谢大家支持！',
  ];
  const copied = frame > 4.6 * fps;

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <SceneHeading data={d} />

      <div
        style={{
          position: 'absolute',
          left: 70,
          top: 430,
          width: 940,
          height: 620,
          borderRadius: 24,
          background: 'linear-gradient(180deg, #f7f9fd, #e9eef7)',
          boxShadow: '0 26px 60px rgba(0,0,0,0.48)',
          overflow: 'hidden',
          fontFamily: font,
          padding: '34px 42px',
          color: '#26324a',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 23, fontWeight: 800, color: '#7b869c' }}>截图预览</div>
          <div style={{ padding: '6px 14px', borderRadius: 999, background: 'rgba(91,141,255,0.14)', border: '1px solid rgba(91,141,255,0.45)', color: '#3b6ef5', fontSize: 21, fontWeight: 800 }}>
            已识别 12 行
          </div>
        </div>
        <div style={{ marginTop: 26, display: 'flex', flexDirection: 'column', gap: 18 }}>
          {lines.map((line, i) => (
            <div
              key={line}
              style={{
                position: 'relative',
                padding: '10px 16px',
                borderRadius: 10,
                fontSize: 34,
                fontWeight: i === 0 ? 900 : 700,
                color: i === 0 ? '#18233a' : '#31405c',
                background: i >= 1 && i <= 3 ? 'rgba(59,130,246,0.16)' : 'transparent',
                border: i >= 1 && i <= 3 ? '1px solid rgba(59,130,246,0.5)' : '1px solid transparent',
              }}
            >
              {line}
            </div>
          ))}
        </div>
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: `${10 + scan * 0.7}%`,
            height: 4,
            background: 'linear-gradient(90deg, transparent, #3b82f6, transparent)',
            boxShadow: '0 0 22px rgba(59,130,246,0.8)',
            opacity: frame < 1.6 * fps ? 1 : 0,
          }}
        />
        {copied ? (
          <div
            style={{
              position: 'absolute',
              right: 34,
              bottom: 30,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '12px 20px',
              borderRadius: 14,
              background: 'rgba(78,224,163,0.95)',
              color: '#06341f',
              fontSize: 26,
              fontWeight: 900,
              transform: `scale(${pop(frame, Math.round(4.6 * fps), fps)})`,
            }}
          >
            ✓ 已复制选中文字
          </div>
        ) : null}
      </div>

      <div style={{ position: 'absolute', top: 1100, left: 0, right: 0 }}>
        <KeyRow keys={['Ctrl', 'C']} label="复制选中文字" color={colors.cyan} />
      </div>
      <ChipRow chips={d.chips} top={1210} activeColor={colors.cyan} />
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* History                                                             */
/* ------------------------------------------------------------------ */
export const HistoryDemo: React.FC<SceneProps> = ({ durationInFrames, data }) => {
  const { frame, fps } = useLocal();
  const d = data || {};
  const search = '项目'.slice(0, Math.min(2, Math.floor(frame / (fps * 0.6))));
  const selected = frame > 2.5 * fps;
  const cards = [
    { label: '项目周报', color: colors.blue, emoji: '📊' },
    { label: '聊天记录', color: colors.green, emoji: '💬' },
    { label: '报错截图', color: colors.coral, emoji: '🐞' },
    { label: '设计稿', color: colors.orange, emoji: '🎨' },
    { label: '数据对比', color: colors.purple, emoji: '📈' },
    { label: '教程长图', color: colors.cyan, emoji: '📚' },
  ];

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <SceneHeading data={d} />

      <div
        style={{
          position: 'absolute',
          left: 70,
          top: 390,
          width: 940,
          height: 720,
          borderRadius: 26,
          background: 'linear-gradient(160deg, #202536, #171b28)',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 26px 64px rgba(0,0,0,0.5)',
          overflow: 'hidden',
          fontFamily: font,
        }}
      >
        <div style={{ height: 74, padding: '0 22px', display: 'flex', alignItems: 'center', gap: 14, borderBottom: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)' }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: colors.blue, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🕘</div>
          <span style={{ fontSize: 25, fontWeight: 800, color: '#fff' }}>截图历史</span>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, padding: '7px 14px', borderRadius: 10, background: '#10121a', border: '1px solid rgba(255,255,255,0.12)', fontSize: 21, color: '#cfd6e6', minWidth: 210 }}>
            🔍 {search || '搜索文件名 / 日期 / 尺寸'}
          </div>
        </div>
        <div style={{ padding: '18px 22px', display: 'flex', gap: 10 }}>
          {['全部', '收藏', '今天', 'GIF'].map((tab, i) => (
            <div key={tab} style={{ padding: '7px 15px', borderRadius: 999, background: i === 0 ? 'rgba(91,141,255,0.25)' : 'rgba(255,255,255,0.05)', border: `1px solid ${i === 0 ? 'rgba(91,141,255,0.6)' : 'transparent'}`, color: i === 0 ? '#dfe9ff' : colors.muted, fontSize: 21, fontWeight: 700 }}>
              {tab}
            </div>
          ))}
        </div>
        <div style={{ padding: '0 22px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
          {cards.map((card, i) => {
            const appear = pop(frame, 10 + i * 4, fps);
            return (
              <div
                key={card.label}
                style={{
                  height: 205,
                  borderRadius: 18,
                  background: 'rgba(255,255,255,0.04)',
                  border: `1px solid ${selected && i === 0 ? 'rgba(255,209,102,0.7)' : 'rgba(255,255,255,0.08)'}`,
                  padding: '12px 14px',
                  opacity: appear,
                  transform: `translateY(${(1 - appear) * 16}px)`,
                }}
              >
                <div style={{ height: 118, borderRadius: 12, background: `linear-gradient(145deg, ${card.color}44, ${card.color}18)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 54 }}>{card.emoji}</div>
                <div style={{ marginTop: 9, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 21, fontWeight: 800, color: '#e8ecf6' }}>{card.label}</span>
                  <span style={{ fontSize: 20, color: selected && i === 0 ? colors.yellow : colors.muted }}>{selected && i === 0 ? '★' : '☆'}</span>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ position: 'absolute', left: 22, right: 22, bottom: 18, display: 'flex', gap: 10, justifyContent: 'center' }}>
          {['复制', '贴图', '识图', '打开位置', '删除'].map((action, i) => (
            <div key={action} style={{ padding: '9px 18px', borderRadius: 10, background: i === 0 ? 'rgba(91,141,255,0.28)' : 'rgba(255,255,255,0.06)', border: `1px solid ${i === 0 ? 'rgba(91,141,255,0.6)' : 'rgba(255,255,255,0.1)'}`, color: i === 0 ? '#dfe9ff' : '#cdd4e5', fontSize: 22, fontWeight: 700 }}>
              {action}
            </div>
          ))}
        </div>
      </div>

      <div style={{ position: 'absolute', top: 1130, left: 0, right: 0 }}>
        <KeyRow keys={['F2']} label="打开 / 隐藏历史" color={colors.blue} />
      </div>
      <ChipRow chips={d.chips} top={1235} activeColor={colors.blue} />
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* Shortcut settings                                                   */
/* ------------------------------------------------------------------ */
export const ShortcutDemo: React.FC<SceneProps> = ({ durationInFrames, data }) => {
  const { frame, fps } = useLocal();
  const d = data || {};
  const recording = frame > 1.2 * fps && frame < 4.0 * fps;
  const applied = frame >= 4.0 * fps;
  const conflict = frame > 6.4 * fps && frame < 8.8 * fps;
  const rows = [
    { label: '截图', key: 'F1' },
    { label: '贴图（剪贴板）', key: 'F3' },
    { label: '截图历史', key: 'F2' },
    { label: '录屏（GIF）', key: 'Ctrl+F1', active: true },
    { label: '表情面板', key: 'Alt+F2' },
    { label: '截图收藏表情', key: 'Alt+F3' },
  ];

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <SceneHeading data={d} />

      <div
        style={{
          position: 'absolute',
          left: 70,
          top: 400,
          width: 940,
          height: 690,
          borderRadius: 26,
          background: 'linear-gradient(160deg, #202536, #171b28)',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 26px 64px rgba(0,0,0,0.5)',
          padding: '24px 26px',
          fontFamily: font,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 30, fontWeight: 900, color: '#fff' }}>全局快捷键</div>
          <div style={{ padding: '7px 14px', borderRadius: 999, background: conflict ? 'rgba(255,122,138,0.16)' : 'rgba(78,224,163,0.14)', border: `1px solid ${conflict ? 'rgba(255,122,138,0.5)' : 'rgba(78,224,163,0.45)'}`, color: conflict ? colors.coral : colors.green, fontSize: 21, fontWeight: 800 }}>
            {conflict ? '冲突已回退' : applied ? '已生效' : recording ? '录制中' : '点击即改'}
          </div>
        </div>
        <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 11 }}>
          {rows.map((row) => {
            const active = row.active && !conflict;
            return (
              <div
                key={row.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  height: 68,
                  padding: '0 18px',
                  borderRadius: 13,
                  background: active ? 'rgba(255,179,107,0.10)' : 'rgba(255,255,255,0.035)',
                  border: `1px solid ${active ? 'rgba(255,179,107,0.55)' : 'rgba(255,255,255,0.06)'}`,
                }}
              >
                <span style={{ width: 230, fontSize: 25, color: '#c8cfdf', fontWeight: 700 }}>{row.label}</span>
                <span style={{ flex: 1, padding: '8px 13px', borderRadius: 10, background: '#10121a', border: '1px solid rgba(255,255,255,0.12)', color: active ? colors.orange : '#e8ecf6', fontSize: 24, fontWeight: 800 }}>
                  {active && recording ? '请按下快捷键…' : row.key}
                </span>
                {active && recording ? (
                  <KeyCap size={22} color={colors.orange}>Ctrl+F1</KeyCap>
                ) : (
                  <span style={{ color: conflict && row.active ? colors.coral : colors.muted, fontSize: 22 }}>{conflict && row.active ? '↩' : '✓'}</span>
                )}
              </div>
            );
          })}
        </div>
        {conflict ? (
          <div style={{ marginTop: 16, padding: '12px 16px', borderRadius: 12, background: 'rgba(255,122,138,0.12)', border: '1px solid rgba(255,122,138,0.4)', color: '#ffc1c9', fontSize: 23, fontWeight: 700 }}>
            与其它功能重复，已自动恢复为原快捷键
          </div>
        ) : (
          <div style={{ marginTop: 16, fontSize: 22, color: colors.muted, fontWeight: 600 }}>
            录制期间临时挂起全局快捷键，按完立即生效
          </div>
        )}
      </div>
      <ChipRow chips={d.chips} top={1160} activeColor={colors.orange} />
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* Directory migration                                                 */
/* ------------------------------------------------------------------ */
export const DirDemo: React.FC<SceneProps> = ({ durationInFrames, data }) => {
  const { frame, fps } = useLocal();
  const d = data || {};
  const progress = interpolate(frame, [14, 14 + 4 * fps], [0, 100], clamp);
  const done = progress >= 100;

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <SceneHeading data={d} />

      <div
        style={{
          position: 'absolute',
          left: 70,
          top: 420,
          width: 940,
          height: 700,
          borderRadius: 26,
          background: 'linear-gradient(160deg, #202536, #171b28)',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 26px 64px rgba(0,0,0,0.5)',
          padding: '26px 28px',
          fontFamily: font,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 30, fontWeight: 900, color: '#fff' }}>目录设置</div>
          <div style={{ padding: '7px 14px', borderRadius: 999, background: 'rgba(78,224,163,0.14)', border: '1px solid rgba(78,224,163,0.45)', color: colors.green, fontSize: 21, fontWeight: 800 }}>
            {done ? '迁移完成' : '正在迁移…'}
          </div>
        </div>
        <div style={{ marginTop: 26, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ padding: '20px 22px', borderRadius: 18, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ fontSize: 23, color: colors.muted, fontWeight: 700 }}>截图保存目录</div>
            <div style={{ marginTop: 6, fontSize: 34, fontWeight: 900, color: '#fff' }}>D:\文件\cutting</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, color: colors.blue, fontSize: 28, fontWeight: 900 }}>
            <span>↓ 自动跟随</span>
            <span style={{ fontSize: 36 }}>↓</span>
          </div>
          <div style={{ padding: '20px 22px', borderRadius: 18, background: 'rgba(91,141,255,0.10)', border: '1px solid rgba(91,141,255,0.45)' }}>
            <div style={{ fontSize: 23, color: colors.muted, fontWeight: 700 }}>表情包目录（只读显示）</div>
            <div style={{ marginTop: 6, fontSize: 34, fontWeight: 900, color: colors.cyan }}>D:\文件\cutting\stickers</div>
          </div>
        </div>
        <div style={{ marginTop: 28 }}>
          <div style={{ height: 16, borderRadius: 8, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
            <div style={{ width: `${progress}%`, height: '100%', borderRadius: 8, background: `linear-gradient(90deg, ${colors.blue}, ${colors.green})` }} />
          </div>
          <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', fontSize: 23, color: colors.muted, fontWeight: 700 }}>
            <span>{done ? '全部表情与分组已迁移' : '正在复制表情数据…'}</span>
            <span>{done ? '旧数据已删除' : `${Math.round(progress)}%`}</span>
          </div>
        </div>
        {done ? (
          <div style={{ marginTop: 22, display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px', borderRadius: 14, background: 'rgba(78,224,163,0.12)', border: '1px solid rgba(78,224,163,0.45)', color: colors.green, fontSize: 25, fontWeight: 800 }}>
            ✓ 新目录生效，旧表情包数据已清理
          </div>
        ) : null}
      </div>

      <ChipRow chips={d.chips} top={1160} activeColor={colors.green} />
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* Stats                                                               */
/* ------------------------------------------------------------------ */
export const StatsDemo: React.FC<SceneProps> = ({ durationInFrames, data }) => {
  const { frame, fps } = useLocal();
  const d = data || {};
  return (
    <SceneShell durationInFrames={durationInFrames}>
      <SceneHeading data={d} />
      <StatsGrid data={d} top={450} />
      <ChipRow chips={d.chips} top={1040} activeColor={colors.orange} />
      <div style={{ position: 'absolute', top: 1160, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: fade(frame, 30, 12) }}>
        <div style={{ padding: '16px 30px', borderRadius: 18, background: 'rgba(255,179,107,0.12)', border: '1px solid rgba(255,179,107,0.45)', color: colors.orange, fontSize: 32, fontWeight: 900, fontFamily: font, transform: `scale(${pop(frame, 30, fps)})` }}>
          效率直接拉满 ⚡
        </div>
      </div>
    </SceneShell>
  );
};

/* ------------------------------------------------------------------ */
/* CTA                                                                 */
/* ------------------------------------------------------------------ */
export const CtaScene: React.FC<SceneProps> = ({ durationInFrames, data }) => {
  const { frame, fps } = useLocal();
  const d = data || {};
  const iconPop = pop(frame, 4, fps);
  const repoIn = pop(frame, 22, fps);
  const starPulse = 1 + Math.sin((frame / fps) * Math.PI * 2) * 0.04;
  const glow = 0.5 + 0.5 * Math.abs(Math.sin((frame / fps) * Math.PI * 2));

  return (
    <SceneShell durationInFrames={durationInFrames}>
      <div style={{ position: 'absolute', top: 140, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', fontFamily: font }}>
        <div style={{ width: 170, height: 170, borderRadius: 44, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.18)', boxShadow: '0 24px 70px rgba(255,122,138,0.45)', transform: `scale(${0.8 + iconPop * 0.2})` }}>
          <Img src={staticFile('images/icon.png')} style={{ width: '100%', height: '100%' }} />
        </div>
        <div style={{ marginTop: 24, fontSize: 158, fontWeight: 900, lineHeight: 1, background: `linear-gradient(110deg, ${colors.orange} 0%, ${colors.coral} 55%, #ff5f8f 100%)`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>
          Cutting
        </div>
        <div style={{ marginTop: 20, fontSize: 48, fontWeight: 900, color: '#fff', textAlign: 'center' }}>
          截图 + 表情包，一个工具全搞定
        </div>
        <div style={{ marginTop: 34, display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center', padding: '0 60px' }}>
          <Chip label="绿色免安装" active color={colors.green} />
          <Chip label="数据全在本机" active color={colors.orange} />
          {(d.chips || []).map((chip) => (
            <Chip key={chip} label={chip} />
          ))}
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: 90,
          top: 870,
          width: 900,
          borderRadius: 28,
          background: 'linear-gradient(160deg, #242a3e, #161a28)',
          border: '1px solid rgba(255,255,255,0.14)',
          boxShadow: '0 28px 70px rgba(0,0,0,0.55)',
          padding: '32px 34px',
          fontFamily: font,
          opacity: Math.min(1, repoIn),
          transform: `translateY(${(1 - repoIn) * 50}px) scale(${0.9 + repoIn * 0.1})`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 42, color: '#111522', fontWeight: 900 }}>★</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 23, color: colors.muted, fontWeight: 700, letterSpacing: 1 }}>GITHUB · 免费开源</div>
            <div style={{ marginTop: 4, fontSize: 39, fontWeight: 900, color: '#fff' }}>Steven-hsm / cutting</div>
          </div>
          <div style={{ padding: '14px 22px', borderRadius: 16, background: 'rgba(255,209,102,0.14)', border: '1px solid rgba(255,209,102,0.55)', color: colors.yellow, fontSize: 29, fontWeight: 900, transform: `scale(${starPulse})`, boxShadow: `0 0 ${28 * glow}px rgba(255,209,102,0.35)`, whiteSpace: 'nowrap' }}>
            ⭐ Star
          </div>
        </div>
        <div style={{ marginTop: 24, padding: '17px 22px', borderRadius: 16, background: 'rgba(0,0,0,0.28)', border: '1px solid rgba(255,255,255,0.08)', fontSize: 31, fontWeight: 800, color: colors.cyan, textAlign: 'center' }}>
          github.com/Steven-hsm/cutting
        </div>
        <div style={{ marginTop: 20, display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap', color: colors.muted, fontSize: 25, fontWeight: 700 }}>
          <span>Releases 下载便携版</span>
          <span style={{ color: '#4b546b' }}>·</span>
          <span>Windows 10 / 11</span>
          <span style={{ color: '#4b546b' }}>·</span>
          <span>v0.2.8</span>
        </div>
      </div>

      <div style={{ position: 'absolute', top: 1320, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap', padding: '0 70px', opacity: fade(frame, 40, 14), fontFamily: font }}>
        {['F1 截图', 'Ctrl+F1 录屏', 'Alt+F2 表情面板', 'Alt+F3 截图收藏'].map((text) => (
          <div key={text} style={{ padding: '11px 18px', borderRadius: 14, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#d7deee', fontSize: 24, fontWeight: 700 }}>
            {text}
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', top: 1430, left: 0, right: 0, textAlign: 'center', fontFamily: font, fontSize: 32, fontWeight: 800, color: colors.muted, opacity: fade(frame, 50, 14) }}>
        觉得好用，点个 Star 支持一下 ⭐
      </div>
    </SceneShell>
  );
};

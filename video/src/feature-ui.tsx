import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { colors, font } from './theme';
import { GradientText, KeyCap } from './components';

export type FeatureSegment = {
  text: string;
  rawText?: string;
  file: string;
  start: number;
  duration: number;
};

export type FeatureSceneData = {
  kicker?: string;
  title?: string;
  highlight?: string;
  subtitle?: string;
  chips?: string[];
  pains?: Array<{ emoji: string; text: string }>;
  cards?: Array<{ value: string; label: string }>;
  variant?: string;
  mode?: string;
  [key: string]: unknown;
};

export type FeatureScene = {
  id: string;
  component: string;
  data?: FeatureSceneData;
  startFrame: number;
  durationFrames: number;
  start: number;
  duration: number;
  segments: FeatureSegment[];
};

export type FeatureTimeline = {
  slug: string;
  title: string;
  episode: string;
  fps: number;
  width: number;
  height: number;
  totalFrames: number;
  totalSeconds: number;
  scenes: FeatureScene[];
};

export const clamp = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

export const fade = (frame: number, start: number, duration = 12) =>
  interpolate(frame, [start, start + duration], [0, 1], clamp);

export const slideUp = (frame: number, start: number, distance = 30, duration = 14) =>
  interpolate(frame, [start, start + duration], [distance, 0], clamp);

export const pop = (frame: number, start: number, fps: number) =>
  spring({
    frame: frame - start,
    fps,
    config: { damping: 12, stiffness: 190, mass: 0.7 },
  });

export const FastBackground: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: colors.bg, overflow: 'hidden' }}>
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse at 15% 0%, rgba(255,122,138,0.20) 0%, transparent 48%), radial-gradient(ellipse at 90% 88%, rgba(91,141,255,0.22) 0%, transparent 55%), linear-gradient(160deg, #0b0d14 0%, #101522 52%, #090b11 100%)',
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.032) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.032) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          maskImage: 'radial-gradient(ellipse at 50% 38%, black 0%, transparent 76%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 50% 38%, black 0%, transparent 76%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 50% 45%, transparent 42%, rgba(0,0,0,0.55) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

export const FeatureBrandBar: React.FC<{ episode: string; title: string }> = ({
  episode,
  title,
}) => {
  return (
    <div
      style={{
        position: 'absolute',
        top: 56,
        left: 56,
        right: 56,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 50,
        fontFamily: font,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '10px 22px 10px 12px',
          borderRadius: 999,
          border: '1px solid rgba(255,255,255,0.12)',
          background: 'rgba(16,19,29,0.78)',
        }}
      >
        <Img src={staticFile('images/icon.png')} style={{ width: 46, height: 46, borderRadius: 12 }} />
        <span style={{ fontSize: 28, fontWeight: 800, color: colors.text, letterSpacing: 0.5 }}>
          Cutting
        </span>
        <span style={{ fontSize: 21, color: colors.muted, fontWeight: 600 }}>
          {episode} · {title}
        </span>
      </div>
      <div
        style={{
          padding: '10px 18px',
          borderRadius: 999,
          border: '1px solid rgba(255,255,255,0.12)',
          background: 'rgba(16,19,29,0.78)',
          color: colors.muted,
          fontSize: 21,
          fontWeight: 700,
          letterSpacing: 0.5,
          whiteSpace: 'nowrap',
        }}
      >
        v0.2.8 · 免费开源
      </div>
    </div>
  );
};

export const FeatureCaption: React.FC<{ timeline: FeatureTimeline }> = ({ timeline }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  let active: { scene: FeatureScene; seg: FeatureSegment; startFrame: number } | null = null;
  for (const scene of timeline.scenes) {
    for (const seg of scene.segments) {
      const startFrame = scene.startFrame + Math.round(seg.start * fps);
      const endFrame = startFrame + Math.round(seg.duration * fps);
      if (frame >= startFrame - 2 && frame <= endFrame + 5) {
        active = { scene, seg, startFrame };
      }
    }
  }
  if (!active) return null;
  const local = frame - active.startFrame;
  const enter = spring({
    frame: local,
    fps,
    config: { damping: 14, stiffness: 220, mass: 0.7 },
  });
  const opacity = interpolate(local, [0, 6], [0, 1], clamp);
  const y = interpolate(enter, [0, 1], [26, 0]);

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 110,
        display: 'flex',
        justifyContent: 'center',
        zIndex: 90,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          maxWidth: 930,
          margin: '0 54px',
          padding: '18px 34px 20px',
          borderRadius: 22,
          background: 'rgba(10,12,20,0.86)',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 14px 40px rgba(0,0,0,0.45)',
          fontFamily: font,
          fontSize: 41,
          fontWeight: 800,
          lineHeight: 1.38,
          color: '#ffffff',
          textAlign: 'center',
          letterSpacing: 0.4,
          opacity,
          transform: `translateY(${y}px)`,
        }}
      >
        {active.seg.text}
      </div>
    </div>
  );
};

export const FeatureProgress: React.FC<{ timeline: FeatureTimeline }> = ({ timeline }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const total = Math.max(1, Math.round(timeline.totalSeconds * fps));
  const pct = Math.min(1, frame / total);
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: 10,
        background: 'rgba(255,255,255,0.08)',
        zIndex: 95,
      }}
    >
      <div
        style={{
          height: '100%',
          width: `${pct * 100}%`,
          background: `linear-gradient(90deg, ${colors.orange}, ${colors.coral}, ${colors.blue})`,
        }}
      />
    </div>
  );
};

export const Chip: React.FC<{
  label: string;
  color?: string;
  active?: boolean;
  style?: React.CSSProperties;
}> = ({ label, color = colors.blue, active = false, style }) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 8,
      padding: '11px 20px',
      borderRadius: 15,
      border: `1px solid ${active ? color : 'rgba(255,255,255,0.12)'}`,
      background: active ? `${color}2a` : 'rgba(255,255,255,0.05)',
      color: active ? '#ffffff' : '#cdd4e5',
      fontSize: 28,
      fontWeight: 700,
      fontFamily: font,
      letterSpacing: 0.3,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {label}
  </div>
);

export const SceneHeading: React.FC<{
  data?: FeatureSceneData;
  style?: React.CSSProperties;
}> = ({ data, style }) => {
  const d = data || {};
  return (
    <div
      style={{
        position: 'absolute',
        top: 148,
        left: 64,
        right: 64,
        textAlign: 'center',
        fontFamily: font,
        ...style,
      }}
    >
      {d.kicker ? (
        <div
          style={{
            display: 'inline-flex',
            padding: '8px 20px',
            borderRadius: 999,
            background: 'rgba(255,255,255,0.07)',
            border: '1px solid rgba(255,255,255,0.12)',
            color: colors.muted,
            fontSize: 25,
            fontWeight: 700,
            letterSpacing: 2,
            marginBottom: 16,
          }}
        >
          {d.kicker}
        </div>
      ) : null}
      <div
        style={{
          fontSize: 74,
          fontWeight: 900,
          lineHeight: 1.18,
          letterSpacing: 0.5,
          color: colors.text,
        }}
      >
        {d.title || ''}
        {d.highlight ? (
          <>
            {' '}
            <GradientText>{d.highlight}</GradientText>
          </>
        ) : null}
      </div>
      {d.subtitle ? (
        <div
          style={{
            marginTop: 14,
            fontSize: 34,
            fontWeight: 700,
            color: colors.muted,
            lineHeight: 1.4,
          }}
        >
          {d.subtitle}
        </div>
      ) : null}
    </div>
  );
};

export const KeyRow: React.FC<{ keys: string[]; label?: string; color?: string }> = ({
  keys,
  label,
  color = colors.text,
}) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 14, justifyContent: 'center', fontFamily: font }}>
    {keys.map((key, i) => (
      <React.Fragment key={key}>
        {i > 0 ? <span style={{ fontSize: 40, color: colors.muted, fontWeight: 800 }}>+</span> : null}
        <KeyCap size={38} color={color}>
          {key}
        </KeyCap>
      </React.Fragment>
    ))}
    {label ? (
      <span style={{ marginLeft: 10, fontSize: 40, fontWeight: 900, color: '#fff' }}>{label}</span>
    ) : null}
  </div>
);

export const StatsGrid: React.FC<{ data?: FeatureSceneData; top?: number }> = ({ data, top = 440 }) => {
  const cards = data?.cards || [];
  return (
    <div
      style={{
        position: 'absolute',
        top,
        left: 70,
        right: 70,
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: 22,
        fontFamily: font,
      }}
    >
      {cards.map((card, i) => (
        <div
          key={`${card.value}-${i}`}
          style={{
            minHeight: 230,
            borderRadius: 26,
            border: '1px solid rgba(255,255,255,0.12)',
            background: 'linear-gradient(160deg, rgba(35,40,58,0.95), rgba(20,24,36,0.95))',
            boxShadow: '0 16px 40px rgba(0,0,0,0.35)',
            padding: '28px 26px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 12,
          }}
        >
          <div style={{ fontSize: 56, fontWeight: 900, color: colors.orange, lineHeight: 1.1 }}>
            {card.value}
          </div>
          <div style={{ fontSize: 27, fontWeight: 700, color: colors.muted, lineHeight: 1.35 }}>
            {card.label}
          </div>
        </div>
      ))}
    </div>
  );
};

export const ChipRow: React.FC<{ chips?: string[]; top: number; activeColor?: string }> = ({
  chips = [],
  top,
  activeColor = colors.blue,
}) => (
  <div
    style={{
      position: 'absolute',
      top,
      left: 60,
      right: 60,
      display: 'flex',
      justifyContent: 'center',
      flexWrap: 'wrap',
      gap: 14,
      fontFamily: font,
    }}
  >
    {chips.map((chip, i) => (
      <Chip key={chip} label={chip} active={i === 0} color={activeColor} />
    ))}
  </div>
);

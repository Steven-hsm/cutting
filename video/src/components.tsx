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
import timeline from './timeline.json';
import { colors, font } from './theme';

export const GradientText: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ children, style }) => {
  return (
    <span
      style={{
        background: `linear-gradient(110deg, ${colors.orange} 0%, ${colors.coral} 45%, #ff5f8f 100%)`,
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        color: 'transparent',
        ...style,
      }}
    >
      {children}
    </span>
  );
};

export const KeyCap: React.FC<{
  children: React.ReactNode;
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({ children, size = 44, color = colors.text, style }) => {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: size * 1.25,
        height: size * 1.32,
        padding: `0 ${size * 0.34}px`,
        borderRadius: size * 0.24,
        border: '1px solid rgba(255,255,255,0.22)',
        borderBottom: `${Math.max(4, size * 0.12)}px solid rgba(255,255,255,0.16)`,
        background: 'linear-gradient(180deg, #343a4e 0%, #232838 100%)',
        boxShadow: '0 6px 18px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.18)',
        color,
        fontFamily: font,
        fontWeight: 800,
        fontSize: size,
        lineHeight: 1,
        letterSpacing: 0.5,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {children}
    </span>
  );
};

export const Pill: React.FC<{
  children: React.ReactNode;
  color?: string;
  style?: React.CSSProperties;
}> = ({ children, color = colors.blue, style }) => {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 20px',
        borderRadius: 999,
        border: `1px solid ${color}66`,
        background: `${color}1f`,
        color,
        fontFamily: font,
        fontSize: 26,
        fontWeight: 700,
        letterSpacing: 1,
        ...style,
      }}
    >
      {children}
    </span>
  );
};

export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const blob1X = 200 + Math.sin(t * 0.45) * 120;
  const blob1Y = 320 + Math.cos(t * 0.38) * 100;
  const blob2X = 860 + Math.cos(t * 0.5) * 110;
  const blob2Y = 1380 + Math.sin(t * 0.42) * 130;
  const blob3X = 540 + Math.sin(t * 0.6) * 180;
  const blob3Y = 980 + Math.cos(t * 0.33) * 120;

  return (
    <AbsoluteFill style={{ background: colors.bg, overflow: 'hidden' }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at 50% 0%, #1b2140 0%, transparent 55%), linear-gradient(180deg, #0c0f19 0%, #0a0c13 100%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: blob1X - 420,
          top: blob1Y - 420,
          width: 840,
          height: 840,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,122,138,0.30) 0%, transparent 68%)',
          filter: 'blur(30px)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: blob2X - 460,
          top: blob2Y - 460,
          width: 920,
          height: 920,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(91,141,255,0.30) 0%, transparent 68%)',
          filter: 'blur(30px)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: blob3X - 300,
          top: blob3Y - 300,
          width: 600,
          height: 600,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,179,107,0.14) 0%, transparent 70%)',
          filter: 'blur(20px)',
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          maskImage: 'radial-gradient(ellipse at 50% 40%, black 0%, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 50% 40%, black 0%, transparent 78%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(0,0,0,0.55) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

export const BrandBar: React.FC = () => {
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
          background: 'rgba(16,19,29,0.72)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <Img src={staticFile('images/icon.png')} style={{ width: 46, height: 46, borderRadius: 12 }} />
        <span style={{ fontSize: 28, fontWeight: 800, color: colors.text, letterSpacing: 0.5 }}>
          Cutting
        </span>
        <span style={{ fontSize: 22, color: colors.muted, fontWeight: 600 }}>截图 & 表情包</span>
      </div>
      <div
        style={{
          padding: '10px 20px',
          borderRadius: 999,
          border: '1px solid rgba(255,255,255,0.12)',
          background: 'rgba(16,19,29,0.72)',
          color: colors.muted,
          fontSize: 22,
          fontWeight: 700,
          letterSpacing: 1,
        }}
      >
        v0.2.4
      </div>
    </div>
  );
};

export const SceneShell: React.FC<{
  children: React.ReactNode;
  durationInFrames: number;
  style?: React.CSSProperties;
}> = ({ children, durationInFrames, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 160 } });
  const opacity = interpolate(
    frame,
    [0, 10, Math.max(11, durationInFrames - 10), durationInFrames - 1],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );
  const scale = interpolate(enter, [0, 1], [0.965, 1]);
  const translateY = interpolate(enter, [0, 1], [26, 0]);
  return (
    <AbsoluteFill
      style={{
        opacity,
        transform: `translateY(${translateY}px) scale(${scale})`,
        fontFamily: font,
        color: colors.text,
        ...style,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

type Segment = { text: string; file: string; start: number; duration: number };
type TimelineScene = {
  id: string;
  startFrame: number;
  durationFrames: number;
  segments: Segment[];
};
const typedTimeline = timeline as unknown as {
  fps: number;
  totalFrames: number;
  scenes: TimelineScene[];
};

export const CaptionOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  let active: { scene: TimelineScene; seg: Segment; startFrame: number } | null = null;
  for (const scene of typedTimeline.scenes) {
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
  const opacity = interpolate(local, [0, 6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const y = interpolate(enter, [0, 1], [28, 0]);
  const displayText = active.seg.text
    .replace(/G I F/g, 'GIF')
    .replace(/(^|[^A-Za-z])F 一/g, '$1F1')
    .replace(/(^|[^A-Za-z])F 二/g, '$1F2')
    .replace(/(^|[^A-Za-z])F 三/g, '$1F3')
    .replace(/Control/g, 'Ctrl')
    .replace(/Git Hub/g, 'GitHub')
    .replace(/Steven H S M/g, 'Steven-hsm');

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 112,
        display: 'flex',
        justifyContent: 'center',
        zIndex: 90,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          maxWidth: 920,
          margin: '0 60px',
          padding: '18px 34px 20px',
          borderRadius: 22,
          background: 'rgba(10,12,20,0.84)',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 14px 40px rgba(0,0,0,0.45)',
          fontFamily: font,
          fontSize: 42,
          fontWeight: 800,
          lineHeight: 1.38,
          color: '#ffffff',
          textAlign: 'center',
          letterSpacing: 0.5,
          opacity,
          transform: `translateY(${y}px)`,
        }}
      >
        {displayText}
      </div>
    </div>
  );
};

export const ProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const total = Math.max(1, Math.round(typedTimeline.totalSeconds * fps));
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
          boxShadow: '0 0 18px rgba(255,122,138,0.55)',
        }}
      />
    </div>
  );
};

export const Cursor: React.FC<{
  x: number;
  y: number;
  scale?: number;
  click?: number;
}> = ({ x, y, scale = 1, click = 0 }) => {
  const ripple = Math.max(0, Math.min(1, click));
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: 0,
        height: 0,
        zIndex: 120,
        transform: `scale(${scale})`,
        transformOrigin: '0 0',
      }}
    >
      {ripple > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: -42 * ripple,
            top: -42 * ripple,
            width: 84 * ripple,
            height: 84 * ripple,
            borderRadius: '50%',
            border: '5px solid rgba(255,255,255,0.9)',
            opacity: 1 - ripple,
          }}
        />
      ) : null}
      <svg width="54" height="64" viewBox="0 0 54 64" style={{ position: 'absolute', left: -4, top: -4 }}>
        <path
          d="M4 4 L4 46 L16 35 L25 56 L34 52 L25 32 L42 32 Z"
          fill="#ffffff"
          stroke="#111522"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

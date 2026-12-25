import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useVideoConfig,
} from 'remotion';
import timeline from './timeline.json';
import { Background, BrandBar, CaptionOverlay, ProgressBar } from './components';
import {
  CollectScene,
  HookScene,
  OrganizeScene,
  OutroScene,
  PanelScene,
  RecordScene,
  ScreenshotScene,
} from './scenes';

const sceneComponents: Record<string, React.FC<{ durationInFrames: number }>> = {
  hook: HookScene,
  screenshot: ScreenshotScene,
  record: RecordScene,
  collect: CollectScene,
  panel: PanelScene,
  organize: OrganizeScene,
  outro: OutroScene,
};

export const Promo: React.FC = () => {
  const { fps, durationInFrames } = useVideoConfig();
  const tl = timeline as unknown as {
    totalFrames: number;
    scenes: Array<{
      id: string;
      startFrame: number;
      durationFrames: number;
      start: number;
      duration: number;
      segments: Array<{ text: string; file: string; start: number; duration: number }>;
    }>;
  };

  return (
    <AbsoluteFill style={{ backgroundColor: '#0b0d14' }}>
      <Background />
      <BrandBar />

      {tl.scenes.map((scene) => {
        const Component = sceneComponents[scene.id];
        if (!Component) return null;
        return (
          <Sequence
            key={scene.id}
            from={scene.startFrame}
            durationInFrames={scene.durationFrames}
            name={`场景 · ${scene.id}`}
          >
            <Component durationInFrames={scene.durationFrames} />
          </Sequence>
        );
      })}

      <CaptionOverlay />
      <ProgressBar />

      {/* 背景音乐 */}
      <Audio
        src={staticFile('audio/bgm.wav')}
        volume={(f) =>
          interpolate(
            f,
            [0, 18, Math.max(19, durationInFrames - 60), durationInFrames],
            [0, 0.17, 0.17, 0],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
          )
        }
      />

      {/* 旁白 */}
      {tl.scenes.map((scene) =>
        scene.segments.map((seg, i) => (
          <Sequence
            key={`${scene.id}-voice-${i}`}
            from={scene.startFrame + Math.round(seg.start * fps)}
            durationInFrames={Math.max(2, Math.ceil(seg.duration * fps) + 4)}
            name={`旁白 · ${scene.id}-${i + 1}`}
          >
            <Audio src={staticFile(seg.file)} volume={1} />
          </Sequence>
        ))
      )}

      {/* 音效 */}
      {tl.scenes.map((scene) => (
        <Sequence
          key={`${scene.id}-whoosh`}
          from={Math.max(0, scene.startFrame - 8)}
          durationInFrames={16}
          name={`转场 · ${scene.id}`}
        >
          <Audio src={staticFile('audio/sfx-whoosh.wav')} volume={0.18} />
        </Sequence>
      ))}

      <Sequence from={Math.round(15.567 * fps) + Math.round(3.9 * fps)} durationInFrames={24} name="音效 · GIF 保存">
        <Audio src={staticFile('audio/sfx-ding.wav')} volume={0.32} />
      </Sequence>
      <Sequence from={Math.round(21.433 * fps) + 24} durationInFrames={16} name="音效 · 收藏提示">
        <Audio src={staticFile('audio/sfx-pop.wav')} volume={0.28} />
      </Sequence>
      <Sequence from={Math.round(30.4 * fps) + 74} durationInFrames={16} name="音效 · 点击表情">
        <Audio src={staticFile('audio/sfx-click.wav')} volume={0.5} />
      </Sequence>
      <Sequence from={Math.round(30.4 * fps) + Math.round(4.35 * fps)} durationInFrames={20} name="音效 · 粘贴成功">
        <Audio src={staticFile('audio/sfx-ding.wav')} volume={0.26} />
      </Sequence>
      <Sequence from={Math.round(44.967 * fps) + 28} durationInFrames={20} name="音效 · 收尾">
        <Audio src={staticFile('audio/sfx-pop.wav')} volume={0.26} />
      </Sequence>
    </AbsoluteFill>
  );
};

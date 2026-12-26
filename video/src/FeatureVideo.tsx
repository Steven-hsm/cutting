import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useVideoConfig } from 'remotion';
import timelineData from './feature-timelines.json';
import { colors } from './theme';
import {
  FastBackground,
  FeatureBrandBar,
  FeatureCaption,
  FeatureProgress,
  FeatureTimeline,
} from './feature-ui';
import {
  BeautyDemo,
  CollectDemo,
  CtaScene,
  DirDemo,
  GifPasteDemo,
  HistoryDemo,
  HookScene,
  OcrDemo,
  OrganizeDemo,
  PanelDemo,
  PinDemo,
  RecordDemo,
  ScreenshotDemo,
  ScrollDemo,
  ShortcutDemo,
  StatsDemo,
} from './feature-scenes';

const timelines = timelineData as unknown as Record<string, FeatureTimeline>;

const sceneComponents: Record<
  string,
  React.FC<{ durationInFrames: number; data?: import('./feature-ui').FeatureSceneData }>
> = {
  hook: HookScene,
  screenshotDemo: ScreenshotDemo,
  pinDemo: PinDemo,
  beautyDemo: BeautyDemo,
  recordDemo: RecordDemo,
  gifPasteDemo: GifPasteDemo,
  scrollDemo: ScrollDemo,
  collectDemo: CollectDemo,
  panelDemo: PanelDemo,
  organizeDemo: OrganizeDemo,
  ocrDemo: OcrDemo,
  historyDemo: HistoryDemo,
  shortcutDemo: ShortcutDemo,
  dirDemo: DirDemo,
  statsDemo: StatsDemo,
  cta: CtaScene,
};

/** 每个视频场景对应的音效偏移（秒） */
const sceneSfxMap: Record<string, Array<{ offset: number; file: string; volume: number }>> = {
  screenshotDemo: [{ offset: 1.5, file: 'audio/sfx-click.wav', volume: 0.4 }],
  pinDemo: [{ offset: 0.7, file: 'audio/sfx-pop.wav', volume: 0.26 }],
  beautyDemo: [{ offset: 0.8, file: 'audio/sfx-ding.wav', volume: 0.24 }],
  recordDemo: [
    { offset: 2.0, file: 'audio/sfx-click.wav', volume: 0.45 },
    { offset: 4.2, file: 'audio/sfx-ding.wav', volume: 0.3 },
  ],
  gifPasteDemo: [
    { offset: 0.6, file: 'audio/sfx-pop.wav', volume: 0.28 },
    { offset: 2.2, file: 'audio/sfx-ding.wav', volume: 0.24 },
  ],
  scrollDemo: [{ offset: 6.3, file: 'audio/sfx-ding.wav', volume: 0.28 }],
  collectDemo: [
    { offset: 0.5, file: 'audio/sfx-pop.wav', volume: 0.26 },
    { offset: 12.7, file: 'audio/sfx-pop.wav', volume: 0.24 },
    { offset: 24.3, file: 'audio/sfx-click.wav', volume: 0.4 },
  ],
  panelDemo: [
    { offset: 3.6, file: 'audio/sfx-click.wav', volume: 0.45 },
    { offset: 5.25, file: 'audio/sfx-pop.wav', volume: 0.26 },
  ],
  organizeDemo: [{ offset: 1.8, file: 'audio/sfx-pop.wav', volume: 0.26 }],
  ocrDemo: [{ offset: 4.7, file: 'audio/sfx-ding.wav', volume: 0.28 }],
  historyDemo: [{ offset: 2.6, file: 'audio/sfx-click.wav', volume: 0.4 }],
  shortcutDemo: [{ offset: 4.05, file: 'audio/sfx-ding.wav', volume: 0.28 }],
  dirDemo: [{ offset: 5.0, file: 'audio/sfx-ding.wav', volume: 0.28 }],
  statsDemo: [{ offset: 1.1, file: 'audio/sfx-pop.wav', volume: 0.26 }],
  cta: [{ offset: 0.75, file: 'audio/sfx-pop.wav', volume: 0.26 }],
};

export const FeatureVideo: React.FC<{ slug: string }> = ({ slug }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const timeline = timelines[slug];

  return (
    <AbsoluteFill style={{ backgroundColor: colors.bg }}>
      <FastBackground />
      <FeatureBrandBar episode={timeline.episode} title={timeline.title} />

      {timeline.scenes.map((scene) => {
        const Component = sceneComponents[scene.component];
        if (!Component) return null;
        return (
          <Sequence
            key={scene.id}
            from={scene.startFrame}
            durationInFrames={scene.durationFrames}
            name={`场景 · ${scene.id}`}
          >
            <Component durationInFrames={scene.durationFrames} data={scene.data} />
          </Sequence>
        );
      })}

      <FeatureCaption timeline={timeline} />
      <FeatureProgress timeline={timeline} />

      {/* 背景音乐：每个视频从头播放 90 秒版本 */}
      <Audio
        src={staticFile('audio/bgm-90.wav')}
        volume={(f) =>
          interpolate(
            f,
            [0, 16, Math.max(17, durationInFrames - 55), durationInFrames],
            [0, 0.16, 0.16, 0],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
          )
        }
      />

      {/* 旁白 */}
      {timeline.scenes.map((scene) =>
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

      {/* 转场音效 */}
      {timeline.scenes.map((scene) => (
        <Sequence
          key={`${scene.id}-whoosh`}
          from={Math.max(0, scene.startFrame - 8)}
          durationInFrames={16}
          name={`转场 · ${scene.id}`}
        >
          <Audio src={staticFile('audio/sfx-whoosh.wav')} volume={0.18} />
        </Sequence>
      ))}

      {/* 场景内小音效 */}
      {timeline.scenes.map((scene) => {
        const list = sceneSfxMap[scene.component] || [];
        return list.map((sfx, i) => {
          const from = scene.startFrame + Math.round(sfx.offset * fps);
          if (from >= timeline.totalFrames) return null;
          return (
            <Sequence
              key={`${scene.id}-sfx-${i}`}
              from={from}
              durationInFrames={22}
              name={`音效 · ${scene.id}-${i + 1}`}
            >
              <Audio src={staticFile(sfx.file)} volume={sfx.volume} />
            </Sequence>
          );
        });
      })}
    </AbsoluteFill>
  );
};

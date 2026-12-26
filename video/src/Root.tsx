import React from 'react';
import { Composition } from 'remotion';
import timeline from './timeline.json';
import featureTimelines from './feature-timelines.json';
import { Promo } from './Promo';
import { FeatureVideo } from './FeatureVideo';
import type { FeatureTimeline } from './feature-ui';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="CuttingPromo"
        component={Promo}
        durationInFrames={timeline.totalFrames}
        fps={timeline.fps}
        width={timeline.width}
        height={timeline.height}
      />
      {(Object.values(featureTimelines) as FeatureTimeline[]).map((feature) => (
        <Composition
          key={feature.slug}
          id={`Feature-${feature.slug}`}
          component={FeatureVideo}
          defaultProps={{ slug: feature.slug }}
          durationInFrames={feature.totalFrames}
          fps={feature.fps}
          width={feature.width}
          height={feature.height}
        />
      ))}
    </>
  );
};

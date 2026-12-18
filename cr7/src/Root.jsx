import React from 'react';
import { Composition } from 'remotion';
import { Video } from './Video';
import { FPS, DUR } from './lib';

export const Root = () => (
  <Composition id="CR7" component={Video} durationInFrames={Math.round(DUR * FPS)} fps={FPS} width={1080} height={1920} />
);

import React from 'react';
import { Composition } from 'remotion';
import { Video, FPS, DUR } from './Video';

export const Root = () => (
  <>
    <Composition id="Internet" component={Video} durationInFrames={Math.round(DUR * FPS)} fps={FPS} width={1080} height={1920} />
  </>);

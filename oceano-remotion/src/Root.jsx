import React from 'react';
import { Composition } from 'remotion';
import { Video, FPS, DUR } from './Video';
import { Gancho } from './Gancho';

export const Root = () => (
  <>
    <Composition id="Oceano" component={Video} durationInFrames={Math.round(DUR * FPS)} fps={FPS} width={1080} height={1920} />
    <Composition id="Gancho" component={Gancho} durationInFrames={90} fps={FPS} width={1080} height={1920} />
  </>);

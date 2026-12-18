import React from 'react';
import { Composition } from 'remotion';
import { Video } from './Video';
import { Teste } from './Teste';
import { FPS, DUR } from './lib';

export const Root = () => (<>
  <Composition id="Palmeiras" component={Video} durationInFrames={Math.round(DUR * FPS)} fps={FPS} width={1080} height={1920} />
  <Composition id="Teste" component={Teste} durationInFrames={30} fps={FPS} width={1080} height={1920} />
</>);

import { Composition } from 'remotion';
import { Video, FPS, DUR } from './Video';
export const Root = () => <Composition id="Energetico" component={Video} durationInFrames={Math.round(DUR * FPS)} fps={FPS} width={1080} height={1920} />;

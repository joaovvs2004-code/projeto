// Renderiza vários quadros do vídeo com um único bundle (para conferir as cenas).
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'path';
const root = '/home/user/projeto/oceano-remotion';
const times = process.argv.slice(3).map(Number); const outDir = process.argv[2];
const serveUrl = await bundle({ entryPoint: path.join(root, 'src/index.js') });
const comp = await selectComposition({ serveUrl, id: 'Oceano', browserExecutable: '/opt/pw-browsers/chromium_headless_shell' });
for (const t of times) {
  const frame = Math.min(comp.durationInFrames - 1, Math.round(t * comp.fps));
  await renderStill({ composition: comp, serveUrl, output: path.join(outDir, `f_${t.toFixed(2)}.png`), frame, browserExecutable: '/opt/pw-browsers/chromium_headless_shell', scale: 0.5 });
  console.log('ok', t);
}

// Renderiza quadros soltos da composição (conferência): node tools/stills.cjs <pasta> t1 t2 ...  (tempos em segundos)
const path = require('path');
const { bundle } = require('@remotion/bundler');
const browserExecutable = process.env.REMOTION_CHROME || '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const { renderStill, selectComposition } = require('@remotion/renderer');
(async () => {
  const [dir, ...ts] = process.argv.slice(2);
  const serveUrl = await bundle({ entryPoint: path.join(__dirname, '..', 'src', 'index.js') });
  const composition = await selectComposition({ serveUrl, id: process.env.COMP || 'Palmeiras', browserExecutable });
  for (const t of ts) {
    const frame = Math.min(composition.durationInFrames - 1, Math.round(parseFloat(t) * composition.fps));
    const output = path.join(dir, `v_${t}.png`);
    await renderStill({ composition, serveUrl, output, frame, browserExecutable });
    console.log(output);
  }
})().catch(e => { console.error(e); process.exit(1); });

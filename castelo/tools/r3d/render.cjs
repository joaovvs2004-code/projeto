// Renderizador das cenas 3D (cópia do motor de Veneza; aceita também uniformes vec4[] como { v4: [...] }): shader GLSL (raymarching) no Chromium com WebGL2 por software (SwiftShader), quadro a quadro.
// Cada cena é tools/r3d/scenes/<nome>.cjs: { frag, scene, images, canvas, params(t, S), blur(t) }.
//   frag:   arquivo .glsl em scenes/ (aceita #include "common", "light" e outros .glsl de tools/r3d/)
//   scene:  nome da cena em src/timeline.json (padrão: o próprio nome); define duração e tempos das palavras
//   images: { UNIFORME: 'tex/arquivo.jpg' } texturas fixas
//   canvas: { w, h, draw(ctx, u, w, h) } textura desenhada em 2D a cada quadro (telas, painéis), uniforme CV
//   params: uniformes do quadro no tempo local t (0 = início da cena); u._cv vai para canvas.draw
//   blur:   número de subquadros para desfoque de movimento no tempo t (padrão 1)
// Uso:
//   node render.cjs <cena> stills <pasta> <largura> <altura> t1 t2 ...
//   node render.cjs <cena> video <saida.mp4> <largura> <altura> [quadro_ini] [quadro_fim]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const TL = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'timeline.json'), 'utf8'));
const FPS = TL.fps;

const cl = u => Math.min(1, Math.max(0, u));
const ease = u => { const c = cl(u); return c * c * (3 - 2 * c); };
const eo = u => 1 - Math.pow(1 - cl(u), 3);
const ei = u => Math.pow(cl(u), 3);
const norm = s => s.toLowerCase().replace(/[^a-zà-ú0-9]/g, '');

function sceneInfo(name) {
  if (name === '*') { const n = Math.round(TL.dur * FPS); return { f0: 0, f1: n, n, dur: n / FPS, W: null, A: null, cl, ease, eo, ei, sm: (a, b, t) => ease((t - a) / (b - a)), FPS }; }  // linha do tempo inteira
  const i = TL.scenes.findIndex(s => s[1] === name);
  if (i < 0) throw new Error('cena fora da linha do tempo: ' + name);
  const t0 = TL.scenes[i][0], t1 = i < TL.scenes.length - 1 ? TL.scenes[i + 1][0] : TL.dur;
  const f0 = Math.round(t0 * FPS), f1 = Math.round(t1 * FPS);
  const off = f0 / FPS;
  const cue = Object.fromEntries(TL.cues.map(c => [c[0], c]));
  const W = (c, word, n = 0) => {
    const C = cue[c]; const ws = C[3].replace(/\*/g, '').split(' '); const w = norm(word);
    for (const exact of [true, false]) {
      let seen = 0;
      for (let j = 0; j < ws.length; j++) { const x = norm(ws[j]); if ((exact ? x === w : x.startsWith(w)) && seen++ === n) return C[4][j][0] - off; }
    }
    throw new Error(`palavra "${word}" não está na fala "${c}"`);
  };
  const A = (c, u = 0) => cue[c][1] + u * (cue[c][2] - cue[c][1]) - off;
  return { f0, f1, n: f1 - f0, dur: (f1 - f0) / FPS, W, A, cl, ease, eo, ei, sm: (a, b, t) => ease((t - a) / (b - a)), FPS };
}

function loadFrag(file) {
  const inc = (src, depth) => src.replace(/^#include "([\w-]+)"\s*$/mg, (_, n) => {
    const p = [path.join(__dirname, n + '.glsl'), path.join(__dirname, 'scenes', n + '.glsl')].find(fs.existsSync);
    if (!p) throw new Error('include não encontrado: ' + n);
    return inc(fs.readFileSync(p, 'utf8'), depth + 1);
  });
  return inc(fs.readFileSync(path.join(__dirname, 'scenes', file), 'utf8'), 0);
}

const html = (w, h) => `<!doctype html><html><body style="margin:0;background:#000"><canvas id="c" width="${w}" height="${h}"></canvas>
<script>
const c = document.getElementById('c');
const gl = c.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
window.texUnits = {};
window.setup = async (fs, images, cvSize, drawSrc) => {
  const vs = '#version 300 es\\nin vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }';
  const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  window.pr = pr;
  let unit = 0;
  for (const [name, url] of Object.entries(images)) {
    const img = new Image(); img.src = url; await img.decode();
    const tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const l = gl.getUniformLocation(pr, name); if (l !== null) gl.uniform1i(l, unit);
    unit++;
  }
  if (cvSize) {
    window.cv = document.createElement('canvas'); cv.width = cvSize[0]; cv.height = cvSize[1];
    window.cvx = cv.getContext('2d'); window.drawFn = eval('(' + drawSrc + ')');
    window.cvTex = gl.createTexture(); window.cvUnit = unit;
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, cvTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const l = gl.getUniformLocation(pr, 'CV'); if (l !== null) gl.uniform1i(l, unit);
    await document.fonts.load('900 40px Inter'); await document.fonts.load('600 40px Inter');
  }
  return 'ok';
};
window.frame = (u, strips) => {
  const pr = window.pr;
  if (window.cv) {
    cvx.save(); drawFn(cvx, u._cv || {}, cv.width, cv.height); cvx.restore();
    gl.activeTexture(gl.TEXTURE0 + cvUnit); gl.bindTexture(gl.TEXTURE_2D, cvTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D);
  }
  gl.viewport(0, 0, c.width, c.height);
  gl.uniform2f(gl.getUniformLocation(pr, 'R'), c.width, c.height);
  for (const k in u) { if (k[0] === '_') continue; const v = u[k]; const l = gl.getUniformLocation(pr, k); if (l === null) continue;
    if (typeof v === 'number') gl.uniform1f(l, v);
    else if (v.v4) gl.uniform4fv(l, new Float32Array(v.v4));   // vec4[]: { v4: [x, y, z, w, x, y, ...] }
    else if (v.length === 2) gl.uniform2fv(l, v); else if (v.length === 3) gl.uniform3fv(l, v); else if (v.length === 4) gl.uniform4fv(l, v);
    else gl.uniform1fv(l, new Float32Array(v)); }
  gl.enable(gl.SCISSOR_TEST);
  const sh = Math.ceil(c.height / strips);
  for (let i = 0; i < strips; i++) { gl.scissor(0, i * sh, c.width, sh); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); }
  const px = new Uint8Array(c.width * c.height * 4);
  gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, px);
  let s = ''; const CH = 0x8000; for (let i = 0; i < px.length; i += CH) s += String.fromCharCode.apply(null, px.subarray(i, i + CH));
  return btoa(s);
};
</script></body></html>`;

const fnSrc = f => { const s = f.toString(); return /^(async\s+)?function\b|^\(|^\w+\s*=>/.test(s) ? s : 'function ' + s; };

(async () => {
  const [name, mode, out, Wd, Hd, ...rest] = process.argv.slice(2);
  const w = +Wd, h = +Hd;
  const M = require(path.join(__dirname, 'scenes', name + '.cjs'));
  const S = sceneInfo(M.scene || name);
  const fsrc = loadFrag(M.frag || (name + '.glsl'));
  const images = {};
  for (const [k, f] of Object.entries(M.images || {})) {
    const ext = path.extname(f).slice(1).replace('jpg', 'jpeg');
    images[k] = `data:image/${ext};base64,` + fs.readFileSync(path.join(__dirname, f)).toString('base64');
  }
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  page.setDefaultTimeout(0);
  page.on('console', m => { if (m.type() === 'error') console.error('[page]', m.text()); });
  await page.setContent(html(w, h));
  await page.evaluate(([s, im, cs, ds]) => window.setup(s, im, cs, ds), [fsrc, images, M.canvas ? [M.canvas.w, M.canvas.h] : null, M.canvas ? fnSrc(M.canvas.draw) : null]);
  const strips = Math.max(4, Math.round(h / 60));
  const grab = async t => {
    const u = M.params(t, S); if (u.T === undefined) u.T = t;
    const t0 = Date.now(); const b64 = await page.evaluate(([u, s]) => window.frame(u, s), [u, strips]);
    return { buf: Buffer.from(b64, 'base64'), ms: Date.now() - t0 };
  };
  const ffIn = ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`];

  if (mode === 'stills') {
    fs.mkdirSync(out, { recursive: true });
    for (const ts of rest) {
      const t = +ts; const { buf, ms } = await grab(t);
      const f = path.join(out, `${name}_${t.toFixed(2)}.png`);
      await new Promise((ok, ko) => { const p = spawn('ffmpeg', [...ffIn, '-i', '-', '-vf', 'vflip', f]); p.on('close', c => c ? ko(new Error('ffmpeg ' + c)) : ok()); p.stdin.end(buf); });
      console.log(f, ms + 'ms');
    }
  } else {
    const a = rest[0] !== undefined ? +rest[0] : 0, b = rest[1] !== undefined ? Math.min(+rest[1], S.n) : S.n;
    const ff = spawn('ffmpeg', [...ffIn, '-r', String(FPS), '-i', '-', '-vf', 'vflip', '-c:v', 'libx264', '-preset', 'medium', '-crf', '12', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise(ok => ff.on('close', ok));
    const T0 = Date.now();
    for (let i = a; i < b; i++) {
      const t = i / FPS; const nS = M.blur ? M.blur(t, S) : 1;
      let buf;
      if (nS > 1) {
        const acc = new Float32Array(w * h * 4);
        for (let k = 0; k < nS; k++) { const g = await grab(t + ((k + 0.5) / nS - 0.5) * 0.8 / FPS); for (let q = 0; q < acc.length; q++) acc[q] += g.buf[q]; }
        buf = Buffer.alloc(w * h * 4); for (let q = 0; q < acc.length; q++) buf[q] = Math.round(acc[q] / nS);
      } else ({ buf } = await grab(t));
      if (!ff.stdin.write(buf)) await new Promise(ok => ff.stdin.once('drain', ok));
      if ((i - a) % 10 === 0) console.log(`${name} quadro ${i + 1}/${b}  ${((Date.now() - T0) / 1000 / (i - a + 1)).toFixed(2)} s/quadro`);
    }
    ff.stdin.end(); await done;
    console.log(`${name} pronto: ${b - a} quadros em ${((Date.now() - T0) / 1000).toFixed(0)} s`);
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });

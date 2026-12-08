// Renderiza o shader monstro.frag quadro a quadro no Chromium (WebGL2 por software) e grava PNG ou MP4.
// Uso:
//   node render.cjs stills <pasta> <largura> <altura> t1 t2 ...   (PNG por tempo, em segundos)
//   node render.cjs video  <arquivo.mp4> <largura> <altura> [quadros=90]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const FPS = 30;
const cl = u => Math.min(1, Math.max(0, u));
const ease = u => { const c = cl(u); return c * c * (3 - 2 * c); };
const eo = u => 1 - Math.pow(1 - cl(u), 3);
const ei = u => Math.pow(cl(u), 3);

// linha do tempo da abertura (3 s)
function params(t) {
  const push = ease(t / 2.5);
  const L = Math.pow(cl((t - 1.98) / 0.45), 2);   // investida final
  const headZ = 0.35 * ease(t / 2.0) + 3.0 * L;
  const headY = 0.04 * Math.sin(t * 1.6) - 0.12 * L;
  const hand = [0.010 * Math.sin(t * 2.3) + 0.006 * Math.sin(t * 5.1), 0.008 * Math.sin(t * 1.7 + 1) + 0.005 * Math.sin(t * 4.3)];
  const sh = 0.07 * L * (1 - cl((t - 2.5) / 0.3));
  const camZ = 8.6 - 3.3 * push;
  const camPos = [0.35 * (1 - push), -0.42 + 0.08 * push, camZ];
  const camTgt = [0, -0.05 + 0.06 * push, headZ * 0.6];
  const flick = t < 0.08 ? 0.8 : t < 0.40 ? [0.1, 1, 0.2, 0.9, 0.05, 1, 0.35, 1][Math.floor((t - 0.08) / 0.04) % 8] : 1;
  const lureI = flick * (1 + 0.07 * Math.sin(t * 9)) * (1 + 0.35 * L);
  const eyeOn = eo((t - 0.28) / 0.14);   // pisca uma vez
  const flare = ease((t - 1.85) / 0.18);
  const eyeMain = eyeOn * (1 + 0.9 * flare);
  const es = [0, 1, 2, 3].map(k => eo((t - 0.50 - k * 0.10) / 0.10) * (1 + 0.8 * flare));
  const pupil = 0.24 - 0.15 * flare;
  const jaw = 0.07 + 0.48 * ease((t - 0.90) / 0.90) + 0.18 * L + (t > 1.3 ? 0.008 * Math.sin(t * 47) : 0);
  const fade = 1 - ease((t - 2.36) / 0.24);
  return {
    T: t, camPos, camTgt, camRoll: 0.02 * Math.sin(t * 0.9) - 0.04 * L, focal: 1.25 - 0.15 * L,
    headPos: [0, headY, headZ], headRot: [-0.05 + 0.03 * Math.sin(t * 1.3) - 0.12 * L, 0.32 * (1 - eo((t - 0.35) / 1.2)), 0.06 * (1 - eo(t / 1.6))],
    jaw, eyeMain, eyeSmall: es, pupil, lureI,
    farEyes: 1 - cl((t - 1.9) / 0.3),
    throat: ease((jaw - 0.12) / 0.35) * (0.85 + 0.15 * Math.sin(t * 11)) * (1 + 0.6 * L),
    lidOpen: eo((t - 0.26) / 0.20) * (t > 1.30 && t < 1.42 ? 1 - Math.sin((t - 1.30) / 0.12 * Math.PI) : 1),
    barbSw: [0.10 * Math.sin(t * 1.4) + 0.05 * Math.sin(t * 3.1), 0.10 * Math.sin(t * 1.2 + 2) + 0.05 * Math.sin(t * 2.7 + 1)],
    lureOff: [0.10 * Math.sin(1.3 * t + 0.5), 0.06 * Math.sin(1.9 * t), 0.05 * Math.sin(1.1 * t)],
    photo: ease((t - 0.7) / 0.6) * (1 + 0.5 * flare), expo: 1.15, fade,
    shake: [hand[0] + sh * Math.sin(t * 71), hand[1] + sh * Math.cos(t * 83)],
    focusD: Math.max(1.0, camZ - headZ - 1.3),
  };
}

const html = (w, h) => `<!doctype html><html><body style="margin:0;background:#000"><canvas id="c" width="${w}" height="${h}"></canvas>
<script>
const c = document.getElementById('c');
const gl = c.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
window.setup = (fs) => {
  const vs = '#version 300 es\\nin vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }';
  const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  window.pr = pr; return 'ok';
};
window.frame = (u, strips) => {
  const pr = window.pr;
  gl.viewport(0, 0, c.width, c.height);
  gl.uniform2f(gl.getUniformLocation(pr, 'R'), c.width, c.height);
  for (const k in u) { const v = u[k]; const l = gl.getUniformLocation(pr, k); if (l === null) continue;
    if (typeof v === 'number') gl.uniform1f(l, v); else if (v.length === 2) gl.uniform2fv(l, v); else if (v.length === 3) gl.uniform3fv(l, v); else gl.uniform4fv(l, v); }
  gl.enable(gl.SCISSOR_TEST);
  const sh = Math.ceil(c.height / strips);
  for (let i = 0; i < strips; i++) { gl.scissor(0, i * sh, c.width, sh); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); }
  const px = new Uint8Array(c.width * c.height * 4);
  gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, px);
  let s = ''; const CH = 0x8000; for (let i = 0; i < px.length; i += CH) s += String.fromCharCode.apply(null, px.subarray(i, i + CH));
  return btoa(s);
};
</script></body></html>`;

(async () => {
  const [mode, out, W, H, ...rest] = process.argv.slice(2);
  const w = +W, h = +H;
  const fsrc = fs.readFileSync(path.join(__dirname, 'monstro.frag'), 'utf8');
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  page.setDefaultTimeout(0);
  await page.setContent(html(w, h));
  await page.evaluate(s => window.setup(s), fsrc);
  const strips = Math.max(4, Math.round(h / 60));
  const grab = async t => { const t0 = Date.now(); const b64 = await page.evaluate(([u, s]) => window.frame(u, s), [params(t), strips]); return { buf: Buffer.from(b64, 'base64'), ms: Date.now() - t0 }; };

  if (mode === 'stills') {
    fs.mkdirSync(out, { recursive: true });
    for (const ts of rest) {
      const t = +ts; const { buf, ms } = await grab(t);
      const f = path.join(out, `m_${t.toFixed(2)}.png`);
      await new Promise((ok, ko) => { const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-vf', 'vflip', f]); p.on('close', c => c ? ko(new Error('ffmpeg ' + c)) : ok()); p.stdin.end(buf); });
      console.log(f, ms + 'ms');
    }
  } else {
    const n = +(rest[0] || 90);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', String(FPS), '-i', '-', '-vf', 'vflip', '-c:v', 'libx264', '-preset', 'slow', '-crf', '10', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise(ok => ff.on('close', ok));
    for (let i = 0; i < n; i++) {
      const t = i / FPS; const P = params(t);
      let buf, ms;
      if (P.fade <= 0) { buf = Buffer.alloc(w * h * 4); for (let k = 3; k < buf.length; k += 4) buf[k] = 255; ms = 0; }
      else if (t >= 1.95) {
        // desfoque de movimento: média de 4 subquadros (obturador de 0,8 quadro)
        const S = 4; const acc = new Float32Array(w * h * 4); const t0 = Date.now();
        for (let k = 0; k < S; k++) { const g = await grab(t + ((k + 0.5) / S - 0.5) * 0.8 / FPS); for (let q = 0; q < acc.length; q++) acc[q] += g.buf[q]; }
        buf = Buffer.alloc(w * h * 4); for (let q = 0; q < acc.length; q++) buf[q] = Math.round(acc[q] / S); ms = Date.now() - t0;
      } else ({ buf, ms } = await grab(t));
      if (!ff.stdin.write(buf)) await new Promise(ok => ff.stdin.once('drain', ok));
      console.log(`quadro ${i + 1}/${n} ${ms}ms`);
    }
    ff.stdin.end(); await done;
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });

// Renderizador do Coliseu Arena: voxels por DDA em shader GLSL, Chromium + WebGL2 (SwiftShader).
// node render.cjs stills <pasta> W H t... | node render.cjs raw <saida.raw> W H quadro_ini quadro_fim
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const FPS = 30, DUR = 5;
const lerp = (a, b, s) => a + (b - a) * s;
const sm = e => e * e * (3 - 2 * e);
function cam(t) {
  const e = Math.min(1, Math.max(0, t / DUR));
  const s = lerp(e, sm(e), 0.7);
  const P0 = [30, 118, -178], P1 = [0, 96, -74], T0 = [0, 0, -14], T1 = [0, 8, 20];
  return { CP: P0.map((v, i) => lerp(v, P1[i], s)), CT: T0.map((v, i) => lerp(v, T1[i], s)), FOV: Math.tan(lerp(40, 50, s) * Math.PI / 360) };
}
const html = (w, h) => `<!doctype html><body style="margin:0"><canvas id="c" width="${w}" height="${h}"></canvas><script>
const c=document.getElementById('c'); const gl=c.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false});
function banner(){
  const cv=document.createElement('canvas'); cv.width=120; cv.height=60; const x=cv.getContext('2d');
  x.fillStyle='#12206e'; x.fillRect(0,0,120,60); x.fillStyle='#1b2f93'; x.fillRect(4,4,112,52);
  x.strokeStyle='#f2b81c'; x.lineWidth=3; x.strokeRect(1.5,1.5,117,57);
  x.fillStyle='#f2b81c'; x.beginPath(); x.moveTo(49,18); x.lineTo(48,8); x.lineTo(55,13); x.lineTo(60,5); x.lineTo(65,13); x.lineTo(72,8); x.lineTo(71,18); x.closePath(); x.fill(); x.fillRect(49,18,22,3);
  x.textAlign='center'; x.font='bold 20px "DejaVu Sans"'; x.lineJoin='round'; x.lineWidth=4; x.strokeStyle='#0b1240';
  x.strokeText('COLISEU',60,38); x.fillStyle='#f4f4f4'; x.fillText('COLISEU',60,38);
  x.font='bold 21px "DejaVu Sans"'; x.strokeText('ARENA',60,56); x.fillStyle='#f2b81c'; x.fillText('ARENA',60,56);
  const im=x.getImageData(0,0,120,60), pal=[[18,32,110],[27,47,147],[242,184,28],[244,244,244],[11,18,64]];
  for(let i=0;i<im.data.length;i+=4){let b=0,bd=1e9;for(let k=0;k<5;k++){const d=(im.data[i]-pal[k][0])**2+(im.data[i+1]-pal[k][1])**2+(im.data[i+2]-pal[k][2])**2;if(d<bd){bd=d;b=k}}
    im.data[i]=pal[b][0];im.data[i+1]=pal[b][1];im.data[i+2]=pal[b][2];im.data[i+3]=255;}
  x.putImageData(im,0,0); return cv;
}
window.setup=(fs)=>{
  const mk=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;};
  const pr=gl.createProgram();gl.attachShader(pr,mk(gl.VERTEX_SHADER,'#version 300 es\\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));gl.attachShader(pr,mk(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr); window.pr=pr;
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const l=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
  const tx=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tx);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,banner());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.uniform1i(gl.getUniformLocation(pr,'BN'),0);
  window.bannerURL=banner().toDataURL();
};
window.frame=(u,strips)=>{
  gl.viewport(0,0,c.width,c.height);
  gl.uniform2f(gl.getUniformLocation(pr,'R'),c.width,c.height);
  gl.uniform3fv(gl.getUniformLocation(pr,'CP'),u.CP);gl.uniform3fv(gl.getUniformLocation(pr,'CT'),u.CT);gl.uniform1f(gl.getUniformLocation(pr,'FOV'),u.FOV);
  gl.enable(gl.SCISSOR_TEST);const sh=Math.ceil(c.height/strips);
  for(let i=0;i<strips;i++){gl.scissor(0,i*sh,c.width,sh);gl.drawArrays(gl.TRIANGLES,0,3);gl.finish();}
  const px=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,px);
  let s='';const CH=0x8000;for(let i=0;i<px.length;i+=CH)s+=String.fromCharCode.apply(null,px.subarray(i,i+CH));return btoa(s);
};
</script></body>`;
(async () => {
  const [mode, out, Wd, Hd, ...rest] = process.argv.slice(2); const w = +Wd, h = +Hd;
  const fsrc = fs.readFileSync(path.join(__dirname, 'scene.glsl'), 'utf8');
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog', '--ignore-gpu-blocklist'] });
  const page = await br.newPage(); page.setDefaultTimeout(0);
  page.on('console', m => { if (m.type() === 'error') console.error('[page]', m.text()); });
  await page.setContent(html(w, h)); await page.evaluate(s => window.setup(s), fsrc);
  const grab = async t => Buffer.from(await page.evaluate(([u, s]) => window.frame(u, s), [cam(t), Math.max(4, Math.round(h / 60))]), 'base64');
  const flip = b => { const o = Buffer.alloc(b.length), r = w * 4; for (let y = 0; y < h; y++) b.copy(o, y * r, (h - 1 - y) * r, (h - y) * r); return o; };
  if (mode === 'stills') {
    fs.mkdirSync(out, { recursive: true });
    for (const ts of rest) { const t0 = Date.now(); const b = flip(await grab(+ts)); const f = path.join(out, `t${(+ts).toFixed(2)}.rgba`);
      fs.writeFileSync(f, b); spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', f, f.replace('.rgba', '.png')]); fs.unlinkSync(f); console.log(ts, Date.now() - t0, 'ms'); }
  } else {
    const a = +rest[0], b = +rest[1]; const fd = fs.openSync(out, 'w'); const T = Date.now();
    for (let i = a; i < b; i++) { fs.writeSync(fd, flip(await grab(i / FPS))); if ((i - a) % 5 === 0) console.log(`quadro ${i + 1}/${b} ${((Date.now() - T) / 1000 / (i - a + 1)).toFixed(1)} s/q`); }
    fs.closeSync(fd);
  }
  await br.close();
})().catch(e => { console.error(e); process.exit(1); });

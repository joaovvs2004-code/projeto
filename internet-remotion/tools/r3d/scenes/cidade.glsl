#include "common"
// Cidade à noite vista do alto: hospital (cruz vermelha, heliponto), trem no viaduto, torres de escritórios e uma torre
// de telecomunicações ligada a tudo por arcos de dados. Marcadores verdes/vermelhos sobre prédios mostram quem segue
// normal e quem enfrenta dificuldades. Torres de transmissão de energia chegam do campo e mantêm a cidade acesa.
uniform float netOn;      // arcos de dados visíveis
uniform float netGrow;    // arcos crescendo a partir da torre
uniform float netRed;     // todos os arcos ficam vermelhos (antes de apagar)
uniform float netTrouble; // só os arcos 4..7 piscam vermelho
uniform float statG, statR;
uniform float trainX;
uniform float pulse;      // energia correndo nos cabos
uniform float cityGain;
uniform float pylonOn;
uniform float arcGain;

#define TMAX 140.0
#define STEPS 180
const float CELL = 2.0;
const vec3 HOSP = vec3(-4.0, 0., -2.0);
const vec3 OFF1 = vec3(4.0, 0., -4.0);
const vec3 HUB = vec3(0.0, 0., -9.0);
const float RAILZ = 1.0;

bool reserved(vec2 cid){
  vec2 c = (cid + 0.5)*CELL;
  if (length(c - HOSP.xz) < 2.2) return true;
  if (length(c - OFF1.xz) < 1.9) return true;
  if (length(c - HUB.xz) < 1.5) return true;
  if (abs(c.y - RAILZ) < 0.5) return true;
  if (cid.y > 2.0 || cid.y < -24.0 || abs(cid.x + 0.5) > 14.0) return true;
  return false;
}
float bH(vec2 cid){ float h = hash12(cid*1.37 + 4.1); if (cid.y >= 1.0) return 0.3 + 0.35*h; return 0.45 + h*h*2.3 + step(0.94, h)*1.8; }
float statusSel(vec2 cid){ return step(0.64, hash12(cid + 17.7))*step(abs(cid.x + 0.5), 8.0)*step(-11.0, cid.y); }
float statusRed(vec2 cid){ return step(hash12(cid + 3.3), 0.5); }

vec2 city(vec3 p){
  vec2 res = vec2(1e9, 0.);
  vec2 c0 = floor(p.xz/CELL);
  for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++){
    vec2 cid = c0 + vec2(float(i), float(j));
    if (reserved(cid)) continue;
    vec3 q = p; q.xz -= (cid + 0.5)*CELL;
    float H = bH(cid); vec2 sz = vec2(0.42) + hash22(cid)*0.30;
    float d = sdBox(q - vec3(0., H*0.5, 0.), vec3(sz.x, H*0.5, sz.y));
    if (hash12(cid + 2.2) > 0.6) d = min(d, sdBox(q - vec3(0.1, H + 0.12, -0.05), vec3(sz*0.35, 0.12).xzy));   // casa de máquinas
    if (d < res.x) res = vec2(d, 2.0);
    float sel = statusSel(cid);
    if (sel > 0.5) {
      float on = statusRed(cid) > 0.5 ? statR : statG;
      if (on > 0.01) { float b = length(q - vec3(0., H + 0.80, 0.)) - 0.24*on; b = min(b, sdCap(q, vec3(0., H, 0.), vec3(0., H + 0.80*on, 0.), 0.025*on)); if (b < res.x) res = vec2(b, statusRed(cid) > 0.5 ? 6.5 : 6.0); }
    }
  }
  return res;
}
float pylon(vec3 q){
  vec3 a = vec3(abs(q.x), q.y, abs(q.z));
  float d = sdCap(a, vec3(0.42, 0., 0.42), vec3(0.10, 3.3, 0.10), 0.035);
  d = min(d, sdCap(q, vec3(0., 3.3, 0.), vec3(0., 3.75, 0.), 0.04));
  d = min(d, sdBox(q - vec3(0., 2.45, 0.), vec3(1.15, 0.035, 0.05)));
  d = min(d, sdBox(q - vec3(0., 3.05, 0.), vec3(0.85, 0.035, 0.05)));
  // contraventamento em X nas quatro faces
  for (int k=0;k<3;k++){
    float y0 = 0.15 + float(k)*0.95, y1 = y0 + 0.95;
    float w0 = mix(0.42, 0.10, y0/3.3), w1 = mix(0.42, 0.10, y1/3.3);
    d = min(d, sdCap(vec3(a.x, a.y, q.z), vec3(-w0, y0, w0), vec3(w1, y1, w1), 0.018));
    d = min(d, sdCap(vec3(q.x, a.y, a.z), vec3(w0, y0, -w0), vec3(w1, y1, w1), 0.018));
  }
  return d;
}
const vec3 PY0 = vec3(-3.1, 0., 21.0), PY1 = vec3(-2.7, 0., 15.5), PY2 = vec3(-2.3, 0., 10.0);
mat3 PYR;
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  r = opU(r, city(p));
  // hospital
  vec3 h = p - HOSP;
  float dh = sdBox(h - vec3(0., 0.65, 0.), vec3(1.55, 0.65, 0.80));
  dh = min(dh, sdBox(h - vec3(-0.3, 1.45, 0.), vec3(0.72, 1.45, 0.62)));
  dh = min(dh, sdCylY(h - vec3(-0.3, 2.93, 0.), 0.52, 0.03));
  r = opU(r, vec2(dh, 3.0));
  // escritórios de vidro
  vec3 o = p - OFF1;
  float dof = min(sdBox(o - vec3(-0.3, 2.5, -0.2), vec3(0.62, 2.5, 0.62)), sdBox(o - vec3(1.05, 1.8, 0.95), vec3(0.48, 1.8, 0.48)));
  dof = min(dof, sdBox(o - vec3(-0.3, 5.15, -0.2), vec3(0.06, 0.15, 0.06)));
  r = opU(r, vec2(dof, 4.0));
  // torre de telecomunicações
  vec3 u = p - HUB;
  float dt = sdRC(u, vec3(0.), vec3(0., 6.0, 0.), 0.30, 0.07);
  dt = min(dt, sdCylY(u - vec3(0., 4.3, 0.), 0.42, 0.10));
  dt = min(dt, sdCylY(u - vec3(0., 5.0, 0.), 0.30, 0.07));
  dt = min(dt, sdCap(u, vec3(0., 6.0, 0.), vec3(0., 7.0, 0.), 0.025));
  r = opU(r, vec2(dt, 7.0));
  // viaduto e trem
  vec3 v = p - vec3(0., 0., RAILZ);
  float dv = sdBox(v - vec3(0., 1.05, 0.), vec3(40.0, 0.07, 0.36));
  vec3 vp = v; vp.x = mod(vp.x + 1.0, 2.0) - 1.0;
  dv = min(dv, sdBox(vp - vec3(0., 0.5, 0.), vec3(0.09, 0.5, 0.12)));
  r = opU(r, vec2(dv, 8.0));
  vec3 tq = v - vec3(trainX, 1.32, 0.);
  float id = clamp(floor(tq.x/1.32 + 0.5), -1.0, 2.0);
  float dtr = sdRBox(tq - vec3(id*1.32, 0., 0.), vec3(0.62, 0.17, 0.24), 0.08);
  r = opU(r, vec2(dtr, 5.0));
  // torres de transmissão
  if (pylonOn > 0.5) {
    float dp = min(pylon(PYR*(p - PY0)), min(pylon(PYR*(p - PY1)), pylon(PYR*(p - PY2))));
    r = opU(r, vec2(dp, 9.0));
  }
  return r;
}
#include "light"

vec3 sky(vec3 rd, float stars){
  vec3 c = mix(vec3(0.10, 0.07, 0.10), vec3(0.008, 0.012, 0.035), smoothstep(-0.02, 0.35, rd.y));
  c += vec3(0.9, 0.45, 0.2)*0.06*exp(-max(rd.y, 0.)*14.0);
  vec2 sp = rd.xz/(rd.y + 0.08)*60.0; float st = hash12(floor(sp));
  c += vec3(0.8, 0.85, 1.0)*step(0.996, st)*smoothstep(0.05, 0.3, rd.y)*0.6*stars;
  return c;
}
// arcos de dados: da torre até 8 pontos
vec3 arcEnd(int i){
  if (i == 0) return HOSP + vec3(-0.3, 3.0, 0.);
  if (i == 1) return OFF1 + vec3(-0.3, 5.3, -0.2);
  if (i == 2) return vec3(-1.0, 1.5, RAILZ);
  if (i == 3) return vec3(7.0, 2.2, -13.0);
  if (i == 4) return vec3(-7.0, 2.4, -11.0);
  if (i == 5) return vec3(-3.0, 2.0, -17.0);
  if (i == 6) return vec3(9.0, 2.0, 2.5);
  return vec3(5.0, 1.8, 5.0);
}
vec3 bez(vec3 a, vec3 c, vec3 b, float s){ return mix(mix(a, c, s), mix(c, b, s), s); }
vec3 arcs(vec3 ro, vec3 rd, float tHit){
  vec3 acc = vec3(0.);
  vec3 A = HUB + vec3(0., 6.1, 0.);
  float pix = 1.0/(focal*R.y);
  for (int i=0;i<8;i++){
    vec3 B = arcEnd(i); vec3 C = (A + B)*0.5 + vec3(0., 2.0 + 0.12*length(B - A), 0.);
    float trouble = i >= 4 ? netTrouble : 0.0;
    float fl = step(0.45, hash11(floor(T*14.0) + float(i)*3.0));
    float on = netOn*(1.0 - trouble*0.6*fl);
    if (on < 0.01) continue;
    float best = 1e3, bs = 0.;
    vec3 prev = A;
    for (int k=1;k<=12;k++){
      float s = float(k)/12.0; if (s > netGrow + 0.0834) break;
      vec3 cur = bez(A, C, B, min(s, netGrow));
      vec3 seg = raySeg(ro, rd, prev, cur);
      if (seg.y > 0.0 && seg.y < tHit + 0.1) {
        float r = max(0.02, seg.y*1.3*pix);
        float g = 1.0/(1.0 + seg.x*seg.x/(r*r));
        if (g > best*0.0 + 0.0 && seg.x/r < best) { best = seg.x/r; bs = (float(k - 1) + seg.z)/12.0; }
      }
      prev = cur;
    }
    if (best < 1e3) {
      float g = 1.0/(1.0 + best*best);
      float pk = fract(T*0.55 + hash11(float(i)*7.1));
      float packet = exp(-pow((bs - pk)*14.0, 2.0))*3.0;
      vec3 cc = mix(vec3(0.25, 0.75, 1.0), vec3(1.0, 0.12, 0.08), clamp(netRed + trouble, 0., 1.));
      acc += cc*g*(0.9 + packet)*on*arcGain;
    }
  }
  return acc;
}
// cabos de energia entre as torres (só brilho)
vec3 cables(vec3 ro, vec3 rd, float tHit){
  if (pylonOn < 0.5) return vec3(0.);
  vec3 acc = vec3(0.);
  float pix = 1.0/(focal*R.y);
  vec3 P[4]; P[0] = PY0; P[1] = PY1; P[2] = PY2; P[3] = vec3(-1.9, 0., 5.4);
  for (int c=0;c<3;c++){
    float side = c == 2 ? 0.0 : (c == 0 ? -1.0 : 1.0);
    vec3 off = c == 2 ? vec3(0., 3.05, 0.) : vec3(side*1.12, 2.4, 0.);
    for (int sp=0;sp<3;sp++){
      vec3 a = P[sp] + transpose(PYR)*off - vec3(0., 0.15, 0.); vec3 b = P[sp + 1] + transpose(PYR)*off - vec3(0., 0.15, 0.);
      if (sp == 2) b = P[3] + vec3(side*0.4, 1.2, 0.);
      vec3 prev = a;
      for (int k=1;k<=4;k++){
        float s = float(k)/4.0; vec3 cur = mix(a, b, s) - vec3(0., 0.45*4.0*s*(1.0 - s), 0.);
        vec3 seg = raySeg(ro, rd, prev, cur);
        if (seg.y > 0.0 && seg.y < tHit + 0.05) {
          float r = max(0.012, seg.y*1.1*pix);
          float g = 1.0/(1.0 + seg.x*seg.x/(r*r));
          float u = (float(sp) + (float(k - 1) + seg.z)/4.0)/3.0;
          float pk = exp(-pow(fract(u*2.0 - T*0.9 + float(c)*0.13)*6.0 - 3.0, 2.0)*1.2);
          acc += (vec3(0.10, 0.11, 0.14) + vec3(1.0, 0.75, 0.25)*pulse*(0.25 + 2.5*pk))*g;
        }
        prev = cur;
      }
    }
  }
  return acc;
}

vec3 windows(vec3 p, vec3 n, float dist, float seed, float lit){
  vec2 wu = abs(n.x) > 0.5 ? vec2(p.z, p.y) : vec2(p.x, p.y);
  vec2 g = vec2(fract(wu.x*2.6), fract(wu.y*2.8)); vec2 wid = floor(vec2(wu.x*2.6, wu.y*2.8));
  float win = step(0.18, g.x)*step(g.x, 0.82)*step(0.28, g.y)*step(g.y, 0.78)*step(abs(n.y), 0.5);
  win *= smoothstep(70.0, 22.0, dist);
  float fid = abs(n.x) > 0.5 ? (n.x > 0.0 ? 1.0 : 2.0) : (n.z > 0.0 ? 3.0 : 4.0);
  float on = step(1.0 - lit, hash12(wid + seed*17.0 + fid*31.0));
  vec3 wc = mix(vec3(1.0, 0.62, 0.28), vec3(0.65, 0.80, 1.0), step(0.82, hash12(wid*1.3 + seed)));
  return wc*win*on*0.9;
}

void main(){
  vec2 fc = gl_FragCoord.xy; gJit = hash12(fc + fract(T*3.7)*91.0);
  vec3 rd = camRay(fc); vec3 ro = gRo;
  PYR = rotY(0.07);
  vec3 col = sky(rd, 1.0);
  vec2 h = march(ro, rd);
  float tHit = 1e4;
  vec3 moonL = normalize(vec3(0.5, 0.6, -0.4)); vec3 moonC = vec3(0.30, 0.38, 0.60)*0.55;
  if (h.x > 0.) {
    tHit = h.x;
    vec3 p = ro + rd*h.x; vec3 n = calcNormal(p, h.x); vec3 v = -rd;
    float ao = calcAO(p, n, 0.6);
    vec3 amb = vec3(0.035, 0.04, 0.06)*(0.5 + 0.5*n.y)*ao;
    float dif = max(dot(n, moonL), 0.);
    if (h.y == 1.0) {
      // ruas, calçadas e quadras; postes alaranjados e faróis andando
      vec2 cc = fract(p.xz/CELL) - 0.5; vec2 cid = floor(p.xz/CELL);
      float road = step(0.36, max(abs(cc.x), abs(cc.y)));
      vec3 base = mix(vec3(0.045, 0.045, 0.05), vec3(0.018, 0.018, 0.022), road);
      if (reserved(cid) && abs((cid.y + 0.5)*CELL - RAILZ) > 0.5 && cid.y <= 3.0 && cid.y >= -24.0) base = vec3(0.03, 0.05, 0.035);   // praças
      if (cid.y > 3.0 || abs(cid.x + 0.5) > 14.0) base = vec3(0.025, 0.035, 0.025)*(0.7 + 0.6*fbm2(p.xz*0.3));   // campo
      col = base*(amb*6.0 + moonC*dif);
      // luz dos postes nas ruas
      vec2 lp = fract(p.xz/CELL + 0.5) - 0.5;
      float lamp = exp(-dot(lp, lp)*60.0)*step(cid.y, 3.0)*step(abs(cid.x + 0.5), 14.0);
      col += vec3(1.0, 0.55, 0.2)*lamp*0.35*cityGain;
      // faróis (ruas na direção z)
      float lane = abs(cc.x) - 0.45; float carz = fract(p.z*0.35 + T*0.5*sign(cc.x) + hash11(cid.x)*7.0);
      if (abs(cc.x) > 0.40 && cid.y <= 3.0 && abs(cid.x + 0.5) <= 14.0) col += mix(vec3(1.0, 0.9, 0.7), vec3(1.0, 0.1, 0.05), step(0.0, cc.x))*smoothstep(0.08, 0.0, abs(carz - 0.5))*smoothstep(0.05, 0.0, abs(lane))*0.9*cityGain;
      col += sky(reflect(rd, n), 0.0)*0.05*road;
    } else if (h.y == 2.0) {
      vec2 cid = floor(p.xz/CELL);
      float s = hash12(cid);
      vec3 base = mix(vec3(0.06, 0.06, 0.07), vec3(0.11, 0.10, 0.09), s);
      col = base*(amb*4.0 + moonC*dif*1.2);
      col += windows(p, n, h.x, s*37.0, 0.30*cityGain);
      if (n.y > 0.5 && statusSel(cid) > 0.5) {
        float red = statusRed(cid); float on = red > 0.5 ? statR : statG;
        vec2 cq = abs(p.xz - (cid + 0.5)*CELL); vec2 sz = vec2(0.42) + hash22(cid)*0.30;
        float rim = smoothstep(0.08, 0.0, min(sz.x - cq.x, sz.y - cq.y));
        col += mix(vec3(0.15, 1.0, 0.4), vec3(1.0, 0.18, 0.08), red)*on*(0.6 + 2.5*rim)*(red > 0.5 ? 0.75 + 0.25*sin(T*10.0) : 1.0);
      }
    } else if (h.y == 3.0) {
      // hospital branco: janelas frias, cruz vermelha na fachada e heliponto
      vec3 q = p - HOSP;
      col = vec3(0.80, 0.82, 0.85)*(amb*5.0 + moonC*dif*1.3 + vec3(0.25, 0.27, 0.3)*smoothstep(3.0, 0.0, q.y)*0.5) + windows(p, n, h.x, 3.0, 0.75*cityGain)*vec3(0.8, 0.95, 1.2);
      vec2 cr = vec2(q.x + 0.3, q.y - 2.45);
      if (n.z > 0.7 && (abs(cr.x) < 0.09 && abs(cr.y) < 0.28 || abs(cr.x) < 0.28 && abs(cr.y) < 0.09)) col = vec3(1.0, 0.02, 0.015)*2.2*cityGain;
      if (n.y > 0.7 && q.y > 2.9) {
        vec2 hp = q.xz - vec2(-0.3, 0.);
        float ring = smoothstep(0.03, 0.0, abs(length(hp) - 0.42));
        float H = (abs(hp.x) < 0.17 && abs(hp.y) < 0.2 && (abs(abs(hp.x) - 0.14) < 0.03 || abs(hp.y) < 0.03 && abs(hp.x) < 0.14)) ? 1.0 : 0.0;
        col = vec3(0.10, 0.11, 0.12)*(amb*4.0 + moonC*dif) + vec3(1.0)*0.9*(ring + H);
      }
    } else if (h.y == 4.0) {
      // vidro azul dos escritórios
      vec3 q = p - OFF1;
      vec2 wu = abs(n.x) > 0.5 ? vec2(q.z, q.y) : vec2(q.x, q.y);
      float fl = step(0.1, fract(wu.y*5.0)); float mul = step(0.06, fract(wu.x*4.0));
      vec3 gl = vec3(0.04, 0.08, 0.14)*(amb*4.0 + moonC*dif) + sky(reflect(rd, n), 0.0)*fres(n, v, 0.04)*0.8;
      float fid = abs(n.x) > 0.5 ? (n.x > 0.0 ? 1.0 : 2.0) : (n.z > 0.0 ? 3.0 : 4.0);
      float on = step(0.55, hash12(floor(vec2(wu.x*4.0, wu.y*5.0)) + fid*7.0));
      col = gl + mix(vec3(0.45, 0.7, 1.0), vec3(1.0, 0.8, 0.5), step(0.8, hash12(floor(vec2(wu.x*4.0, wu.y*5.0)) + 3.0)))*fl*mul*on*0.28*cityGain*step(abs(n.y), 0.5);
      if (q.y > 5.0) col += vec3(1.0, 0.1, 0.05)*3.0*step(0.5, fract(T*0.8));
    } else if (h.y == 5.0) {
      vec3 q = p - vec3(trainX, 1.32, RAILZ);
      col = vec3(0.70, 0.72, 0.76)*(amb*4.0 + moonC*dif);
      float w = step(0.25, fract(q.x*3.0))*step(abs(q.y - 0.03), 0.06)*step(abs(n.z), 0.6) + 0.0;
      col += vec3(1.0, 0.9, 0.7)*w*1.8*cityGain;
      col += vec3(0.1, 0.5, 1.0)*0.5*step(abs(q.y + 0.10), 0.02);
    } else if (h.y >= 6.0 && h.y < 7.0) {
      col = h.y > 6.2 ? vec3(1.0, 0.10, 0.05)*2.2 : vec3(0.15, 1.0, 0.35)*2.0;
    } else if (h.y == 7.0) {
      col = vec3(0.35, 0.36, 0.38)*(amb*4.0 + moonC*dif);
      vec3 q = p - HUB;
      col += vec3(0.25, 0.75, 1.0)*netOn*2.0*smoothstep(0.03, 0.0, abs(q.y - 4.3))*step(0.4, length(q.xz));
    } else if (h.y == 8.0) {
      col = vec3(0.12, 0.12, 0.13)*(amb*4.0 + moonC*dif);
    } else if (h.y == 9.0) {
      col = vec3(0.20, 0.21, 0.23)*(amb*5.0 + moonC*dif*1.4) + vec3(1.0, 0.8, 0.5)*pulse*0.04;
    }
    // névoa noturna com brilho da cidade
    float fog = 1.0 - exp(-h.x*0.016);
    col = mix(col, vec3(0.07, 0.05, 0.07), fog);
  }
  col += arcs(ro, rd, tHit);
  col += cables(ro, rd, tHit);
  // luzes vermelhas no topo da torre
  col += vec3(1.0, 0.1, 0.05)*glowPt(ro, rd, HUB + vec3(0., 7.0, 0.), tHit, 8.0)*(0.5 + 1.5*step(0.5, fract(T*0.9)));
  col += vec3(0.25, 0.75, 1.0)*glowPt(ro, rd, HUB + vec3(0., 6.1, 0.), tHit, 6.0)*1.5*netOn;
  if (pylonOn > 0.5) {
    col += vec3(1.0, 0.1, 0.05)*glowPt(ro, rd, PY0 + vec3(0., 3.8, 0.), tHit, 10.0)*step(0.5, fract(T*0.7));
    col += vec3(1.0, 0.1, 0.05)*glowPt(ro, rd, PY1 + vec3(0., 3.8, 0.), tHit, 10.0)*step(0.5, fract(T*0.7 + 0.3));
    col += vec3(1.0, 0.1, 0.05)*glowPt(ro, rd, PY2 + vec3(0., 3.8, 0.), tHit, 10.0)*step(0.5, fract(T*0.7 + 0.6));
  }
  O = finish(col, fc);
}

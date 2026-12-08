#include "common"
// Navio porta-contêineres no mar ao anoitecer (radar girando, ponte iluminada, esteira de espuma) e,
// com portOn, o porto: cais, guindastes de contêiner parados com luzes vermelhas piscando, pátio de contêineres.
uniform float shipZ;      // avanço do navio
uniform float portOn;
uniform float warn;       // luzes de alerta do porto
uniform float radarOn;
uniform float dusk;      // 1 = entardecer, 0 = noite

#define TMAX 160.0
#define STEPS 170
const float HL = 7.5;     // meio comprimento do casco

float waveH(vec2 p){
  float h = 0.0;
  h += 0.10*sin(dot(p, vec2(0.30, 0.95))*1.1 + T*1.6);
  h += 0.07*sin(dot(p, vec2(-0.7, 0.7))*1.7 + T*2.1);
  h += 0.04*sin(dot(p, vec2(0.9, 0.2))*3.1 + T*2.9);
  h += 0.025*(noise(vec3(p*1.4, T*0.6)) - 0.5);
  return h;
}

float hull(vec3 p){
  float w = 1.25*mix(1.0, 0.08, smoothstep(HL - 3.2, HL + 0.2, p.z))*mix(1.0, 0.75, smoothstep(-HL + 1.0, -HL - 0.2, p.z));
  float y0 = -0.9, y1 = 1.0;
  float d = max(max(abs(p.x) - w*mix(0.82, 1.0, smoothstep(y0, 0.2, p.y)), abs(p.z) - HL), max(y0 - p.y, p.y - y1 - 0.25*smoothstep(HL - 2.0, HL, p.z)));
  return d*0.8;
}
float containers(vec3 p, out vec3 cid){
  // 3 fileiras x 10 baias; cada pilha é uma caixa só (altura por pilha); a cor de cada contêiner sai da camada
  vec3 q = p - vec3(0., 1.0, 0.6);
  vec3 sz = vec3(0.74, 0.52, 1.02);
  vec2 g = vec2(q.x/sz.x + 0.5, q.z/sz.z + 0.5);
  vec2 id = vec2(clamp(floor(g.x), -1., 1.), clamp(floor(g.y), -5., 4.));
  float hgt = floor(hash12(id + 3.7)*3.0) + 2.0;
  vec3 c = q - vec3(id.x*sz.x, hgt*sz.y*0.5, id.y*sz.z);
  float d = sdBox(c, vec3(sz.x*0.5 - 0.02, hgt*sz.y*0.5, sz.z*0.5 - 0.03));
  // não pular a célula vizinha
  vec2 f = fract(g) - 0.5; float edge = (0.5 - max(abs(f.x)*sz.x/sz.x, 0.0))*sz.x;
  float cb = min((0.5 - abs(f.x))*sz.x, (0.5 - abs(f.y))*sz.z);
  d = min(d, max(cb, 0.0) + 0.04);
  cid = vec3(id.x, floor(clamp(q.y/sz.y, 0., 3.)), id.y);
  float bound = sdBox(q - vec3(0., 1.04, -0.5), vec3(1.15, 1.04, 5.6));
  return max(d, bound);
}
float bridge(vec3 p){
  float d = sdBox(p - vec3(0., 2.1, -6.0), vec3(1.15, 1.15, 0.75));
  d = min(d, sdBox(p - vec3(0., 3.35, -6.0), vec3(1.55, 0.10, 0.85)));
  d = min(d, sdBox(p - vec3(0., 3.75, -6.1), vec3(0.06, 0.40, 0.06)));
  // antena do radar girando
  vec3 r = p - vec3(0., 4.18, -6.1); r.xz = rot2(T*3.0*radarOn)*r.xz;
  d = min(d, sdBox(r, vec3(0.55, 0.035, 0.05)));
  d = min(d, sdCylY(p - vec3(0.5, 2.9, -6.6), 0.16, 0.6));      // chaminé
  return d;
}
float crane(vec3 p){
  // guindaste de cais: pernas, viga de pórtico e lança sobre a água
  float d = 1e9;
  for (int i=0;i<2;i++) for (int j=0;j<2;j++){
    vec3 a = vec3(-4.6 + 3.2*float(i), 0.0, -1.5 + 3.0*float(j));
    d = min(d, sdBox(p - a - vec3(0., 4.5, 0.), vec3(0.18, 4.5, 0.18)));
  }
  d = min(d, sdBox(p - vec3(-3.0, 9.1, 0.0), vec3(2.0, 0.25, 1.7)));
  d = min(d, sdBox(p - vec3(1.6, 9.6, 0.0), vec3(7.2, 0.28, 0.45)));      // lança
  d = min(d, sdBox(p - vec3(-3.0, 11.0, 0.0), vec3(0.2, 1.7, 0.2)));
  d = min(d, sdCap(p, vec3(-3.0, 12.6, 0.), vec3(8.4, 9.9, 0.), 0.06));
  d = min(d, sdCap(p, vec3(-3.0, 12.6, 0.), vec3(-6.8, 9.6, 0.), 0.06));
  d = min(d, sdBox(p - vec3(2.5, 9.0, 0.0), vec3(0.45, 0.35, 0.5)));      // carro do guincho
  return d;
}
vec3 gCid;
vec2 map(vec3 p){
  vec2 r = vec2(1e9, 0.);
  vec3 s = p - vec3(0., 0., shipZ);
  float b = sdBox(s - vec3(0., 1.6, 0.), vec3(1.7, 3.2, HL + 0.5));
  if (b < 0.6) {
    r = opU(r, vec2(hull(s), 1.0));
    vec3 cid; float c = containers(s, cid);
    if (c < r.x) { r = vec2(c, 2.0); gCid = cid; }
    r = opU(r, vec2(bridge(s), 3.0));
  } else r = vec2(b, 0.);
  if (portOn > 0.5) {
    // cais à direita do navio (x positivo) e pátio
    r = opU(r, vec2(sdBox(p - vec3(9.5, 0.4, 0.), vec3(6.0, 1.0, 60.0)), 4.0));
    for (int k=0;k<3;k++){
      vec3 q = p - vec3(8.5, 1.4, -6.0 + 9.0*float(k));
      r = opU(r, vec2(crane(vec3(-q.x, q.y, q.z)), 5.0));
    }
    // pilhas de contêineres no pátio
    vec3 y = p - vec3(12.5, 1.4, 0.); vec2 yg = vec2(y.x/0.8 + 0.5, y.z/1.1 + 0.5);
    vec3 yid = vec3(clamp(floor(yg.x), -2., 3.), 0., clamp(floor(yg.y), -14., 14.));
    float hh = (floor(hash12(yid.xz)*4.0) + 1.0)*0.5;
    vec3 yc = y - vec3(yid.x*0.8, hh*0.5, yid.z*1.1);
    float yd = sdBox(yc, vec3(0.37, hh*0.5, 0.52));
    vec2 yf = fract(yg) - 0.5; yd = min(yd, max(min((0.5 - abs(yf.x))*0.8, (0.5 - abs(yf.y))*1.1), 0.0) + 0.04);
    yd = max(yd, sdBox(y - vec3(0.2, 1.0, 0.), vec3(2.6, 1.0, 16.0)));
    if (yd < r.x) { r = vec2(yd, 6.0); gCid = vec3(yid.x, floor(clamp(y.y/0.5, 0., 3.)), yid.z); }
  }
  return r;
}
#include "light"

vec3 sky(vec3 rd){
  vec3 hor = mix(vec3(0.10, 0.08, 0.13), vec3(0.50, 0.22, 0.14), dusk);
  vec3 c = mix(hor, vec3(0.008, 0.015, 0.05), smoothstep(-0.01, 0.16, rd.y));
  c = mix(c, vec3(0.10, 0.08, 0.18)*(0.4 + 0.6*dusk), smoothstep(0.03, 0.08, rd.y)*smoothstep(0.25, 0.10, rd.y)*0.5);
  float sn = max(dot(rd, normalize(vec3(-0.8, 0.05, -0.6))), 0.);
  c += vec3(1.0, 0.45, 0.2)*pow(sn, 10.0)*0.35*dusk;
  return c;
}
vec3 lightsAt(vec3 p){
  // luz dos holofotes do porto e da ponte do navio
  vec3 c = vec3(0.);
  if (portOn > 0.5) for (int k=0;k<4;k++){ vec3 lp = vec3(6.0, 14.0, -12.0 + 9.0*float(k)); c += vec3(1.0, 0.75, 0.45)*14.0/(1.0 + dot(p - lp, p - lp)); }
  vec3 bl = vec3(0., 3.0, shipZ - 4.8); c += vec3(1.0, 0.85, 0.6)*2.0/(1.0 + dot(p - bl, p - bl));
  return c;
}
vec3 shadeSolid(vec3 p, vec3 rd, float m, float t){
  vec3 n = calcNormal(p, t); vec3 v = -rd;
  vec3 L = normalize(vec3(-0.8, 0.25, -0.6));
  float ao = calcAO(p, n, 0.4);
  vec3 amb = vec3(0.05, 0.07, 0.14)*(0.6 + 0.4*n.y) + lightsAt(p)*0.35;
  vec3 sunC = vec3(1.0, 0.50, 0.28)*0.9*dusk + vec3(0.25, 0.35, 0.6)*0.25*(1.0 - dusk);
  vec3 alb = vec3(0.5); float emis = 0.;
  vec3 s = p - vec3(0., 0., shipZ);
  if (m == 1.0) { alb = s.y < 0.15 ? vec3(0.45, 0.06, 0.05) : vec3(0.08, 0.10, 0.14); alb = mix(alb, vec3(0.8), smoothstep(0.03, 0.0, abs(s.y - 0.15) - 0.02)); }
  else if (m == 2.0 || m == 6.0) {
    float h = hash13(gCid + (m == 6.0 ? 11.0 : 0.0));
    alb = h < 0.2 ? vec3(0.55, 0.08, 0.06) : h < 0.4 ? vec3(0.05, 0.20, 0.45) : h < 0.55 ? vec3(0.75, 0.45, 0.05) : h < 0.7 ? vec3(0.08, 0.35, 0.18) : h < 0.85 ? vec3(0.7, 0.7, 0.7) : vec3(0.35, 0.15, 0.10);
    float rib = 0.85 + 0.15*sin((abs(n.x) > 0.5 ? p.z : p.x)*60.0);
    alb *= rib;
  }
  else if (m == 3.0) {
    alb = vec3(0.85, 0.85, 0.82);
    float win = step(abs(s.y - 2.7), 0.12)*step(0.5, fract(s.x*3.0 + s.z*3.0))*step(0.6, abs(n.z) + abs(n.x));
    emis = win*1.8;
  }
  else if (m == 4.0) { alb = vec3(0.10, 0.10, 0.11); }
  else if (m == 5.0) { alb = vec3(0.85, 0.55, 0.08); }
  float sh = softShadow(p + n*0.02, L, 20.0, 12.0);
  vec3 col = alb*(sunC*max(dot(n, L), 0.)*sh + amb*ao) + vec3(1.0, 0.85, 0.6)*emis;
  col += sky(reflect(rd, n))*fres(n, v, 0.04)*0.3*ao;
  return col;
}

void main(){
  vec2 fc = gl_FragCoord.xy; gJit = hash12(fc + fract(T*3.7)*91.0);
  vec3 rd = camRay(fc); vec3 ro = gRo;
  vec3 col = sky(rd);
  // água: interseção com o plano e refinamento sobre as ondas
  float tW = -1.0;
  if (rd.y < 0.0) {
    float t = (0.2 - ro.y)/rd.y;
    for (int i=0;i<10;i++){ vec3 p = ro + rd*t; float d = p.y - waveH(p.xz); t += d/max(-rd.y, 0.15)*0.8; }
    tW = t;
  }
  vec2 h = march(ro, rd);
  bool solid = h.x > 0. && (tW < 0. || h.x < tW);
  if (solid) {
    col = shadeSolid(ro + rd*h.x, rd, h.y, h.x);
    col = mix(col, sky(normalize(vec3(rd.x, 0.02, rd.z))), 1.0 - exp(-0.004*h.x));
  } else if (tW > 0.) {
    vec3 p = ro + rd*tW;
    float e = 0.05;
    vec3 n = normalize(vec3(waveH(p.xz - vec2(e,0.)) - waveH(p.xz + vec2(e,0.)), 2.0*e, waveH(p.xz - vec2(0.,e)) - waveH(p.xz + vec2(0.,e))));
    vec3 rr = reflect(rd, n);
    float fr = fres(n, -rd, 0.02);
    vec3 refl = sky(rr);
    vec2 h2 = march(p + vec3(0., 0.05, 0.), rr);
    if (h2.x > 0.) refl = shadeSolid(p + rr*h2.x, rr, h2.y, h2.x);
    col = mix(vec3(0.005, 0.02, 0.035) + lightsAt(p)*0.02, refl, fr);
    // espuma: proa e esteira
    vec3 s = p - vec3(0., 0., shipZ);
    float hullD = abs(s.x) - 1.3;
    float foam = smoothstep(0.6, 0.0, hullD)*step(abs(s.z), HL + 0.5);
    float wake = smoothstep(2.0 + (-s.z - HL)*0.25, 0.0, abs(s.x))*step(s.z, -HL + 0.5)*exp(-(-s.z - HL)*0.04);
    float fn = smoothstep(0.45, 0.75, noise(vec3(p.xz*3.0 + vec2(0., T*2.0), T)));
    col += vec3(0.75, 0.78, 0.8)*(foam*0.7 + wake*0.5)*fn*0.6;
    col = mix(col, sky(normalize(vec3(rd.x, 0.01, rd.z))), 1.0 - exp(-0.004*tW));
  }
  // luzes: mastro do navio, beacons dos guindastes
  float tHit = solid ? h.x : (tW > 0. ? tW : 1e4);
  vec3 mast = vec3(0., 4.25, shipZ - 6.1);
  col += vec3(1.0)*glowPt(ro, rd, mast, tHit, 90.0)*0.8;
  col += vec3(1.0, 0.1, 0.05)*glowPt(ro, rd, vec3(0., 1.4, shipZ + HL), tHit, 90.0)*0.6;
  if (portOn > 0.5) {
    for (int k=0;k<3;k++){
      float bl = (0.5 + 0.5*sin(T*7.0 + float(k)*2.1)) * warn;
      vec3 b1 = vec3(8.5, 1.4, 0.) + vec3(3.0, 12.7, -6.0 + 9.0*float(k));
      vec3 b2 = vec3(8.5, 1.4, 0.) + vec3(-8.4, 9.9, -6.0 + 9.0*float(k));
      col += vec3(1.0, 0.08, 0.04)*(glowPt(ro, rd, b1, tHit, 6.0) + glowPt(ro, rd, b2, tHit, 6.0))*(0.3 + 2.0*bl);
    }
    for (int k=0;k<4;k++){ vec3 lp = vec3(6.0, 14.0, -12.0 + 9.0*float(k)); col += vec3(1.0, 0.8, 0.5)*glowPt(ro, rd, lp, tHit, 40.0)*0.9; }
    col += vec3(0.6, 0.08, 0.03)*warn*0.06*(0.5 + 0.5*sin(T*7.0));
  }
  O = finish(col, fc);
}

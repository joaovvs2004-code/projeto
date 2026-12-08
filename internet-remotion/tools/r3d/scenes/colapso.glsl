#include "common"
// A "imaginação" exagerada: cidade à noite sob céu vermelho de fumaça, prédios desabando e um avião caindo com rastro de fumaça.
uniform float collapse;  // 0..1 prédios do centro caindo
uniform vec3 plPos;
uniform vec3 plRot;
uniform vec3 plVel;      // direção do voo (para o rastro)
uniform float plOn;
uniform float desat;     // congelar/descolorir no fim
uniform float fireI;

#define TMAX 90.0
#define STEPS 160
#include "aviao"
mat3 PR;
const float CELL = 2.6;

float bHeight(vec2 id){ float h = hash12(id*1.37 + 4.1); return 3.0 + h*h*13.0 + step(0.9, h)*8.0; }
float bFall(vec2 id){ // quanto este prédio já caiu
  float sel = step(hash12(id + 9.3), 0.75) * (id.x == 1.0 || id.x == -2.0 ? 1.0 : 0.0) * step(-7.5, id.y) * step(id.y, -2.5);
  float delay = hash12(id*3.1)*0.6;
  return sel*clamp((collapse - delay)/0.4, 0., 1.);
}
vec2 city(vec3 p){
  vec2 res = vec2(1e9, 0.);
  vec2 c0 = floor(p.xz/CELL);
  for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++){
    vec2 cid = c0 + vec2(float(i), float(j));
    vec3 q = p; q.xz -= (cid + 0.5)*CELL;
    float H = bHeight(cid); vec2 sz = vec2(0.75, 0.75) + hash22(cid)*0.35;
    float f = bFall(cid);
    float ang = f*f*0.9*(cid.x > 0.0 ? -1.0 : 1.0);
    q.y += f*f*H*0.35;
    q.xy = rot2(ang)*(q.xy - vec2(0., 0.)) ;
    float d = sdBox(q - vec3(0., H*0.5, 0.), vec3(sz.x, H*0.5, sz.y));
    if (cid.y > 1.0 || abs(cid.x + 0.5) < 1.0 || abs(cid.x) > 9.0) d = 1e9;   // deixa a rua da câmera livre
    if (d < res.x) res = vec2(d, 2.0 + f*0.5);
  }
  return res;
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  r = opU(r, city(p));
  if (plOn > 0.5) { vec3 q = (p - plPos)*PR; float d = airliner(q); r = opU(r, vec2(d*1.0, 5.0)); }
  return r;
}
#include "light"

vec3 sky(vec3 rd){
  vec3 c = mix(vec3(0.55, 0.12, 0.04), vec3(0.08, 0.02, 0.03), smoothstep(0.0, 0.6, rd.y));
  float sm = fbm(vec3(rd.xz/(rd.y + 0.25)*1.6, T*0.08));
  c = mix(c, vec3(0.03, 0.015, 0.015), smoothstep(0.35, 0.75, sm)*0.85);
  c += vec3(1.0, 0.35, 0.08)*smoothstep(0.5, 0.0, rd.y)*0.35*fireI;
  return c;
}

void main(){
  vec2 fc = gl_FragCoord.xy; gJit = hash12(fc + fract(T*3.7)*91.0);
  vec3 rd = camRay(fc); vec3 ro = gRo;
  PR = rotY(plRot.y)*rotX(plRot.x)*rotZ(plRot.z);
  vec3 bg = sky(rd);
  vec3 col = bg;
  vec2 h = march(ro, rd);
  float tHit = TMAX;
  if (h.x > 0.) {
    tHit = h.x;
    vec3 p = ro + rd*h.x; vec3 n = calcNormal(p, h.x); vec3 v = -rd;
    vec3 fireL = normalize(vec3(0.3, -0.2, -1.0));
    float ao = calcAO(p, n, 0.8);
    if (h.y == 1.0) {
      // rua molhada refletindo o fogo
      col = vec3(0.02, 0.012, 0.01)*ao + vec3(1.0, 0.35, 0.1)*0.10*fireI*exp(-abs(p.x)*0.15);
      col += sky(reflect(rd, n))*0.18;
    } else if (h.y >= 2.0 && h.y < 5.0) {
      // prédios: concreto escuro com janelas acesas (algumas apagando, outras com fogo)
      vec2 cid = floor(p.xz/CELL); float f = h.y - 2.0;
      vec3 base = vec3(0.05, 0.045, 0.05);
      col = base*(0.2 + 0.8*ao)*(vec3(1.0, 0.45, 0.25)*max(dot(n, -fireL), 0.)*0.8 + 0.15);
      vec2 wu = abs(n.x) > 0.5 ? vec2(p.z, p.y) : vec2(p.x, p.y);
      vec2 wg = vec2(fract(wu.x*2.2), fract(wu.y*1.6)); vec2 wid = floor(vec2(wu.x*2.2, wu.y*1.6));
      float win = step(0.2, wg.x)*step(wg.x, 0.8)*step(0.25, wg.y)*step(wg.y, 0.8)*step(abs(n.y), 0.5)*smoothstep(70.0, 30.0, h.x);
      float on = step(0.62, hash12(wid + cid*7.0));
      float burn = step(0.93, hash12(wid*1.3 + cid));
      float flick = 0.7 + 0.3*sin(T*20.0 + hash12(wid)*30.0);
      col += win*on*mix(vec3(1.0, 0.62, 0.30), vec3(0.75, 0.8, 1.0), step(0.8, hash12(wid*2.3)))*0.55*(1.0 - f) + win*burn*vec3(1.0, 0.35, 0.05)*3.0*flick*fireI;
      // poeira e fogo na base dos que caem
      col += vec3(1.0, 0.4, 0.1)*f*exp(-p.y*0.25)*2.5*fireI;
    } else {
      float rough, emis; vec3 q = (p - plPos)*PR; vec3 alb = airlinerAlbedo(q, n*PR, gPart, rough, emis);
      col = alb*(vec3(1.0, 0.4, 0.15)*max(dot(n, vec3(0.,-1.,0.)), 0.)*0.9 + vec3(0.25, 0.1, 0.08)*0.6) + sky(reflect(rd, n))*fres(n, v, 0.04)*0.6;
    }
    col = mix(col, bg*0.8 + vec3(0.25, 0.06, 0.02)*0.3, 1.0 - exp(-0.012*h.x));
  }
  // rastro de fumaça e fogo do avião
  if (plOn > 0.5) {
    vec3 prev = plPos; float dens = 0.0; float fire = 0.0;
    for (int k=1;k<=12;k++){
      float a = float(k)*0.55;
      vec3 q = plPos - plVel*a + vec3(sin(a*1.7 + T)*0.15*a, 0.25*a*a*0.08, 0.);
      vec3 r = raySeg(ro, rd, prev, q);
      float w = 0.35 + 0.22*a;
      if (r.y < tHit) {
        float nn = 0.6 + 0.8*noise(vec3(r.z*4.0 + float(k), T*2.0, 0.)*1.5);
        dens += exp(-r.x*r.x/(w*w))*nn*0.8;
        fire += exp(-r.x*r.x/(0.1*w*w))*exp(-a*1.4)*1.5;
      }
      prev = q;
    }
    dens = clamp(dens, 0., 0.92);
    col = mix(col, vec3(0.05, 0.04, 0.04) + vec3(0.6, 0.2, 0.05)*0.25*fireI, dens);
    col += vec3(1.0, 0.45, 0.08)*fire*fireI;
    vec3 eng = plPos + vec3(1.0, -0.42, 0.95)*transpose(PR);
    col += vec3(1.0, 0.5, 0.1)*glowPt(ro, rd, eng, tHit, 25.0)*2.0*fireI;
  }
  // brasas no ar
  for (int k=0;k<14;k++){
    vec3 e = vec3((hash11(float(k))-0.5)*16.0, mod(hash11(float(k)+3.)*14.0 + T*(1.0 + hash11(float(k)+5.)), 14.0), -4.0 - hash11(float(k)+9.)*16.0);
    col += vec3(1.0, 0.5, 0.1)*glowPt(ro, rd, e, tHit, 260.0)*0.8*fireI;
  }
  float l = dot(col, vec3(0.3, 0.55, 0.15));
  col = mix(col, vec3(l)*vec3(0.95, 0.9, 0.85), desat);
  O = finish(col, fc);
}

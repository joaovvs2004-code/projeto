#include "common"
// Saguão de aeroporto à noite: painel de partidas (conteúdo em CV) pendurado, piso polido refletindo,
// parede de vidro com montantes e, lá fora, um avião parado no pátio sob holofotes.
uniform sampler2D CV;
uniform float boardGain;
uniform float alarm;     // luz âmbar piscando no saguão

#define TMAX 80.0
#define STEPS 150
#include "aviao"
const vec3 BC = vec3(0.0, 4.7, -3.0);     // centro do painel
const vec3 BS = vec3(1.55, 1.75, 0.10);   // meia medida do painel
mat3 PLR;
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);                                  // piso
  r = opU(r, vec2(max(9.0 - p.y, -(p.z + 9.0)), 6.0));      // teto (só dentro)
  r = opU(r, vec2(sdRBox(p - BC, BS, 0.04), 2.0));          // painel
  r = opU(r, vec2(sdCap(p, BC + vec3(-1.2, BS.y, 0.), vec3(-1.2, 9.0, BC.z), 0.025), 3.0));
  r = opU(r, vec2(sdCap(p, BC + vec3(1.2, BS.y, 0.), vec3(1.2, 9.0, BC.z), 0.025), 3.0));
  // montantes da parede de vidro (z = -9)
  vec3 q = p - vec3(0., 0., -9.0); q.x = mod(q.x + 1.4, 2.8) - 1.4;
  r = opU(r, vec2(sdBox(q, vec3(0.06, 9.0, 0.06)), 3.0));
  r = opU(r, vec2(sdBox(p - vec3(0., 3.0, -9.0), vec3(40.0, 0.05, 0.06)), 3.0));
  // colunas do saguão
  vec3 c = p; c.x = abs(c.x) - 5.2; c.z = mod(c.z + 3.0, 6.0) - 3.0;
  if (p.z > -8.5) r = opU(r, vec2(sdCylY(c - vec3(0., 4.5, 0.), 0.32, 4.5), 4.0));
  // avião lá fora
  vec3 a = (p - vec3(3.5, 1.75, -24.0))*PLR;
  r = opU(r, vec2(airliner(a/1.6)*1.6, 5.0));
  return r;
}
#include "light"

vec3 boardTex(vec3 p){
  vec2 uv = vec2((p.x - BC.x)/(2.0*BS.x) + 0.5, 0.5 - (p.y - BC.y)/(2.0*BS.y));
  vec3 c = pow(texture(CV, uv).rgb, vec3(2.2));
  return c*boardGain;
}
vec3 outside(vec3 rd){
  vec3 c = mix(vec3(0.01, 0.015, 0.04), vec3(0.10, 0.07, 0.10), smoothstep(0.25, -0.02, rd.y));
  return c;
}
vec3 shade(vec3 p, vec3 rd, float m, float t, bool refl){
  vec3 n = calcNormal(p, t); vec3 v = -rd;
  vec3 col = vec3(0.);
  float ao = refl ? 1.0 : calcAO(p, n, 0.5);
  vec3 amb = vec3(0.06, 0.07, 0.09) + vec3(0.25, 0.14, 0.02)*alarm;
  // luz do painel cai em volta
  float bl = boardGain*0.5/(1.0 + 0.08*dot(p - BC, p - BC));
  if (m == 1.0 && p.z < -9.05) {
    // pátio lá fora: asfalto com faixa amarela e poças de luz dos holofotes
    col = vec3(0.035, 0.035, 0.04);
    for (int k=0;k<3;k++){ vec2 lp = vec2(-6.0 + 7.0*float(k), -30.0); col += vec3(1.0, 0.8, 0.55)*0.10*exp(-dot(p.xz - lp, p.xz - lp)*0.02); }
    col += vec3(1.0, 0.75, 0.1)*0.5*smoothstep(0.08, 0.0, abs(p.x - 3.5 + (p.z + 24.0)*0.3) - 0.06)*step(p.z, -12.0);
  } else if (m == 1.0) {
    vec2 tile = fract(p.xz*0.5); float grout = smoothstep(0.0, 0.02, min(tile.x, tile.y))*0.3 + 0.7;
    col = vec3(0.22, 0.21, 0.20)*grout*(amb + vec3(0.35, 0.40, 0.55)*bl)*ao;
    // faixas de luz do teto refletidas como manchas no piso
    col += vec3(1.0, 0.95, 0.85)*0.04*smoothstep(0.4, 0.0, abs(fract(p.z/6.0) - 0.5) - 0.3);
  } else if (m == 2.0) {
    vec3 q = p - BC;
    if (q.z > BS.z - 0.02 && abs(q.x) < BS.x - 0.06 && abs(q.y) < BS.y - 0.06) col = boardTex(p);
    else col = vec3(0.03)*(amb*4.0) + vec3(0.6)*ggx(n, v, normalize(vec3(0.,1.,0.4)), 0.3)*0.4;
  } else if (m == 3.0) {
    col = vec3(0.10, 0.11, 0.12)*(amb*3.0 + bl*0.3) + vec3(0.5)*ggx(n, v, normalize(vec3(0.3,1.0,0.6)), 0.25)*0.3;
  } else if (m == 4.0) {
    col = vec3(0.55, 0.55, 0.58)*(amb*2.0 + vec3(0.3, 0.33, 0.45)*bl)*ao + vec3(0.8)*ggx(n, v, normalize(vec3(0.,1.,0.)), 0.35)*0.15;
  } else if (m == 6.0) {
    // teto com fileiras de luminárias
    float strip = smoothstep(0.08, 0.0, abs(fract(p.z/6.0) - 0.5) - 0.06)*step(abs(p.x), 7.0);
    col = vec3(0.04, 0.04, 0.05) + vec3(1.0, 0.95, 0.85)*strip*1.6;
  } else if (m == 5.0) {
    vec3 a = (p - vec3(3.5, 1.75, -24.0))*PLR; float rough, emis;
    vec3 alb = airlinerAlbedo(a/1.6, n*PLR, gPart, rough, emis);
    vec3 L = normalize(vec3(-0.5, 0.9, 0.6));
    col = alb*(vec3(1.0, 0.85, 0.6)*max(dot(n, L), 0.)*1.2 + vec3(0.08, 0.1, 0.18)) + vec3(1.0, 0.8, 0.5)*emis*0.6;
  }
  return col;
}

void main(){
  vec2 fc = gl_FragCoord.xy; gJit = hash12(fc + fract(T*3.7)*91.0);
  vec3 rd = camRay(fc); vec3 ro = gRo;
  PLR = rotY(-2.3);
  vec3 col = outside(rd);
  vec2 h = march(ro, rd);
  if (h.x > 0.) {
    vec3 p = ro + rd*h.x;
    col = shade(p, rd, h.y, h.x, false);
    if (h.y == 1.0) {
      vec3 rr = reflect(rd, vec3(0.,1.,0.)); rr.xz += (vec2(noise(p*14.0), noise(p*14.0 + 5.)) - 0.5)*0.02; rr = normalize(rr);
      vec2 h2 = march(p + vec3(0., 0.01, 0.), rr);
      float fr = fres(vec3(0.,1.,0.), -rd, 0.04);
      vec3 rc = h2.x > 0. ? shade(p + rr*h2.x, rr, h2.y, h2.x, true) : outside(rr);
      col += rc*(0.25 + 0.6*fr);
    }
    // vidro: um pouco de reflexo azul por cima do que está lá fora
    if (p.z < -9.0) col = col*0.8 + vec3(0.02, 0.03, 0.05);
  }
  // holofotes do pátio
  for (int k=0;k<3;k++){
    vec3 lp = vec3(-6.0 + 7.0*float(k), 9.0, -30.0);
    col += vec3(1.0, 0.85, 0.6)*glowPt(ro, rd, lp, 1e4, 18.0)*1.2;
  }
  O = finish(col, fc);
}

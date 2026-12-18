#include "common"
// Estúdio de TV em 3D: telão de LED curvo (conteúdo desenhado em CV), piso preto espelhado, palco redondo com aro de luz,
// colunas com faixas de LED, fachos de luz no ar com fumaça. O Sr. SabeTudo entra por cima, no Remotion.
uniform sampler2D CV;
uniform float wallGain;
uniform vec3 accent;     // cor das luzes de destaque
uniform float beams;
uniform float pulse;

#define TMAX 30.0
const float WR = 7.0;               // raio do telão curvo
const vec3 WC = vec3(0.0, 0.0, 4.2); // centro do círculo do telão

vec2 map(vec3 p){
  // piso
  vec2 r = vec2(p.y, 1.0);
  // palco
  r = opU(r, vec2(sdRCylY(p - vec3(0., 0.09, 0.4), 1.25, 0.09, 0.03), 2.0));
  // telão: casca cilíndrica
  vec3 q = p - WC; float ang = atan(q.x, -q.z);
  float shell = abs(length(q.xz) - WR) - 0.06;
  float wall = max(shell, max(abs(ang) - 0.30, abs(p.y - 2.35) - 2.05));
  r = opU(r, vec2(wall, 3.0));
  // colunas laterais
  for (int s=0;s<2;s++){
    float sx = s==0 ? -1.0 : 1.0;
    vec3 c = p - vec3(sx*2.55, 2.2, -1.6);
    r = opU(r, vec2(sdRBox(c, vec3(0.16, 2.2, 0.16), 0.03), 4.0));
    vec3 c2 = p - vec3(sx*1.95, 1.3, 1.4);
    r = opU(r, vec2(sdRBox(c2, vec3(0.08, 1.3, 0.08), 0.02), 4.0));
  }
  return r;
}
#include "light"

vec3 wallTex(vec3 p){
  vec3 q = p - WC; float ang = atan(q.x, -q.z);
  vec2 uv = vec2(ang/0.60 + 0.5, 1.0 - (p.y - 0.30)/4.10);
  vec3 c = pow(texture(CV, uv).rgb, vec3(2.2));
  // grade de LEDs
  vec2 g = fract(uv*vec2(150.0, 150.0)) - 0.5; float dotm = smoothstep(0.5, 0.25, length(g));
  return c*(0.55 + 0.6*dotm)*wallGain;
}
vec3 emissive(float m, vec3 p){
  if (m == 3.0) return wallTex(p);
  if (m == 4.0) { float strip = smoothstep(0.035, 0.0, abs(fract(p.y*1.6 + T*0.4) - 0.5) - 0.18); return accent*strip*2.5*(0.8 + 0.2*pulse); }
  return vec3(0.);
}
vec3 shadeHit(vec3 p, vec3 rd, float m, float t, bool refl){
  vec3 n = calcNormal(p, t);
  vec3 v = -rd;
  vec3 L1 = normalize(vec3(-0.4, 1.0, 0.5));
  vec3 col = emissive(m, p);
  if (m == 1.0 || m == 2.0) {
    // piso e palco: preto brilhante; luz do telão cai sobre eles
    float ao = refl ? 1.0 : calcAO(p, n, 0.4);
    vec3 wallLight = vec3(0.10,0.13,0.25)*wallGain*smoothstep(-1.0, 3.0, -p.z)*0.25;
    col += (vec3(0.02) + wallLight)*ao;
    if (m == 2.0) {
      vec3 q = p - vec3(0., 0.09, 0.4);
      float rim = smoothstep(0.03, 0.0, abs(length(q.xz) - 1.24))*step(0.1, q.y + 0.1)*step(q.y, 0.06);
      float top = smoothstep(0.05, 0.0, abs(length(q.xz) - 1.05))*step(0.08, q.y);
      col += accent*(rim*4.0 + top*1.6)*(0.85 + 0.15*pulse);
    }
    // anel de luz no piso em volta do palco
    float d = length(p.xz - vec2(0., 0.4));
    col += accent*exp(-pow((d - 1.45)/0.06, 2.0))*0.6*step(p.y, 0.01);
  }
  if (m == 4.0) col += vec3(0.05)*max(dot(n, L1), 0.);
  return col;
}

// fumaça iluminada pelos fachos
vec3 beamsFog(vec3 ro, vec3 rd, float tmax){
  vec3 acc = vec3(0.);
  const int N = 14;
  float dt = min(tmax, 14.0)/float(N);
  for (int i=0;i<N;i++){
    float t = dt*(float(i) + gJit);
    vec3 p = ro + rd*t;
    for (int k=0;k<4;k++){
      vec3 L = vec3(-2.6 + 1.75*float(k), 5.5, -0.6 + 0.4*sin(float(k)*2.0));
      vec3 dir = normalize(vec3(0.0, -1.0, 0.0) + vec3((float(k)-1.5)*-0.16 + 0.08*sin(T*0.6 + float(k)), 0., 0.25));
      vec3 lp = p - L; float along = dot(lp, dir);
      if (along < 0.) continue;
      float rad = length(lp - dir*along); float cone = along*0.13 + 0.05;
      float f = smoothstep(cone, cone*0.35, rad) * exp(-along*0.12) * smoothstep(0.2, 2.2, p.y);
      float dens = 0.55 + 0.45*noise(p*1.3 + vec3(0., T*0.3, 0.));
      acc += mix(accent, vec3(1.0,0.95,0.9), 0.5)*f*dens*dt;
    }
  }
  return acc*0.09*beams;
}

void main(){
  vec2 fc = gl_FragCoord.xy; gJit = hash12(fc + fract(T*3.7)*91.0);
  vec3 rd = camRay(fc); vec3 ro = gRo;
  vec3 col = vec3(0.004,0.005,0.012);
  vec2 h = march(ro, rd);
  float tt = TMAX;
  if (h.x > 0.) {
    tt = h.x;
    vec3 p = ro + rd*h.x;
    col = shadeHit(p, rd, h.y, h.x, false);
    if (h.y == 1.0 || h.y == 2.0) {
      // reflexo do piso (borrado por ruído)
      vec3 n = vec3(0., 1., 0.);
      if (h.y == 2.0) n = calcNormal(p, h.x);
      vec3 rr = normalize(reflect(rd, n) + vec3(noise(p*30.0) - 0.5, 0., noise(p*30.0 + 7.) - 0.5)*0.02);
      vec2 h2 = march(p + n*0.01, rr);
      float fr = fres(n, -rd, 0.05);
      if (h2.x > 0.) col += shadeHit(p + n*0.01 + rr*h2.x, rr, h2.y, h2.x, true)*(0.10 + 0.35*fr)*exp(-0.15*h2.x);
    }
  }
  col += beamsFog(ro, rd, tt);
  O = finish(col, fc);
}

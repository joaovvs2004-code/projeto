#include "common"
// Smartphone em 3D (moldura de metal, vidro, tela acesa com a interface desenhada em CV) flutuando no escuro.
// Atrás, em desfoque, milhares de outras telas acesas (as "milhões de pessoas"), que vão ficando vermelhas.
uniform sampler2D CV;
uniform vec3 phPos;
uniform vec3 phRot;
uniform float scrGain;
uniform float crowdOn;
uniform float crowdRed;
uniform float glitch;

#define TMAX 14.0
const vec3 PH = vec3(0.36, 0.76, 0.042);   // meia largura, meia altura, meia espessura
const float RC = 0.115;                     // raio dos cantos
mat3 PR;

float rrect(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q,0.)) + min(max(q.x,q.y),0.) - r; }
float phone(vec3 p){
  float d2 = rrect(p.xy, PH.xy, RC);
  const float re = 0.03;
  vec2 w = vec2(d2 + re, abs(p.z) - PH.z + re);
  float d = length(max(w, 0.)) + min(max(w.x, w.y), 0.) - re;
  // botões laterais
  d = min(d, sdRBox(p - vec3(PH.x + 0.004, 0.30, 0.), vec3(0.008, 0.075, 0.016), 0.006));
  d = min(d, sdRBox(p - vec3(-PH.x - 0.004, 0.36, 0.), vec3(0.008, 0.045, 0.016), 0.006));
  d = min(d, sdRBox(p - vec3(-PH.x - 0.004, 0.22, 0.), vec3(0.008, 0.045, 0.016), 0.006));
  return d;
}
vec2 map(vec3 p){
  vec3 q = (p - phPos)*PR;
  return vec2(phone(q), 1.0);
}
#include "light"

// ambiente falso para reflexos: estúdio escuro com duas faixas de luz (softbox) e brilho azul
vec3 env(vec3 r){
  vec3 c = mix(vec3(0.010,0.014,0.030), vec3(0.03,0.05,0.10), smoothstep(-0.3, 0.8, r.y));
  c += vec3(1.0,0.95,0.9)*3.0*smoothstep(0.92, 0.985, dot(r, normalize(vec3(-0.6,0.55,0.6))));
  c += vec3(0.4,0.75,1.0)*2.2*smoothstep(0.95, 0.995, dot(r, normalize(vec3(0.85,0.15,-0.4))));
  c += vec3(1.0,0.25,0.15)*crowdRed*0.25*smoothstep(0.2, -0.6, r.z);
  return c;
}

// telas da multidão: três camadas de planos com retângulos acesos, desfocados pela distância
vec3 crowd(vec3 ro, vec3 rd){
  vec3 c = vec3(0.);
  for (int L=0; L<4; L++){
    float z = -3.0 - float(L)*2.4;
    if (rd.z >= -0.01) break;
    float t = (z - ro.z)/rd.z; vec3 p = ro + rd*t;
    vec2 cell = vec2(0.36, 0.62)*(1.0 + float(L)*0.2);
    vec2 g = p.xy/cell + vec2(float(L)*0.37, float(L)*0.61);
    vec2 id = floor(g); vec2 f = fract(g) - 0.5;
    float h = hash12(id + float(L)*13.1);
    if (h > crowdOn*0.62) continue;
    f += (hash22(id) - 0.5)*0.45;
    float blur = 0.012 + 0.03*float(L);
    float r = rrect(f*cell, vec2(0.075, 0.155), 0.025);
    float a = 1.0 - smoothstep(-blur, blur, r);
    float red = step(hash12(id*1.7 + 5.0), crowdRed);
    float flick = red > 0.5 ? (0.55 + 0.45*step(0.5, fract(T*3.0 + h*7.0))) : 1.0;
    vec3 sc = mix(mix(vec3(0.35,0.65,1.0), vec3(0.85,0.9,1.0), hash12(id+2.)), vec3(1.0,0.12,0.06), red);
    c += sc*a*flick*0.5*exp(-0.07*t)*(0.4 + 0.6*hash12(id+9.));
  }
  return c;
}

void main(){
  vec2 fc = gl_FragCoord.xy; gJit = hash12(fc + fract(T*3.7)*91.0);
  vec3 rd = camRay(fc); vec3 ro = gRo;
  PR = rotY(phRot.y)*rotX(phRot.x)*rotZ(phRot.z);
  vec3 bg = vec3(0.006,0.009,0.02) + crowd(ro, rd);
  bg += vec3(0.05,0.10,0.25)*exp(-pow(length((fc - vec2(0.5*R.x, 0.62*R.y))/R.y)*1.6, 2.0))*0.6;
  vec3 col = bg;
  vec2 h = march(ro, rd);
  if (h.x > 0.) {
    vec3 p = ro + rd*h.x; vec3 n = calcNormal(p, h.x);
    vec3 q = (p - phPos)*PR; vec3 nq = n*PR;
    vec3 v = -rd; vec3 r = reflect(rd, n);
    vec3 L1 = normalize(vec3(-0.6,0.55,0.6)), L2 = normalize(vec3(0.85,0.15,-0.4));
    float front = smoothstep(0.6, 0.9, nq.z);
    float d2 = rrect(q.xy, PH.xy - 0.022, RC - 0.02);
    if (front > 0.5 && d2 < 0.0) {
      // vidro e tela
      vec2 uv = vec2(q.x/(2.0*(PH.x-0.022)) + 0.5, 0.5 - q.y/(2.0*(PH.y-0.022)));
      if (glitch > 0.001) { float gl = step(0.75, hash12(vec2(floor(uv.y*40.0), floor(T*20.0)))); uv.x += (hash11(floor(uv.y*40.0)+floor(T*20.0)) - 0.5)*0.06*glitch*gl; }
      vec3 scr = pow(texture(CV, uv).rgb, vec3(2.2))*scrGain;
      float e = smoothstep(0.0, -0.012, d2);
      float fr = fres(n, v, 0.04);
      col = scr*e + env(r)*fr*0.9 + vec3(1.0)*ggx(n, v, L1, 0.08)*2.0;
    } else if (front > 0.5) {
      // borda preta do vidro
      float fr = fres(n, v, 0.04);
      col = vec3(0.004) + env(r)*fr + vec3(1.0)*ggx(n, v, L1, 0.1)*1.5;
    } else {
      // moldura de titânio escovado
      vec3 base = vec3(0.32,0.34,0.38);
      float brush = noise(vec3(q.y*400.0, q.z*30.0, q.x*30.0))*0.15;
      float ao = calcAO(p, n, 0.15);
      vec3 spec = env(r)*mix(base, vec3(1.0), fres(n, v, 0.6)) ;
      col = spec*(0.75 + brush) + base*(ggx(n, v, L1, 0.28)*3.0 + ggx(n, v, L2, 0.22)*vec3(0.5,0.8,1.3)*3.0);
      col *= ao;
    }
  }
  O = finish(col, fc);
}

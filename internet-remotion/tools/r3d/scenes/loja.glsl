#include "common"
// Balcão de loja: maquininha de cartão (tela e teclado), cartão que se aproxima, celular com o app do banco.
// As duas telas vêm de CV (1000x1300): maquininha em (0,0)-(560,420), celular em (580,0)-(1000,910).
uniform sampler2D CV;
uniform vec3 cardPos;
uniform float cardTilt;
uniform float warnI;

#define TMAX 30.0
const vec3 POS = vec3(-0.30, 0.09, 0.42);
const vec3 PHP = vec3(0.42, 0.042, -0.62);
mat3 PMR, PHR;
float rrect(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q,0.)) + min(max(q.x,q.y),0.) - r; }
float slab(vec3 p, vec2 b, float r, float hz, float re){
  float d2 = rrect(p.xy, b, r); vec2 w = vec2(d2 + re, abs(p.z) - hz + re);
  return length(max(w, 0.)) + min(max(w.x, w.y), 0.) - re;
}
float posMachine(vec3 q){
  float d = slab(q, vec2(0.36, 0.78), 0.12, 0.09, 0.04);
  d = smin(d, sdRBox(q - vec3(0., 0.66, 0.03), vec3(0.33, 0.13, 0.10), 0.06), 0.05);   // impressora
  d = max(d, -sdBox(q - vec3(0., 0.74, 0.13), vec3(0.24, 0.012, 0.05)));               // saída do papel
  vec3 k = q - vec3(0., -0.40, 0.09);
  vec2 id = clamp(floor(k.xy/vec2(0.19, 0.095) + 0.5), vec2(-1., -2.), vec2(1., 1.));
  vec3 kc = k - vec3(id*vec2(0.19, 0.095), 0.);
  float key = sdRBox(kc, vec3(0.072, 0.034, 0.018), 0.015);
  return min(d, key);
}
float phoneFlat(vec3 q){ return slab(q, vec2(0.36, 0.76), 0.11, 0.04, 0.025); }
float card(vec3 q){ return sdRBox(q, vec3(0.30, 0.005, 0.19), 0.004); }
vec2 map(vec3 p){
  vec2 r = vec2(sdBox(p - vec3(0., -0.5, 0.6), vec3(8., 0.5, 3.0)), 1.0);   // balcão
  r = opU(r, vec2(posMachine((p - POS)*PMR), 2.0));
  r = opU(r, vec2(phoneFlat((p - PHP)*PHR), 3.0));
  vec3 c = p - cardPos; c.yz = rot2(cardTilt)*c.yz;
  r = opU(r, vec2(card(c), 4.0));
  return r;
}
#include "light"

vec3 scr(vec2 uv, vec4 rect){ return pow(texture(CV, (rect.xy + clamp(uv, 0.002, 0.998)*rect.zw)/vec2(1000., 1300.)).rgb, vec3(2.2)); }
vec3 bokeh(vec3 rd){
  vec3 c = mix(vec3(0.06, 0.035, 0.02), vec3(0.012, 0.010, 0.018), smoothstep(-0.3, 0.4, rd.y));
  vec2 uv = vec2(atan(rd.x, -rd.z), rd.y);
  for (int k=0;k<3;k++){
    float sc = 7.0 + float(k)*4.0;
    vec2 g = uv*sc + float(k)*3.1; vec2 id = floor(g); vec2 f = fract(g) - 0.5 - (hash22(id) - 0.5)*0.5;
    float h = hash12(id + float(k)*7.3);
    vec3 lc = mix(vec3(1.0, 0.62, 0.28), vec3(0.55, 0.75, 1.0), step(0.9, h));
    if (h > 0.5) c += lc*smoothstep(0.30, 0.22, length(f))*0.35*(h - 0.45)*(1.0 - 0.25*float(k));
  }
  return c;
}

void main(){
  vec2 fc = gl_FragCoord.xy; gJit = hash12(fc + fract(T*3.7)*91.0);
  vec3 rd = camRay(fc); vec3 ro = gRo;
  PMR = rotY(0.22)*rotX(-PI*0.5);
  PHR = rotY(-0.32)*rotX(-PI*0.5);
  vec3 col = bokeh(rd);
  vec2 h = march(ro, rd);
  vec3 warnC = vec3(1.0, 0.12, 0.06);
  if (h.x > 0.) {
    vec3 p = ro + rd*h.x; vec3 n = calcNormal(p, h.x); vec3 v = -rd;
    vec3 L = normalize(vec3(-0.55, 1.0, 0.25));
    float sh = softShadow(p + n*0.004, L, 4.0, 12.0);
    float ao = calcAO(p, n, 0.10);
    vec3 key = vec3(1.0, 0.82, 0.62)*2.2; vec3 amb = vec3(0.10, 0.08, 0.09);
    vec3 alb = vec3(0.5); float rough = 0.4; vec3 em = vec3(0.);
    if (h.y == 1.0) {
      float g = fbm(vec3(p.x*1.1 + 0.3*noise(p*3.0), p.z*16.0, 0.5)); alb = mix(vec3(0.16, 0.08, 0.04), vec3(0.40, 0.22, 0.11), g); rough = 0.32;
      alb *= 1.0 - 0.3*smoothstep(0.45, 0.6, fract(p.x*0.9));   // tábuas
      vec3 dp = p - PHP; em += vec3(0.35, 0.55, 1.0)*0.10/(1.0 + 18.0*dot(dp.xz, dp.xz));
      vec3 dm = p - POS; em += mix(vec3(0.35, 0.6, 1.0), warnC, warnI)*0.10/(1.0 + 14.0*dot(dm.xz, dm.xz));
    } else if (h.y == 2.0) {
      vec3 q = (p - POS)*PMR; vec3 nq = n*PMR;
      alb = vec3(0.06, 0.065, 0.075); rough = 0.42;
      vec2 su = vec2(q.x/0.56 + 0.5, 0.5 - (q.y - 0.17)/0.42);
      if (nq.z > 0.7 && abs(q.x) < 0.28 && abs(q.y - 0.17) < 0.21 && q.z > 0.08) { em = scr(su, vec4(0., 0., 560., 420.))*1.4; alb = vec3(0.); rough = 0.05; }
      else if (q.y > 0.5) { alb = vec3(0.10, 0.11, 0.13); }
      if (q.z > 0.093 && q.y < -0.12) {
        vec3 k = q - vec3(0., -0.40, 0.09); vec2 id = clamp(floor(k.xy/vec2(0.19, 0.095) + 0.5), vec2(-1., -2.), vec2(1., 1.));
        alb = vec3(0.70, 0.71, 0.74); rough = 0.35;
        if (id.y == -2.0) alb = id.x > 0.5 ? vec3(0.08, 0.55, 0.18) : id.x < -0.5 ? vec3(0.75, 0.08, 0.06) : vec3(0.85, 0.65, 0.08);
        vec2 kc = k.xy - id*vec2(0.19, 0.095);
        if (id.y > -2.0 && length(kc) < 0.016) alb *= 0.25;   // marca da tecla
      }
    } else if (h.y == 3.0) {
      vec3 f = (p - PHP)*PHR; vec3 nf = n*PHR;
      alb = vec3(0.02); rough = 0.08;
      if (nf.z > 0.7 && rrect(f.xy, vec2(0.335, 0.735), 0.1) < 0.0) { vec2 su = vec2(f.x/0.67 + 0.5, 0.5 - f.y/1.47); em = scr(su, vec4(580., 0., 420., 910.))*1.3; }
      else if (abs(nf.z) < 0.7) { alb = vec3(0.32, 0.33, 0.37); rough = 0.22; }
    } else if (h.y == 4.0) {
      vec3 c = p - cardPos; c.yz = rot2(cardTilt)*c.yz;
      alb = mix(vec3(0.03, 0.05, 0.16), vec3(0.12, 0.24, 0.60), smoothstep(-0.4, 0.4, c.x + c.z*0.6)); rough = 0.22;
      if (abs(c.x + 0.17) < 0.045 && abs(c.z - 0.02) < 0.035 && c.y > 0.0) { alb = vec3(0.85, 0.66, 0.26); rough = 0.18; }
      if (c.y > 0.0 && abs(c.z + 0.09) < 0.011 && abs(c.x + 0.02) < 0.22 && fract((c.x + 0.24)*4.6) < 0.8 && fract((c.x + 0.24)*4.6*4.0) < 0.6) alb += 0.3;   // números em relevo
      if (c.y > 0.0 && length(vec2(c.x - 0.20, c.z + 0.12)) < 0.035) alb = vec3(0.9, 0.3, 0.1);
    }
    col = alb*(key*max(dot(n, L), 0.)*sh + amb*ao) + em;
    vec3 rf = reflect(rd, n);
    col += bokeh(rf)*fres(n, v, 0.04)*(h.y == 1.0 ? 0.35 : 0.8) + key*ggx(n, v, L, rough)*sh*0.5;
  }
  O = finish(col, fc);
}

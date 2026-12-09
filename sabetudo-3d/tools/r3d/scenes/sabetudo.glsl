#include "common"
// Sr. SabeTudo em 3D: cabelo e barba brancos volumosos, óculos pretos retangulares, nariz redondo,
// jaleco branco sobre camiseta azul-petróleo. Um só modelo com dois acabamentos:
//   clay = 0 → cartoon 3D liso;  clay = 1 → massinha (superfície irregular, marcas de dedo, luz de estúdio).
uniform float clay;
uniform float mouthOpen;      // 0..1, energia da voz
uniform float smile;
uniform float blink;          // 0 aberto, 1 fechado
uniform float browUp;
uniform vec3 headRot;         // giro da cabeça (x: aceno, y: virar, z: inclinar)
uniform vec3 wristR;          // pulso do braço que gesticula (lado esquerdo da tela)
uniform vec3 elbowR;
uniform vec3 handRot;
uniform float indexExt;       // indicador esticado
uniform vec2 gaze;
uniform float breathe;
uniform float boil;           // semente que muda a cada quadro da massinha

#define TMAX 30.0
#define STEPS 150
#define EPS 0.0006
const vec3 HC = vec3(0.0, 1.62, 0.0);    // centro da cabeça
const vec3 NK = vec3(0.0, 0.70, 0.0);    // pivô do pescoço
const vec3 SHR = vec3(-0.98, 0.52, 0.02);
mat3 HR, HM;

float rrect(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q,0.)) + min(max(q.x,q.y),0.) - r; }
float clayN(vec3 p){ return clay > 0.5 ? (noise(p*2.6 + boil*0.15) - 0.5)*0.045 + (noise(p*6.0 + boil) - 0.5)*0.014 + (noise(p*14.0 - boil) - 0.5)*0.003 : 0.0; }

// ---------- cabeça (coordenadas locais da cabeça, h = p - HC) ----------
float gM;   // material vencedor da cabeça
float mouthD(vec3 h){
  vec3 m = h - vec3(0., -0.50, 0.86);
  m.y -= smile*1.1*m.x*m.x;                     // cantos para cima: sorriso
  return sdEll(m, vec3(0.25 + 0.03*mouthOpen, 0.035 + 0.17*mouthOpen, 0.30));
}
vec2 head(vec3 h){
  vec2 r = vec2(1e3, 0.);
  // pele: crânio, nariz, orelhas
  float sk = sdEll(h, vec3(0.90, 1.02, 0.92));
  sk = smin(sk, sdSph(h - vec3(0., -0.13, 0.97), 0.25), 0.10);                       // nariz redondo
  vec3 ea = vec3(abs(h.x), h.yz) - vec3(0.90, -0.02, -0.05);
  sk = smin(sk, sdEll(ea, vec3(0.13, 0.25, 0.18)), 0.06);                             // orelhas
  float md = mouthD(h);
  sk = smax(sk, -md, 0.03);
  r = vec2(sk, 2.0);
  // olhos e pálpebras
  vec3 ee = vec3(abs(h.x), h.yz) - vec3(0.33, 0.13, 0.78);
  float eye = sdSph(ee, 0.17);
  if (eye < r.x) r = vec2(eye, 4.0);
  float lidH = mix(0.115, -0.19, blink);
  float lid = max(sdSph(ee, 0.183), lidH - ee.y + 0.02*ee.x);
  if (lid < r.x) r = vec2(lid, 2.0);
  // cabelo: volume penteado para trás + topete + laterais fofas
  vec3 hq = h - vec3(0., 0.40, -0.16);
  float hair = sdEll(hq, vec3(1.00, 0.74, 1.02));
  hair = max(hair, -dot(h - vec3(0., 0.42, 0.25), normalize(vec3(0., 1.0, -0.40))));       // linha do cabelo na testa
  hair = smin(hair, sdEll(rotX(0.35)*(h - vec3(0.08, 0.88, 0.42)), vec3(0.62, 0.26, 0.44)), 0.18);   // topete
  vec3 sd = vec3(abs(h.x), h.yz);
  hair = smin(hair, sdEll(sd - vec3(0.86, 0.32, -0.12), vec3(0.30, 0.40, 0.48)), 0.15);
  hair = smin(hair, sdEll(sd - vec3(0.80, -0.05, -0.42), vec3(0.26, 0.36, 0.36)), 0.12);
  float ang = h.x*7.0 + sin(h.z*3.0)*0.6;
  hair += (clay > 0.5 ? 0.016 : 0.009)*sin(ang*4.0) * smoothstep(-0.3, 0.6, h.y);         // mechas
  // barba e bigode
  float bd = sdEll(h - vec3(0., -0.66, 0.30), vec3(0.84, 0.74, 0.62));
  bd = smin(bd, sdCap(sd, vec3(0.84, 0.10, -0.08), vec3(0.62, -0.55, 0.22), 0.17), 0.15);  // costeletas
  bd = max(bd, h.y - (-0.22 + 0.32*abs(h.x)*abs(h.x)));                                   // não sobe nas bochechas
  bd += (clay > 0.5 ? 0.014 : 0.008)*sin(h.x*30.0 + h.y*12.0)*smoothstep(-0.25, -0.5, h.y);
  vec3 ms = sd - vec3(0.20, -0.36, 0.93); ms.xy = rot2(-0.35)*ms.xy;
  float must = sdEll(ms, vec3(0.27, 0.11, 0.14));
  bd = smin(bd, must, 0.06);
  bd = smax(bd, -md, 0.025);
  hair = min(hair, bd);
  // sobrancelhas
  vec3 bq = sd - vec3(0.34, 0.37 + 0.07*browUp, 0.90); bq.xy = rot2(-0.12 - 0.10*browUp)*bq.xy;
  hair = smin(hair, sdCap(bq, vec3(-0.15, 0., 0.), vec3(0.17, 0., 0.), 0.065), 0.03);
  if (hair < r.x) r = vec2(hair, 3.0);
  // boca por dentro: dentes de cima e língua
  vec3 mo = h - vec3(0., -0.50, 0.86);
  float teeth = sdRBox(mo - vec3(0., 0.035 + 0.06*mouthOpen, -0.08), vec3(0.17, 0.035, 0.08), 0.02);
  teeth = max(teeth, md - 0.005);
  if (teeth < r.x) r = vec2(teeth, 9.0);
  // óculos
  vec3 gq = vec3(abs(h.x), h.yz) - vec3(0.34, 0.14, 1.03);
  float ring = abs(rrect(gq.xy, vec2(0.25, 0.18), 0.07)) - 0.032;
  float fr = length(max(vec2(ring, abs(gq.z) - 0.028), 0.)) + min(max(ring, abs(gq.z) - 0.028), 0.) - 0.006;
  fr = min(fr, sdCap(h, vec3(-0.08, 0.20, 1.04), vec3(0.08, 0.20, 1.04), 0.025));
  fr = min(fr, sdCap(sd, vec3(0.60, 0.20, 1.00), vec3(0.93, 0.16, 0.05), 0.025));
  if (fr < r.x) r = vec2(fr, 5.0);
  r.x += clayN(h);
  return r;
}

// ---------- corpo ----------
vec2 hand(vec3 q){
  float d = sdEll(q, vec3(0.15, 0.17, 0.085));
  d = smin(d, sdRBox(q - vec3(-0.035, 0.15, -0.055), vec3(0.11, 0.06, 0.07), 0.05), 0.04);   // dedos dobrados
  d = smin(d, sdCap(q, vec3(0.085, 0.14, 0.0), vec3(0.085, 0.14 + 0.30*indexExt, 0.01), 0.048), 0.03);   // indicador
  d = smin(d, sdCap(q, vec3(0.13, -0.02, -0.03), vec3(0.15, 0.11, -0.10), 0.05), 0.03);     // polegar
  return vec2(d, 2.5);
}
vec2 body(vec3 p){
  vec3 b = p; b.y -= breathe*0.012;
  float t = sdRC(vec3(b.x, b.y, b.z*1.25), vec3(0., -2.2, 0.), vec3(0., 0.30, 0.), 1.10, 0.80)*0.8;
  t = smin(t, sdEll(b - vec3(0., 0.42, -0.02), vec3(1.30, 0.50, 0.66)), 0.30);
  vec2 r = vec2(t, 6.0);
  // braço direito do personagem (gesticula), manga do jaleco
  float arm = sdRC(p, SHR, elbowR, 0.25, 0.21);
  arm = smin(arm, sdRC(p, elbowR, wristR, 0.21, 0.17), 0.06);
  if (arm < r.x) r = vec2(arm, 6.5);
  // braço esquerdo, parado ao lado
  float arm2 = sdRC(p, vec3(0.98, 0.50, 0.0), vec3(1.15, -0.45, 0.12), 0.25, 0.21);
  if (arm2 < r.x) r = vec2(arm2, 6.5);
  float hl = sdEll(p - vec3(1.19, -0.62, 0.16), vec3(0.15, 0.19, 0.12));          // mão parada
  if (hl < r.x) r = vec2(hl, 2.5);
  vec2 hd = hand(HM*(p - wristR));
  if (hd.x < r.x) r = hd;
  r.x += clayN(p);
  return r;
}
float ringD(vec3 p){ return sdTorus((p - vec3(0., 1.35, -2.2)).xzy, vec2(2.35, 0.09)); }
vec2 map(vec3 p){
  vec2 r = vec2(p.z + 2.8, 1.0);                                // parede do fundo (z = -2,8)
  float rg = ringD(p) + clayN(p*0.5);
  if (rg < r.x) r = vec2(rg, 1.5);
  vec2 bd = body(p);
  if (bd.x < r.x) r = bd;
  vec3 h = HR*(p - NK) + NK - HC;
  float bound = length(h) - 1.75;
  if (bound < r.x) { vec2 hd = head(h); if (hd.x < r.x) r = hd; }
  return r;
}
#include "light"

vec3 wallCol(vec3 p){
  vec2 q = p.xy - vec2(0., 1.35);
  vec3 c = mix(vec3(0.07, 0.20, 0.62), vec3(0.02, 0.06, 0.24), smoothstep(0.5, 4.0, length(q)));
  c += vec3(0.10, 0.22, 0.55)*exp(-dot(q, q)*0.25)*0.6;
  if (clay > 0.5) c *= 0.85 + 0.15*fbm(vec3(p.xy*3.0, 1.0));   // papel/feltro
  return c;
}

void main(){
  vec2 fc = gl_FragCoord.xy; gJit = hash12(fc + fract(T*3.7)*91.0);
  vec3 rd = camRay(fc); vec3 ro = gRo;
  HR = rotZ(-headRot.z)*rotX(-headRot.x)*rotY(-headRot.y);
  HM = rotY(handRot.y)*rotX(handRot.x)*rotZ(handRot.z);
  vec3 col = vec3(0.);
  vec2 hit = march(ro, rd);
  if (hit.x > 0.) {
    vec3 p = ro + rd*hit.x; vec3 n = calcNormal(p, hit.x); vec3 v = -rd;
    float m = hit.y;
    vec3 h = HR*(p - NK) + NK - HC;      // coordenadas da cabeça
    vec3 hn = HR*n;
    // marcas de dedo e irregularidade da massinha
    if (clay > 0.5 && m > 1.2) {
      vec3 g = vec3(noise(p*38.0 + 3.0), noise(p*38.0 + 11.0), noise(p*38.0 + 19.0)) - 0.5;
      float fp = sin(length(p.xy*vec2(1.0, 1.3) - floor(p.xy*2.5)/2.5)*260.0)*0.5*step(0.6, hash12(floor(p.xy*2.5)));
      n = normalize(n + g*0.24 + vec3(fp*0.05));
    }
    vec3 alb = vec3(0.8); float rough = clay > 0.5 ? 0.75 : 0.45; float sss = 0.0; vec3 em = vec3(0.);
    if (m == 1.0) { alb = wallCol(p); rough = 0.9; }
    else if (m == 1.5) { alb = vec3(0.85, 0.05, 0.05); rough = clay > 0.5 ? 0.6 : 0.25; }
    else if (m == 2.0 || m == 2.5) {
      alb = vec3(0.93, 0.62, 0.49); sss = 1.0;
      if (m == 2.0) {
        float nose = exp(-dot(h - vec3(0., -0.13, 1.1), h - vec3(0., -0.13, 1.1))*14.0);
        alb = mix(alb, vec3(0.95, 0.45, 0.40), nose*0.6);
        vec3 ck = vec3(abs(h.x), h.yz) - vec3(0.48, -0.15, 0.72);
        alb = mix(alb, vec3(0.96, 0.48, 0.45), exp(-dot(ck, ck)*22.0)*0.45);
        // boca por dentro
        if (mouthD(h) < 0.03) { alb = vec3(0.35, 0.05, 0.06); sss = 0.3; rough = 0.5;
          if (h.y < -0.53 - 0.08*mouthOpen) alb = vec3(0.80, 0.30, 0.32); }
      }
    }
    else if (m == 3.0) { alb = clay > 0.5 ? vec3(0.90, 0.90, 0.88) : vec3(0.93, 0.94, 0.97); rough = clay > 0.5 ? 0.8 : 0.55; sss = 0.4;
      alb *= 0.9 + 0.1*smoothstep(-0.6, 0.6, h.y); }
    else if (m == 4.0) {
      vec3 ee = vec3(abs(h.x), h.yz) - vec3(0.33, 0.13, 0.78); vec3 en = normalize(ee);
      vec3 look = normalize(vec3(gaze.x*(h.x < 0. ? 1. : 1.), gaze.y, 1.0));
      float c = dot(en, look);
      alb = vec3(0.96);
      alb = mix(alb, vec3(0.20, 0.48, 0.85), smoothstep(0.90, 0.92, c));
      alb = mix(alb, vec3(0.02), smoothstep(0.965, 0.972, c));
      rough = 0.06;
    }
    else if (m == 5.0) { alb = vec3(0.025, 0.025, 0.03); rough = clay > 0.5 ? 0.55 : 0.18; }
    else if (m == 6.0 || m == 6.5) {
      alb = clay > 0.5 ? vec3(0.92, 0.92, 0.90) : vec3(0.95, 0.96, 0.98); rough = clay > 0.5 ? 0.8 : 0.6;
      if (m == 6.0) {
        // camiseta azul-petróleo na abertura do jaleco + lapelas
        float w = 0.10 + 0.30*smoothstep(-1.4, 0.9, p.y);
        if (n.z > 0.2 && abs(p.x) < w && p.y < 1.05) alb = clay > 0.5 ? vec3(0.13, 0.32, 0.40) : vec3(0.12, 0.30, 0.38);
        float lap = abs(abs(p.x) - w) ; if (n.z > 0.2 && p.y < 1.0 && lap < 0.025) alb *= 0.72;
        float lap2 = abs(abs(p.x) - (w + 0.22*smoothstep(0.2, 0.9, p.y))); if (n.z > 0.2 && p.y > 0.0 && p.y < 0.95 && lap2 < 0.02) alb *= 0.8;
        // bolso com caneta
        vec2 pk = vec2(p.x - 0.62, p.y + 0.35); if (n.z > 0.3 && abs(pk.x) < 0.24 && abs(pk.y + 0.02) < 0.005) alb *= 0.7;
        if (n.z > 0.3 && abs(p.x - 0.55) < 0.025 && p.y > -0.37 && p.y < -0.18) alb = vec3(0.1, 0.25, 0.8);
      }
    }
    else if (m == 9.0) { alb = vec3(0.97, 0.96, 0.92); rough = 0.3; }
    if (clay > 0.5) { alb = pow(alb, vec3(1.15))*1.03; if (m == 6.0 && alb.b > alb.r*1.5) alb = vec3(0.05, 0.42, 0.50); }

    vec3 L = normalize(vec3(-0.55, 0.65, 0.75));
    vec3 F = normalize(vec3(0.75, 0.15, 0.55));
    vec3 Rm = normalize(vec3(0.35, 0.55, -0.85));
    float sh = softShadow(p + n*0.035, L, 8.0, clay > 0.5 ? 7.0 : 10.0);
    float ao = calcAO(p, n, 0.25);
    float ndl = dot(n, L);
    float dif = max(ndl, 0.);
    vec3 wrap = vec3(max((ndl + 0.5)/1.5, 0.)) * vec3(1.0, 0.45, 0.35);
    vec3 key = (clay > 0.5 ? vec3(1.0, 0.85, 0.68) : vec3(1.0, 0.91, 0.80))*2.3;
    vec3 lit = key*mix(vec3(dif*sh), vec3(dif*sh)*0.6 + wrap*0.4*(0.4 + 0.6*sh), sss*0.6);
    lit += vec3(0.45, 0.58, 0.85)*0.55*max(dot(n, F), 0.)*ao;
    lit += vec3(0.20, 0.24, 0.35)*ao*(0.6 + 0.4*n.y);
    col = alb*lit;
    float rim = pow(1.0 - max(dot(n, v), 0.), 3.0)*max(dot(n, Rm) + 0.3, 0.);
    if (m > 1.2) col += vec3(0.55, 0.72, 1.0)*rim*(clay > 0.5 ? 0.45 : 0.9)*ao;
    col += key*ggx(n, v, L, rough)*sh*(clay > 0.5 ? 0.25 : 0.7);
    if (m == 4.0 || m == 5.0) col += vec3(1.0)*ggx(n, v, normalize(vec3(-0.3, 0.6, 1.0)), 0.05)*2.0;
    col += em;
    // sombra do personagem na parede fica pela softShadow; névoa leve de estúdio
    col = mix(col, vec3(0.02, 0.05, 0.14), 1.0 - exp(-max(hit.x - 6.0, 0.)*0.04));
  }
  O = finish(col, fc);
}

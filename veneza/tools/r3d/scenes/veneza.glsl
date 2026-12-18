#include "common"
// CONSTRUINDO VENEZA — mundo único em low-poly de jogo de construção, em forma de diorama: um bloco de terreno
// cortado na frente (z = slab.w) que mostra água, lama, sedimentos e a camada firme. Na lagoa há ilhas; na ilha da
// frente o apresentador marca o terreno, testa a lama, crava as estacas, monta a plataforma de madeira e ergue a casa
// (base de pedra resistente à umidade e paredes de tijolo). Depois a cidade cresce em volta: casas, canais, barcos,
// pontes, o Grande Canal em S, o campanário e as cúpulas. Tudo é controlado por uniformes (scenes/estado.cjs).
#include "lowpoly"
#include "homem"
#define TMAX 420.0
#define STEPS 240
#define EPS 0.00035

uniform vec4 slab;        // xmin, xmax, zmin, zmax (zmax = corte da frente)
uniform float wLvl;       // nível da água
uniform float wavA;       // força das ondas
uniform float outK;       // contorno do terreno marcado
uniform vec4 flag;        // xyz pé do mastro, w escala
uniform vec4 blk;         // bloco de teste: xyz centro, w visível
uniform float bulge;      // lama empurrada em volta do bloco
uniform float heroK;      // estaca principal: <0 escondida, 0..1 cravada
uniform float stkT;       // tempo da onda de estacas (s); <0 nenhuma
uniform vec3 platK;       // tempo desde o início de cada camada da plataforma (s); <0 nenhuma
uniform vec2 wallK;       // x: altura das paredes (0..1); y: altura da base de pedra (m)
uniform float wetK;       // altura (m) da umidade subindo no tijolo
uniform float roofK;      // telhado (0..1+, com quique)
uniform float detK;       // portas, janelas, chaminé e altana
uniform float pileK;      // pilha de material ao lado
uniform float cityG;      // raio de crescimento da cidade
uniform float canalK, bridgeK, boatK;
uniform float treeK[12];  // tamanho de cada árvore (somem quando a cidade chega)

const float GY = 0.25;    // chão da ilha
const float SP = 0.36;    // espaçamento das estacas
const float SR = 0.105;   // raio da estaca
const float SB = -4.2;    // ponta das estacas (na camada firme)
const float PT = 0.67;    // topo da plataforma
const float WH = 3.3;     // altura das paredes
const float CS = 4.8;     // célula da cidade
const float CY = 0.26;    // chão da cidade
bool gCell;               // limita o passo à célula da cidade (marcha e sombra)
vec3 gRd = vec3(0.0, -1.0, 0.0);  // direção do raio atual (para o limite exato da célula)

// ---------------------------------------------------------------- terreno facetado e água
const int NI = 7;
const vec4 ISL[7] = vec4[7](vec4(0.0, -0.5, 9.0, 7.5), vec4(-5.5, -11.0, 3.2, 2.6), vec4(4.6, -16.0, 3.6, 3.0),
  vec4(-2.0, -25.0, 4.6, 3.0), vec4(6.5, -33.0, 3.0, 2.5), vec4(-6.5, -40.0, 3.5, 3.0), vec4(2.5, -49.0, 4.2, 3.2));
const float ITOP[7] = float[7](0.25, 0.24, 0.22, 0.24, 0.22, 0.24, 0.22);
float islandH(vec2 v){
  float h = -1.0 + 0.14*(hash12(v*0.37 + 3.1) - 0.5);
  float var = 0.05*hash12(v*1.3);
  for (int i = 0; i < NI; i++) {
    vec4 I = ISL[i]; vec2 dq = (v - I.xy)/I.zw; float s2 = dot(dq, dq);
    if (s2 > 1.1) continue;
    float top = i == 0 ? GY : ITOP[i] + var;
    h = max(h, mix(top, -1.25, smoothstep(0.78, 1.02, sqrt(s2))));
  }
  return h;
}
// menor distância (em raios) até uma ilha — fora delas o chão é só a água plana
float islandS(vec2 xz){
  float s = 1e3;
  for (int i = 0; i < NI; i++) { vec4 I = ISL[i]; s = min(s, length((xz - I.xy)/I.zw)); }
  return s;
}
uniform sampler2D TER;   // alturas nos vértices (tools/terreno.py): texel (i, j) = vértice (-48 + i, -116 + j)
float hv(vec2 v){
  ivec2 q = ivec2(v) + ivec2(48, 116);
  if (q.x < 0 || q.y < 0 || q.x > 127 || q.y > 127) return -1.0;
  vec4 c = texelFetch(TER, q, 0);
  return (c.r*255.0*256.0 + c.g*255.0)/65535.0*4.0 - 2.0;
}
float terrH(vec2 xz){
  vec2 i = floor(xz); vec2 f = xz - i;
  float a = hv(i), c = hv(i + 1.0);
  if (f.x > f.y) { float b = hv(i + vec2(1, 0)); return a + (b - a)*f.x + (c - b)*f.y; }
  float b = hv(i + vec2(0, 1)); return a + (c - b)*f.x + (b - a)*f.y;
}
float slabSide(vec3 p){ return max(max(slab.x - p.x, p.x - slab.y), max(slab.z - p.z, p.z - slab.w)); }
float slabBox(vec3 p){ return max(slabSide(p), -6.5 - p.y); }

// ---------------------------------------------------------------- Grande Canal e cidade
float xgc(float z){ return 12.0*sin(-(z - 3.0)*0.05 + 0.6); }
float gcD(vec2 q){ float sl = -0.6*cos(-(q.y - 3.0)*0.05 + 0.6); return abs(q.x - xgc(q.y))/sqrt(1.0 + sl*sl) - 3.2; }
bool inCity(vec2 c){ vec2 q = (c - vec2(0.0, -45.0))/vec2(34.0, 50.0); q = q*q; return q.x*q.x + q.y*q.y < 1.0 - 0.18*hash12(c*0.13); }
vec2 cellC(vec2 ij){ return vec2(ij.x*CS, 0.4 - ij.y*CS); }
float cellGrow(vec2 ij){
  if (ij.y < 0.0) return 0.0;
  vec2 c = cellC(ij); if (!inCity(c)) return 0.0;
  float dd = length(c - vec2(0.0, 0.4));
  return clamp((cityG - dd - 5.0*hash12(ij*0.71 + 0.3))/4.0, 0.0, 1.0);
}
// canais menores nas bordas das células: ao longo de z (x = (i+0.5)CS, i ≡ 1 mod 3) e ao longo de x (j ≡ 2 mod 4)
bool laneX(float i){ return mod(i, 3.0) == 1.0; }            // borda entre a coluna i e i+1
bool laneZ(float j){ return mod(j, 4.0) == 2.0; }            // borda entre a linha j e j+1
float carve(float id){ return clamp(canalK*1.7 - 0.7*hash11(id*0.37 + 0.11), 0.0, 1.0); }
bool special(vec2 ij){ return (ij.x == 0.0 && ij.y == 0.0) || (ij.x == 1.0 && ij.y == 0.0) || (ij.x == 4.0 && ij.y <= 2.0) || (ij.x == 5.0 && ij.y <= 2.0); }
float eoBack(float k){ k = clamp(k, 0.0, 1.0); float c = 1.9; float m = k - 1.0; return 1.0 + (c + 1.0)*m*m*m + c*m*m; }  // sem pow de base negativa (indefinido em GLSL)

float hipRoof(vec3 q, vec2 hs, float s, float th){   // q relativo ao centro da base do telhado
  float k = 1.0/sqrt(1.0 + s*s);
  float dx = (q.y + s*(abs(q.x) - hs.x))*k, dz = (q.y + s*(abs(q.z) - hs.y))*k;
  return max(max(dx, dz), -q.y - th);
}
vec2 chimney(vec3 q, float h){  // funil veneziano; q relativo ao pé
  float d = sdBox(q - vec3(0.0, h*0.5, 0.0), vec3(0.14, h*0.5, 0.14));
  d = min(d, sdRC(q, vec3(0.0, h - 0.05, 0.0), vec3(0.0, h + 0.42, 0.0), 0.12, 0.30));
  d = min(d, sdBox(q - vec3(0.0, h + 0.46, 0.0), vec3(0.26, 0.04, 0.26)));
  return vec2(d, 62.0);
}
// ponte em arco: q no sistema da ponte (x atravessa o canal), meio-vão a, largura w, altura do topo hb
float archBridge(vec3 q, float a, float w, float hb, float span){
  float top = CY + hb - hb*0.55*(q.x*q.x)/(a*a);
  float und = -0.4 + (hb + 0.35)*sqrt(max(0.0, 1.0 - (q.x*q.x)/(span*span)));
  float d = max(max(abs(q.x) - a, abs(q.z) - w), max(q.y - top, und - q.y));
  return d*0.7;
}
vec2 cityCell(vec3 p){
  vec2 ij = vec2(floor(p.x/CS + 0.5), max(floor((0.4 - p.z)/CS + 0.5), 0.0));
  vec2 c = cellC(ij); vec2 l = p.xz - c;
  float dB = min(CS*0.5 - abs(l.x), (ij.y == 0.0 && l.y > 0.0) ? 1e3 : CS*0.5 - abs(l.y));
  vec2 r = vec2(1e3, 0.0);
  float g = cellGrow(ij);
  // vizinhos com terra (para os canais e pontes nas bordas)
  bool lxR = laneX(ij.x), lxL = laneX(ij.x - 1.0), lzB = laneZ(ij.y), lzF = laneZ(ij.y - 1.0);
  if (g > 0.0 && !(ij.x == 0.0 && ij.y == 0.0)) {
    // terra da cidade (ergue-se da lagoa) cortada pelo Grande Canal e pelos canais menores
    float top = mix(-1.3, CY, eoBack(g*1.15));
    float land = max(p.y - top, -1.4 - p.y);
    float gc = gcD(p.xz);
    land = max(land, -gc);
    if (lxR) { float k = carve(ij.x*7.0 + 1.0); land = max(land, -max(l.x - (CS*0.5 - 0.85), (CY - 1.7*k) - p.y)); }
    if (lxL) { float k = carve((ij.x - 1.0)*7.0 + 1.0); land = max(land, -max(-l.x - (CS*0.5 - 0.85), (CY - 1.7*k) - p.y)); }
    if (lzB) { float k = carve(ij.y*13.0 + 5.0); land = max(land, -max(-l.y - (CS*0.5 - 0.85), (CY - 1.7*k) - p.y)); }
    if (lzF) { float k = carve((ij.y - 1.0)*13.0 + 5.0); land = max(land, -max(l.y - (CS*0.5 - 0.85), (CY - 1.7*k) - p.y)); }
    r = vec2(land, 70.0);
    // casas: duas por célula, alturas diferentes, recuadas dos canais
    if (!special(ij)) {
      float x0 = -CS*0.5 + (lxL ? 1.0 : 0.18), x1 = CS*0.5 - (lxR ? 1.0 : 0.18);
      float z1 = CS*0.5 - (lzF ? 1.0 : 0.18), z0 = -CS*0.5 + (lzB ? 1.0 : 0.18);
      float hk = eoBack(clamp(g*1.3 - 0.25, 0.0, 1.0));
      if (hk > 0.001) {
        float xm = mix(x0, x1, 0.45 + 0.12*hash12(ij*3.1));
        for (int s = 0; s < 2; s++) {
          float a = s == 0 ? x0 : xm, b = s == 0 ? xm : x1;
          float hh = hash12(ij*1.7 + float(s)*9.1);
          float H = (2.5 + 1.25*floor(hh*3.0))*hk;
          vec2 hc = vec2((a + b)*0.5, (z0 + z1)*0.5), hs = vec2((b - a)*0.5, (z1 - z0)*0.5);
          vec3 q = vec3(l.x - hc.x, p.y - CY, l.y - hc.y);
          float hb = max(sdBox2(q.xz, hs), max(-q.y, q.y - H));
          hb = max(hb, -(gc - 0.25));
          if (hb < r.x) r = vec2(hb, 71.0);
          float rt = hash12(ij*5.3 + float(s));
          if (rt < 0.72) {
            float rf = hipRoof(q - vec3(0.0, H, 0.0), hs + 0.12, 0.5, 0.1*hk);
            rf = max(rf, -(gc - 0.1));
            if (rf < r.x) r = vec2(rf, 72.0);
          } else {
            float pa = max(max(sdBox2(q.xz, hs + 0.02), -sdBox2(q.xz, hs - 0.12)), abs(q.y - H - 0.12) - 0.12);
            pa = max(pa, -(gc - 0.25));   // some junto com a casa onde o Grande Canal a corta
            if (pa < r.x) r = vec2(pa, 71.0);
          }
          if (hash12(ij*2.9 + float(s)*4.0) > 0.45 && hk > 0.9) {
            vec2 ch = chimney(q - vec3(hs.x*0.55, H + 0.35, -hs.y*0.45), 0.6);
            ch.x = max(ch.x, -(gc - 0.25));   // sem chaminés soltas sobre a água do Grande Canal
            if (ch.x < r.x) r = ch;
          }
        }
      }
    }
    // poço no campo ao lado da primeira casa
    if (ij.x == 1.0 && ij.y == 0.0) {
      vec3 q = vec3(l.x - 0.4, p.y - CY, l.y + 0.2);
      float w = max(sdPrismY(q - vec3(0.0, 0.32, 0.0), 8.0, 0.42, 0.32), -sdPrismY(q - vec3(0.0, 0.5, 0.0), 8.0, 0.3, 0.4));
      if (w < r.x) r = vec2(w, 66.0);
    }
  }
  // pontes sobre os canais menores (no meio da borda)
  if (bridgeK > 0.0 && g > 0.5 && p.y < 2.0 && p.y > -0.6) {
    if (lxR && hash12(ij*vec2(1.3, 2.1)) > 0.45 && cellGrow(ij + vec2(1, 0)) > 0.5 && gcD(c + vec2(CS*0.5, 0.3)) > 1.8) {
      float k = eoBack(clamp(bridgeK*1.6 - 0.6*hash12(ij*4.7), 0.0, 1.0));
      if (k > 0.01) { vec3 q = vec3(l.x - CS*0.5, (p.y - CY)/k + CY, l.y - 0.3); float d = archBridge(q, 1.55, 0.55, 0.55, 0.85)*k; if (d < r.x) r = vec2(d, 66.0); }
    }
    if (lxL && hash12((ij - vec2(1, 0))*vec2(1.3, 2.1)) > 0.45 && cellGrow(ij - vec2(1, 0)) > 0.5 && gcD(c + vec2(-CS*0.5, 0.3)) > 1.8) {
      float k = eoBack(clamp(bridgeK*1.6 - 0.6*hash12((ij - vec2(1, 0))*4.7), 0.0, 1.0));
      if (k > 0.01) { vec3 q = vec3(l.x + CS*0.5, (p.y - CY)/k + CY, l.y - 0.3); float d = archBridge(q, 1.55, 0.55, 0.55, 0.85)*k; if (d < r.x) r = vec2(d, 66.0); }
    }
    if (lzB && hash12(ij*vec2(2.3, 1.1)) > 0.45 && cellGrow(ij + vec2(0, 1)) > 0.5 && gcD(c + vec2(-0.4, -CS*0.5)) > 1.8) {
      float k = eoBack(clamp(bridgeK*1.6 - 0.6*hash12(ij*5.9), 0.0, 1.0));
      if (k > 0.01) { vec3 q = vec3(l.y + CS*0.5, (p.y - CY)/k + CY, l.x + 0.4); float d = archBridge(q, 1.55, 0.55, 0.55, 0.85)*k; if (d < r.x) r = vec2(d, 66.0); }
    }
    if (lzF && hash12((ij - vec2(0, 1))*vec2(2.3, 1.1)) > 0.45 && cellGrow(ij - vec2(0, 1)) > 0.5 && gcD(c + vec2(-0.4, CS*0.5)) > 1.8) {
      float k = eoBack(clamp(bridgeK*1.6 - 0.6*hash12((ij - vec2(0, 1))*5.9), 0.0, 1.0));
      if (k > 0.01) { vec3 q = vec3(l.y - CS*0.5, (p.y - CY)/k + CY, l.x + 0.4); float d = archBridge(q, 1.55, 0.55, 0.55, 0.85)*k; if (d < r.x) r = vec2(d, 66.0); }
    }
  }
  if (bridgeK > 0.0 && g > 0.5 && p.y >= 2.0) { float bd = p.y - 1.2; if (bd < r.x) r = vec2(bd, -1.0); }
  if (gCell) {
    // distância ao longo do raio até a borda da célula na direção do movimento
    float tx = abs(gRd.x) > 1e-5 ? (c.x + sign(gRd.x)*CS*0.5 - p.x)/gRd.x : 1e5;
    float tz = abs(gRd.z) > 1e-5 ? (c.y + sign(gRd.z)*CS*0.5 - p.z)/gRd.z : 1e5;
    if (ij.y == 0.0 && gRd.z > 0.0) tz = 1e5;
    float bd = max(min(tx, tz), 0.0) + 0.02; if (bd < r.x) r = vec2(bd, -1.0);
  }
  return r;
}
// marcos: campanário, basílica de cúpulas e a grande ponte em arco com pórtico sobre o Grande Canal
vec2 landmarks(vec3 p){
  vec2 r = vec2(1e3, 0.0);
  float gk = clamp((cityG - 22.0)/4.0, 0.0, 1.0);
  if (gk > 0.0) {
    vec3 q = p - vec3(19.0, CY, -4.4);
    float b = length(q.xz) - 2.0;
    if (b >= 0.5) r = vec2(b + 0.3, -1.0);
    else {
      float H = 23.5*eoBack(gk);
      q.y *= 23.5/max(H, 0.01);
      float d = sdBox(q - vec3(0.0, 7.8, 0.0), vec3(0.95, 7.8, 0.95));
      if (d < r.x) r = vec2(d*H/23.5, 74.0);
      float bel = max(sdBox(q - vec3(0.0, 16.6, 0.0), vec3(1.05, 1.0, 1.05)), -sdBox(q - vec3(0.0, 16.7, 0.0), vec3(1.3, 0.62, 0.42)));
      bel = max(bel, -sdBox(q - vec3(0.0, 16.7, 0.0), vec3(0.42, 0.62, 1.3)));
      bel = min(bel, sdBox(q - vec3(0.0, 15.65, 0.0), vec3(1.15, 0.07, 1.15)));
      bel = min(bel, sdBox(q - vec3(0.0, 17.65, 0.0), vec3(1.15, 0.07, 1.15)));
      if (bel*H/23.5 < r.x) r = vec2(bel*H/23.5, 66.0);
      float at = sdBox(q - vec3(0.0, 18.3, 0.0), vec3(0.95, 0.6, 0.95));
      if (at*H/23.5 < r.x) r = vec2(at*H/23.5, 74.0);
      float sp = sdPyrY(rotY(0.785)*(q - vec3(0.0, 18.9, 0.0)), 4.0, 1.25, 4.4);
      if (sp*0.7*H/23.5 < r.x) r = vec2(sp*0.7*H/23.5, 75.0);
    }
  }
  float gb = clamp((cityG - 26.0)/4.0, 0.0, 1.0);
  if (gb > 0.0) {
    vec3 q = p - vec3(24.0, CY, -7.0);
    if (length(q.xz) >= 7.5) { if (length(q.xz) - 4.3 < r.x) r = vec2(length(q.xz) - 4.3, -1.0); }
    else {
      float k = eoBack(gb); q.y /= max(k, 0.01);
      float d = sdBox(q - vec3(0.0, 2.0, 0.0), vec3(2.3, 2.0, 3.4));
      d = min(d, sdBox(q - vec3(0.0, 2.0, 0.0), vec3(3.4, 2.0, 2.3)));
      if (d*k < r.x) r = vec2(d*k, 76.0);
      float dm = sdBox(vec3(q.x, q.y - 4.25, q.z), vec3(0.85, 0.25, 0.85));
      vec3 qd = vec3(abs(q.x), q.y, abs(q.z));
      dm = min(dm, sdBox(vec3(qd.x, q.y - 4.2, qd.z) - vec3(0.0, 0.0, 2.3), vec3(0.6, 0.2, 0.6)));
      dm = min(dm, sdBox(vec3(qd.x, q.y - 4.2, qd.z) - vec3(2.3, 0.0, 0.0), vec3(0.6, 0.2, 0.6)));
      float dd = max(sdIco(q - vec3(0.0, 4.5, 0.0), 1.25), 4.45 - q.y);
      dd = min(dd, max(sdIco(vec3(qd.x, q.y, qd.z) - vec3(0.0, 4.4, 2.3), 0.85), 4.4 - q.y));
      dd = min(dd, max(sdIco(vec3(qd.x, q.y, qd.z) - vec3(2.3, 4.4, 0.0), 0.85), 4.4 - q.y));
      dd = min(dd, sdBox(q - vec3(0.0, 5.95, 0.0), vec3(0.12, 0.25, 0.12)));
      if (dm*k < r.x) r = vec2(dm*k, 76.0);
      if (dd*k < r.x) r = vec2(dd*k, 73.0);
    }
  }
  // grande ponte com pórtico (z = -40)
  float gr = clamp((cityG - 46.0)/4.0, 0.0, 1.0);
  if (gr > 0.0 && (abs(p.z + 40.0) >= 7.0 || p.y >= 4.5)) { float bq = max(abs(p.z + 40.0) - 5.6, p.y - 4.0); if (bq < r.x) r = vec2(bq, -1.0); }
  else if (gr > 0.0) {
    float z0 = -40.0; float x0 = xgc(z0); float sl = -0.6*cos(-(z0 - 3.0)*0.05 + 0.6);
    vec2 tg = normalize(vec2(sl, 1.0)); vec2 nr = vec2(tg.y, -tg.x);
    vec2 d2 = p.xz - vec2(x0, z0);
    float k = eoBack(gr);
    vec3 q = vec3(dot(d2, nr), (p.y - CY)/max(k, 0.01) + CY, dot(d2, tg));
    float d = archBridge(q, 5.2, 1.5, 1.7, 3.6);
    float po = max(sdBox(q - vec3(0.0, CY + 2.1, 0.0), vec3(1.1, 0.6, 1.2)), -sdBox(q - vec3(0.0, CY + 2.0, 0.0), vec3(0.7, 0.45, 1.4)));
    po = min(po, hipRoof(q - vec3(0.0, CY + 2.7, 0.0), vec2(1.25, 1.35), 0.55, 0.08));
    d = min(d, po);
    if (d*k < r.x) r = vec2(d*k, 66.0);
  }
  return r;
}
// barcos: gôndolas pretas, barcos de carga e vaporetto no Grande Canal; gôndolas nos canais ao lado da primeira casa
vec2 boat(vec3 q, float type){
  float L = type < 0.5 ? 0.95 : (type < 1.5 ? 1.25 : 1.8);
  float W = type < 0.5 ? 0.17 : (type < 1.5 ? 0.38 : 0.5);
  vec3 b = vec3(q.x, q.y - 0.28*(q.x/L)*(q.x/L)*(type < 0.5 ? 1.6 : 0.5), q.z);
  float d = sdRBox(b - vec3(0.0, 0.08, 0.0), vec3(L, 0.09, W*(1.0 - 0.5*pow(abs(q.x)/L, 3.0))), 0.04)*0.8;
  vec2 r = vec2(d, type < 0.5 ? 80.0 : (type < 1.5 ? 81.0 : 82.0));
  if (type > 1.5) { float cb = sdBox(q - vec3(-0.2, 0.42, 0.0), vec3(1.1, 0.22, 0.42)); if (cb < r.x) r = vec2(cb, 83.0); }
  else if (type > 0.5) { float cr = sdBox(q - vec3(0.2, 0.28, 0.0), vec3(0.35, 0.14, 0.25)); if (cr < r.x) r = vec2(cr, 56.0); }
  else { float gd = sdBox(q - vec3(-0.65, 0.45, 0.0), vec3(0.06, 0.26, 0.06)); if (gd < r.x) r = vec2(gd, 84.0); }
  return r;
}
vec2 boats(vec3 p){
  vec2 r = vec2(1e3, 0.0);
  if (boatK <= 0.0) return r;
  if (p.y > 1.2) return vec2(p.y - 1.0, -1.0);
  float gq = gcD(p.xz);
  if (gq >= 0.6) r = vec2(gq + 1.2, -1.0);
  else {
    for (int k = 0; k < 9; k++) {
      float fk = float(k); float dir = mod(fk, 2.0) < 0.5 ? 1.0 : -1.0;
      float zk = 2.0 - mod(T*(0.9 + 0.35*hash11(fk*3.1))*dir + fk*12.3, 104.0);
      if (abs(p.z - zk) > 2.5) { if (abs(p.z - zk) - 2.1 < r.x) r = vec2(abs(p.z - zk) - 2.1, -1.0); continue; }
      float sl = -0.6*cos(-(zk - 3.0)*0.05 + 0.6);
      vec2 tg = normalize(vec2(sl, 1.0)); vec2 nr = vec2(tg.y, -tg.x);
      vec2 c = vec2(xgc(zk), zk) + nr*(1.2*dir);
      vec2 d2 = p.xz - c;
      vec3 q = vec3(dot(d2, tg)*dir, p.y - wLvl + 0.03, dot(d2, nr));
      float type = mod(fk, 3.0);
      vec2 b = boat(q/boatK, type); b.x *= boatK;
      if (b.x < r.x) r = b;
    }
  }
  // gôndolas nos canais menores perto da primeira casa (x = ±7.2) e no canal de trás (z = -11.6)
  float ck = clamp(canalK*1.5 - 0.5, 0.0, 1.0)*boatK;
  if (ck > 0.0) {
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      vec3 q;
      if (k < 2) {
        float xl = k == 0 ? 7.2 : -7.2;
        if (abs(p.x - xl) > 1.0) { if (abs(p.x - xl) - 0.6 < r.x) r = vec2(abs(p.x - xl) - 0.6, -1.0); continue; }
        float zk = 1.0 - mod(T*0.8 + fk*9.0, 26.0);
        q = vec3(p.z - zk, p.y - wLvl + 0.03, p.x - xl);
      } else {
        if (abs(p.z + 11.6) > 1.0) { if (abs(p.z + 11.6) - 0.6 < r.x) r = vec2(abs(p.z + 11.6) - 0.6, -1.0); continue; }
        float xk = -9.0 + mod(T*0.9, 20.0);
        q = vec3(p.x - xk, p.y - wLvl + 0.03, p.z + 11.6);
      }
      vec2 b = boat(q/ck, 0.0); b.x *= ck;
      if (b.x < r.x) r = b;
    }
  }
  return r;
}

// ---------------------------------------------------------------- estacas, bloco, plataforma, casa
float hex2(vec2 q){ float a = atan(q.y, q.x); float s = TAU/6.0; float k = (floor(a/s) + 0.5)*s; return dot(q, vec2(cos(k), sin(k))); }
float stkDelay(vec2 ij){ return 0.13*length(ij - vec2(0.0, 1.0)) + 0.25*hash12(ij*1.37); }
float stakeTop(vec2 ij){
  if (ij.x == 0.0 && ij.y == 1.0) return heroK < 0.0 ? 99.0 : mix(1.05, GY + 0.02, heroK);
  if (stkT < 0.0) return 99.0;
  float dl = stkDelay(ij); if (stkT < dl) return 99.0;
  float k = clamp((stkT - dl)/0.45, 0.0, 1.0);
  return GY + 0.02 + 5.5*(1.0 - k)*(1.0 - k);
}
float stakeD(vec3 p, vec2 ij){
  float yt = stakeTop(ij); if (yt > 50.0) return 1e3;
  float yb = yt - (GY + 0.02 - SB);
  vec2 c = vec2(-2.16 + SP*ij.x, 2.98 - SP*ij.y);
  vec3 q = vec3(p.x - c.x, p.y, p.z - c.y);
  float r = SR*clamp((q.y - yb)/0.35, 0.0, 1.0);
  return max(hex2(q.xz) - r, max(q.y - yt, yb - q.y))*0.85;
}
vec2 stakes(vec3 p){
  if (heroK < 0.0 && stkT < 0.0) return vec2(max(sdBox(p - vec3(0.0, 0.9, 0.6), vec3(2.3, 5.1, 2.5)), 0.05), -1.0);
  if (p.x < -2.4 || p.x > 2.4 || p.z < -2.0 || p.z > 3.2 || p.y < SB - 0.1 || p.y > 6.0) {
    float b = sdBox(p - vec3(0.0, 0.9, 0.6), vec3(2.3, 5.1, 2.5));
    return vec2(max(b, 0.05), -1.0);
  }
  if (stkT > 3.2 && p.y > 1.15) return vec2(p.y - 1.1, -1.0);
  vec2 ij = vec2(clamp(floor((p.x + 2.16)/SP + 0.5), 0.0, 12.0), clamp(floor((2.98 - p.z)/SP + 0.5), 0.0, 13.0));
  vec2 c = vec2(-2.16 + SP*ij.x, 2.98 - SP*ij.y);
  float dB = min(SP*0.5 - abs(p.x - c.x), SP*0.5 - abs(p.z - c.y));
  float d = stakeD(p, ij);
  float bd = max(dB, 0.0) + (SP*0.5 - SR);
  return bd < d ? vec2(bd, -1.0) : vec2(d, 52.0);
}
float beam(vec3 q, vec3 hs){ return sdRBox(q, hs, 0.02); }
vec2 platform(vec3 p){
  vec2 r = vec2(1e3, 0.0);
  if (platK.x < 0.0) return r;
  float bbx = sdBox(p - vec3(0.0, 1.8, 0.6), vec3(2.5, 1.7, 2.6)); if (bbx > 0.1) return vec2(bbx, -1.0);
  float j0 = floor((2.98 - p.z)/SP + 0.5);
  for (int o = -1; o <= 1; o++) {
    float j = clamp(j0 + float(o), 0.0, 13.0);
    float k = clamp((platK.x - (13.0 - j)*0.075)/0.3, -1.0, 1.0);
    if (k >= 0.0) {
      float dy = 2.6*(1.0 - k)*(1.0 - k);
      float d = beam(p - vec3(0.0, 0.35 + dy, 2.98 - SP*j), vec3(2.36, 0.08, 0.15));
      if (d < r.x) r = vec2(d, 53.0);
    }
    if (platK.z >= 0.0) {
      float k3 = clamp((platK.z - (13.0 - j)*0.07)/0.3, -1.0, 1.0);
      if (k3 >= 0.0) {
        float dy = 2.6*(1.0 - k3)*(1.0 - k3);
        float d = beam(p - vec3(0.0, 0.63 + dy, 2.98 - SP*j), vec3(2.42, 0.04, 0.172));
        if (d < r.x) r = vec2(d, 53.6);
      }
    }
  }
  if (platK.y >= 0.0) {
    float i0 = floor((p.x + 2.16)/SP + 0.5);
    for (int o = -1; o <= 1; o++) {
      float i = clamp(i0 + float(o), 0.0, 12.0);
      float k = clamp((platK.y - i*0.08)/0.3, -1.0, 1.0);
      if (k >= 0.0) {
        float dy = 2.6*(1.0 - k)*(1.0 - k);
        float d = beam(p - vec3(-2.16 + SP*i, 0.51 + dy, 0.64), vec3(0.16, 0.08, 2.47));
        if (d < r.x) r = vec2(d, 53.3);
      }
    }
  }
  return r;
}
// aberturas da fachada (u ao longo da parede, v = altura): porta e janelas em arco
float arch2(vec2 uv, vec2 c, float w, float h){
  float rr = w*0.5; vec2 q = uv - c;
  return min(sdBox2(q - vec2(0.0, (h - rr)*0.5), vec2(rr, (h - rr)*0.5)), length(q - vec2(0.0, h - rr)) - rr);
}
float openFront(vec2 uv){
  float d = arch2(uv, vec2(0.0, PT), 1.0, 1.85);
  vec2 a = vec2(abs(uv.x), uv.y);
  d = min(d, arch2(a, vec2(1.35, PT + 0.75), 0.62, 0.95));
  d = min(d, arch2(a, vec2(1.35, PT + 2.05), 0.62, 0.95));
  d = min(d, arch2(uv, vec2(0.0, PT + 2.05), 0.62, 0.95));
  return d;
}
float openSide(vec2 uv){
  vec2 a = vec2(abs(uv.x - 0.2), uv.y);
  float d = arch2(a, vec2(1.15, PT + 0.75), 0.6, 0.95);
  return min(d, arch2(a, vec2(1.15, PT + 2.05), 0.6, 0.95));
}
const vec3 HC = vec3(0.0, 0.0, 0.425); const vec2 HS = vec2(2.2, 2.425);
vec2 house(vec3 p){
  vec2 r = vec2(1e3, 0.0);
  float bb = sdBox(p - vec3(0.0, 3.6, 0.43), vec3(2.6, 3.2, 2.7));
  if (bb > 0.2) return vec2(bb, -1.0);
  if (wallK.x > 0.0) {
    float H = WH*wallK.x;
    vec2 xz = p.xz - HC.xz;
    float w2 = max(sdBox2(xz, HS), -sdBox2(xz, HS - 0.3));
    float w = max(w2, max(PT - p.y, p.y - (PT + H)));
    // aberturas
    w = max(w, -max(openFront(vec2(p.x, p.y)), abs(xz.y - HS.y + 0.15) - 0.25));
    w = max(w, -max(openFront(vec2(p.x, p.y)), abs(xz.y + HS.y - 0.15) - 0.25));
    w = max(w, -max(openSide(vec2(xz.y, p.y)), abs(abs(xz.x) - HS.x + 0.15) - 0.25));
    r = vec2(w, 60.0);
  }
  if (detK > 0.0) {
    float k = clamp(detK, 0.0, 1.0);
    // porta de madeira e vidros recuados
    float dr = sdBox(p - vec3(0.0, PT + 0.92, HS.y + HC.z - 0.2), vec3(0.5, 0.95, 0.04*k));
    dr = max(dr, openFront(vec2(p.x, p.y)) + 0.01);
    if (dr < r.x) r = vec2(dr, 64.0);
    float gl = max(sdBox2(p.xz - HC.xz, HS - 0.12), -sdBox2(p.xz - HC.xz, HS - 0.2));
    gl = max(gl, max(PT + 0.6 - p.y, p.y - (PT + WH)));
    gl = max(gl, min(openFront(vec2(p.x, p.y)) + 0.0, openSide(vec2(p.z - HC.z, p.y))));
    if (gl < r.x) r = vec2(gl, 65.0);
    // venezianas verdes abertas ao lado das janelas da frente
    vec3 sq = vec3(abs(abs(p.x) - 1.35) - 0.49, p.y, p.z - (HS.y + HC.z + 0.03));
    float sh = min(sdBox(sq - vec3(0.0, PT + 1.12, 0.0), vec3(0.17*k, 0.42, 0.025)), sdBox(sq - vec3(0.0, PT + 2.42, 0.0), vec3(0.17*k, 0.42, 0.025)));
    if (sh < r.x) r = vec2(sh, 63.0);
  }
  if (roofK > 0.0) {
    float dy = 5.0*(1.0 - clamp(roofK, 0.0, 1.0))*(1.0 - clamp(roofK, 0.0, 1.0));
    vec3 q = p - vec3(0.0, PT + WH + dy, 0.425);
    float rf = hipRoof(q, vec2(2.42, 2.54), 0.55, 0.12);
    if (rf < r.x) r = vec2(rf, 61.0);
    // cornija de pedra branca no alto da parede
    float co = max(max(sdBox2(p.xz - HC.xz, HS + 0.08), -sdBox2(p.xz - HC.xz, HS - 0.1)), abs(p.y - (PT + WH - 0.06 + dy)) - 0.08);
    if (co < r.x) r = vec2(co, 66.0);
  }
  if (detK > 0.0) {
    float k = clamp(detK, 0.0, 1.0);
    vec2 ch = chimney((p - vec3(1.35, PT + WH + 0.3, -1.05))/k, 1.6); ch.x *= k;
    if (ch.x < r.x) r = ch;
    // altana: terraço de madeira sobre o telhado
    vec3 a = p - vec3(-0.7, 0.0, 0.6);
    float deck = sdBox(a - vec3(0.0, 5.62, 0.0), vec3(0.95*k, 0.05, 0.95*k));
    vec3 ac = vec3(abs(a.x), a.y, abs(a.z));
    float posts = sdBox(ac - vec3(0.88*k, 5.1, 0.88*k), vec3(0.05, 0.75, 0.05));
    posts = min(posts, sdBox(ac - vec3(0.88*k, 5.9, 0.88*k), vec3(0.04, 0.32, 0.04)));
    float rail = min(sdBox(vec3(ac.x - 0.88*k, a.y - 6.2, a.z), vec3(0.03, 0.03, 0.9*k)), sdBox(vec3(a.x, a.y - 6.2, ac.z - 0.88*k), vec3(0.9*k, 0.03, 0.03)));
    float bal = max(sdBox(vec3(ac.x - 0.88*k, a.y - 5.9, a.z), vec3(0.02, 0.3, 0.9*k)), abs(fract(a.z*4.0) - 0.5)*0.25 - 0.03);
    bal = min(bal, max(sdBox(vec3(a.x, a.y - 5.9, ac.z - 0.88*k), vec3(0.9*k, 0.3, 0.02)), abs(fract(a.x*4.0) - 0.5)*0.25 - 0.03));
    float al = min(min(deck, posts), min(rail, bal));
    if (al < r.x) r = vec2(al, 64.0);
  }
  return r;
}
// pilha de tijolos e pedras ao lado da obra (o apresentador sobe nela quando a água sobe)
vec2 pile(vec3 p){
  if (pileK <= 0.0) return vec2(1e3, 0.0);
  vec3 q = p - vec3(3.35, GY, 1.7);
  float b = sdBox(q - vec3(0.0, 0.25, 0.0), vec3(0.5, 0.25, 0.5));
  if (b > 0.6) return vec2(b, -1.0);
  float d = sdRBox(q - vec3(0.0, 0.07, 0.0), vec3(0.5, 0.07, 0.5), 0.01);
  vec2 r = vec2(d, 64.0);
  float br = sdRBox(q - vec3(0.0, 0.32, 0.0), vec3(0.45, 0.18, 0.45), 0.015);
  if (br < r.x) r = vec2(br, 56.0);
  float st = sdRBox(q - vec3(-0.15, 0.58, 0.1), vec3(0.24, 0.08, 0.18), 0.02);
  if (st < r.x) r = vec2(st, 37.0);
  return r;
}
vec2 testBlock(vec3 p){
  vec2 r = vec2(1e3, 0.0);
  if (blk.w > 0.0) { float d = sdRBox(p - blk.xyz, vec3(0.5*blk.w), 0.05); r = vec2(d, 50.0); }
  if (bulge > 0.0) {
    vec3 q = p - vec3(blk.x, GY, blk.z);
    float t = sdTorus(vec3(q.x, q.y*2.2, q.z), vec2(0.78 + 0.1*bulge, 0.22*bulge))/2.2;
    if (t < r.x) r = vec2(t, 57.0);
  }
  return r;
}
vec2 flagM(vec3 p){
  if (flag.w <= 0.0) return vec2(1e3, 0.0);
  vec3 q = (p - flag.xyz)/flag.w;
  float b = length(q - vec3(0.25, 0.8, 0.0)) - 1.0;
  if (b > 0.3) return vec2(b*flag.w, -1.0);
  float pole = sdBox(q - vec3(0.0, 0.7, 0.0), vec3(0.035, 0.7, 0.035));
  vec2 r = vec2(pole, 54.0);
  float wv = 0.06*sin(q.x*6.0 - T*7.0)*q.x;
  float cl = sdBox(vec3(q.x - 0.28, q.y - 1.18, q.z - wv), vec3(0.28, 0.16 - 0.25*q.x*0.5, 0.012));
  if (cl < r.x) r = vec2(cl, 55.0);
  r.x *= flag.w;
  return r;
}
// árvores das ilhas (somem quando a cidade cobre o lugar)
const vec4 TREES[12] = vec4[12](vec4(-3.6, -4.6, 1.15, 0.0), vec4(3.9, -5.2, 1.0, 1.0), vec4(-1.2, -6.0, 1.2, 0.0),
  vec4(-5.4, -10.6, 1.25, 0.0), vec4(-6.2, -11.8, 1.0, 1.0), vec4(4.2, -15.5, 1.3, 0.0), vec4(5.4, -16.8, 1.0, 1.0),
  vec4(-2.6, -24.6, 1.3, 0.0), vec4(-0.9, -25.6, 1.1, 1.0), vec4(6.4, -32.6, 1.2, 0.0), vec4(-6.4, -39.6, 1.3, 0.0), vec4(2.4, -48.6, 1.3, 1.0));
vec2 trees(vec3 p){
  vec2 r = vec2(1e3, 0.0); float rb2 = 1e3;
  if (p.y > 4.5) return vec2(p.y - 4.0, -1.0);
  for (int i = 0; i < 12; i++) {
    vec4 t = TREES[i]; float k = treeK[i];
    if (k <= 0.01) continue;
    vec2 d2 = p.xz - t.xy; if (dot(d2, d2) > 4.0*t.z*t.z) { rb2 = min(rb2, length(d2) - 1.3*t.z); continue; }
    vec3 q = p - vec3(t.x, i < 3 ? GY - 0.03 : 0.2, t.y);
    vec2 s = t.w < 0.5 ? sdTree(q, t.z*k, float(i)) : sdPine(q, t.z*1.1*k, float(i));
    if (s.x < r.x) r = s;
  }
  if (rb2 < r.x) r = vec2(rb2, -1.0);
  return r;
}
// estacas no corte da frente sob as casas da cidade (só a fileira cortada)
vec2 cutStakes(vec3 p){
  if (slab.w - p.z > 0.3 || p.y > CY || p.y < SB - 0.1 || abs(p.x) < 2.4 || cityG <= 0.0) return vec2(1e3, 0.0);
  float i = floor(p.x/SP + 0.5); float cx = i*SP;
  vec2 ij = vec2(floor(cx/CS + 0.5), 0.0);
  float g = cellGrow(ij);
  vec2 l = vec2(cx - ij.x*CS, 0.0);
  bool lane = (laneX(ij.x) && l.x > CS*0.5 - 1.0) || (laneX(ij.x - 1.0) && l.x < -CS*0.5 + 1.0);
  float bdx = SP*0.5 - abs(p.x - cx) + (SP*0.5 - SR);
  if (g < 0.6 || lane || gcD(vec2(cx, slab.w)) < 0.4) return vec2(bdx, -1.0);
  vec3 q = vec3(p.x - cx, p.y, p.z - (slab.w - 0.02));
  float yt = CY - 0.02, yb = SB;
  float r = SR*clamp((q.y - yb)/0.35, 0.0, 1.0);
  float d = max(hex2(q.xz) - r, max(q.y - yt, yb - q.y))*0.85;
  return bdx < d ? vec2(bdx, -1.0) : vec2(d, 52.0);
}

vec2 map(vec3 p){
  // chão + água (bloco do diorama)
  float sb = slabBox(p);
  float sI = islandS(p.xz);
  float gd;
  if (sI > 1.12) gd = min(p.y - wLvl, max((sI - 1.06)*2.5, p.y - 0.5));
  else gd = (p.y - max(terrH(p.xz), wLvl))*0.55;
  vec2 r = vec2(max(gd, sb), 1.0);
  // obra e apresentador: tudo dentro de uma caixa em volta da ilha da frente
  float site = sdBox(p - vec3(0.0, 0.75, -0.6), vec3(5.0, 6.8, 3.9));
  if (site > 0.3) { if (site < r.x) r = vec2(site, -1.0); }
  else {
  if (p.y < 10.0 && sb < 0.5) {
    vec2 s = stakes(p); s.x = max(s.x, p.z - slab.w - 0.004); if (s.x < r.x) r = s;
    vec2 cs = cutStakes(p); cs.x = max(cs.x, p.z - slab.w - 0.004); if (cs.x < r.x) r = cs;
    vec2 pl = platform(p); pl.x = max(pl.x, p.z - slab.w - 0.004); if (pl.x < r.x) r = pl;
    vec2 tb = testBlock(p); tb.x = max(tb.x, p.z - slab.w - 0.002); if (tb.x < r.x) r = tb;
  } else { float bd = max(sb - 0.3, p.y - 8.0); if (bd < r.x) r = vec2(bd, -1.0); }
  if (sb < 0.5) {
    vec2 hs = house(p); if (hs.x < r.x) r = hs;
    vec2 pi = pile(p); if (pi.x < r.x) r = pi;
    vec2 fl = flagM(p); if (fl.x < r.x) r = fl;
  } else if (sb - 0.3 < r.x) r = vec2(sb - 0.3, -1.0);
  vec2 hm = homem(p); if (hm.x < r.x) r = hm;
  }
  if (sb < 0.5) {
    vec2 tr = trees(p); if (tr.x < r.x) r = tr;
    if (cityG > 0.0) {
      vec2 cc = cityCell(p); cc.x = max(cc.x, sb); if (cc.x < r.x) r = cc;
      vec2 lm = landmarks(p); if (lm.x < r.x) r = lm;
    }
    vec2 bt = boats(p); bt.x = max(bt.x, sb); if (bt.x < r.x) r = bt;
  } else if (sb - 0.3 < r.x) r = vec2(sb - 0.3, -1.0);
  return r;
}

#include "light"
#include "lplight"

// ---------------------------------------------------------------- marcha, normal, sombra e oclusão próprias
vec3 skyV(vec3 rd){
  float y = clamp(rd.y, -0.2, 1.0);
  vec3 c = mix(vec3(0.36, 0.62, 0.95), vec3(0.06, 0.30, 0.85), pow(max(y, 0.0), 0.55));
  c = mix(c, vec3(0.30, 0.52, 0.85), smoothstep(0.0, -0.2, y));
  c += vec3(1.0, 0.95, 0.8)*pow(max(dot(rd, sunDir), 0.0), 60.0)*0.5;
  return c;
}
vec2 march2(vec3 ro, vec3 rd){
  gRd = rd;
  float t = 0.0;
  // começa no topo do volume útil
  if (ro.y > 26.0 && rd.y < 0.0) t = (ro.y - 26.0)/(-rd.y);
  for (int i = 0; i < STEPS; i++) {
    vec2 h = map(ro + rd*t);
    if (h.y >= 0.0 && h.x < EPS*t + 0.0002) return vec2(t, h.y);
    t += h.y < 0.0 ? h.x : h.x*0.85;
    if (t > TMAX) break;
  }
  return vec2(-1.0, 0.0);
}
float mapN(vec3 p){ return map(p).x; }
vec3 normal2(vec3 p, float t){
  vec2 k = vec2(1., -1.); float h = 0.0006 + 0.0003*t;
  return normalize(k.xyy*mapN(p + k.xyy*h) + k.yyx*mapN(p + k.yyx*h) + k.yxy*mapN(p + k.yxy*h) + k.xxx*mapN(p + k.xxx*h));
}
float ao2(vec3 p, vec3 n, float sc){
  float o = 0., s = 1.;
  for (int i = 0; i < 4; i++) { float h = sc*(0.03 + 0.15*float(i)); float d = mapN(p + n*h); o += (h - d)*s; s *= 0.7; }
  return clamp(1. - 1.15*o/sc, 0., 1.);
}
float shadow2(vec3 ro, vec3 rd, float tmax, float k){
  gRd = rd;
  float res = 1.0, t = 0.04 + 0.02*gJit, ph = 1e10;
  for (int i = 0; i < 40; i++) {
    vec2 hh = map(ro + rd*t); float h = hh.x;
    if (hh.y < 0.0) { t += h; ph = 1e10; if (t > tmax) break; continue; }
    if (h < 0.0006) return 0.0;
    float y = min(h*h/(2.0*ph), 0.6*h); float dd = sqrt(max(h*h - y*y, 0.0));
    res = min(res, k*dd/max(0.001, t - y));
    ph = h; t += clamp(h, 0.015, 1.2);
    if (res < 0.004 || t > tmax) break;
  }
  res = clamp(res, 0., 1.);
  return res*res*(3.0 - 2.0*res);
}
vec3 light2(vec3 p, vec3 n, vec3 alb, float aoK){
  gCell = true; float sh = shadow2(p + n*0.03, sunDir, 60.0, 14.0);
  gCell = false; float ao = ao2(p, n, aoK);
  float dif = max(dot(n, sunDir), 0.0);
  return alb*(vec3(1.0, 0.95, 0.86)*1.6*dif*sh + vec3(0.50, 0.64, 0.92)*0.78*(0.6 + 0.4*n.y)*ao
            + vec3(0.55, 0.62, 0.45)*0.16*max(-n.y, 0.0)*ao);
}

// ---------------------------------------------------------------- cores
vec3 soil(vec3 p){
  // camadas do corte: lama (com veios úmidos), sedimentos em faixas e a camada firme com pedras
  float x = p.x + p.z;
  float b1 = -2.5 + 0.22*sin(x*0.8) + 0.12*sin(x*2.1 + 1.0);
  float b2 = -3.7 + 0.18*sin(x*0.6 + 2.0) + 0.08*sin(x*1.7);
  vec3 c;
  if (p.y > b1) {
    c = mix(vec3(0.24, 0.155, 0.085), vec3(0.19, 0.12, 0.065), smoothstep(0.0, -2.0, p.y));
    float vein = abs(fract(p.y*1.6 + 0.35*sin(x*0.9) + 0.15*sin(x*2.7)) - 0.5);
    c = mix(c*0.72, c, smoothstep(0.02, 0.06, vein));
  } else if (p.y > b2) {
    float bd = fract(p.y*2.2 + 0.25*sin(x*1.1));
    c = mix(vec3(0.50, 0.36, 0.19), vec3(0.62, 0.47, 0.26), smoothstep(0.45, 0.55, bd));
  } else {
    c = vec3(0.30, 0.25, 0.22);
    vec2 g = vec2(x*1.4, p.y*2.2); vec2 id = floor(g); vec2 f = fract(g) - 0.5 + 0.25*(hash22(id) - 0.5);
    if (hash12(id) > 0.6 && max(abs(f.x) + 0.4*abs(f.y), abs(f.y)*1.3) < 0.24) c = vec3(0.50, 0.48, 0.46);
  }
  if (p.y < -6.0) c *= 0.75;
  return c;
}
vec3 bricks(vec2 uv, float seed){
  float row = floor(uv.y/0.13); float u = uv.x/0.3 + 0.5*mod(row, 2.0);
  vec2 f = vec2(fract(u), fract(uv.y/0.13));
  float m = step(0.06, f.x)*step(0.1, f.y);
  vec3 c = mix(vec3(0.62, 0.20, 0.09), vec3(0.75, 0.30, 0.13), hash12(vec2(floor(u), row) + seed));
  return mix(vec3(0.72, 0.68, 0.60), c, m);
}
vec3 stoneW(vec2 uv){
  float row = floor(uv.y/0.34); float u = uv.x/0.75 + 0.37*mod(row, 3.0);
  vec2 f = vec2(fract(u), fract(uv.y/0.34));
  float m = step(0.025, f.x)*step(0.05, f.y);
  vec3 c = vec3(0.90, 0.88, 0.83)*(0.94 + 0.08*hash12(vec2(floor(u), row)));
  return mix(vec3(0.62, 0.60, 0.56), c, m);
}
vec3 facadeCol(float h){
  vec3 P[6] = vec3[6](vec3(0.88, 0.56, 0.26), vec3(0.74, 0.27, 0.15), vec3(0.92, 0.60, 0.52), vec3(0.93, 0.84, 0.64), vec3(0.90, 0.46, 0.30), vec3(0.80, 0.70, 0.48));
  return P[int(floor(h*5.999))];
}
bool onCut(vec3 p, vec3 n, float t){
  float e = 0.012 + 1.5*EPS*t;   // a marcha para até EPS*t antes da superfície: de longe a tolerância cresce
  return (abs(p.z - slab.w) < e && n.z > 0.6) || (abs(p.x - slab.x) < e && n.x < -0.6) ||
         (abs(p.x - slab.y) < e && n.x > 0.6) || (abs(p.z - slab.z) < e && n.z < -0.6) || (p.y < -6.5 + e);
}

void main(){
  vec2 fc = gl_FragCoord.xy; gJit = hash12(fc + fract(T*3.7)*91.0);
  homemSetup();
  vec3 rd = camRay(fc); vec3 ro = gRo;
  gCell = true;
  vec2 hit = march2(ro, rd);
  gCell = false;
  vec3 sky = skyV(rd);
  vec3 col = sky;
  if (hit.x > 0.) {
    vec3 p = ro + rd*hit.x; vec3 n = normal2(p, hit.x); float m = hit.y;
    vec3 alb = vec3(0.7); vec3 emi = vec3(0.0); float aoK = 0.4; bool water = false;
    bool cut = onCut(p, n, hit.x);
    if (m == 1.0) {
      float h = terrH(p.xz);
      if (cut) {
        if (p.y > h + 0.003 && wLvl > h) {   // água no corte
          float k = clamp((wLvl - p.y)/1.2, 0.0, 1.0);
          alb = mix(vec3(0.16, 0.62, 0.78), vec3(0.04, 0.26, 0.55), k);
          emi = alb*0.25;
        } else alb = soil(p);
      } else if (wLvl > h + 0.002 && n.y > 0.5) {
        water = true;
      } else {
        float s0 = length((p.xz - ISL[0].xy)/ISL[0].zw);
        vec2 fi = floor(p.xz); float tri = (p.x - fi.x) > (p.z - fi.y) ? 0.0 : 1.0;
        float hf = hash12(fi*1.31 + tri*7.7);
        vec3 grass = mix(vec3(0.33, 0.62, 0.13), vec3(0.40, 0.68, 0.16), hf);
        vec3 mud = mix(vec3(0.36, 0.25, 0.13), vec3(0.42, 0.30, 0.16), hf);
        float mudK = s0 < 1.0 ? (1.0 - smoothstep(0.25, 0.75, s0))*step(0.35, hash12(fi*0.7 + tri*3.1)) : 0.0;
        alb = mix(grass, mud, mudK);
        alb = mix(alb, vec3(0.78, 0.68, 0.45), smoothstep(0.12, 0.0, h - wLvl));   // areia na beira
        if (n.y < 0.6) alb = mix(alb, mud, 0.5);
        // contorno da casa planejada (modo construção)
        if (outK > 0.0) {
          vec2 q = p.xz - vec2(0.0, 0.55); float e = abs(sdBox2(q, vec2(2.32, 2.42)));
          float dash = step(0.45, fract((q.x + q.y)*1.6 - T*1.5));
          float band = (1.0 - smoothstep(0.035, 0.06, e))*mix(1.0, dash, 0.6);
          emi += vec3(1.0, 0.92, 0.35)*band*outK*1.6;
          alb = mix(alb, vec3(1.0, 0.95, 0.6), band*outK);
          float fill = step(sdBox2(q, vec2(2.32, 2.42)), 0.0)*outK*0.18;
          alb = mix(alb, vec3(1.0, 0.95, 0.6), fill);
        }
      }
    }
    else if (m == 52.0) alb = cut ? vec3(0.47, 0.29, 0.13) : vec3(0.36, 0.21, 0.09);
    else if (m == 57.0) alb = vec3(0.30, 0.20, 0.11);
    else if (m >= 53.0 && m < 54.0) {
      float v = m == 53.0 ? 0.0 : (m < 53.5 ? 1.0 : 2.0);
      alb = mix(vec3(0.44, 0.26, 0.11), vec3(0.55, 0.34, 0.15), v*0.5) * (0.88 + 0.16*hash12(floor(p.xz*2.8)));
      // veios e emendas das tábuas
      float along = v == 1.0 ? p.z : p.x; float acr = v == 1.0 ? p.x : p.z;
      alb *= 0.92 + 0.08*sin(along*9.0 + 3.0*sin(acr*23.0));
      float row = floor((acr + 0.18)/SP);
      if (fract((along + 0.6*mod(row, 2.0))/1.2) < 0.012 && abs(n.y) > 0.5) alb *= 0.45;
      if (cut) alb *= 1.06;
    }
    else if (m == 50.0) alb = vec3(0.45, 0.45, 0.47)*(0.9 + 0.1*hash13(floor(p*4.0)));
    else if (m == 54.0) alb = vec3(0.62, 0.42, 0.22);
    else if (m == 55.0) { alb = vec3(0.92, 0.10, 0.08); emi = alb*0.15; }
    else if (m == 56.0) alb = bricks(vec2(p.x + p.z, p.y), 3.0);
    else if (m == 60.0) {
      // parede: pedra branca na base, tijolo acima; manchas de umidade e sal quando a água ameaça
      bool fx = abs(n.x) > abs(n.z);
      vec2 uv = vec2(fx ? p.z : p.x, p.y - PT);
      if (abs(n.y) > 0.7) uv = vec2(p.x, p.z);
      float sH = wallK.y;
      if (uv.y < sH || abs(n.y) > 0.7 && p.y < PT + sH + 0.01) alb = stoneW(uv);
      else {
        alb = bricks(uv, 0.0);
        float vy = p.y - PT; float ux = fx ? p.z : p.x;
        float wt = wetK - PT + 0.12*sin(ux*5.0) + 0.06*sin(ux*13.0);
        float wet = 1.0 - smoothstep(wt - 0.05, wt, vy);
        alb = mix(alb, alb*vec3(0.42, 0.40, 0.42), wet*0.85);
        float salt = step(0.86, hash12(floor(uv*24.0)))*smoothstep(0.25, 0.0, abs(vy - wt + 0.1))*step(abs(n.y), 0.7)*step(0.01, wetK - PT);
        alb = mix(alb, vec3(0.95), salt*0.8);
      }
      // molduras de pedra branca nas janelas e porta, faixa entre os andares
      float op = fx ? openSide(vec2(p.z - HC.z, p.y)) : openFront(vec2(p.x, p.y));
      if (op < 0.06 && op > -0.02 && abs(n.y) < 0.7) alb = vec3(0.92, 0.90, 0.85);
      if (abs(p.y - (PT + 1.68)) < 0.06 && wallK.y > 0.5 && abs(n.y) < 0.7) alb = vec3(0.92, 0.90, 0.85);
      aoK = 0.5;
    }
    else if (m == 61.0 || m == 72.0) {
      vec2 g = vec2(p.x*3.4 + p.z*0.0, p.y*7.0);
      float side = abs(n.x) > abs(n.z) ? p.z : p.x;
      vec2 tq = vec2(side*3.6, p.y*7.5);
      vec2 tf = fract(tq); vec2 ti = floor(tq);
      alb = mix(vec3(0.72, 0.24, 0.09), vec3(0.82, 0.33, 0.13), hash12(ti + (m == 72.0 ? floor(p.xz/CS)*7.0 : vec2(0.0))));
      alb *= 0.82 + 0.18*smoothstep(0.0, 0.25, tf.y)*(0.8 + 0.2*sin(tf.x*6.283));
      if (n.y < 0.3) alb = vec3(0.70, 0.66, 0.58);
    }
    else if (m == 62.0) alb = vec3(0.86, 0.80, 0.70);
    else if (m == 63.0) alb = vec3(0.12, 0.42, 0.24);
    else if (m == 64.0) alb = vec3(0.50, 0.30, 0.14)*(0.85 + 0.2*hash12(floor(p.xz*6.0 + p.y*3.0)));
    else if (m == 65.0) { alb = vec3(0.10, 0.16, 0.22); aoK = 0.2; }
    else if (m == 66.0) alb = vec3(0.90, 0.88, 0.84);
    else if (m == 37.0) alb = vec3(0.90, 0.88, 0.82);
    else if (m == 70.0) {
      if (cut) alb = soil(p);
      else if (n.y > 0.6) {
        vec2 g = fract(p.xz*1.25); float l = step(0.05, g.x)*step(0.05, g.y);
        alb = mix(vec3(0.55, 0.52, 0.48), vec3(0.74, 0.70, 0.63)*(0.92 + 0.1*hash12(floor(p.xz*1.25))), l);
      } else {
        vec2 uv = vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y);
        alb = p.y > CY - 0.16 ? vec3(0.90, 0.88, 0.83) : bricks(uv, 7.0);
        if (p.y < wLvl + 0.25) alb *= vec3(0.55, 0.62, 0.55);
      }
    }
    else if (m == 71.0) {
      vec2 ij = vec2(floor(p.x/CS + 0.5), floor((0.4 - p.z)/CS + 0.5));
      vec2 l = p.xz - cellC(ij);
      float xm = mix(-CS*0.5, CS*0.5, 0.45 + 0.12*hash12(ij*3.1));
      float s = l.x < xm ? 0.0 : 1.0;
      alb = facadeCol(hash12(ij*7.7 + s*3.3));
      if (abs(n.y) < 0.5) {
        vec2 uv = vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y - CY);
        float fl = floor(uv.y/1.25); vec2 f = vec2(fract(uv.x/0.8), fract(uv.y/1.25));
        float win = arch2(vec2((f.x - 0.5)*0.8, f.y*1.25), vec2(0.0, 0.42), 0.32, 0.62);
        if (fl >= 0.0 && uv.y > 0.3) {
          if (win < 0.0) alb = fl < 0.5 && hash12(floor(vec2(uv.x/0.8, fl)) + ij) > 0.6 ? vec3(0.30, 0.18, 0.08) : vec3(0.08, 0.10, 0.13);
          else if (win < 0.05) alb = vec3(0.93, 0.91, 0.86);
        }
        if (abs(fract(uv.y/1.25) - 0.02) < 0.025) alb *= 0.9;
      } else alb *= 0.9;
    }
    else if (m == 73.0) alb = vec3(0.50, 0.60, 0.58);
    else if (m == 74.0) {
      vec2 uv = vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y);
      alb = vec3(0.66, 0.26, 0.13);
      if (abs(fract(uv.x*1.6) - 0.5) < 0.08) alb *= 0.82;
    }
    else if (m == 75.0) alb = vec3(0.30, 0.55, 0.45);
    else if (m == 76.0) { alb = vec3(0.92, 0.86, 0.74); vec2 uv = vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y - CY);
      float a = arch2(vec2((fract(uv.x/1.1) - 0.5)*1.1, mod(uv.y, 2.0)), vec2(0.0, 0.2), 0.6, 1.3); if (a < 0.0 && abs(n.y) < 0.5) alb = vec3(0.35, 0.28, 0.22); }
    else if (m == 80.0) alb = vec3(0.04, 0.04, 0.05);
    else if (m == 81.0) alb = vec3(0.55, 0.33, 0.16);
    else if (m == 82.0) alb = vec3(0.92, 0.92, 0.90);
    else if (m == 83.0) alb = vec3(0.20, 0.45, 0.35);
    else if (m == 84.0) alb = vec3(0.85, 0.10, 0.10);
    else if (m >= 40.0 && m < 44.0) {
      alb = m == 40.0 ? vec3(0.45, 0.28, 0.14) : (m == 41.0 ? vec3(0.30, 0.68, 0.18) : (m == 42.0 ? vec3(0.42, 0.78, 0.20) : vec3(0.18, 0.52, 0.22)));
    }
    else if (m >= 20.0) alb = homemAlb(m, p, n);

    if (water) {
      float h = terrH(p.xz);
      float dep = wLvl - h;
      vec3 wn = waterN(p.xz, 1.1);
      wn = normalize(mix(vec3(0.0, 1.0, 0.0), wn, wavA));
      vec3 deep = mix(vec3(0.10, 0.64, 0.80), vec3(0.02, 0.26, 0.68), smoothstep(0.0, 0.9, dep));
      gCell = true; float sh = shadow2(p + vec3(0.0, 0.02, 0.0), sunDir, 60.0, 14.0); gCell = false;
      float dif = max(dot(wn, sunDir), 0.0);
      col = deep*(0.45 + 0.9*dif*mix(0.45, 1.0, sh));
      float fr = fres(wn, -rd, 0.04);
      col = mix(col, skyCol(reflect(rd, wn)), fr*0.6);
      col += vec3(1.0, 0.95, 0.8)*pow(max(dot(reflect(rd, wn), sunDir), 0.0), 90.0)*1.6*sh;
      // espuma na beira
      col = mix(col, vec3(0.95), smoothstep(0.08, 0.0, dep)*0.6);
    } else {
      col = light2(p, n, alb, aoK) + emi;
    }
    col = mix(col, sky, 1.0 - exp(-hit.x*0.0022));
  } else {
    // nuvens facetadas (esferas com normal quantizada) — só no céu
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      vec3 c0 = vec3(-60.0 + fi*28.0 + 6.0*sin(fi*3.1), 38.0 + 6.0*hash11(fi), -90.0 - 25.0*hash11(fi*7.3));
      for (int j = 0; j < 3; j++) {
        vec3 c = c0 + vec3(float(j)*5.5 - 5.5, (j == 1 ? 2.0 : 0.0), 0.0); float rr = j == 1 ? 6.0 : 4.5;
        vec3 oc = ro - c; float b = dot(oc, rd); float cc = dot(oc, oc) - rr*rr; float hh = b*b - cc;
        if (hh > 0.0) {
          vec3 q = ro + rd*(-b - sqrt(hh)) - c;
          vec3 nn = normalize(q); vec3 ax = abs(nn);
          nn = normalize(sign(nn)*floor(ax*2.2 + 0.5));
          float dif = max(dot(nn, sunDir), 0.0);
          col = mix(col, vec3(0.93, 0.95, 1.0)*(0.75 + 0.35*dif), 0.95);
        }
      }
    }
  }
  O = lpFinish(col, fc);
}

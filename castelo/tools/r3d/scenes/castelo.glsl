#include "common"
// CASTELO MEDIEVAL — um só mundo low-poly de jogo de construção, com a planta fixa de castelo/planta_castelo.png.
// Eixos: x = leste, z = sul (z = -y da planta), y = altura, em metros; o centro do castelo é a origem.
// O castelo é erguido peça por peça por uniformes (scenes/estado.cjs): muralha externa em onda de fiadas, torres de
// canto, fosso cavado e inundado pelo rio, ponte de tábuas trocada pela ponte levadiça, portão reforçado com rastrilho,
// portaria, muralha interna com torres, torres intermediárias e a fortaleza central. Figurantes (trabalhadores, guardas,
// moradores e invasores) e adereços (escadas, escudos, balsa, tábuas, aríete, carroça) vêm de listas de uniformes.
#include "lowpoly"
#include "soldado"
#define TMAX 760.0
#define STEPS 300
#define EPS 0.0006

uniform sampler2D TER;
uniform vec3 sunCol, skyTop, skyHor, ambCol;
uniform float nightK;      // 0 dia, 1 anoitecer (tochas e janelas acesas)
uniform float wallW;       // muralha externa: frente da onda de fiadas (0..1,16 = anel fechado)
uniform vec4 towK;         // torres de canto SO, SE, NE, NO (0..1 sobem, 1..1,12 telhado)
uniform float towBan;      // estandartes das torres (0..1 abrem)
uniform float moatDig;     // fosso cavado (0..1 em volta, a partir do leste)
uniform float moatFill;    // frente da água (-0,1..0 canal; 0..1 fosso no sentido horário a partir da comporta)
uniform float sluiceK;     // comporta aberta (0..1)
uniform vec4 plankK;       // x: ponte de tábuas (1 inteira; diminui tirando tábuas)
uniform vec4 dbK;          // x: ponte levadiça e encontros (0..1), y: erguida (0..1), z: correntes, w: sarilho
uniform float crankA;      // giro da roda do sarilho
uniform vec4 gateK;        // x: porta simples envergada, y: portão reforçado e rastrilho, z: rastrilho erguido, w: portaria
uniform vec4 innK;         // x: muralha interna, y: torres internas, z: torres intermediárias da externa
uniform vec4 keepK;        // x: fortaleza, y: telhados dos torreões, z: estandarte, w: escada externa
uniform vec4 craneK;       // x: guindaste de roda, y: giro da roda, z: altura da carga
uniform vec4 errK;         // x: pulso vermelho no muro leste cego, y: na ponte de tábuas
uniform vec4 layK;         // luz dourada: fosso, muralha externa, muralha interna, fortaleza
uniform float flare, dustK, fogK;
uniform float pileK;       // pilhas de material e andaimes do núcleo antigo

#define ZI int(min(T, 0.0))   // zero que o compilador não conhece: impede desenrolar laços com map()/fig() dentro
#define NW 16
#define NV 24
uniform vec4 wP[NW]; uniform vec4 wA[NW]; uniform float wN; uniform vec4 wB;   // trabalhadores, guardas, moradores
uniform vec4 vP[NV]; uniform vec4 vA[NV]; uniform float vN; uniform vec4 vB;   // invasores
uniform vec4 ldP[3]; uniform vec4 ldR[3];   // escadas: base xyz + comprimento; giro, inclinação, -, visível
uniform vec4 rftP; uniform vec4 rftR;       // balsa: xyz giro; rolagem, arfagem, -, visível
uniform vec4 ramP; uniform vec4 ramK;       // aríete: xyz giro; visível, recuo do tronco
uniform vec4 cartP; uniform vec4 cartK;     // carroça e cavalo: xyz giro; visível, fase do passo
uniform vec4 pkP[2]; uniform vec4 pkR[2];   // tábuas soltas: xyz giro; arfagem, rolagem, comprimento, visível
uniform vec4 penP;                          // estandarte roxo fincado: xyz, visível
uniform float birdT;                        // tempo desde a revoada (<0 nenhuma)

const float G0 = 1.0;     // chão do pátio
const float WL = -1.0;    // nível da água do rio e do fosso
const float OW = 32.0;    // eixo da muralha externa
const float IW = 18.0;    // eixo da muralha interna
const float WS0 = 0.23;   // início da onda de pedras (fração do perímetro, ângulo a partir do leste)
const vec3 KN = vec3(-55.0, 0.0, 79.0);   // mirante do apresentador
const float KY = 4.4;                     // topo do mirante
const vec3 WIND = vec3(0.94, 0.0, -0.34);

bool gCell;
bool gShadow = false;   // raio de sombra: sem chão nem montanhas (evita auto-sombra do terreno e passos minúsculos)
vec3 gRd = vec3(0.0, -1.0, 0.0);
vec3 gUV;                  // coordenadas do pano (estandartes) no último map()
float gFlagK;              // tipo de pano: 0 carmim (flor-de-lis), 1 roxo

// ---------------------------------------------------------------- terreno facetado, fosso, canais e água
float hv(ivec2 q){ q = clamp(q, ivec2(0), ivec2(207)); vec4 c = texelFetch(TER, q, 0); return (c.r*65280.0 + c.g*255.0)/65535.0*32.0 - 8.0; }
float terrBase(vec2 xz){
  if (max(abs(xz.x), abs(xz.y)) < 46.5) return G0;
  vec2 g = (xz - vec2(-312.0, -330.0))/3.0;
  vec2 i = floor(g); vec2 f = g - i; ivec2 qi = ivec2(i);
  float a = hv(qi), c = hv(qi + ivec2(1));
  if (f.x > f.y) { float b = hv(qi + ivec2(1, 0)); return a + (b - a)*f.x + (c - b)*f.y; }
  float b = hv(qi + ivec2(0, 1)); return a + (c - b)*f.x + (b - a)*f.y;
}
float moatD(vec2 xz){ return abs(sdBox2(xz, vec2(37.0)) - 7.0) - 4.0; }      // <0 dentro do fosso (anel de 40 a 48 m)
float chanD(vec2 xz){ return max(abs(abs(xz.y) - 40.0) - 2.2, max(xz.x + 46.0, -86.0 - xz.x)); }   // canais oeste
float carve(float h, float d, float k){ return mix(h, min(h, -2.6), smoothstep(0.5, -1.3, d)*k); }
float chanK(){ return clamp((moatDig - 0.9)*10.0, 0.0, 1.0); }
float terrH(vec2 xz){
  float h = terrBase(xz);
  if (moatDig > 0.0) {
    float md = moatD(xz);
    if (md < 0.6) { float s = fract(atan(xz.y, xz.x)/TAU); h = carve(h, md, clamp((moatDig - s)*12.0, 0.0, 1.0)); }
    if (xz.x < -44.0) { float cd = chanD(xz); if (cd < 0.6) h = carve(h, cd, chanK()); }
  }
  return h;
}
float waterH(vec2 xz){
  float md = moatD(xz);
  bool ch = xz.x < -44.0 && xz.x > -88.0 && abs(abs(xz.y) - 40.0) < 3.0;
  if (md > 0.7 && !ch) return WL;                     // rio (o resto do chão fica acima da água)
  if (ch && md > 0.0) {
    if (xz.y < 0.0) {                                 // canal de entrada: cheio até a comporta, depois segue a frente
      if (xz.x < -61.0) return chanK() > 0.5 ? WL : -9.0;
      float xf = -61.0 + clamp((moatFill + 0.1)/0.1, 0.0, 1.0)*16.0;
      return mix(-2.7, WL, clamp((xf - xz.x)*0.5, 0.0, 1.0));
    }
    float xf = -47.0 - clamp((moatFill - 0.78)/0.17, 0.0, 1.0)*40.0;   // canal de saída para o rio
    return mix(-2.7, WL, clamp((xz.x - xf)*0.5, 0.0, 1.0));
  }
  float sf = fract(atan(xz.y, xz.x)/TAU + 0.389);
  return mix(-2.7, WL, clamp((moatFill - sf)*28.0, 0.0, 1.0));
}
float gGH;
vec2 ground(vec3 p){
  float h = terrH(p.xz), w = waterH(p.xz); gGH = max(h, w);
  float k = (moatDig > 0.0 && (moatD(p.xz) < 2.0 || (p.x < -44.0 && chanD(p.xz) < 2.0))) ? 0.42 : 0.7;
  return vec2((p.y - max(h, w))*k, 1.0);
}

// ---------------------------------------------------------------- utilitários
float arch2(vec2 q, float hw, float hs){   // abertura em arco: <0 dentro (desce abaixo do piso)
  return min(sdBox2(q - vec2(0.0, hs*0.5 - 1.5), vec2(hw, hs*0.5 + 1.5)), length(q - vec2(0.0, hs)) - hw);
}
float gable(vec3 q, float hx, float hz, float rh){   // telhado de duas águas: cumeeira ao longo de x, base em y = 0
  float sl = rh/hz;
  return max(max((q.y - (rh - abs(q.z)*sl))/sqrt(1.0 + sl*sl), -q.y), abs(q.x) - hx);
}
float scaf(vec2 c, float y, float top, float y0){    // andaime: c.x para fora da parede, c.y ao longo
  float u = mod(c.y + 1.2, 2.4) - 1.2;
  float pole = max(length(vec2(c.x, u)) - 0.075, max(y - top, y0 - y));
  float lv = mod(y - y0 + 0.9, 1.8) - 0.9;
  float led = max(max(abs(c.x) - 0.055, abs(lv) - 0.055), y - top + 0.25);
  float deck = max(max(abs(c.x + 0.62) - 0.62, abs(lv - 0.1) - 0.035), y - top + 0.25);
  return min(pole, min(led, deck));
}
float scafRing(vec2 q, float y, float R, float top, float y0, float n){   // andaime circular em volta de uma torre
  float rr = length(q); float sec = TAU/n; float a = mod(atan(q.y, q.x) + sec*0.5, sec) - sec*0.5;
  float pole = max(length(vec2(rr*cos(a) - R, rr*sin(a))) - 0.075, max(y - top, y0 - y));
  float lv = mod(y - y0 + 0.9, 1.8) - 0.9;
  float led = max(max(abs(rr - R) - 0.055, abs(lv) - 0.055), y - top + 0.25);
  float deck = max(max(abs(rr - R + 0.62) - 0.62, abs(lv - 0.1) - 0.035), y - top + 0.25);
  return min(pole, min(led, deck));
}
// pano ao vento preso a um mastro: q na ponta superior do mastro (espaço do mundo), largura w, altura h, aberto k
float cloth(vec3 q, float w, float h, float k, float ph){
  vec3 dir = WIND; vec3 sd = vec3(-dir.z, 0.0, dir.x);
  float x = dot(q.xz, dir.xz), z = dot(q.xz, sd.xz);
  float L = max(w*k, 0.02);
  float xc = clamp(x, 0.0, L);
  float wv = (sin(xc*2.1 - T*6.5 + ph)*0.22 + sin(xc*4.3 - T*10.0 + ph)*0.06)*(xc/max(w, 0.1));
  vec3 r = vec3(x - L*0.5, q.y + h*0.5 + 0.12*(xc/max(w, 0.1))*(1.0 - k), z - wv);
  gUV = vec3(x/max(L, 0.01), -q.y/h, 0.0);
  return sdBox(r, vec3(L*0.5, h*0.5, 0.025))*0.7;
}

// ---------------------------------------------------------------- muralha externa (onda de fiadas)
float wallTopOuter(vec2 xz){
  if (wallW >= 1.16) return 7.1;
  float s = fract(atan(xz.y, xz.x)/TAU - WS0);
  float k = clamp((wallW - s)/0.16, 0.0, 1.0);
  return floor(k*12.0 + 1e-3)/12.0*7.1;
}
vec2 outerWall(vec3 p){
  vec2 a = abs(p.xz); bool sw = a.y > a.x; vec2 b = sw ? a.yx : a;
  float foot = sdBox2(vec2(b.x - OW, b.y), vec2(1.3, OW + 1.3));
  if (wallW <= 0.0) return vec2(1e3, -1.0);
  float hq = wallTopOuter(p.xz);
  float d = max(foot, max(p.y - G0 - hq, -3.2 - p.y));
  d = max(d, -max(sdBox2(vec2(b.x - 31.65, b.y), vec2(1.15, OW + 0.5)), G0 + 6.0 - p.y));   // caminho de ronda
  float u = mod(b.y + 1.0, 2.0) - 1.0;
  d = max(d, -max(abs(u) - 0.42, G0 + 6.6 - p.y));                                          // ameias
  if (sw && p.z > 0.0 && abs(p.x) < 4.0) d = max(d, -max(arch2(vec2(p.x, p.y - G0), 1.9, 2.8), abs(p.z - OW) - 2.0));
  if (wallW < 1.16) d *= 0.72;
  return vec2(d, 60.0);
}
vec2 outerScaf(vec3 p){
  if (wallW <= 0.0 || wallW >= 1.18) return vec2(1e3, -1.0);
  vec2 a = abs(p.xz); bool sw = a.y > a.x; vec2 b = sw ? a.yx : a;
  float band = abs(b.x - 34.0) - 1.4;
  float s = fract(atan(p.z, p.x)/TAU - WS0);
  float rel = wallW - s;
  float gap = max(-0.03 - rel, rel - 0.19);
  if (gap > 0.0) return vec2(max(band, gap*190.0), -1.0);
  float top = G0 + min(wallTopOuter(p.xz) + 1.5, 8.4);
  return vec2(scaf(vec2(b.x - 34.6, b.y), p.y, top, G0 - 0.4), 64.0);
}
// ---------------------------------------------------------------- torres de canto (redondas)
vec2 cornerTower(vec3 p){
  vec2 tc = vec2(p.x < 0.0 ? -OW : OW, p.z < 0.0 ? -OW : OW);
  float k = p.x < 0.0 ? (p.z > 0.0 ? towK.x : towK.w) : (p.z > 0.0 ? towK.y : towK.z);
  vec2 q2 = p.xz - tc; float rr = length(q2);
  float bound = max(rr - 6.4, max(p.y - G0 - 19.5, -3.0 - p.y));
  if (k <= 0.0) return vec2(1e3, -1.0);
  if (bound > 0.3) return vec2(bound, -1.0);
  float kk = min(k, 1.0);
  float top = G0 + floor(kk*17.0 + 1e-3)/17.0*10.1;
  float d = max(rr - 4.6, max(p.y - top, -3.2 - p.y));
  d = max(d, -max(rr - 4.05, G0 + 9.0 - p.y));
  float an = atan(q2.y, q2.x); float u = fract(an/TAU*14.0) - 0.5;
  d = max(d, -max(abs(u)*TAU*4.6/14.0 - 0.42, G0 + 9.6 - p.y));
  if (k < 1.0) d *= 0.8;
  vec2 r = vec2(d, 60.0);
  float rk = clamp((k - 1.0)/0.12, 0.0, 1.0);
  if (rk > 0.0) {
    float cone = sdPyrY(vec3(q2.x, p.y - (G0 + 9.0), q2.y), 12.0, 4.0, 5.8*rk);
    if (cone < r.x) r = vec2(cone, 62.0);
    vec3 mq = vec3(q2.x, p.y - (G0 + 9.0 + 5.8*rk), q2.y);
    float mast = sdCylY(mq - vec3(0.0, 1.4*rk, 0.0), 0.06, 1.4*rk);
    if (mast < r.x) r = vec2(mast, 64.5);
    if (towBan > 0.0) { float fl = cloth(mq - vec3(0.0, 2.75*rk, 0.0), 2.2, 1.4, towBan, tc.x*0.1 + tc.y*0.07); if (fl < r.x) { r = vec2(fl, 66.0); gFlagK = 0.0; } }
  }
  if (k < 1.02) { float sc = scafRing(q2, p.y, 5.9, top + 1.5, G0 - 0.4, 12.0); if (sc < r.x) r = vec2(sc, 64.0); }
  return r;
}
// ---------------------------------------------------------------- torres quadradas (intermediárias e internas)
vec2 squareTower(vec3 p, vec2 c, float hs, float wTop, float k, vec2 sg){
  vec2 q = p.xz - c;
  float bound = max(sdBox2(q, vec2(hs + 1.9)), max(p.y - G0 - wTop - 4.6, -3.0 - p.y));
  if (k <= 0.0) return vec2(1e3, -1.0);
  if (bound > 0.3) return vec2(bound, -1.0);
  float kk = min(k, 1.0);
  float top = G0 + floor(kk*18.0 + 1e-3)/18.0*(wTop + 1.1);
  float d = max(sdBox2(q, vec2(hs)), max(p.y - top, -3.2 - p.y));
  d = max(d, -max(sdBox2(q, vec2(hs - 0.45)), G0 + wTop - p.y));
  vec2 aq = abs(q); float e = aq.x > aq.y ? q.y : q.x; float u = mod(e + 1.0, 2.0) - 1.0;
  d = max(d, -max(abs(u) - 0.42, G0 + wTop + 0.6 - p.y));
  if (k < 1.0) d *= 0.8;
  vec2 r = vec2(d, 60.0);
  if (k < 1.0) {
    vec2 sq = abs(q); bool f = sq.y > sq.x; vec2 b = f ? sq.yx : sq;
    float sc = scaf(vec2(b.x - hs - 1.3, b.y), p.y, top + 1.5, G0 - 0.4);
    if (sc < r.x) r = vec2(sc, 64.0);
  } else if (towBan > 0.0) {   // mastro e estandarte carmim no meio do topo
    vec3 mq = vec3(q.x*sg.x, p.y - (G0 + wTop), q.y*sg.y);
    float mast = sdCylY(mq - vec3(0.0, 1.5, 0.0), 0.06, 1.5);
    if (mast < r.x) r = vec2(mast, 64.5);
    float fl = cloth(mq - vec3(0.0, 2.9, 0.0), 1.9, 1.2, min(k - 1.0, 0.12)/0.12, c.x*0.11*sg.x + c.y*0.07*sg.y);
    if (fl < r.x) { r = vec2(fl, 66.0); gFlagK = 0.0; }
  }
  return r;
}
vec2 midTowers(vec3 p){
  vec2 a = abs(p.xz);
  vec2 r = squareTower(vec3(a.x, p.y, a.y), vec2(OW, 0.0), 3.4, 10.0, clamp(innK.z*1.5 - (p.x > 0.0 ? 0.0 : 0.5), 0.0, 1.12), sign(p.xz) + vec2(0.0, 1.0)*step(0.0, -abs(p.z)));
  vec2 n = squareTower(p, vec2(0.0, -OW), 3.4, 10.0, clamp(innK.z*1.5 - 0.25, 0.0, 1.12), vec2(1.0));
  return n.x < r.x ? n : r;
}
// ---------------------------------------------------------------- muralha interna e torres internas
vec2 innerWall(vec3 p){
  vec2 a = abs(p.xz); bool sw = a.y > a.x; vec2 b = sw ? a.yx : a;
  float foot = sdBox2(vec2(b.x - IW, b.y), vec2(1.0, IW + 1.0));
  float k = innK.x;
  if (k <= 0.0) return vec2(1e3, -1.0);
  float top = G0 + floor(min(k, 1.0)*15.0 + 1e-3)/15.0*9.1;
  float d = max(foot, max(p.y - top, -2.0 - p.y));
  d = max(d, -max(sdBox2(vec2(b.x - 17.65, b.y), vec2(0.85, IW + 0.4)), G0 + 8.0 - p.y));
  float u = mod(b.y + 1.0, 2.0) - 1.0;
  d = max(d, -max(abs(u) - 0.42, G0 + 8.6 - p.y));
  if (sw && p.z > 0.0 && abs(p.x - 8.0) < 3.0) d = max(d, -max(arch2(vec2(p.x - 8.0, p.y - G0), 1.7, 2.6), abs(p.z - IW) - 1.6));
  vec2 r = vec2(d*(k < 1.0 ? 0.8 : 1.0), 60.0);
  if (k < 1.0) {
    float sc = min(scaf(vec2(b.x - IW - 2.2, b.y), p.y, top + 1.5, G0 - 0.3), scaf(vec2(IW - 2.2 - b.x, b.y), p.y, top + 1.5, G0 - 0.3));
    if (sc < r.x) r = vec2(sc, 64.0);
  }
  return r;
}
vec2 innerTowers(vec3 p){
  float i = p.x < 0.0 ? (p.z > 0.0 ? 0.0 : 3.0) : (p.z > 0.0 ? 1.0 : 2.0);
  vec2 a = abs(p.xz);
  return squareTower(vec3(a.x, p.y, a.y), vec2(IW), 3.0, 11.0, clamp(innK.y*1.6 - 0.2*i, 0.0, 1.12), sign(p.xz));
}
// ---------------------------------------------------------------- fortaleza central
vec2 keepM(vec3 p){
  float bound = max(sdBox2(p.xz, vec2(10.5)), max(p.y - G0 - 31.0, -3.0 - p.y));
  if (keepK.x <= 0.0) return vec2(1e3, -1.0);
  if (bound > 0.3) return vec2(bound, -1.0);
  float kk = min(keepK.x, 1.0);
  float lv = floor(kk*30.0 + 1e-3)/30.0;
  float top = G0 + lv*19.1;
  vec2 q = p.xz; vec2 a = abs(q);
  float d = max(sdBox2(q, vec2(7.0)), max(p.y - top, -3.2 - p.y));
  d = max(d, -max(sdBox2(q, vec2(6.5)), G0 + 18.0 - p.y));
  float e = a.x > a.y ? q.y : q.x; float u = mod(e + 1.0, 2.0) - 1.0;
  d = max(d, -max(abs(u) - 0.42, G0 + 18.6 - p.y));
  d = max(d, -max(arch2(vec2(p.x - 2.5, p.y - (G0 + 5.0)), 0.75, 1.4), abs(p.z - 7.0) - 0.3));   // porta alta
  if (keepK.x < 1.0) d *= 0.8;
  vec2 r = vec2(d, 61.0);
  // torreões nos cantos
  vec2 t2 = a - vec2(7.0); float tr = length(t2);
  float ttop = G0 + lv*21.3;
  float dt = max(tr - 2.3, max(p.y - ttop, G0 + 8.0 - p.y));
  dt = min(dt, max(tr - 1.6 + (p.y - G0 - 8.0)*0.35, max(p.y - min(G0 + 8.0, top), G0 + 6.0 - p.y)));   // mísula (sobe com as fiadas)
  dt = max(dt, -max(tr - 1.85, G0 + 20.2 - p.y));
  float tu = fract(atan(t2.y, t2.x)/TAU*8.0) - 0.5;
  dt = max(dt, -max(abs(tu)*TAU*2.3/8.0 - 0.36, G0 + 20.75 - p.y));
  if (dt < r.x) r = vec2(dt, 61.0);
  if (keepK.y > 0.0) {
    float cone = sdPyrY(vec3(t2.x, p.y - (G0 + 20.2), t2.y), 10.0, 2.05, 4.2*min(keepK.y, 1.0));
    if (cone < r.x) r = vec2(cone, 62.0);
  }
  if (keepK.z > 0.0) {   // grande estandarte no mastro do meio
    vec3 mq = p - vec3(0.0, G0 + 18.0, 0.0);
    float mast = sdCylY(mq - vec3(0.0, 4.6, 0.0), 0.09, 4.6);
    if (mast < r.x) r = vec2(mast, 64.5);
    float fl = cloth(mq - vec3(0.0, 9.0, 0.0), 4.6, 2.8, keepK.z, 1.7);
    if (fl < r.x) { r = vec2(fl, 66.0); gFlagK = 0.0; }
  }
  if (keepK.x < 1.0) {
    vec2 sq = abs(q); bool f = sq.y > sq.x; vec2 b = f ? sq.yx : sq;
    float sc = scaf(vec2(b.x - 9.8, b.y), p.y, top + 1.5, G0 - 0.3);
    if (sc < r.x) r = vec2(sc, 64.0);
  }
  if (keepK.w > 0.0) {   // escada externa de madeira até a porta alta
    float uu = 12.6 - p.z;
    float st = G0 + min(floor(uu/0.245) + 1.0, 21.0)*0.25*min(keepK.w, 1.0);
    float ds = max(sdBox2(vec2(p.x - 2.5, p.z - 9.8), vec2(0.95, 2.8)), max(p.y - st, (G0 + uu*1.04 - 0.9) - p.y));
    ds = min(ds, max(sdBox2(vec2(p.x - 2.5, p.z - 7.35), vec2(0.95, 0.35)), max(p.y - (G0 + 5.0)*min(keepK.w, 1.0) - 0.0, G0 + 4.6 - p.y)));
    float rail = max(abs(abs(p.x - 2.5) - 0.92) - 0.05, max(abs(p.z - 9.8) - 2.8, abs(p.y - (G0 + uu*1.02 + 0.85)) - 0.05));
    float post = max(length(vec2(abs(p.x - 2.5) - 0.92, mod(p.z - 7.0, 1.2) - 0.6)) - 0.05, max(p.y - (G0 + uu*1.02 + 0.9), G0 - p.y));
    post = max(post, abs(p.z - 9.9) - 2.7);
    ds = min(ds*0.8, min(rail, post));
    if (ds < r.x) r = vec2(ds, 63.0);
  }
  return r;
}
// ---------------------------------------------------------------- portaria, portas, rastrilho
vec2 gatehouse(vec3 p){
  float k = gateK.w;
  float bound = max(sdBox2(vec2(p.x, p.z - 33.2), vec2(13.6, 6.6)), max(p.y - G0 - 16.5, -3.0 - p.y));
  if (k <= 0.0) return vec2(1e3, -1.0);
  if (bound > 0.3) return vec2(bound, -1.0);
  float kk = min(k, 1.0);
  float lv = floor(kk*20.0 + 1e-3)/20.0;
  float topT = G0 + lv*12.2, topB = min(topT, G0 + 10.4);
  vec2 q = vec2(abs(p.x) - 7.0, p.z - 33.0);
  float dt = min(length(q) - 4.2, sdBox2(q - vec2(0.0, -2.1), vec2(4.2, 2.1)));
  float d = max(dt, max(p.y - topT, -3.2 - p.y));
  d = max(d, -max(min(length(q) - 3.7, sdBox2(q - vec2(0.0, -2.1), vec2(3.7, 1.6))), G0 + 11.0 - p.y));
  float tu = fract(atan(q.y, q.x)/TAU*12.0) - 0.5;
  d = max(d, -max(abs(tu)*TAU*4.2/12.0 - 0.4, G0 + 11.6 - p.y));
  float db = max(sdBox2(vec2(p.x, p.z - 32.7), vec2(3.4, 3.7)), max(p.y - topB, -3.2 - p.y));
  db = max(db, -max(sdBox2(vec2(p.x, p.z - 32.5), vec2(2.9, 3.0)), G0 + 9.4 - p.y));
  float mp = max(sdBox2(vec2(p.x, p.z - 36.75), vec2(3.4, 0.45)), max(p.y - topB, G0 + 8.7 - p.y));
  float cu = mod(p.x + 0.45, 0.9) - 0.45;
  float cb = max(max(abs(cu) - 0.17, abs(p.z - 36.7) - 0.4), max(p.y - min(topB, G0 + 8.7), G0 + 7.9 - p.y));
  float mu = mod(p.x + 1.0, 2.0) - 1.0;
  mp = max(mp, -max(abs(mu) - 0.4, G0 + 10.0 - p.y));
  d = min(d, min(db, min(mp, cb)));
  d = max(d, -max(arch2(vec2(p.x, p.y - G0), 1.9, 2.8), abs(p.z - 33.0) - 5.0));
  if (k < 1.0) d *= 0.8;
  vec2 r = vec2(d, 60.0);
  if (k >= 1.0) {   // galeria de madeira (hourd) sobre o bloco
    vec3 g = p - vec3(0.0, G0 + 10.4, 35.0);
    float gw = max(sdBox(g - vec3(0.0, 0.85, 0.0), vec3(3.2, 0.85, 2.5)), -sdBox(g - vec3(0.0, 0.95, 0.0), vec3(3.0, 0.75, 2.3)));
    gw = max(gw, -max(abs(mod(g.x + 0.7, 1.4) - 0.7) - 0.25, abs(g.y - 1.0) - 0.28));
    float roof = max(abs(g.y - 1.9 + (g.z - 2.5)*0.32) - 0.09, max(abs(g.x) - 3.45, abs(g.z) - 2.8));
    if (min(gw, roof) < r.x) r = vec2(min(gw, roof), roof < gw ? 64.2 : 63.0);
    if (towBan > 0.0) {   // estandartes nas torres da portaria
      vec3 mq = vec3(abs(p.x) - 7.0, p.y - (G0 + 11.0), p.z - 34.0);
      float mast = sdCylY(mq - vec3(0.0, 1.6, 0.0), 0.06, 1.6);
      if (mast < r.x) r = vec2(mast, 64.5);
      float fl = cloth(vec3(p.x - sign(p.x)*7.0, mq.y - 3.1, mq.z), 2.0, 1.3, 1.0, sign(p.x)*1.3);
      if (fl < r.x) { r = vec2(fl, 66.0); gFlagK = 0.0; }
    }
  } else {
    float sc = scaf(vec2(p.z - 38.4, p.x), p.y, topT + 1.5, G0 - 0.4);
    sc = max(sc, abs(p.x) - 11.5);
    if (sc < r.x) r = vec2(sc, 64.0);
  }
  return r;
}
vec2 doors(vec3 p){
  vec2 r = vec2(1e3, -1.0);
  float bd = sdBox(p - vec3(0.0, G0 + 3.0, 32.4), vec3(2.4, 3.6, 2.3));
  if (bd > 0.3) return vec2(bd, -1.0);
  vec2 aq = vec2(p.x, p.y - G0);
  if (gateK.y < 0.5) {   // porta simples de tábuas (enverga com a pancada do aríete; plankK.y abre as folhas para dentro)
    if (wallW < 0.08) return vec2(1e3, -1.0);
    float op = plankK.y;
    if (op <= 0.0) {
      float bump = (1.0 - (p.x/1.9)*(p.x/1.9))*sin(PI*clamp((p.y - G0)/4.6, 0.0, 1.0));
      float z = p.z - 32.7 + 0.55*gateK.x*bump;
      float d = max(arch2(aq, 1.88, 2.8), abs(z) - 0.1);
      d = max(d, -p.y + G0);
      r = vec2(d*0.8, 63.5);
    } else {
      float d = 1e3;
      for (int i = ZI; i < 2; i++) {
        float sg = i == 0 ? -1.0 : 1.0;
        vec2 v = vec2(p.x - sg*1.88, p.z - 32.7);
        v = rot2(sg*op*1.45)*v;                       // folha gira em volta da dobradiça, para o lado de dentro (-z)
        float u = -sg*v.x;                            // 0 na dobradiça, 1,88 no meio
        float lf = max(max(arch2(vec2(sg*(1.88 - u), p.y - G0), 1.88, 2.8), abs(v.y) - 0.1), max(-u, u - 1.88));
        d = min(d, max(lf, G0 - p.y));
      }
      r = vec2(d*0.8, 63.5);
    }
  } else {               // portão de carvalho cravejado de ferro (sobe do chão quando surge)
    float d = max(arch2(aq, 1.88, 2.8), abs(p.z - 32.55) - 0.16);
    d = max(d, max(p.y - G0 - 4.75*min((gateK.y - 0.5)*2.0, 1.0), G0 - p.y));
    r = vec2(d, 63.8);
  }
  if (gateK.y > 0.5) {   // rastrilho de ferro
    float lift = gateK.z*4.3;
    vec3 q = p - vec3(0.0, G0 + lift, 33.05);
    float vx = mod(q.x + 0.19, 0.38) - 0.19;
    float vb = max(length(vec2(vx, q.z)) - 0.05, -0.28 - q.y + abs(vx)*2.0);
    float hy = mod(q.y + 0.25, 0.5) - 0.25;
    float hb = max(abs(hy) - 0.035, abs(q.z) - 0.06);
    float g = max(min(vb, max(hb, -0.05 - q.y)), max(abs(q.x) - 1.86, q.y - 4.9));
    g = max(g, p.y - G0 - 4.75*min((gateK.y - 0.5)*2.0, 1.0) - lift);
    if (g < r.x) r = vec2(g, 65.0);
  }
  return r;
}
// ---------------------------------------------------------------- pontes, encontros, correntes, sarilho, comporta
vec3 dbLocal(vec3 p){   // espaço do tabuleiro da ponte levadiça: x, ao longo, normal
  float a = dbK.y*PI*0.5;
  vec3 q = p - vec3(0.0, G0 - 0.02, 39.7);
  return vec3(q.x, q.z*cos(a) + q.y*sin(a), -q.z*sin(a) + q.y*cos(a));
}
vec3 dbWorld(vec3 l){
  float a = dbK.y*PI*0.5;
  return vec3(l.x, l.y*sin(a) + l.z*cos(a), l.y*cos(a) - l.z*sin(a)) + vec3(0.0, G0 - 0.02, 39.7);
}
vec2 bridges(vec3 p){
  vec2 r = vec2(1e3, -1.0);
  float bd = sdBox(p - vec3(0.0, G0 + 2.0, 42.5), vec3(4.6, 9.0, 9.0));
  if (bd > 0.3) return vec2(bd, -1.0);
  if (plankK.x > 0.0) {   // ponte fixa de tábuas
    vec3 q = p - vec3(0.0, G0, 44.0);
    float idx = floor((q.z + 5.0)/0.4);
    float lz = mod(q.z + 5.0, 0.4) - 0.2;
    float lim = max(abs(q.x) - 1.8, max(q.y, -0.14 - q.y));
    float pl = (idx >= 0.0 && idx < 25.0 && (idx + 0.5)/25.0 < plankK.x) ? max(lim, abs(lz) - 0.175) : max(lim, 0.22 - abs(lz));
    pl = max(pl, abs(q.z) - 5.0);
    float sk = plankK.x > 0.05 ? max(sdBox(vec3(abs(q.x) - 1.35, q.y + 0.3, q.z), vec3(0.12, 0.16, 5.0)), 0.0) : 1e3;
    float po = plankK.x > 0.05 ? sdCylY(vec3(abs(q.x) - 1.55, q.y + 1.8, abs(q.z - 0.5) - 2.6), 0.13, 1.8) : 1e3;
    r = vec2(min(pl, min(sk, po)), 63.2);
  }
  if (dbK.x > 0.0) {
    float kk = min(dbK.x*1.6, 1.0);
    float pin = sdBox(p - vec3(0.0, G0 - 2.0 - 3.0*(1.0 - kk), 38.9), vec3(3.4, 2.0, 0.9));        // encontro do lado do castelo
    float pout = sdBox(p - vec3(0.0, G0 - 2.0 - 3.0*(1.0 - kk), 49.1), vec3(3.4, 2.0, 1.6));       // encontro do lado de fora
    pout = min(pout, max(sdBox(p - vec3(0.0, G0 - 1.0, 51.3), vec3(3.0, 1.0, 1.0)), (p.y - G0) + (p.z - 50.7)*0.5));
    float st = min(pin, pout);
    if (st < r.x) r = vec2(st, 60.0);
    float dk = clamp((dbK.x - 0.35)/0.65, 0.0, 1.0);
    if (dk > 0.0) {
      vec3 l = dbLocal(p);
      float deck = sdBox(l - vec3(0.0, 4.55*dk, -0.17), vec3(2.95, 4.55*dk, 0.17));
      if (deck < r.x) r = vec2(deck, 63.6);
      if (dbK.z > 0.0) {   // correntes: da ponta da ponte até o alto do portão
        vec3 an = gateK.w > 0.5 ? vec3(2.6, G0 + 8.4, 36.4) : vec3(2.6, G0 + 6.5, 33.3);
        vec3 e = dbWorld(vec3(2.6, 8.8, 0.05));
        vec3 pp = vec3(abs(p.x), p.y, p.z);
        vec3 a2 = mix(an, e, 1.0);
        float ch = sdCap(pp, an, a2, 0.075);
        if (ch < r.x) r = vec2(ch, 65.5);
      }
    }
  }
  if (dbK.w > 0.0 && gateK.w < 0.55) {   // sarilho coberto sobre o portão
    vec3 q = p - vec3(0.0, G0 + 6.0, 31.9);
    float s = min(dbK.w*1.5, 1.0);
    float posts = sdBox(vec3(abs(q.x) - 2.3, q.y - 1.3*s, abs(q.z) - 0.7), vec3(0.09, 1.3*s, 0.09));
    float roof = s > 0.9 ? gable(vec3(q.x, q.y - 2.55, q.z), 2.7, 1.25, 0.9) : 1e3;
    roof = max(roof, -gable(vec3(q.x, q.y - 2.45, q.z), 2.8, 1.1, 0.75));
    float drum = sdCylX(q - vec3(0.0, 1.15, 0.0), 0.32, 2.1*s);
    vec3 wq = q - vec3(-2.75, 1.15, 0.0); wq.yz = rot2(crankA)*wq.yz;
    float wh = max(abs(length(wq.yz) - 0.95) - 0.06, abs(wq.x) - 0.06);
    float sp = max(min(abs(wq.y), abs(wq.z)) - 0.05, max(length(wq.yz) - 0.95, abs(wq.x) - 0.05));
    vec2 hq = vec2(wq.y, wq.z); float hn = max(length(hq - vec2(0.0, 0.95)) - 0.05, abs(wq.x + 0.2) - 0.2);
    float wd = min(posts, min(roof, min(drum, min(min(wh, sp)*s + (1.0 - s)*2.0, hn))));
    if (wd < r.x) r = vec2(wd, roof < posts && roof < drum ? 64.2 : 63.0);
  }
  return r;
}
vec2 sluice(vec3 p){
  float ck = chanK();
  float bd = sdBox(p - vec3(-61.0, 0.0, -40.0), vec3(1.6, 4.6, 3.6));
  if (ck <= 0.0) return vec2(1e3, -1.0);
  if (bd > 0.3) return vec2(bd, -1.0);
  vec3 q = p - vec3(-61.0, 0.0, -40.0);
  float posts = sdBox(vec3(q.x, q.y + 0.6, abs(q.z) - 2.75), vec3(0.6, 2.2, 0.45));
  float beam = sdBox(q - vec3(0.0, 2.0, 0.0), vec3(0.25, 0.22, 3.1));
  float gate = sdBox(q - vec3(0.0, -1.0 + 2.6*sluiceK, 0.0), vec3(0.14, 1.6, 2.3));
  vec2 r = vec2(posts, 60.0);
  if (beam < r.x) r = vec2(beam, 63.0);
  if (gate < r.x) r = vec2(gate, 63.4);
  return r;
}
// ---------------------------------------------------------------- núcleo antigo: salão, celeiro, poço, casas, pilhas
vec2 village(vec3 p){
  vec2 r = vec2(1e3, -1.0);
  // salão de pedra com telhado terracota
  vec3 h = p - vec3(0.0, G0, -12.25);
  float bh = sdBox(h - vec3(0.0, 4.5, 0.0), vec3(8.6, 4.6, 3.4));
  if (bh < 0.3) {
    float w = sdBox(h - vec3(0.0, 2.25, 0.0), vec3(8.0, 2.25, 2.75));
    r = vec2(w, 67.0);
    float rf = gable(h - vec3(0.0, 4.5, 0.0), 8.4, 3.2, 3.3);
    if (rf < r.x) r = vec2(rf, 62.0);
    float chm = sdBox(h - vec3(5.0, 6.6, -1.0), vec3(0.45, 1.5, 0.45));
    if (chm < r.x) r = vec2(chm, 67.0);
  } else r = vec2(bh, -1.0);
  // celeiro de madeira
  vec3 g = p - vec3(-13.0, G0, 1.5);
  float bg = sdBox(g - vec3(0.0, 3.0, 0.0), vec3(3.0, 3.1, 5.0));
  if (bg < 0.3) {
    float w = sdBox(g - vec3(0.0, 1.8, 0.0), vec3(2.5, 1.8, 4.5));
    if (w < r.x) r = vec2(w, 68.0);
    float rf = gable(vec3(g.z, g.y - 3.6, g.x), 4.8, 2.9, 2.3);
    if (rf < r.x) r = vec2(rf, 69.0);
  } else if (bg < r.x) r = vec2(bg, -1.0);
  // poço
  vec3 w = p - vec3(-10.0, G0, 12.0);
  float bw = length(w - vec3(0.0, 1.3, 0.0)) - 2.2;
  if (bw < 0.3) {
    float ring = max(sdCylY(w - vec3(0.0, 0.45, 0.0), 1.05, 0.45), -sdCylY(w - vec3(0.0, 0.6, 0.0), 0.75, 0.6));
    if (ring < r.x) r = vec2(ring, 60.0);
    float pst = sdBox(vec3(abs(w.x) - 0.9, w.y - 1.2, w.z), vec3(0.07, 1.2, 0.07));
    float rf = gable(w - vec3(0.0, 2.3, 0.0), 1.25, 0.8, 0.55);
    if (min(pst, rf) < r.x) r = vec2(min(pst, rf), pst < rf ? 63.0 : 62.0);
    float wat = sdCylY(w - vec3(0.0, 0.5, 0.0), 0.76, 0.02);
    if (wat < r.x) r = vec2(wat, 70.0);
  } else if (bw < r.x) r = vec2(bw, -1.0);
  // quatro casinhas de enxaimel entre as muralhas
  vec2 a = abs(p.xz) - vec2(25.0, 24.0);
  vec3 c = vec3(a.x, p.y - G0, a.y);
  float bc = sdBox(c - vec3(0.0, 2.6, 0.0), vec3(2.8, 2.7, 3.2));
  if (bc < 0.3) {
    float hw = sdBox(c - vec3(0.0, 1.5, 0.0), vec3(2.0, 1.5, 2.5));
    if (hw < r.x) r = vec2(hw, 71.0);
    float rf = gable(vec3(c.z, c.y - 3.0, c.x), 2.8, 2.35, 2.1);
    if (rf < r.x) r = vec2(rf, 62.0);
  } else if (bc < r.x) r = vec2(bc, -1.0);
  // pilhas de pedra e de madeira (canteiro de obras)
  if (pileK > 0.0) {
    vec3 s = p - vec3(11.0, G0, 25.5);
    float bs = sdBox(s - vec3(0.0, 1.0, 0.0), vec3(3.4, 1.4, 2.4));
    if (bs < 0.3) {
      vec3 sq = vec3(mod(s.x + 0.65, 1.3) - 0.65, s.y, mod(s.z + 0.5, 1.0) - 0.5);
      float blk = max(sdBox(sq - vec3(0.0, 0.3, 0.0), vec3(0.58, 0.28, 0.44)), sdBox(s - vec3(0.0, 0.3, 0.0), vec3(2.6, 0.3, 1.5)));
      vec3 sq2 = vec3(mod(s.x, 1.3) - 0.65, s.y, mod(s.z, 1.0) - 0.5);
      float blk2 = max(sdBox(sq2 - vec3(0.0, 0.88, 0.0), vec3(0.58, 0.28, 0.44)), sdBox(s - vec3(0.0, 0.88, 0.0), vec3(1.9, 0.3, 1.0)));
      float st = min(blk, blk2);
      if (st < r.x) r = vec2(st, 72.0);
    } else if (bs < r.x) r = vec2(bs, -1.0);
    vec3 t = p - vec3(-12.0, G0, 25.8);
    float bt = sdBox(t - vec3(0.0, 0.8, 0.0), vec3(3.4, 1.1, 1.8));
    if (bt < 0.3) {
      vec3 tq = vec3(t.x, mod(t.y + 0.0, 0.32) - 0.16, mod(t.z + 0.16, 0.32) - 0.16);
      float lg = max(length(tq.yz) - 0.15, max(abs(t.x) - 3.0, max(abs(t.z) - 1.3, max(t.y - 0.96 + abs(t.z)*0.45, -t.y))));
      if (lg < r.x) r = vec2(lg, 73.0);
    } else if (bt < r.x) r = vec2(bt, -1.0);
  }
  return r;
}
// guindaste de roda junto à fortaleza
vec2 crane(vec3 p){
  vec3 q = p - vec3(-10.5, G0, 9.5);
  float bd = sdBox(q - vec3(0.0, 9.0, -2.4), vec3(3.6, 9.5, 7.2));
  if (craneK.x <= 0.0) return vec2(1e3, -1.0);
  if (bd > 0.3) return vec2(bd, -1.0);
  float s = min(craneK.x, 1.0);
  vec3 w = q - vec3(0.0, 2.5, 0.0); w.yz = rot2(craneK.y)*w.yz;
  float wr = length(w.yz);
  float wheel = max(abs(wr - 2.4) - 0.1, abs(w.x) - 0.7);
  float sec = TAU/8.0; float an = mod(atan(w.z, w.y) + sec*0.5, sec) - sec*0.5;
  float spk = max(abs(wr*sin(an)) - 0.06, max(wr - 2.4, abs(abs(w.x) - 0.6) - 0.06));
  float slat = max(abs(wr - 2.3) - 0.04, max(abs(wr*sin(mod(atan(w.z, w.y) + 0.13, 0.26) - 0.13)) - 0.05, abs(w.x) - 0.62));
  float fr = sdBox(vec3(abs(q.x) - 0.95, q.y - 1.4, q.z), vec3(0.1, 1.4, 0.12));
  float mast = sdCap(q, vec3(0.0, 0.0, -1.2), vec3(0.0, 15.5*s, -3.4), 0.18);
  float jib = sdCap(q, vec3(0.0, 15.5*s, -3.4), vec3(0.0, 16.4*s, -8.2*s), 0.13);
  float rope = sdCap(q, vec3(0.0, 16.4*s, -8.2*s), vec3(0.0, craneK.z, -8.2*s), 0.03);
  float load = sdBox(q - vec3(0.0, craneK.z - 0.4, -8.2*s), vec3(0.6, 0.35, 0.45));
  float d = min(min(wheel, spk), min(slat, min(fr, min(mast, jib))));
  vec2 r = vec2(d, 63.0);
  if (rope < r.x) r = vec2(rope, 74.0);
  if (load < r.x) r = vec2(load, 72.0);
  return r;
}

// ---------------------------------------------------------------- figurantes (corpo simples low-poly)
vec2 fig(vec3 q, vec4 A){
  float type = A.x, ph = A.y, pose = floor(A.z), pk = fract(A.z)*1.0101, prop = floor(A.w), prk = fract(A.w)*1.0101;
  float sw = 0.0, aRf = 0.08, aLf = 0.08, aRo = 0.1, aLo = 0.1, bR = 0.25, bL = 0.25, lean = 0.0, bodyP = 0.0, kR = 0.0, kL = 0.0, hN = 0.0, hT = 0.0;
  float s1 = sin(ph);
  if (pose == 0.0) { sw = s1*0.55*pk; aRf = -sw*0.8 + 0.06; aLf = sw*0.8 + 0.06; kR = max(0.0, -s1)*0.6*pk; kL = max(0.0, s1)*0.6*pk; }
  else if (pose == 1.0) { sw = s1*0.45*pk; aRf = aLf = 2.7; aRo = aLo = 0.25; bR = bL = 0.55; kR = max(0.0, -s1)*0.5*pk; kL = max(0.0, s1)*0.5*pk; }
  else if (pose == 2.0) { aRf = 2.55 + 0.35*s1; aLf = 2.55 - 0.35*s1; bR = bL = 0.5; sw = 0.55; kR = 1.1 + 0.5*s1; kL = 1.1 - 0.5*s1; }
  else if (pose == 3.0) { lean = 0.5; aRf = aLf = 1.35; bR = bL = 0.25; sw = s1*0.5*pk; kR = max(0.0, -s1)*0.6*pk; kL = max(0.0, s1)*0.6*pk; }
  else if (pose == 4.0) { lean = 0.35 + 0.25*s1; aRf = 0.8 + 0.6*s1; aLf = 1.1 + 0.55*s1; bR = bL = 0.6; aRo = -0.15; aLo = -0.2; sw = 0.25; kR = 0.3; }
  else if (pose == 5.0) { bodyP = 1.35; aRf = ph; aLf = ph + PI; aRo = aLo = 0.3; sw = sin(ph*2.0)*0.35; hN = -0.9; }
  else if (pose == 6.0) { lean = 0.3; aRf = aLf = 2.2; bR = bL = 0.9; sw = s1*0.45*pk; kR = max(0.0, -s1)*0.6*pk; kL = max(0.0, s1)*0.6*pk; }
  else if (pose == 7.0) { aRf = 2.15; aRo = 0.35; bR = 2.25; hT = 0.4*sin(T*0.7 + ph); }
  else if (pose == 8.0) { aRf = 1.55; aLf = 1.45; bR = 2.35; bL = 2.0; aLo = -0.3; aRo = -0.1; hN = -0.35; }
  else if (pose == 9.0) { aRf = 2.45; bR = 0.35; }
  else if (pose == 11.0) { bodyP = -pk*1.55; aRf = aLf = 2.8; aRo = aLo = 0.5; sw = 0.45; kR = 0.5; }
  else if (pose == 13.0) { aRf = 0.55; bR = 1.15; }
  else if (pose == 14.0) { aRf = 1.5; aRo = 0.15; sw = s1*0.3*pk; }
  else if (pose == 15.0) { aRf = aLf = 0.45; aRo = aLo = -0.55; bR = bL = 1.9; hT = 0.6*sin(ph); }   // braços cruzados olhando em volta
  if (bodyP != 0.0) { q.y -= 0.9; q = rotX(-bodyP)*q; q.y += 0.9; }
  vec2 r = vec2(1e3, 0.0);
  // pernas (coxa + canela) presas ao quadril
  for (int i = ZI; i < 2; i++) {
    float sg = i == 0 ? -1.0 : 1.0;
    float th = i == 0 ? sw : -sw; float kn = i == 0 ? kR : kL;
    vec3 v = rotX(th)*(q - vec3(0.12*sg, 0.86, 0.0));
    float t = sdBox(v - vec3(0.0, -0.2, 0.0), vec3(0.1, 0.21, 0.11));
    vec3 k = rotX(-kn)*(v - vec3(0.0, -0.41, 0.0));
    float s = sdBox(k - vec3(0.0, -0.19, 0.0), vec3(0.095, 0.2, 0.105));
    float f = sdBox(k - vec3(0.0, -0.39, 0.05), vec3(0.1, 0.05, 0.16));
    if (t < r.x) r = vec2(t, 82.0);
    if (s < r.x) r = vec2(s, type == 2.0 ? 82.0 : 83.0);
    if (f < r.x) r = vec2(f, 83.0);
  }
  vec3 u = rotX(lean)*(q - vec3(0.0, 0.88, 0.0)) + vec3(0.0, 0.88, 0.0);
  float tor = sdBox(u - vec3(0.0, 1.17, 0.0), vec3(0.24, 0.31, 0.14)) - 0.015;
  float skt = sdBox(u - vec3(0.0, 0.83, 0.0), vec3(0.26, 0.09, 0.155));
  if (min(tor, skt) < r.x) r = vec2(min(tor, skt), 100.0 + type);
  float blt = sdBox(u - vec3(0.0, 0.92, 0.0), vec3(0.25, 0.03, 0.15));
  if (blt < r.x) r = vec2(blt, 83.0);
  // braços
  for (int i = ZI; i < 2; i++) {
    float sg = i == 0 ? -1.0 : 1.0;
    float af = i == 0 ? aRf : aLf; float ao = i == 0 ? aRo : aLo; float bb = i == 0 ? bR : bL;
    vec3 v = rotZ(-sg*ao)*rotX(af)*(u - vec3(0.31*sg, 1.42, 0.0));
    float up = sdBox(v - vec3(0.0, -0.15, 0.0), vec3(0.068, 0.16, 0.07));
    vec3 w = rotX(bb)*(v - vec3(0.0, -0.3, 0.0));
    float fo = sdBox(w - vec3(0.0, -0.14, 0.0), vec3(0.06, 0.15, 0.062));
    float hd = sdBox(w - vec3(0.0, -0.33, 0.0), vec3(0.065, 0.065, 0.05));
    if (up < r.x) r = vec2(up, type == 1.0 ? 85.0 : 100.0 + type);
    if (fo < r.x) r = vec2(fo, type == 2.0 || type == 1.0 ? 100.0 + type : 80.0);
    if (hd < r.x) r = vec2(hd, 80.0);
  }
  // cabeça e o que vai nela
  vec3 hq = rotY(hT)*rotX(hN)*(u - vec3(0.0, 1.5, 0.0));
  float hd = sdBox(hq - vec3(0.0, 0.17, 0.0), vec3(0.14, 0.15, 0.14)) - 0.01;
  if (hd < r.x) r = vec2(hd, 80.0);
  if (type == 2.0) {          // capuz preto
    float hood = max(sdBox(hq - vec3(0.0, 0.2, -0.02), vec3(0.18, 0.2, 0.18)) - 0.01, -sdBox(hq - vec3(0.0, 0.14, 0.18), vec3(0.12, 0.12, 0.08)));
    hood = min(hood, sdBox(hq - vec3(0.0, 0.02, -0.02), vec3(0.24, 0.05, 0.18)));
    if (hood < r.x) r = vec2(hood, 84.0);
  } else if (type == 1.0) {   // elmo redondo de aço com aba
    float hm = max(length(hq - vec3(0.0, 0.26, 0.0)) - 0.2, 0.26 - hq.y);
    hm = min(hm, max(abs(hq.y - 0.27) - 0.015, length(hq.xz) - 0.29));
    if (hm < r.x) r = vec2(hm, 85.0);
  } else {                    // cabelo / gorro
    float ha = max(sdBox(hq - vec3(0.0, 0.25, -0.03), vec3(0.155, 0.09, 0.155)), -sdBox(hq - vec3(0.0, 0.16, 0.16), vec3(0.2, 0.08, 0.05)));
    if (ha < r.x) r = vec2(ha, type == 3.0 ? 90.0 : 84.5);
  }
  // objetos
  if (prop == 1.0) { float b = sdBox(u - vec3(0.0, 2.12, 0.05), vec3(0.32, 0.18, 0.24)); if (b < r.x) r = vec2(b, 89.0); }
  else if (prop == 2.0) { float sh = sdCylY(q - vec3(0.42, 1.2, 0.18), 0.03, 1.25); float tp = sdPyrY(q - vec3(0.42, 2.42, 0.18), 4.0, 0.06, 0.32); if (sh < r.x) r = vec2(sh, 86.0); if (tp < r.x) r = vec2(tp, 87.0); }
  else if (prop == 3.0) { vec3 s = rotX(-1.15)*(u - vec3(0.0, 2.05, 0.35)); float b = sdBox(s, vec3(0.55, 0.75, 0.04)); if (b < r.x) r = vec2(b, 88.0); }
  else if (prop == 4.0) { float sh = sdCap(u, vec3(0.05, 1.05, 0.38), vec3(0.0, 0.08, 0.78), 0.025); float bl = sdBox(u - vec3(0.0, 0.02, 0.82), vec3(0.13, 0.15, 0.02)); if (sh < r.x) r = vec2(sh, 86.0); if (bl < r.x) r = vec2(bl, 87.0); }
  else if (prop == 5.0) { float b = sdEll(u - vec3(0.12, 1.62, -0.05), vec3(0.3, 0.2, 0.2)); if (b < r.x) r = vec2(b, 90.0); }
  else if (prop == 6.0) { float sh = sdCap(u, vec3(0.42, 1.95, 0.32), vec3(0.42, 2.38, 0.34), 0.035); float fl = sdIco(u - vec3(0.42, 2.48, 0.34), 0.08); if (sh < r.x) r = vec2(sh, 86.0); if (fl < r.x) r = vec2(fl, 91.0); }
  else if (prop == 7.0) {     // estandarte roxo carregado (prk: baixado)
    vec3 s = u - vec3(0.32, 0.4, 0.25); s = rotX(prk*1.25)*s;
    float pl = sdCylY(s - vec3(0.0, 1.4, 0.0), 0.035, 1.4);
    if (pl < r.x) r = vec2(pl, 86.0);
    vec3 fq = s - vec3(0.0, 2.75, 0.0);
    float fl = sdBox(vec3(fq.x - 0.45, fq.y + 0.3, fq.z - 0.06*sin(fq.x*5.0 - T*8.0)), vec3(0.45, 0.3, 0.02));
    if (fl < r.x) { r = vec2(fl, 92.0); }
  }
  else if (prop == 8.0) { float b = sdBox(u - vec3(0.27, 1.62, 0.0), vec3(0.17, 0.04, 1.6)); if (b < r.x) r = vec2(b, 86.0); }
  else if (prop == 9.0) { float b = sdBox(u - vec3(0.0, 1.12, 0.36), vec3(0.32, 0.22, 0.22)); if (b < r.x) r = vec2(b, 73.5); }
  else if (prop == 10.0) { float hn = sdRC(u, vec3(0.0, 1.65, 0.25), vec3(0.15, 1.85, 0.75), 0.03, 0.09); if (hn < r.x) r = vec2(hn, 87.5); }
  return r;
}
// só a figura mais próxima é avaliada (no SwiftShader, fig() dentro do laço custa caro mesmo sem ser executado)
vec2 crowd(vec3 p, vec2 r){
  float best = 1e3; vec4 bP = vec4(0.0), bA = vec4(0.0);
  if (wN > 0.5) {
    float bd = length(p - wB.xyz) - wB.w;
    if (bd > 0.4) { if (bd < r.x) r = vec2(bd, -1.0); }
    else for (int i = ZI; i < int(wN + 0.5); i++) { vec4 P = wP[i]; float d = length(p - P.xyz - vec3(0.0, 1.1, 0.0)); if (d < best) { best = d; bP = P; bA = wA[i]; } }
  }
  if (vN > 0.5) {
    float bd = length(p - vB.xyz) - vB.w;
    if (bd > 0.4) { if (bd < r.x) r = vec2(bd, -1.0); }
    else for (int i = ZI; i < int(vN + 0.5); i++) { vec4 P = vP[i]; float d = length(p - P.xyz - vec3(0.0, 1.1, 0.0)); if (d < best) { best = d; bP = P; bA = vA[i]; } }
  }
  float b = best - 2.1;
  if (b > r.x) return r;
  if (b > 0.35) return vec2(b, -1.0);
  vec2 f = fig(rotY(bP.w)*(p - bP.xyz), bA);
  return f.x < r.x ? f : r;
}
// ---------------------------------------------------------------- adereços grandes
vec2 props(vec3 p, vec2 r){
  for (int i = ZI; i < 3; i++) {   // escadas
    if (ldR[i].w < 0.5) continue;
    float L = ldP[i].w;
    vec3 q = rotY(ldR[i].x)*(p - ldP[i].xyz);
    float b = length(q) - L - 1.0;
    if (b > r.x) continue;
    if (b > 0.3) { r = vec2(b, -1.0); continue; }
    q = rotX(-ldR[i].y)*q;
    float rail = sdBox(vec3(abs(q.x) - 0.26, q.y - L*0.5, q.z), vec3(0.045, L*0.5, 0.055));
    float ry = mod(q.y + 0.17, 0.34) - 0.17;
    float rung = max(sdBox(vec3(q.x, ry, q.z), vec3(0.26, 0.024, 0.024)), max(-q.y + 0.1, q.y - L + 0.1));
    float d = min(rail, rung);
    if (d < r.x) r = vec2(d, 86.0);
  }
  if (rftR.w > 0.5) {   // balsa de troncos
    vec3 q = p - rftP.xyz; float b = length(q) - 3.0;
    if (b < r.x) {
      if (b > 0.3) r = vec2(b, -1.0);
      else {
        q = rotY(rftP.w)*q; q = rotZ(rftR.x)*rotX(rftR.y)*q;
        float lx = mod(q.x + 0.25, 0.5) - 0.25;
        float lg = max(length(vec2(lx, q.y)) - 0.23, max(abs(q.x) - 1.25, abs(q.z) - 1.8));
        float cr = sdBox(vec3(q.x, q.y - 0.24, abs(q.z) - 1.2), vec3(1.3, 0.06, 0.1));
        float d = min(lg, cr);
        if (d < r.x) r = vec2(d, 96.0);
      }
    }
  }
  if (ramK.x > 0.5) {   // aríete coberto sobre rodas
    vec3 q = p - ramP.xyz; float b = length(q - vec3(0.0, 1.2, 0.0)) - 3.6;
    if (b < r.x) {
      if (b > 0.3) r = vec2(b, -1.0);
      else {
        q = rotY(ramP.w)*q;
        float posts = sdBox(vec3(abs(q.x) - 0.85, q.y - 1.0, abs(q.z) - 1.45), vec3(0.08, 1.0, 0.08));
        float base = sdBox(vec3(abs(q.x) - 0.85, q.y - 0.45, q.z), vec3(0.09, 0.09, 1.7));
        float roof = gable(vec3(q.z, q.y - 1.95, q.x), 1.9, 1.15, 0.85);
        float lg = sdCylZ(q - vec3(0.0, 1.05, 0.25 + ramK.y), 0.2, 2.1);
        float cap = sdCylZ(q - vec3(0.0, 1.05, 2.35 + ramK.y), 0.23, 0.16);
        vec3 wq = vec3(abs(q.x) - 1.0, q.y - 0.42, abs(q.z) - 1.2);
        float wh = sdCylX(wq, 0.42, 0.07);
        vec2 rr = vec2(min(posts, base), 95.0);
        if (roof < rr.x) rr = vec2(roof, 97.0);
        if (lg < rr.x) rr = vec2(lg, 96.0);
        if (cap < rr.x) rr = vec2(cap, 87.0);
        if (wh < rr.x) rr = vec2(wh, 95.0);
        if (rr.x < r.x) r = rr;
      }
    }
  }
  if (cartK.x > 0.5) {  // carroça e cavalo
    vec3 q = p - cartP.xyz; float b = length(q - vec3(0.0, 1.2, 1.4)) - 4.4;
    if (b < r.x) {
      if (b > 0.3) r = vec2(b, -1.0);
      else {
        q = rotY(cartP.w)*q;
        float bed = max(sdBox(q - vec3(0.0, 1.0, 0.0), vec3(0.75, 0.32, 1.2)), -sdBox(q - vec3(0.0, 1.2, 0.0), vec3(0.66, 0.3, 1.1)));
        float wh = sdCylX(vec3(abs(q.x) - 0.85, q.y - 0.55, q.z), 0.55, 0.06);
        float sh = sdBox(vec3(abs(q.x) - 0.45, q.y - 0.95, q.z - 1.9), vec3(0.04, 0.04, 0.8));
        float load = sdBox(q - vec3(0.0, 1.45, 0.0), vec3(0.6, 0.3, 0.95));
        vec2 rr = vec2(min(bed, sh), 95.0);
        if (wh < rr.x) rr = vec2(wh, 95.0);
        if (load < rr.x) rr = vec2(load, 90.0);
        vec3 hq = q - vec3(0.0, 0.0, 3.05);
        float ph = cartK.y;
        float body = sdBox(hq - vec3(0.0, 1.35, 0.0), vec3(0.33, 0.33, 0.85)) - 0.04;
        float neck = sdBox(rotX(-0.6)*(hq - vec3(0.0, 1.85, 0.85)), vec3(0.16, 0.4, 0.2));
        float head = sdBox(rotX(0.5)*(hq - vec3(0.0, 2.2, 1.25)), vec3(0.14, 0.15, 0.32));
        float legs = 1e3;
        for (int j = ZI; j < 4; j++) {
          float fx = (j == 0 || j == 2) ? -0.22 : 0.22; float fz = j < 2 ? 0.62 : -0.62;
          float a = sin(ph + float(j)*1.57)*0.35;
          vec3 lq = rotX(a)*(hq - vec3(fx, 1.1, fz));
          legs = min(legs, sdBox(lq - vec3(0.0, -0.5, 0.0), vec3(0.08, 0.55, 0.09)));
        }
        float mane = sdBox(rotX(-0.6)*(hq - vec3(0.0, 1.95, 0.75)), vec3(0.05, 0.4, 0.2));
        float hb = min(body, min(neck, min(head, legs)));
        if (hb < rr.x) rr = vec2(hb, 93.0);
        if (mane < rr.x) rr = vec2(mane, 94.0);
        if (rr.x < r.x) r = rr;
      }
    }
  }
  for (int i = ZI; i < 2; i++) {   // tábuas soltas
    if (pkR[i].w < 0.5) continue;
    vec3 q = p - pkP[i].xyz; float L = pkR[i].z;
    float b = length(q) - L*0.6 - 0.5;
    if (b > r.x) continue;
    if (b > 0.3) { r = vec2(b, -1.0); continue; }
    q = rotY(pkP[i].w)*q; q = rotZ(pkR[i].y)*rotX(pkR[i].x)*q;
    float d = sdBox(q, vec3(0.2, 0.05, L*0.5));
    if (d < r.x) r = vec2(d, 63.2);
  }
  if (penP.w > 0.5) {   // estandarte roxo fincado nas ameias
    vec3 q = p - penP.xyz; float b = length(q - vec3(0.0, 1.6, 0.0)) - 2.6;
    if (b < r.x) {
      if (b > 0.3) r = vec2(b, -1.0);
      else {
        float k = min(penP.w - 0.5, 1.0)*2.0;
        float pl = sdCylY(q - vec3(0.0, 1.5*k, 0.0), 0.045, 1.5*k);
        if (pl < r.x) r = vec2(pl, 86.0);
        float fl = cloth(q - vec3(0.0, 3.0*k, 0.0), 1.4, 0.9, k, 2.2);
        if (fl < r.x) { r = vec2(fl, 92.0); gFlagK = 1.0; }
      }
    }
  }
  if (birdT >= 0.0) {   // revoada de pássaros saindo da fortaleza
    vec3 c = vec3(0.0, G0 + 20.0, 0.0) + vec3(-6.0, 7.0, 10.0)*birdT;
    float b = length(p - c) - 6.0 - birdT*7.0;
    if (b < r.x) {
      if (b > 0.3) r = vec2(b, -1.0);
      else for (int i = ZI; i < 14; i++) {
        float fi = float(i);
        vec3 o = (hash33(vec3(fi, 1.3, 7.1)) - 0.5)*vec3(10.0, 4.0, 10.0)*(0.5 + birdT*0.7);
        vec3 q = p - c - o;
        float fl = sin(T*15.0 + fi*1.7);
        vec3 w = vec3(abs(q.x), q.y, q.z); w.xy = rot2(fl*0.6)*w.xy;
        float d = min(sdBox(q, vec3(0.06, 0.06, 0.18)), sdBox(w - vec3(0.25, 0.0, 0.0), vec3(0.25, 0.012, 0.1)));
        if (d < r.x) r = vec2(d, 94.5);
      }
    }
  }
  return r;
}

// ---------------------------------------------------------------- mirante, acampamento, floresta e montanhas
vec2 knoll(vec3 p){
  vec3 q = p - KN;
  float b = length(q - vec3(0.0, 2.0, 0.0)) - 12.5;
  if (b > 0.3) return vec2(b, -1.0);
  float d = max(sdPyrY(rotY(0.3)*(q - vec3(0.0, 0.4, 0.0)), 6.0, 8.2, 9.0), q.y - KY);
  d = min(d, sdIco(rotY(0.7)*(q - vec3(6.3, 0.9, 3.0)), 1.7));
  d = min(d, sdIco(rotX(0.4)*(q - vec3(-5.6, 0.6, -5.0)), 1.4));
  d = min(d, sdIco(rotZ(0.3)*(q - vec3(1.8, 0.5, -7.2)), 1.2));
  d = min(d, sdIco(q - vec3(-7.0, 0.8, 3.8), 1.6));
  return vec2(d*0.9, 3.0);
}
vec2 camp(vec3 p){
  vec3 q = p - vec3(86.0, 1.8, 90.0);
  float b = sdBox(q - vec3(0.0, 2.0, 0.0), vec3(10.0, 4.0, 10.0));
  if (b > 0.3) return vec2(b, -1.0);
  vec2 r = vec2(1e3, -1.0);
  const vec3 TP[4] = vec3[4](vec3(-5.0, 0.0, -4.0), vec3(3.0, 0.0, -6.0), vec3(-2.5, 0.0, 5.0), vec3(5.5, 0.0, 3.0));
  for (int i = ZI; i < 4; i++) {
    vec3 t = rotY(float(i)*0.7)*(q - TP[i]);
    float d = sdPyrY(t - vec3(0.0, -0.4, 0.0), 4.0, 2.7, 3.8);
    if (d < r.x) r = vec2(d, 69.5);
  }
  float pl = sdCylY(q - vec3(0.5, 1.6, 0.0), 0.06, 2.0);
  if (pl < r.x) r = vec2(pl, 86.0);
  float fl = cloth(q - vec3(0.5, 3.5, 0.0), 1.5, 0.9, 1.0, 0.4);
  if (fl < r.x) { r = vec2(fl, 92.0); gFlagK = 1.0; }
  float fire = sdIco(q - vec3(0.5, -0.4, 1.8), 0.5);
  if (fire < r.x) r = vec2(fire, 73.0);
  return r;
}
float roadD(vec2 xz){
  float d = 1e3;
  const vec2 R[5] = vec2[5](vec2(0.0, 47.0), vec2(3.0, 85.0), vec2(14.0, 120.0), vec2(24.0, 150.0), vec2(42.0, 300.0));
  for (int i = 0; i < 4; i++) { vec2 a = R[i], b = R[i + 1], ab = b - a; float t = clamp(dot(xz - a, ab)/dot(ab, ab), 0.0, 1.0); d = min(d, length(xz - a - ab*t)); }
  return d;
}
float treeDens(vec2 c){   // densidade pré-calculada em tools/terreno.py (canal B do terreno)
  ivec2 q = clamp(ivec2(floor((c - vec2(-312.0, -330.0))/3.0 + 0.5)), ivec2(0), ivec2(207));
  return texelFetch(TER, q, 0).b;
}
const float TC = 7.0;
vec2 trees(vec3 p, float gh){
  if (p.y > gh + 13.5) return vec2(p.y - gh - 13.5 + 0.3, -1.0);
  vec2 ij = floor(p.xz/TC); vec2 c = (ij + 0.5)*TC;
  float bd;
  if (gCell) {
    float tx = abs(gRd.x) > 1e-5 ? ((c.x + sign(gRd.x)*TC*0.5) - p.x)/gRd.x : 1e5;
    float tz = abs(gRd.z) > 1e-5 ? ((c.y + sign(gRd.z)*TC*0.5) - p.z)/gRd.z : 1e5;
    bd = max(min(tx, tz), 0.0) + 0.03;
  } else { vec2 l = abs(p.xz - c); bd = TC*0.5 - max(l.x, l.y) + 0.03; }
  float hs = hash12(ij*1.37 + 0.5);
  float dn = treeDens(c);
  if (hs > dn) return vec2(bd, -1.0);
  vec2 tp = c + (hash22(ij*2.11) - 0.5)*1.1;
  float gy = terrBase(tp) - 0.15;
  float sz = 3.5 + 1.6*hash12(ij*3.7);
  vec3 q = p - vec3(tp.x, gy, tp.y);
  if (q.y > sz*2.05 + 0.2) return vec2(min(bd, q.y - sz*2.05), -1.0);
  bool pine = dn > 0.2 ? hash12(ij*5.3) > 0.2 : hash12(ij*5.3) > 0.7;
  vec2 tr = pine ? sdPine(q, sz, hs*7.0) : sdTree(q, sz*0.95, hs*7.0);
  return tr.x < bd ? tr : vec2(bd, -1.0);
}
vec2 mountains(vec3 p){
  if (p.z > -150.0) return vec2(p.z + 150.0 + 0.5, -1.0);
  vec2 r = vec2(1e3, -1.0);
  const vec4 M[9] = vec4[9](vec4(-235.0, -255.0, 95.0, 105.0), vec4(-135.0, -232.0, 72.0, 82.0), vec4(-45.0, -262.0, 100.0, 122.0),
    vec4(55.0, -238.0, 78.0, 92.0), vec4(150.0, -258.0, 92.0, 112.0), vec4(250.0, -242.0, 82.0, 86.0), vec4(-320.0, -220.0, 62.0, 62.0),
    vec4(330.0, -222.0, 64.0, 66.0), vec4(5.0, -205.0, 48.0, 46.0));
  for (int i = ZI; i < 9; i++) {
    vec3 q = p - vec3(M[i].x, 6.0, M[i].y);
    float b = length(q.xz) - M[i].z;
    if (b > r.x) continue;
    float d = sdPyrY(rotY(float(i)*1.3)*q, 6.0, M[i].z, M[i].w)*0.85;
    if (d < r.x) r = vec2(d, 4.0);
  }
  return r;
}

// ---------------------------------------------------------------- tochas (acesas no anoitecer)
const vec3 TOR[8] = vec3[8](vec3(-3.7, 5.3, 37.1), vec3(3.7, 5.3, 37.1), vec3(1.4, 7.4, 6.8), vec3(3.6, 7.4, 6.8),
  vec3(6.0, 4.3, 19.1), vec3(10.0, 4.3, 19.1), vec3(-1.6, 3.4, -9.4), vec3(1.6, 3.4, -9.4));
vec2 torches(vec3 p){
  float b = sdBox(p - vec3(0.0, 5.0, 14.0), vec3(11.0, 3.5, 24.0));
  if (b > 0.3) return vec2(b, -1.0);
  vec2 r = vec2(1e3, -1.0);
  for (int i = ZI; i < 8; i++) {
    if (i < 2 && gateK.w < 1.0) continue;
    if (i >= 2 && i < 4 && keepK.x < 1.0) continue;
    if (i >= 4 && i < 6 && innK.x < 1.0) continue;
    vec3 q = p - TOR[i];
    float st = sdCap(q, vec3(0.0, -0.55, 0.0), vec3(0.0, -0.05, 0.0), 0.04);
    if (st < r.x) r = vec2(st, 87.0);
    if (nightK > 0.05) { float fl = sdIco(q - vec3(0.0, 0.08, 0.0), 0.11); if (fl < r.x) r = vec2(fl, 91.0); }
  }
  return r;
}

// ---------------------------------------------------------------- cena inteira
vec2 map(vec3 p){
  vec2 r = ground(p);
  float gh = gGH;
  if (gShadow) r = vec2(max(p.y - gh, 0.0) + 40.0, -1.0);
  // castelo (tudo dentro de uma caixa)
  float cz = sdBox(p - vec3(0.0, 14.0, 3.0), vec3(50.5, 17.5, 50.5));
#ifdef NO_CASTLE
  cz = 1e3;
#endif
  if (cz < r.x) {
    if (cz > 0.4) r = vec2(cz, -1.0);
    else {
      float rg = max(abs(p.x), abs(p.z));
      if (abs(rg - OW) < 8.0) {
        vec2 o = outerWall(p); if (o.x < r.x) r = o;
        vec2 t = cornerTower(p); if (t.x < r.x) r = t;
        if (innK.z > 0.0) { vec2 m = midTowers(p); if (m.x < r.x) r = m; }
        vec2 sc = outerScaf(p); if (sc.x < r.x) r = sc;
        if (p.z > 24.0) {
          vec2 g = gatehouse(p); if (g.x < r.x) r = g;
          vec2 dd = doors(p); if (dd.x < r.x) r = dd;
        }
      } else if (abs(rg - OW) - 8.0 < r.x) r = vec2(abs(rg - OW) - 8.0 + 0.2, -1.0);
      if (p.z > 28.0 && abs(p.x) < 6.0) { vec2 b = bridges(p); if (b.x < r.x) r = b; }
      if (abs(rg - IW) < 6.0) {
        vec2 iw = innerWall(p); if (iw.x < r.x) r = iw;
        if (innK.y > 0.0) { vec2 it = innerTowers(p); if (it.x < r.x) r = it; }
      } else if (abs(rg - IW) - 6.0 < r.x) r = vec2(abs(rg - IW) - 6.0 + 0.2, -1.0);
      vec2 k = keepM(p); if (k.x < r.x) r = k;
      vec2 v = village(p); if (v.x < r.x) r = v;
      if (craneK.x > 0.0) { vec2 c = crane(p); if (c.x < r.x) r = c; }
      if (nightK > 0.0 || gateK.w > 0.0) { vec2 tt = torches(p); if (tt.x < r.x) r = tt; }
    }
  }
#ifndef NO_MISC
  if (p.x < -50.0) { vec2 s = sluice(p); if (s.x < r.x) r = s; }
#ifndef NO_KN
  vec2 kn = knoll(p); if (kn.x < r.x) r = kn;
#endif
  if (p.x > 70.0 && p.z > 74.0) { vec2 cp = camp(p); if (cp.x < r.x) r = cp; }
#ifndef NO_HM
  vec2 hm = homem(p); if (hm.x < r.x) r = hm;
#endif
#ifndef NO_CR
  r = crowd(p, r);
#endif
#ifndef NO_PR
  r = props(p, r);
#endif
#endif
#ifndef NO_TREES
  vec2 tr = trees(p, gh); if (tr.x < r.x) r = tr;
#endif
  if (!gShadow) { vec2 mt = mountains(p); if (mt.x < r.x) r = mt; }
  return r;
}

#include "light"
#include "lplight"
// ---------------------------------------------------------------- marcha, normal, oclusão e sombra num só laço
// O SwiftShader fica ~10x mais lento quando o código de map() aparece várias vezes no programa (cada chamada é
// expandida). Por isso há UMA chamada de map(), dentro de um laço com fases: 0 raio da câmera, 1 normal (4 amostras),
// 2 oclusão (4 amostras), 3 raio de sombra até o sol, 4 fim.
float gSt = 0.0, gSs = 0.0;   // contagem de passos (só para depuração)
float gHitT = -1.0, gHitM = 0.0, gSh = 1.0, gAo = 1.0; vec3 gP, gN; bool gWater = false;
float aoKOf(float m){ return m == 4.0 ? 6.0 : ((m == 60.0 || m == 61.0) ? 1.2 : ((m >= 40.0 && m < 44.0) ? 2.0 : 0.6)); }
void trace(vec3 ro, vec3 rd){
  int ph = 0, k = 0, cnt = 0;
  float t = 0.0, yTop = birdT >= 0.0 ? 44.0 + 7.0*birdT : 34.0;
  if (ro.y > 130.0 && rd.y < 0.0) t = (ro.y - 130.0)/(-rd.y);
  vec3 nAcc = vec3(0.0), uvS = vec3(0.0), so = vec3(0.0); float flS = 0.0, hN = 0.0, aoSc = 0.6, oAcc = 0.0, oW = 1.0;
  float res = 1.0, ts = 0.0, phh = 1e10, tsMax = 90.0;
  for (int i = ZI; i < STEPS + 52; i++) {
    vec3 q;
    if (ph == 0) {
      q = ro + rd*t;
      if (rd.y >= 0.0 && q.y > yTop) {   // subindo acima de tudo: só as montanhas do norte (z < -150) ainda podem ser atingidas
        float tz = rd.z < 0.0 ? max((q.z + 150.0)/(-rd.z), 0.0) : 1e9;
        if (q.y + rd.y*tz > 130.0 || q.y > 135.0) { ph = 4; break; }
      }
      gRd = rd; gCell = true; gShadow = false;
    } else if (ph == 1) {
      vec3 e = 0.5773*(2.0*vec3(float(((k + 3) >> 1) & 1), float((k >> 1) & 1), float(k & 1)) - 1.0);
      q = gP + e*hN; gCell = false; gShadow = false;
    } else if (ph == 2) {
      q = gP + gN*(aoSc*(0.04 + 0.2*float(k))); gCell = false; gShadow = false;
    } else if (ph == 3) {
      q = so + sunDir*ts;
      if (q.y > 34.0) break;
      gRd = sunDir; gCell = true; gShadow = true;
    } else break;
    vec2 h = map(q);
    if (ph == 0) {
      gSt += 1.0; cnt++;
      if (h.y >= 0.0 && h.x < EPS*t + 0.0015) {
        gHitT = t; gHitM = h.y; gP = ro + rd*t; hN = 0.0012 + 0.0004*t; ph = 1; k = 0; nAcc = vec3(0.0);
      } else {
        t += h.y < 0.0 ? max(h.x, 0.02) : h.x*0.9;
        if (t > TMAX || cnt >= STEPS) break;
      }
    } else if (ph == 1) {
      vec3 e = 0.5773*(2.0*vec3(float(((k + 3) >> 1) & 1), float((k >> 1) & 1), float(k & 1)) - 1.0);
      nAcc += e*h.x; k++;
      if (k == 4) {
        gN = normalize(nAcc); uvS = gUV; flS = gFlagK;   // a última amostra (+,+,+) deixa o pano do objeto atingido
        if (gHitM == 1.0) gWater = waterH(gP.xz) > terrH(gP.xz) + 0.002 && gN.y > 0.5;
        so = gWater ? gP + vec3(0.0, 0.03, 0.0) : gP + gN*0.05 + sunDir*0.04; tsMax = gWater ? 120.0 : 90.0;
        ts = 0.05 + 0.03*gJit; res = 1.0; phh = 1e10; cnt = 0;
        aoSc = aoKOf(gHitM); oAcc = 0.0; oW = 1.0; k = 0;
        ph = (!gWater && gHitT < 220.0) ? 2 : (gHitT < 300.0 ? 3 : 4);
      }
    } else if (ph == 2) {
      float hk = aoSc*(0.04 + 0.2*float(k));
      oAcc += (hk - h.x)*oW; oW *= 0.7; k++;
      if (k == 4) { gAo = clamp(1.0 - 1.1*oAcc/aoSc, 0.0, 1.0); ph = gHitT < 300.0 ? 3 : 4; }
    } else {
      gSs += 1.0; cnt++;
      if (h.y < 0.0) { ts += h.x; phh = 1e10; }
      else {
        if (h.x < 0.001) { res = 0.0; break; }
        float y = min(h.x*h.x/(2.0*phh), 0.6*h.x); float dd = sqrt(max(h.x*h.x - y*y, 0.0));
        res = min(res, 12.0*dd/max(0.001, ts - y));
        phh = h.x; ts += clamp(h.x, 0.03, 6.0);
      }
      if (res < 0.004 || ts > tsMax || cnt >= 40) break;
    }
  }
  if (gHitT > 0.0 && ph >= 3) { res = clamp(res, 0.0, 1.0); gSh = res*res*(3.0 - 2.0*res); }
  gUV = uvS; gFlagK = flS; gCell = false; gShadow = false;
}
vec3 torchLight(vec3 p, vec3 n){
  vec3 c = vec3(0.0);
  if (nightK <= 0.0) return c;
  for (int i = 0; i < 8; i++) {
    if (i < 2 && gateK.w < 1.0) continue;
    vec3 l = TOR[i] + vec3(0.0, 0.1, 0.0) - p; float d2 = dot(l, l);
    c += vec3(1.0, 0.55, 0.2)*max(dot(n, l*inversesqrt(d2)), 0.0)*6.0/(1.0 + d2*0.8);
  }
  return c*nightK;
}
vec3 light2(vec3 p, vec3 n, vec3 alb){
  float sh = gSh, ao = gAo;
  float dif = max(dot(n, sunDir), 0.0);
  return alb*(sunCol*dif*sh + ambCol*(0.62 + 0.38*n.y)*ao + vec3(0.42, 0.45, 0.3)*0.12*max(-n.y, 0.0)*ao + torchLight(p, n));
}
vec3 skyV(vec3 rd){
  float y = clamp(rd.y, -0.2, 1.0);
  vec3 c = mix(skyHor, skyTop, pow(max(y, 0.0), 0.5));
  c = mix(c, skyHor*0.9, smoothstep(0.0, -0.2, y));
  float s = max(dot(rd, sunDir), 0.0);
  c += sunCol*(pow(s, 900.0)*2.5 + pow(s, 40.0)*0.18 + pow(s, 6.0)*0.08*(1.0 - sunDir.y));
  return c;
}

// ---------------------------------------------------------------- cores
vec3 stoneBlk(vec2 uv, vec3 base, float seed, float far){
  float row = floor(uv.y/0.6); float u = uv.x/1.25 + 0.5*mod(row, 2.0) + 0.27*hash11(row*1.7 + seed);
  vec2 f = vec2(fract(u), fract(uv.y/0.6));
  float m = smoothstep(0.0, 0.035, f.x)*smoothstep(1.0, 0.965, f.x)*smoothstep(0.0, 0.06, f.y)*smoothstep(1.0, 0.94, f.y);
  float v = hash12(vec2(floor(u), row) + seed);
  vec3 c = base*(0.86 + 0.24*v);
  c = mix(base*0.66, c, m);
  return mix(c, base*0.95, far);
}
vec3 woodP(vec2 uv, vec3 base, float w){   // tábuas: uv.x ao longo das fibras
  float id = floor(uv.y/w);
  float g = 0.9 + 0.1*sin(uv.x*13.0 + 4.0*sin(uv.y*31.0 + id));
  vec3 c = base*(0.84 + 0.25*hash11(id*3.1))*g;
  return mix(c*0.45, c, smoothstep(0.0, 0.06, fract(uv.y/w))*smoothstep(1.0, 0.94, fract(uv.y/w)));
}
float fleur(vec2 q){   // flor-de-lis estilizada (q de -1 a 1)
  float c = length(vec2(q.x*2.4, (q.y - 0.18)*1.05)) - 0.62;
  c = max(c, -q.y - 0.25);
  vec2 s = vec2(abs(q.x) - 0.42, q.y - 0.02); s = rot2(-0.75)*s;
  float side = length(vec2(s.x*2.2, s.y*1.1)) - 0.4;
  side = max(side, -(length(vec2(abs(q.x) - 0.62, q.y - 0.32)) - 0.24));
  float band = sdBox2(q - vec2(0.0, -0.24), vec2(0.4, 0.07));
  float foot = sdBox2(q - vec2(0.0, -0.45), vec2(0.07, 0.17));
  return min(min(c, side), min(band, foot));
}
vec2 slitUV(vec3 p, vec3 n, out float rad){
  rad = 0.0;
  vec2 ct = p.xz - vec2(p.x < 0.0 ? -OW : OW, p.z < 0.0 ? -OW : OW);
  if (length(ct) < 4.75) { rad = 4.6; return vec2(atan(ct.y, ct.x)*4.6, p.y); }
  vec2 dt = vec2(abs(p.x) - 7.0, p.z - 33.0);
  if (dt.y > 0.0 && length(dt) < 4.35 && gateK.w > 0.0) { rad = 4.2; return vec2(atan(dt.y, dt.x)*4.2, p.y); }
  vec2 kt = abs(p.xz) - vec2(7.0);
  if (length(kt) < 2.45 && p.y > G0 + 6.0 && keepK.x > 0.0) { rad = 2.3; return vec2(atan(kt.y, kt.x)*2.3, p.y); }
  return vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y);
}

void main(){
  vec2 fc = gl_FragCoord.xy; gJit = hash12(fc + fract(T*3.7)*91.0);
  homemSetup();
  vec3 rd = camRay(fc); vec3 ro = gRo;
  trace(ro, rd);
  vec2 hit = vec2(gHitT, gHitM);
  vec3 sky = skyV(rd);
  vec3 col = sky;
  if (hit.x > 0.) {
    vec3 p = gP; vec3 n = gN; float m = hit.y;
    vec3 alb = vec3(0.7); vec3 emi = vec3(0.0); float aoK = 0.6; bool water = false;
    float far = smoothstep(70.0, 260.0, hit.x);
    if (m == 1.0) {
      float h = terrH(p.xz), w = waterH(p.xz);
      if (gWater) water = true;
      else {
        vec2 fi = floor(p.xz/3.0); float tri = fract(p.x/3.0) > fract(p.z/3.0) ? 0.0 : 1.0;
        float hf = hash12(fi*1.31 + tri*7.7);
        vec3 grass = mix(vec3(0.25, 0.47, 0.12), vec3(0.33, 0.55, 0.15), mix(hf, 0.5, far));
        float inner = max(abs(p.x), abs(p.z));
        if (inner < 39.0) grass = mix(grass, mix(vec3(0.42, 0.62, 0.18), vec3(0.50, 0.40, 0.24), 0.25), 0.4);
        vec3 dirt = mix(vec3(0.50, 0.36, 0.20), vec3(0.56, 0.42, 0.24), hf);
        alb = grass;
        float rd0 = roadD(p.xz);
        alb = mix(alb, dirt, 1.0 - smoothstep(2.0, 3.2, rd0 + 0.5*sin(p.z*0.7)));
        if (inner < 30.0) {   // caminhos de terra no pátio
          float pth = min(abs(p.x) - 1.6, abs(p.z - 3.0) - 1.4 + 3.0*step(19.0, inner));
          pth = min(pth, abs(p.x - 8.0) - 1.4 + 100.0*step(p.z, 12.0));
          alb = mix(alb, dirt*0.95, 1.0 - smoothstep(0.0, 0.8, pth));
        }
        // terra cavada (fosso e canais) e margens úmidas
        float md = moatD(p.xz);
        float cut = terrBase(p.xz) - h;
        vec3 earth = mix(vec3(0.40, 0.27, 0.15), vec3(0.47, 0.32, 0.18), hf);
        if (cut > 0.05) alb = mix(alb, earth, smoothstep(0.05, 0.6, cut));
        if (n.y < 0.72) alb = mix(alb, mix(earth, vec3(0.45, 0.43, 0.40), 0.35), 0.75);
        if (w > -2.0 && h < WL + 0.35) alb = mix(alb, vec3(0.33, 0.26, 0.16), smoothstep(WL + 0.35, WL + 0.05, h));
        if (h < WL + 0.6 && md > 1.0 && p.x < -50.0) alb = mix(alb, vec3(0.72, 0.66, 0.48), smoothstep(WL + 0.6, WL + 0.1, h));
        if (p.z < -140.0) alb = mix(alb, vec3(0.42, 0.52, 0.22), smoothstep(-140.0, -200.0, p.z));
      }
    }
    else if (m == 3.0) { alb = vec3(0.50, 0.49, 0.50)*(0.85 + 0.25*hash13(floor(p*1.5))); }
    else if (m == 4.0) {
      float hh = p.y + 4.0*sin(p.x*0.05) + 3.0*sin(p.z*0.07);
      alb = mix(vec3(0.44, 0.43, 0.54), vec3(0.56, 0.54, 0.65), hash13(floor(n*3.0 + 0.5) + floor(p.x/90.0)));
      if (hh > 62.0) alb = vec3(0.93, 0.95, 1.0);
      aoK = 6.0;
    }
    else if (m == 60.0 || m == 61.0) {
      float rad; vec2 uv = slitUV(p, n, rad);
      if (abs(n.y) > 0.7) uv = p.xz;
      vec3 base = m == 60.0 ? vec3(0.78, 0.76, 0.72) : vec3(0.72, 0.70, 0.66);
      alb = stoneBlk(uv, base, m, far);
      // seteiras e janelas (escuras de dia, acesas de noite na fortaleza)
      if (abs(n.y) < 0.6) {
        float sp = rad > 0.0 ? TAU*rad/6.0 : 4.0;
        float su = abs(mod(uv.x + sp*0.5, sp) - sp*0.5);
        float yl = uv.y - G0;
        float sy = rad > 3.0 ? min(abs(yl - 3.2), abs(yl - 6.6)) : (m == 61.0 ? min(min(abs(yl - 4.0), abs(yl - 9.0)), abs(yl - 14.0)) : 99.0);
        if (rad > 0.0 && rad < 2.5) sy = abs(yl - 17.5);
        float slit = step(su, 0.09)*step(sy, 0.55);
        alb = mix(alb, vec3(0.05, 0.045, 0.05), slit);
        if (m == 61.0 || rad < 2.5) emi += vec3(1.0, 0.62, 0.25)*slit*nightK*1.6*step(0.45, hash12(floor(vec2(uv.x/sp, yl))));
      }
      if (m == 60.0 && p.x > 31.0 && abs(p.z) < 26.0) emi += vec3(1.0, 0.08, 0.04)*errK.x*(0.55 + 0.45*sin(T*9.0));
      aoK = 1.2;
    }
    else if (m == 62.0) {
      float row = floor(p.y*3.2);
      alb = mix(vec3(0.70, 0.29, 0.14), vec3(0.80, 0.37, 0.17), hash12(vec2(floor(atan(p.z, p.x)*12.0 + p.x*2.0), row)));
      alb *= 0.85 + 0.15*smoothstep(0.0, 0.3, fract(p.y*3.2));
    }
    else if (m == 63.0 || m == 63.2 || m == 63.4 || m == 63.6) {
      vec2 uv = m == 63.2 ? vec2(p.x, p.z) : (m == 63.6 ? vec2(dbLocal(p).y, p.x) : vec2(p.y, abs(n.x) > abs(n.z) ? p.z : p.x));
      if (m == 63.2) uv = vec2(p.x, p.z + 0.2);
      alb = woodP(uv, vec3(0.55, 0.36, 0.18), m == 63.6 ? 0.42 : 0.4);
      if (m == 63.6 && abs(fract(dbLocal(p).y/2.2) - 0.5) < 0.04) alb = vec3(0.16, 0.16, 0.18);   // cintas de ferro
      if (m == 63.2) emi += vec3(1.0, 0.1, 0.04)*errK.y*(0.55 + 0.45*sin(T*9.0));
    }
    else if (m == 63.5) {   // porta simples
      alb = woodP(vec2(p.y, p.x), vec3(0.58, 0.39, 0.2), 0.38);
      if (abs(p.y - G0 - 1.0) < 0.1 || abs(p.y - G0 - 3.4) < 0.1) alb *= 0.55;
    }
    else if (m == 63.8) {   // portão de carvalho cravejado de ferro
      alb = woodP(vec2(p.y, p.x), vec3(0.42, 0.25, 0.11), 0.34);
      float band = step(abs(fract((p.y - G0)/1.15) - 0.5), 0.06);
      vec2 st = vec2(fract(p.x/0.34) - 0.5, fract((p.y - G0)/0.38) - 0.5);
      float stud = step(length(st), 0.12);
      alb = mix(alb, vec3(0.13, 0.13, 0.15), max(band, stud*0.9));
      if (abs(p.x) < 0.03) alb *= 0.3;
    }
    else if (m == 64.0) alb = vec3(0.66, 0.48, 0.27)*(0.9 + 0.15*hash13(floor(p*3.0)));
    else if (m == 64.2) alb = vec3(0.45, 0.29, 0.15)*(0.9 + 0.1*sin(p.y*30.0));
    else if (m == 64.5) alb = vec3(0.30, 0.20, 0.12);
    else if (m == 65.0 || m == 65.5) alb = vec3(0.17, 0.17, 0.19);
    else if (m == 66.0 || m == 92.0) {
      bool pur = m == 92.0;
      alb = pur ? vec3(0.36, 0.08, 0.50) : vec3(0.70, 0.05, 0.06);
      if (!pur) {
        vec2 q = vec2(gUV.x*2.0 - 1.0, 1.0 - gUV.y*2.0)*vec2(1.25, 1.0);
        float f = fleur(q*1.3);
        alb = mix(alb, vec3(0.95, 0.72, 0.18), 1.0 - smoothstep(-0.02, 0.02, f));
        if (gUV.y > 0.9 || gUV.y < 0.06) alb = mix(alb, vec3(0.95, 0.72, 0.18), 0.85);
      }
      emi += alb*0.12;
    }
    else if (m == 67.0) {   // salão de pedra
      vec2 uv = vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y);
      alb = stoneBlk(uv, vec3(0.74, 0.70, 0.62), 5.0, far);
      if (abs(n.z) > 0.7 && p.y < G0 + 4.0) {
        float wx = abs(mod(p.x + 1.0, 2.6) - 1.3); float wy = p.y - G0 - 2.4;
        float win = step(wx, 0.32)*step(abs(wy), 0.65)*step(abs(p.x), 7.0);
        if (n.z > 0.0 && abs(p.x) < 1.0 && p.y < G0 + 2.6) { alb = vec3(0.30, 0.18, 0.08); win = 0.0; }
        alb = mix(alb, vec3(0.06), win); emi += vec3(1.0, 0.65, 0.28)*win*nightK*1.8;
      }
    }
    else if (m == 68.0) alb = woodP(vec2(p.y, abs(n.x) > abs(n.z) ? p.z : p.x), vec3(0.55, 0.38, 0.2), 0.3);
    else if (m == 69.0) alb = vec3(0.78, 0.64, 0.34)*(0.88 + 0.15*sin(p.y*20.0 + sin(p.z*7.0)));
    else if (m == 69.5) alb = vec3(0.38, 0.12, 0.48)*(0.9 + 0.1*sign(sin(atan(p.z - 90.0, p.x - 86.0)*4.0)));
    else if (m == 70.0) alb = vec3(0.10, 0.25, 0.30);
    else if (m == 71.0) {   // enxaimel: reboco claro e vigas escuras
      vec2 uv = vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y - G0);
      alb = vec3(0.93, 0.89, 0.80);
      float beam = step(abs(fract(uv.x/1.33) - 0.5), 0.07) + step(abs(uv.y - 1.5), 0.08) + step(uv.y, 0.15);
      beam += step(abs(fract((uv.x + uv.y)/2.0) - 0.5), 0.05)*step(uv.y, 1.5);
      alb = mix(alb, vec3(0.30, 0.18, 0.09), clamp(beam, 0.0, 1.0));
      float win = step(abs(fract(uv.x/2.0 + 0.25) - 0.5), 0.13)*step(abs(uv.y - 2.2), 0.4);
      alb = mix(alb, vec3(0.08, 0.07, 0.06), win); emi += vec3(1.0, 0.66, 0.3)*win*nightK*1.6;
    }
    else if (m == 72.0) alb = stoneBlk(vec2(p.x + p.z, p.y*1.6), vec3(0.80, 0.78, 0.74), 9.0, 0.0);
    else if (m == 73.0) alb = vec3(0.52, 0.34, 0.17)*(0.85 + 0.2*hash13(floor(p*3.0)));
    else if (m == 73.5) alb = vec3(0.48, 0.30, 0.13);
    else if (m == 74.0) alb = vec3(0.70, 0.62, 0.45);
    else if (m == 80.0) alb = vec3(0.95, 0.55, 0.36);
    else if (m == 82.0) alb = vec3(0.25, 0.20, 0.15);
    else if (m == 83.0) alb = vec3(0.22, 0.12, 0.06);
    else if (m == 84.0) alb = vec3(0.05, 0.045, 0.06);
    else if (m == 84.5) alb = vec3(0.30, 0.18, 0.08);
    else if (m == 85.0) alb = vec3(0.50, 0.52, 0.55);
    else if (m == 86.0) alb = vec3(0.52, 0.34, 0.16);
    else if (m == 87.0) alb = vec3(0.35, 0.36, 0.40);
    else if (m == 87.5) alb = vec3(0.75, 0.62, 0.40);
    else if (m == 88.0) { alb = vec3(0.50, 0.34, 0.17); }
    else if (m == 89.0) alb = vec3(0.80, 0.78, 0.74);
    else if (m == 90.0) alb = vec3(0.70, 0.60, 0.40);
    else if (m == 91.0) { alb = vec3(1.0, 0.6, 0.2); emi += vec3(1.0, 0.55, 0.15)*(2.5 + 0.8*sin(T*23.0 + p.x*9.0)); }
    else if (m == 93.0) alb = vec3(0.45, 0.25, 0.11);
    else if (m == 94.0 || m == 94.5) alb = vec3(0.10, 0.08, 0.07);
    else if (m == 95.0) alb = vec3(0.50, 0.32, 0.15);
    else if (m == 96.0) alb = vec3(0.48, 0.32, 0.16)*(0.85 + 0.2*sin(p.y*40.0));
    else if (m == 97.0) alb = vec3(0.42, 0.30, 0.20)*(0.85 + 0.2*hash13(floor(p*4.0)));
    else if (m >= 100.0) {   // túnicas: trabalhador, guarda, invasor, mercador, moradores
      float ty = m - 100.0;
      alb = ty == 0.0 ? vec3(0.66, 0.50, 0.30) : (ty == 1.0 ? vec3(0.62, 0.07, 0.06) : (ty == 2.0 ? vec3(0.30, 0.10, 0.42) :
            (ty == 3.0 ? vec3(0.18, 0.42, 0.20) : (ty == 4.0 ? vec3(0.20, 0.32, 0.62) : vec3(0.78, 0.60, 0.20)))));
      if (ty == 1.0 && abs(p.y - (p.y)) < 1.0) alb = alb;
    }
    else if (m >= 40.0 && m < 44.0) {
      alb = m == 40.0 ? vec3(0.42, 0.26, 0.13) : (m == 41.0 ? vec3(0.27, 0.58, 0.16) : (m == 42.0 ? vec3(0.36, 0.66, 0.18) : vec3(0.13, 0.42, 0.20)*(0.85 + 0.25*hash12(floor(p.xz/7.0)))));
      aoK = 2.0;
    }
    else if (m >= 20.0) alb = homemAlb(m, p, n);

    // luz dourada que percorre as camadas de defesa (fora para dentro)
    float rg = max(abs(p.x), abs(p.z));
    float rim = pow(1.0 - abs(dot(n, -rd)), 2.0)*0.8 + 0.35*max(n.y, 0.0);
    if (m >= 60.0 && m < 66.0) {
      float lk = abs(rg - OW) < 8.0 ? layK.y : (abs(rg - IW) < 5.0 ? layK.z : (rg < 10.5 ? layK.w : 0.0));
      emi += vec3(1.0, 0.75, 0.25)*lk*rim*1.4;
    }

    if (water) {
      vec3 wn = waterN(p.xz*0.5, 1.2);
      wn = normalize(mix(vec3(0.0, 1.0, 0.0), wn, 0.7));
      float h = terrH(p.xz); float dep = WL - h;
      vec3 deep = mix(vec3(0.12, 0.62, 0.70), vec3(0.03, 0.30, 0.52), smoothstep(0.0, 1.8, dep));
      float sh = gSh;
      float dif = max(dot(wn, sunDir), 0.0);
      col = deep*(ambCol*0.55 + sunCol*0.55*dif*mix(0.4, 1.0, sh));
      float fr = fres(wn, -rd, 0.04);
      col = mix(col, skyV(reflect(rd, wn)), fr*0.65);
      col += sunCol*pow(max(dot(reflect(rd, wn), sunDir), 0.0), 120.0)*1.4*sh;
      col = mix(col, vec3(0.92), smoothstep(0.12, 0.0, dep)*0.5);
      // espuma na frente da água entrando no fosso
      float wl = waterH(p.xz);
      if (wl < WL - 0.05) col = mix(col, vec3(0.95), 0.7);
      if (moatD(p.xz) < 0.0) col += vec3(1.0, 0.75, 0.25)*layK.x*0.6;
      col += torchLight(p, vec3(0.0, 1.0, 0.0))*0.3;
    } else {
      col = light2(p, n, alb) + emi;
    }
    col = mix(col, skyHor*0.95, (1.0 - exp(-hit.x*0.0014))*(1.0 + fogK));
  } else {
    // nuvens facetadas
    for (int i = 0; i < 7; i++) {
      float fi = float(i);
      vec3 c0 = vec3(-260.0 + fi*85.0 + 20.0*sin(fi*3.1), 95.0 + 25.0*hash11(fi), -330.0 + 120.0*hash11(fi*7.3));
      if (i >= 4) c0.z = 200.0 + 80.0*hash11(fi*3.3);
      for (int j = 0; j < 3; j++) {
        vec3 c = c0 + vec3(float(j)*16.0 - 16.0, (j == 1 ? 7.0 : 0.0), 0.0); float rr = j == 1 ? 19.0 : 14.0;
        vec3 oc = ro - c; float b = dot(oc, rd); float cc = dot(oc, oc) - rr*rr; float hh = b*b - cc;
        if (hh > 0.0 && -b > 0.0) {
          vec3 q = ro + rd*(-b - sqrt(hh)) - c;
          vec3 nn = normalize(q); vec3 ax = abs(nn);
          nn = normalize(sign(nn)*floor(ax*2.2 + 0.5));
          float dif = max(dot(nn, sunDir), 0.0);
          col = mix(col, (skyHor*0.55 + vec3(0.45))*(0.72 + 0.4*dif) + sunCol*0.25*dif, 0.92);
        }
      }
    }
  }
  // brilho de lente (transição para as torres) e poeira (transição para a portaria)
  if (flare > 0.0) {
    vec3 fw = normalize(camTgt - camPos);
    float s = max(dot(rd, sunDir), 0.0);
    col += vec3(1.0, 0.9, 0.7)*(pow(s, 8.0)*2.0 + 0.6)*flare;
    col = mix(col, vec3(1.6, 1.45, 1.2), smoothstep(0.6, 1.0, flare));
  }
  if (dustK > 0.0) {
    vec2 uv = fc/R.y;
    float dn = fbm2(uv*3.0 + vec2(T*0.25, T*0.1)) * 0.6 + 0.5*fbm2(uv*7.0 - T*0.2);
    col = mix(col, vec3(0.62, 0.52, 0.38)*(0.75 + 0.5*dn), clamp(dustK*(0.6 + 0.8*dn), 0.0, 1.0));
  }
  O = lpFinish(col, fc);
#ifdef DBG
  O = vec4(gSt/150.0, gSs/56.0, 0.0, 1.0);
#endif
}

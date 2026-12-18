#include "common"
// Cofre de banco: porta redonda aberta, dinheiro guardado em prateleiras; na parede da direita, racks de servidores
// e uma tela (CV) com os registros das contas.
uniform sampler2D CV;
uniform float doorAng;
uniform float scrGain;
uniform float offline;

#define TMAX 40.0
#define STEPS 170
const vec3 DC = vec3(-1.2, 1.9, -5.8);          // centro da abertura do cofre
const vec3 SC = vec3(2.98, 2.15, -2.5);         // centro da tela
const vec3 SS = vec3(0.05, 1.20, 1.45);         // meia medida da tela
mat3 DR;
float gM;
vec2 map(vec3 p){
  // espaço livre: sala + cofre + furo redondo na parede
  float free_ = min(sdBox(p - vec3(0., 2.1, 0.6), vec3(4.5, 2.1, 6.4)), sdBox(p - vec3(-1.2, 1.9, -8.1), vec3(2.0, 1.9, 1.9)));
  free_ = min(free_, sdCylZ(p - vec3(DC.xy, -6.0), 1.72, 0.35));
  vec2 r = vec2(-free_, 2.0);
  // porta: dobradiça no lado direito da abertura
  vec3 hq = p - vec3(DC.x + 1.82, DC.y, -5.75); hq = DR*hq; hq -= vec3(-1.82, 0., 0.30);
  float door = sdCylZ(hq, 1.70, 0.30);
  door = min(door, sdCylZ(hq - vec3(0., 0., 0.33), 1.25, 0.05));
  door = min(door, sdTorus(hq.xzy - vec3(0., 0.40, 0.), vec2(0.48, 0.045)));
  vec2 hp = hq.xy; float an = atan(hp.y, hp.x); float sec = TAU/3.0; float a2 = mod(an + sec*0.5, sec) - sec*0.5; vec2 sp = length(hp)*vec2(cos(a2), sin(a2));
  door = min(door, sdCap(vec3(sp, hq.z), vec3(0., 0., 0.40), vec3(0.48, 0., 0.40), 0.03));
  door = min(door, sdCylZ(hq - vec3(0., 0., 0.42), 0.09, 0.06));
  // trancas (pinos saindo da borda)
  float sec2 = TAU/12.0; float a3 = mod(an + sec2*0.5, sec2) - sec2*0.5; vec2 bp = length(hp)*vec2(cos(a3), sin(a3));
  door = min(door, sdCylX(vec3(bp - vec2(1.78, 0.), hq.z - 0.0), 0.075, 0.12));
  r = opU(r, vec2(door, 3.0));
  // estante de dinheiro no fundo do cofre e duas pilhas no chão
  vec3 sq = p - vec3(-1.2, 0., -9.55);
  float shelf = 1e3;
  for (int i=0;i<5;i++) shelf = min(shelf, sdBox(sq - vec3(0., 0.05 + 0.78*float(i), 0.), vec3(1.85, 0.025, 0.40)));
  shelf = min(shelf, sdBox(vec3(abs(sq.x) - 1.85, sq.y - 1.7, sq.z), vec3(0.03, 1.7, 0.40)));
  r = opU(r, vec2(shelf, 4.0));
  float cash = 1e3;
  for (int i=0;i<4;i++){
    float yb = 0.075 + 0.78*float(i);
    float cx = clamp(floor((sq.x + 1.8)/0.6), 0., 5.); float hh = 0.16 + 0.22*hash11(cx*7.0 + float(i)*13.0);
    vec3 cq = sq - vec3(-1.5 + cx*0.6, yb + hh, 0.0);
    cash = min(cash, sdBox(cq, vec3(0.27, hh, 0.33)));
  }
  cash = min(cash, sdBox(p - vec3(-2.25, 0.36, -7.4), vec3(0.42, 0.36, 0.34)));
  cash = min(cash, sdBox(p - vec3(-0.25, 0.27, -7.15), vec3(0.34, 0.27, 0.30)));
  r = opU(r, vec2(cash, 5.0));
  // racks de servidores na parede da direita (deixando o vão da tela)
  vec3 rq = p - vec3(3.45, 1.3, 0.); float rz = rq.z;
  float rk = max(sdBox(rq - vec3(0., 0., -1.0), vec3(0.42, 1.3, 4.6)), -sdBox(rq - vec3(0., 0., -2.5), vec3(1.0, 2.0, 1.62)));
  r = opU(r, vec2(rk, 6.0));
  r = opU(r, vec2(sdBox(p - SC, SS + vec3(0.02, 0.06, 0.06)), 7.0));
  return r;
}
#include "light"

vec3 cashAlb(vec3 p, vec3 n){
  // maços de notas: faces com as bordas das notas e cintas
  vec2 f = abs(n.x) > 0.5 ? p.zy : abs(n.y) > 0.5 ? p.xz : p.xy;
  vec2 cell = floor(f/vec2(0.155, 0.07)); vec2 g = fract(f/vec2(0.155, 0.07));
  float h = hash12(cell);
  vec3 c = h < 0.45 ? vec3(0.16, 0.42, 0.62) : h < 0.8 ? vec3(0.70, 0.36, 0.12) : vec3(0.45, 0.47, 0.50);
  c *= 0.75 + 0.25*smoothstep(0.0, 0.1, min(g.y, 1.0 - g.y));
  c *= 0.85 + 0.15*noise(vec3(f*90.0, 0.));
  if (abs(g.x - 0.5) < 0.06) c = vec3(0.85, 0.80, 0.68);          // cinta de papel
  return c;
}
vec3 ledRack(vec3 p){
  vec2 f = vec2(p.z, p.y);
  vec2 cell = floor(f/vec2(0.06, 0.09)); vec2 g = fract(f/vec2(0.06, 0.09)) - 0.5;
  float h = hash12(cell); float bl = step(0.5, fract(h*13.0 + T*(0.6 + 2.0*h)));
  float on = step(0.55, h)*smoothstep(0.22, 0.1, length(g*vec2(1.0, 1.4)));
  vec3 c = h > 0.92 ? vec3(1.0, 0.6, 0.1) : h > 0.75 ? vec3(0.2, 1.0, 0.4) : vec3(0.25, 0.6, 1.0);
  return c*on*(0.4 + 0.8*bl)*2.0;
}
vec3 shade(vec3 p, vec3 rd, float m, float t, bool refl){
  vec3 n = calcNormal(p, t); vec3 v = -rd;
  float ao = refl ? 1.0 : calcAO(p, n, 0.35);
  vec3 LV = vec3(-1.2, 3.35, -8.0);            // luz quente dentro do cofre
  vec3 dl = LV - p; float dd = dot(dl, dl); vec3 ln = dl*inversesqrt(dd);
  float inV = step(p.z, -5.4);
  vec3 lit = vec3(1.0, 0.72, 0.38)*7.0*max(dot(n, ln), 0.)/(1.0 + 0.9*dd)*mix(0.15, 1.0, inV);
  lit += vec3(0.45, 0.55, 0.75)*0.45*(0.5 + 0.5*n.y)*ao;                    // luz fria da sala
  vec3 ls = SC - vec3(0.8, 0., 0.); vec3 dsl = ls - p; float ds2 = dot(dsl, dsl);
  lit += vec3(0.35, 0.65, 1.0)*scrGain*1.6*max(dot(n, normalize(dsl)), 0.)/(1.0 + 0.5*ds2);
  lit += vec3(1.0, 0.15, 0.08)*offline*0.8*max(dot(n, normalize(dsl)), 0.)/(1.0 + 0.6*ds2);
  vec3 col = vec3(0.);
  if (m == 2.0) {
    if (p.y < 0.01) {
      vec2 tl = fract(p.xz*0.8); float gr = 0.7 + 0.3*smoothstep(0.0, 0.03, min(tl.x, tl.y));
      col = vec3(0.10, 0.10, 0.11)*gr*lit;
    } else if (p.y > 4.15) {
      float strip = smoothstep(0.06, 0.0, abs(abs(p.x) - 2.0) - 0.08)*step(p.z, 6.0)*step(-5.6, p.z);
      col = vec3(0.05)*lit + vec3(0.85, 0.92, 1.0)*strip*2.2;
    } else {
      vec3 wc = p.z < -6.1 ? vec3(0.42, 0.40, 0.36) : vec3(0.20, 0.21, 0.23);
      if (p.z > -5.9 && p.z < -5.7) wc = vec3(0.45, 0.45, 0.47);
      // anel de aço em volta da abertura
      float rr = length(p.xy - DC.xy); if (p.z > -6.4 && rr < 2.15) wc = vec3(0.55, 0.56, 0.58)*(0.9 + 0.1*step(0.5, fract(rr*8.0)));
      col = wc*lit*ao;
      col += vec3(0.6)*ggx(n, v, ln, 0.3)*7.0/(1.0 + 0.9*dd)*inV;
    }
  } else if (m == 3.0) {
    vec3 alb = vec3(0.62, 0.63, 0.66);
    col = alb*lit*ao + vec3(1.0, 0.8, 0.6)*ggx(n, v, ln, 0.22)*6.0/(1.0 + 0.9*dd) + vec3(0.6, 0.7, 0.9)*ggx(n, v, normalize(vec3(0.3, 1.0, 0.5)), 0.25)*0.6;
  } else if (m == 4.0) {
    col = vec3(0.35, 0.33, 0.30)*lit*ao + vec3(1.0, 0.8, 0.6)*ggx(n, v, ln, 0.3)*3.0/(1.0 + 0.9*dd);
  } else if (m == 5.0) {
    col = cashAlb(p, n)*lit*ao;
  } else if (m == 6.0) {
    col = vec3(0.04, 0.045, 0.05)*lit*ao;
    if (n.x < -0.7) { col += ledRack(p); col *= 0.6 + 0.4*step(0.1, fract(p.y/0.29)); }
  } else if (m == 7.0) {
    vec3 q = p - SC;
    if (n.x < -0.7 && abs(q.y) < SS.y - 0.03 && abs(q.z) < SS.z - 0.03) {
      vec2 uv = vec2(0.5 + q.z/(2.0*SS.z), 0.5 - q.y/(2.0*SS.y));
      col = pow(texture(CV, uv).rgb, vec3(2.2))*scrGain*1.3;
    } else col = vec3(0.02)*lit;
  }
  return col;
}

void main(){
  vec2 fc = gl_FragCoord.xy; gJit = hash12(fc + fract(T*3.7)*91.0);
  vec3 rd = camRay(fc); vec3 ro = gRo;
  DR = rotY(doorAng);
  vec3 col = vec3(0.);
  vec2 h = march(ro, rd);
  if (h.x > 0.) {
    vec3 p = ro + rd*h.x;
    col = shade(p, rd, h.y, h.x, false);
    if (h.y == 2.0 && p.y < 0.01) {
      vec3 rr = reflect(rd, vec3(0., 1., 0.)); rr.xz += (vec2(noise(p*10.0), noise(p*10.0 + 5.)) - 0.5)*0.006; rr = normalize(rr);
      vec2 h2 = march(p + vec3(0., 0.01, 0.), rr);
      float fr = fres(vec3(0., 1., 0.), -rd, 0.04);
      if (h2.x > 0.) col += shade(p + rr*h2.x, rr, h2.y, h2.x, true)*(0.10 + 0.45*fr);
    }
    // névoa quente saindo do cofre
    col += vec3(1.0, 0.7, 0.35)*0.02*smoothstep(-3.0, -8.0, p.z)*min(h.x, 12.0)*0.08;
  }
  col += vec3(1.0, 0.75, 0.4)*glowPt(ro, rd, vec3(-1.2, 3.55, -8.0), h.x > 0. ? h.x : 1e4, 14.0)*1.5;
  O = finish(col, fc);
}

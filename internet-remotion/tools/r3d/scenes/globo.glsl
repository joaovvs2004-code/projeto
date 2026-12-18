#include "common"
// A Terra vista do espaço, com texturas reais da NASA (dia, luzes das cidades à noite, nuvens, oceanos).
// Por cima, a rede: arcos de dados entre cidades com pacotes de luz correndo. Quando a internet "para",
// os arcos morrem em onda (piscam em vermelho e somem), mas as luzes das cidades continuam acesas.
uniform sampler2D DAY;
uniform sampler2D NIGHT;
uniform sampler2D CLOUD;
uniform sampler2D OCEAN;
uniform float spin;      // giro da Terra (rad)
uniform float tilt;      // inclinação para mostrar o hemisfério sul (rad)
uniform vec3 sunDir;
uniform float arcsOn;    // rede ligada (0..1)
uniform float grow;      // arcos se desenhando (0..1)
uniform float kill;      // onda que derruba a rede (0 = nada caiu, 1 = tudo caiu)
uniform float dead;      // traço vermelho dos arcos caídos
uniform float cityGain;
uniform float ping;      // anéis vermelhos de alerta nas cidades (0..1)
uniform float atmoGain;

const int NC = 24;
const vec2 CITY[NC] = vec2[](
  vec2(-23.55,-46.63), vec2(-22.90,-43.20), vec2(-34.60,-58.40), vec2(-12.05,-77.04), vec2(4.71,-74.07), vec2(19.43,-99.13),
  vec2(25.76,-80.19), vec2(40.71,-74.00), vec2(34.05,-118.24), vec2(51.50,-0.12), vec2(38.72,-9.14), vec2(6.52,3.38),
  vec2(-26.20,28.04), vec2(30.04,31.24), vec2(55.75,37.62), vec2(19.08,72.88), vec2(1.35,103.82), vec2(35.68,139.69),
  vec2(-33.87,151.21), vec2(-3.73,-38.52), vec2(-33.45,-70.67), vec2(40.42,-3.70), vec2(43.65,-79.38), vec2(14.70,-17.45));
const int NA = 28;
const ivec2 ARC[NA] = ivec2[](
  ivec2(0,7), ivec2(0,9), ivec2(0,2), ivec2(0,3), ivec2(1,10), ivec2(19,23), ivec2(19,10), ivec2(7,9), ivec2(7,21), ivec2(6,0),
  ivec2(6,4), ivec2(4,5), ivec2(5,8), ivec2(8,7), ivec2(22,9), ivec2(2,20), ivec2(3,20), ivec2(0,12), ivec2(1,11), ivec2(23,21),
  ivec2(11,9), ivec2(12,13), ivec2(9,14), ivec2(22,8), ivec2(0,4), ivec2(10,9), ivec2(19,7), ivec2(13,15));
const vec3 KO = vec3(-0.66, -0.40, 0.63); // origem da queda (perto de São Paulo)

vec3 ll2p(vec2 ll){ vec2 r = radians(ll); return vec3(cos(r.x)*cos(r.y), sin(r.x), -cos(r.x)*sin(r.y)); }
vec2 p2uv(vec3 p){ return vec2(atan(-p.z, p.x)/TAU + 0.5, 0.5 - asin(clamp(p.y,-1.,1.))/PI); }
vec2 sph(vec3 ro, vec3 rd, float r){ float b = dot(ro, rd); float c = dot(ro, ro) - r*r; float h = b*b - c; if (h < 0.) return vec2(-1.); h = sqrt(h); return vec2(-b-h, -b+h); }

vec3 stars(vec3 rd){
  vec3 c = vec3(0.0);
  for (int k=0;k<3;k++){
    float sc = 180.0 + 170.0*float(k);
    vec3 q = rd*sc; vec3 id = floor(q); vec3 f = fract(q) - 0.5 - (hash33(id) - 0.5)*0.7;
    float h = hash13(id + float(k)*17.0);
    if (h > 0.972) { float d = length(f); float b = (h - 0.972)/0.028; c += mix(vec3(0.7,0.8,1.0), vec3(1.0,0.85,0.7), hash13(id+3.)) * smoothstep(0.11, 0.0, d) * b*b * (0.8 + 0.2*sin(T*3.0 + h*90.0)); }
  }
  float mw = fbm(rd*3.0 + vec3(2.0)); float band = exp(-pow(dot(rd, normalize(vec3(0.4,1.0,0.2)))*3.2, 2.0));
  c += vec3(0.10,0.12,0.22) * band * smoothstep(0.35, 0.8, mw) * 0.35;
  return c;
}

// atmosfera: espalhamento simples em 8 amostras na casca
vec3 atmo(vec3 ro, vec3 rd, float tEarth, vec3 sun){
  const float RA = 1.065;
  vec2 a = sph(ro, rd, RA); if (a.y < 0.) return vec3(0.);
  float t0 = max(a.x, 0.0), t1 = tEarth > 0. ? tEarth : a.y;
  float dt = (t1 - t0)/8.0; vec3 acc = vec3(0.);
  float mu = dot(rd, sun);
  for (int i=0;i<8;i++){
    vec3 p = ro + rd*(t0 + dt*(float(i)+0.5)); float r = length(p);
    float dens = exp(-(r - 1.0)/0.018);
    float lit = smoothstep(-0.25, 0.35, dot(p/r, sun));
    float twi = exp(-pow(dot(p/r, sun)*4.0, 2.0)); // faixa do amanhecer
    acc += dens*dt*(vec3(0.25,0.55,1.25)*lit*(1.0+mu*mu) + vec3(1.4,0.55,0.18)*twi*0.3*smoothstep(-0.6,0.1,mu) + vec3(1.0,0.85,0.7)*lit*0.25*pow(max(mu,0.),12.0));
  }
  return acc*7.0;
}

void main(){
  vec2 fc = gl_FragCoord.xy; gJit = hash12(fc + fract(T*3.7)*91.0);
  vec3 rd = camRay(fc); vec3 ro = gRo;
  mat3 ER = rotX(tilt)*rotY(spin);         // local -> mundo
  vec3 roL = ro*ER, rdL = rd*ER;            // mundo -> local
  vec3 sunL = sunDir*ER;

  vec3 col = stars(rd);
  vec2 hit = sph(roL, rdL, 1.0);
  float tE = hit.x;
  if (tE > 0.0) {
    vec3 p = roL + rdL*tE; vec3 n = p;
    vec2 uv = p2uv(p);
    vec3 day = pow(texture(DAY, uv).rgb, vec3(2.2));
    float ocean = texture(OCEAN, uv).r;
    float cl = texture(CLOUD, uv + vec2(T*0.0012, 0.)).r;
    float ndl = dot(n, sunL);
    float lit = smoothstep(-0.06, 0.22, ndl);
    vec3 v = -rdL;
    vec3 c = day*lit*2.2;
    c += vec3(1.0,0.9,0.75)*ocean*ggx(n, v, sunL, 0.32)*lit*1.6;
    // luzes das cidades: só no lado escuro, com halo vindo do mipmap
    float nl = texture(NIGHT, uv).r; float nh = textureLod(NIGHT, uv, 3.5).r;
    float night = 1.0 - smoothstep(-0.18, 0.08, ndl);
    vec3 city = vec3(1.0,0.66,0.32)*(pow(nl, 1.35)*3.2 + nh*1.1)*cityGain*night*(1.0 - cl*0.55);
    c += city;
    // nuvens: claras de dia, azuladas e fracas de noite
    c = mix(c, vec3(1.0)*lit*1.7 + vec3(0.02,0.03,0.06)*night, cl*0.85);
    // borda azulada e luz de amanhecer na superfície
    float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    c += vec3(0.25,0.5,1.0)*fr*lit*0.5 + vec3(1.0,0.45,0.15)*exp(-pow(ndl*5.0,2.0))*0.06;
    // anéis de alerta nas cidades
    if (ping > 0.001) {
      for (int i=0;i<NC;i++){
        vec3 cp = ll2p(CITY[i]); float d = length(p - cp);
        float ph = fract(T*0.9 + hash11(float(i))*0.7);
        float ring = exp(-pow((d - ph*0.09)/0.0045, 2.0))*(1.0 - ph);
        c += vec3(1.0,0.12,0.06)*ring*ping*3.0 + vec3(1.0,0.2,0.1)*exp(-d*d/0.00006)*ping*2.0;
      }
    }
    col = c;
  }
  col += atmo(roL, rdL, tE, sunL)*atmoGain;

  // rede de dados
  float tHit = tE > 0. ? tE : 1e4;
  if (arcsOn > 0.001 || dead > 0.001) {
    vec3 net = vec3(0.);
    for (int a=0;a<NA;a++){
      vec3 A = ll2p(CITY[ARC[a].x]), B = ll2p(CITY[ARC[a].y]);
      float th = acos(clamp(dot(A,B), -1., 1.)); float sth = sin(th);
      float hgt = 0.03 + 0.20*th/PI;
      vec3 M = normalize(A+B)*(1.0 + hgt*0.6);
      float br = sin(th*0.5) + hgt + 0.08;
      vec3 oc = roL - M; float bb = dot(oc, rdL); if (bb*bb - dot(oc,oc) + br*br < 0.) continue;
      // instante em que este arco cai: pela distância até a origem da queda
      float kd = acos(clamp(dot(normalize(A+B), normalize(KO)), -1., 1.))/PI;
      float kt = kd*0.85 + hash11(float(a)*7.3)*0.15;
      float alive = 1.0 - smoothstep(kt - 0.02, kt + 0.04, kill);
      float flash = exp(-pow((kill - kt)/0.025, 2.0)) * step(0.001, kill);
      float gr = clamp(grow*1.6 - hash11(float(a)*3.1)*0.6, 0.0, 1.0);
      vec3 prev = A; float best = 1e9; float bs = 0.; float bt = 0.;
      for (int k=1;k<=14;k++){
        float s = float(k)/14.0;
        vec3 q = (sin((1.0-s)*th)*A + sin(s*th)*B)/sth; q *= 1.0 + hgt*sin(PI*s);
        vec3 r = raySeg(roL, rdL, prev, q);
        if (r.x < best && r.y < tHit) { best = r.x; bs = (float(k-1) + r.z)/14.0; bt = r.y; }
        prev = q;
      }
      if (best > 0.2) continue;
      float px = bt/(focal*R.y);                    // tamanho do pixel nessa distância
      float w = max(0.0022, px*1.1);
      float core = exp(-best*best/(w*w)) , halo = 1.0/(1.0 + pow(best/(w*5.0), 2.0));
      float shown = step(bs, gr);
      float pk = fract(bs*1.3 - T*0.55 - hash11(float(a))*3.0);
      float pkt = exp(-pow((pk - 0.5)*16.0, 2.0)) + 0.6*exp(-pow((fract(pk + 0.47) - 0.5)*22.0, 2.0));
      vec3 hue = mix(vec3(0.15,0.75,1.0), vec3(0.75,0.35,1.0), hash11(float(a)*1.7)*0.6);
      net += hue*(core*(0.45 + 2.6*pkt) + halo*0.045*(1.0 + 1.5*pkt))*alive*arcsOn*shown;
      net += vec3(1.0,0.18,0.08)*(core*1.5 + halo*0.6)*flash*arcsOn*3.0;
      float dash = step(0.5, fract(bs*40.0));
      net += vec3(0.7,0.05,0.03)*core*0.45*dead*(1.0 - alive)*dash;
    }
    // nós das cidades
    for (int i=0;i<NC;i++){
      vec3 cp = ll2p(CITY[i])*1.003;
      float s = dot(cp - roL, rdL); if (s > tHit + 0.01 || s < 0.) continue;
      if (dot(cp, roL - cp) < 0.0) continue;  // lado de trás
      float h = length(roL + rdL*s - cp); float px = s/(focal*R.y);
      float kd = acos(clamp(dot(cp, normalize(KO)), -1., 1.))/PI;
      float alive = 1.0 - smoothstep(kd*0.85 - 0.02, kd*0.85 + 0.06, kill);
      float g = 1.0/(1.0 + pow(h/max(0.005, px*2.0), 2.0));
      net += mix(vec3(1.0,0.15,0.05)*dead*0.7, vec3(0.5,0.9,1.0), alive)*g*0.9*max(arcsOn, dead);
    }
    col += net;
  }
  O = finish(col, fc);
}

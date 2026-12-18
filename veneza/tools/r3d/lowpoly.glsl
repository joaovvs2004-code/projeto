// Estilo low-poly de jogo de construção: céu claro, sol, sombras suaves, árvores e pedras facetadas, água em triângulos.
uniform vec3 sunDir;
const float GR = 1.618034;
// icosaedro (faces planas) de raio interno r
float sdIco(vec3 p, float r){
  p = abs(p);
  float d = dot(p, normalize(vec3(1.0)));
  d = max(d, dot(p, normalize(vec3(0.0, 1.0/GR, GR))));
  d = max(d, dot(p, normalize(vec3(1.0/GR, GR, 0.0))));
  d = max(d, dot(p, normalize(vec3(GR, 0.0, 1.0/GR))));
  return d - r;
}
// prisma de n lados em Y (meia altura h) e pirâmide facetada
float sdPrismY(vec3 p, float n, float r, float h){
  float a = atan(p.z, p.x); float s = TAU/n; float k = (floor(a/s) + 0.5)*s;
  float d2 = dot(p.xz, vec2(cos(k), sin(k))) - r;
  return max(d2, abs(p.y) - h);
}
float sdPyrY(vec3 p, float n, float r, float h){   // base em y=0, ponta em y=h
  float a = atan(p.z, p.x); float s = TAU/n; float k = (floor(a/s) + 0.5)*s;
  float rr = dot(p.xz, vec2(cos(k), sin(k)));
  vec2 q = vec2(rr, p.y);
  vec2 e = normalize(vec2(h, r));
  float side = dot(q - vec2(r, 0.0), e);
  return max(max(side, -p.y), p.y - h);
}
// árvore frondosa (copa de icosaedros) — base em y=0; devolve (dist, material) com 40 tronco, 41/42 folhas
vec2 sdTree(vec3 p, float s, float seed){
  p /= s;
  float tr = sdPrismY(p - vec3(0., 0.45, 0.), 5.0, 0.09, 0.45);
  vec3 q = p - vec3(0., 1.25, 0.);
  q = rotY(seed*6.0)*q;
  float c = sdIco(q, 0.52);
  c = min(c, sdIco(rotX(0.6)*(q - vec3(0.35, -0.12, 0.1)), 0.34));
  c = min(c, sdIco(rotZ(0.5)*(q - vec3(-0.32, -0.08, -0.12)), 0.32));
  vec2 r = vec2(tr*s, 40.0);
  if (c*s < r.x) r = vec2(c*s, hash11(seed*13.1) > 0.5 ? 41.0 : 42.0);
  return r;
}
// pinheiro (pirâmides empilhadas)
vec2 sdPine(vec3 p, float s, float seed){
  p /= s; p = rotY(seed*5.0)*p;
  float tr = sdPrismY(p - vec3(0., 0.3, 0.), 5.0, 0.08, 0.3);
  float c = sdPyrY(p - vec3(0., 0.45, 0.), 7.0, 0.55, 0.9);
  c = min(c, sdPyrY(p - vec3(0., 0.95, 0.), 7.0, 0.42, 0.75));
  c = min(c, sdPyrY(p - vec3(0., 1.4, 0.), 7.0, 0.30, 0.6));
  vec2 r = vec2(tr*s, 40.0);
  if (c*s < r.x) r = vec2(c*s, 43.0);
  return r;
}
vec3 skyCol(vec3 rd){
  float y = max(rd.y, 0.0);
  vec3 c = mix(vec3(0.62, 0.82, 0.98), vec3(0.18, 0.52, 0.95), pow(y, 0.55));
  float s = max(dot(rd, sunDir), 0.0);
  c += vec3(1.0, 0.95, 0.8)*pow(s, 60.0)*0.5;
  return c;
}
// água facetada: normal plana por triângulo de uma malha que ondula
float wH(vec2 v){ return 0.05*sin(T*1.7 + hash12(v)*6.28) + 0.03*sin(T*1.1 + v.x*0.7); }
vec3 waterN(vec2 xz, float cell){
  vec2 g = xz/cell; vec2 i = floor(g); vec2 f = fract(g);
  vec3 a, b, c;
  if (f.x > f.y){ a = vec3(0,wH(i),0); b = vec3(1,wH(i+vec2(1,0)),0); c = vec3(1,wH(i+vec2(1,1)),1); }
  else          { a = vec3(0,wH(i),0); b = vec3(1,wH(i+vec2(1,1)),1); c = vec3(0,wH(i+vec2(0,1)),1); }
  vec3 S = vec3(cell, 1.0, cell); a *= S; b *= S; c *= S;
  vec3 n = normalize(cross(c - a, b - a));
  if (n.y < 0.) n = -n;
  return n;
}

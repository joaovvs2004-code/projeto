// Marcha do raio, normal, oclusão e sombra suave para a função map() da cena (vec2: distância, material).
#ifndef TMAX
#define TMAX 60.0
#endif
#ifndef STEPS
#define STEPS 180
#endif
#ifndef EPS
#define EPS 0.0004
#endif
float mapD(vec3 p){ return map(p).x; }
vec2 march(vec3 ro, vec3 rd){
  float t = 0.0;
  for (int i=0;i<STEPS;i++){
    vec2 h = map(ro + rd*t);
    if (h.x < EPS*t + 0.0002) return vec2(t, h.y);
    t += h.x*0.8;
    if (t > TMAX) break;
  }
  return vec2(-1.0, 0.0);
}
vec3 calcNormal(vec3 p, float t){
  vec2 k = vec2(1.,-1.); float h = 0.0006 + 0.0004*t;
  return normalize(k.xyy*mapD(p+k.xyy*h) + k.yyx*mapD(p+k.yyx*h) + k.yxy*mapD(p+k.yxy*h) + k.xxx*mapD(p+k.xxx*h));
}
float calcAO(vec3 p, vec3 n, float sc){
  float o=0., s=1.;
  for(int i=0;i<5;i++){ float h = sc*(0.02 + 0.12*float(i)); float d = mapD(p + n*h); o += (h-d)*s; s*=0.7; }
  return clamp(1.-1.8*o/sc, 0., 1.);
}
float softShadow(vec3 ro, vec3 rd, float tmax, float k){
  float res = 1.0, t = 0.05 + 0.02*gJit, ph = 1e10;
  for (int i=0;i<48;i++){
    float h = mapD(ro + rd*t);
    if (h < 0.0005) return 0.0;
    float y = min(h*h/(2.0*ph), 0.6*h); float dd = sqrt(max(h*h - y*y, 0.0));   // limita y: saltos do SDF não viram sombra falsa
    res = min(res, k*dd/max(0.001, t - y));
    ph = h; t += clamp(h, 0.01, 0.5);
    if (res < 0.004 || t > tmax) break;
  }
  res = clamp(res, 0., 1.);
  return res*res*(3.0 - 2.0*res);
}

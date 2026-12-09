#include "common"
#include "lowpoly"
#include "homem"
#define TMAX 60.0
#define STEPS 160
#define EPS 0.0005
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  vec2 h = homem(p); if (h.x < r.x) r = h;
  vec2 tr = sdTree(p - vec3(-2.5, 0., -3.0), 1.6, 1.0); if (tr.x < r.x) r = tr;
  vec2 pn = sdPine(p - vec3(2.8, 0., -4.0), 1.8, 2.0); if (pn.x < r.x) r = pn;
  return r;
}
#include "light"
#include "lplight"
void main(){
  vec2 fc = gl_FragCoord.xy; gJit = hash12(fc + fract(T*3.7)*91.0);
  homemSetup();
  vec3 rd = camRay(fc); vec3 ro = gRo;
  vec2 hit = march(ro, rd);
  vec3 col = skyCol(rd);
  if (hit.x > 0.) {
    vec3 p = ro + rd*hit.x; vec3 n = calcNormal(p, hit.x); float m = hit.y;
    vec3 alb = vec3(0.45, 0.75, 0.25);
    if (m == 1.0) alb = mix(vec3(0.42, 0.72, 0.22), vec3(0.50, 0.80, 0.28), hash12(floor(p.xz*1.5)));
    else if (m == 40.0) alb = vec3(0.45, 0.28, 0.14);
    else if (m == 41.0) alb = vec3(0.30, 0.68, 0.18);
    else if (m == 42.0) alb = vec3(0.42, 0.78, 0.20);
    else if (m == 43.0) alb = vec3(0.18, 0.52, 0.22);
    else if (m >= 20.0) alb = homemAlb(m, p, n);
    col = lpLight(p, n, alb, 0.35);
    col = mix(col, skyCol(rd), 1.0 - exp(-hit.x*0.006));
  }
  O = lpFinish(col, fc);
}

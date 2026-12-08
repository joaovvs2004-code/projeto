#include "common"
// Avião comercial em cruzeiro acima de um mar de nuvens ao entardecer. As nuvens correm por baixo (o avião segue voando).
// Luzes de navegação: vermelha na ponta esquerda, verde na direita, estrobos brancos e farol vermelho piscando.
uniform vec3 plPos;
uniform vec3 plRot;      // arfagem, guinada, rolagem
uniform vec3 sunDir;
uniform float cloudY;
uniform float speed;
uniform float sunWarm;
uniform float hazeRed;   // para a cena da "imaginação"

#define TMAX 40.0
#include "aviao"
mat3 PR;
vec2 map(vec3 p){
  vec3 q = (p - plPos)*PR;
  float d = airliner(q);
  return vec2(d, gPart);
}
#include "light"

vec3 sky(vec3 rd){
  float y = rd.y;
  vec3 top = vec3(0.04, 0.10, 0.30), hor = mix(vec3(1.0, 0.52, 0.22), vec3(1.0, 0.30, 0.12), hazeRed);
  vec3 c = mix(hor, mix(vec3(0.55,0.42,0.50), top, smoothstep(0.06, 0.30, y)), smoothstep(-0.01, 0.10, y));
  float s = max(dot(rd, sunDir), 0.0);
  c += vec3(1.0, 0.65, 0.35)*pow(s, 8.0)*0.8*sunWarm + vec3(1.0, 0.85, 0.6)*pow(s, 120.0)*2.0 + vec3(1.0, 0.95, 0.85)*smoothstep(0.9993, 0.9997, s)*20.0;
  // nuvens altas e torres no horizonte
  float az = atan(rd.x, rd.z);
  float band = fbm2(vec2(az*3.0, y*14.0) + vec2(T*0.01, 0.)) ;
  float tower = smoothstep(0.08 + 0.18*fbm2(vec2(az*1.6, 1.3)), 0.0, y) * smoothstep(-0.05, 0.0, y);
  c = mix(c, mix(vec3(0.85, 0.55, 0.45), vec3(1.0, 0.8, 0.6), pow(s, 3.0)), tower*smoothstep(0.45, 0.65, band)*0.8);
  return c;
}
float cloudH(vec2 xz){ return fbm2(xz*0.11 + vec2(0.0, T*speed*0.11))*3.2 + fbm2(xz*0.45 + vec2(3.1, T*speed*0.45))*0.5; }
// mar de nuvens: campo de alturas marchado só para raios que descem
vec4 clouds(vec3 ro, vec3 rd){
  if (rd.y > -0.002) return vec4(0.);
  float top = cloudY + 3.8;
  float t = (top - ro.y)/rd.y; if (t < 0.) t = 0.;
  float tEnd = min((cloudY - ro.y)/rd.y, 240.0);
  for (int i=0;i<70;i++){
    vec3 p = ro + rd*t;
    float h = p.y - (cloudY + cloudH(p.xz));
    if (h < 0.02) {
      float e = 0.15;
      vec3 n = normalize(vec3(cloudH(p.xz - vec2(e,0.)) - cloudH(p.xz + vec2(e,0.)), 2.0*e, cloudH(p.xz - vec2(0.,e)) - cloudH(p.xz + vec2(0.,e))));
      float hh = (p.y - cloudY)/3.8;
      float dif = clamp(dot(n, sunDir)*0.8 + 0.25, 0., 1.);
      vec3 c = mix(vec3(0.10, 0.12, 0.26), vec3(1.0, 0.74, 0.50), clamp(hh*0.55 + dif*0.6, 0., 1.))*0.9;
      c *= 0.45 + 0.55*smoothstep(0.0, 0.9, hh);
      c += vec3(1.0, 0.55, 0.3)*pow(max(dot(rd, sunDir), 0.), 5.0)*0.35*smoothstep(0.3, 0.9, hh);
      c = mix(c, c*vec3(1.2, 0.55, 0.4), hazeRed*0.6);
      return vec4(c, t);
    }
    t += max(h*0.45, 0.04 + t*0.004);
    if (t > tEnd) break;
  }
  return vec4(0.);
}

void main(){
  vec2 fc = gl_FragCoord.xy; gJit = hash12(fc + fract(T*3.7)*91.0);
  vec3 rd = camRay(fc); vec3 ro = gRo;
  PR = rotY(plRot.y)*rotX(plRot.x)*rotZ(plRot.z);
  vec3 bgc = sky(rd);
  vec4 cl = clouds(ro, rd);
  if (cl.w > 0.) bgc = mix(cl.rgb, sky(normalize(vec3(rd.x, 0.02, rd.z))), smoothstep(30.0, 220.0, cl.w));
  vec3 col = bgc;
  vec2 h = march(ro, rd);
  float tHit = 1e4;
  if (h.x > 0.) {
    tHit = h.x;
    vec3 p = ro + rd*h.x; vec3 n = calcNormal(p, h.x);
    vec3 q = (p - plPos)*PR; vec3 nq = n*PR;
    float rough, emis; vec3 alb = airlinerAlbedo(q, nq, h.y, rough, emis);
    vec3 v = -rd;
    float sh = softShadow(p + n*0.01, sunDir, 8.0, 10.0);
    float ao = calcAO(p, n, 0.5);
    float dif = max(dot(n, sunDir), 0.0);
    vec3 sunC = mix(vec3(1.0, 0.9, 0.8), vec3(1.0, 0.72, 0.48), sunWarm)*3.6;
    col = alb*(sunC*dif*sh + vec3(0.22, 0.30, 0.50)*(0.5 + 0.5*n.y)*0.55*ao + vec3(0.9, 0.7, 0.55)*max(-n.y, 0.)*0.45*ao);
    vec3 r = reflect(rd, n);
    col += sky(r)*fres(n, v, 0.04)*0.5*ao + sunC*ggx(n, v, sunDir, rough)*sh;
    col += vec3(1.0, 0.8, 0.5)*emis;
    col = mix(col, col*vec3(1.1, 0.6, 0.45), hazeRed*0.4);
    float fogT = 1.0 - exp(-0.004*h.x); col = mix(col, bgc, fogT*0.3);
  }
  // luzes de navegação e estrobos
  vec3 L = vec3(-2.88, -0.02, -0.98)*transpose(PR) + plPos; vec3 Rr = vec3(2.88, -0.02, -0.98)*transpose(PR) + plPos;
  vec3 B = vec3(0.0, 0.35, 0.4)*transpose(PR) + plPos; vec3 Bb = vec3(0.0, -0.36, 0.2)*transpose(PR) + plPos;
  vec3 Tl = vec3(0.0, 0.25, -3.12)*transpose(PR) + plPos;
  float strobe = step(0.92, fract(T*1.1)) + step(0.92, fract(T*1.1 - 0.12));
  float beacon = pow(max(sin(T*6.0), 0.0), 6.0);
  col += vec3(1.0, 0.08, 0.05)*glowPt(ro, rd, L, tHit, 140.0)*1.6 + vec3(0.1, 1.0, 0.35)*glowPt(ro, rd, Rr, tHit, 140.0)*1.6;
  col += vec3(1.0)*(glowPt(ro, rd, L + vec3(0.,0.,-0.05), tHit, 60.0) + glowPt(ro, rd, Rr + vec3(0.,0.,-0.05), tHit, 60.0))*strobe*2.5;
  col += vec3(1.0, 0.1, 0.05)*(glowPt(ro, rd, B, tHit, 120.0) + glowPt(ro, rd, Bb, tHit, 120.0))*beacon*2.0 + vec3(1.0)*glowPt(ro, rd, Tl, tHit, 160.0)*0.8;
  O = finish(col, fc);
}

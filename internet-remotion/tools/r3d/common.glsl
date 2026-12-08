#version 300 es
// Base comum das cenas 3D (raymarching): ruído, primitivas SDF, câmera, tonemapping e acabamento de filme.
precision highp float;
precision highp int;
out vec4 O;

uniform vec2 R;          // resolução
uniform float T;         // tempo local da cena (s)
uniform vec3 camPos;
uniform vec3 camTgt;
uniform float camRoll;
uniform float focal;
uniform vec2 shake;
uniform float expo;
uniform float fade;

#define PI 3.14159265
#define TAU 6.2831853

float gJit;

// ---------------- ruído ----------------
float hash11(float p){ p = fract(p*.1031); p *= p+33.33; p *= p+p; return fract(p); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float hash13(vec3 p3){ p3 = fract(p3*.1031); p3 += dot(p3, p3.zyx+31.32); return fract((p3.x+p3.y)*p3.z); }
vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); p3 += dot(p3, p3.yzx+33.33); return fract((p3.xx+p3.yz)*p3.zy); }
vec3 hash33(vec3 p3){ p3 = fract(p3*vec3(.1031,.1030,.0973)); p3 += dot(p3, p3.yxz+33.33); return fract((p3.xxy+p3.yxx)*p3.zyx); }
float noise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),f.x), mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),f.x), mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float noise2(vec2 x){
  vec2 i = floor(x); vec2 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(hash12(i), hash12(i+vec2(1,0)), f.x), mix(hash12(i+vec2(0,1)), hash12(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5;} return s; }
float fbm3(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<3;i++){ s+=a*noise(p); p=p*2.07+vec3(5.1,1.3,7.7); a*=0.5;} return s; }
float fbm2(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*noise2(p); p=p*2.03+vec2(1.7,9.2); a*=0.5;} return s; }

// ---------------- transformações ----------------
mat3 rotX(float a){float c=cos(a),s=sin(a);return mat3(1,0,0, 0,c,s, 0,-s,c);}
mat3 rotY(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s, 0,1,0, s,0,c);}
mat3 rotZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0, -s,c,0, 0,0,1);}
mat2 rot2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}

// ---------------- primitivas SDF ----------------
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.0)/k; return min(a,b)-h*h*k*0.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float sdBox(vec3 p, vec3 b){ vec3 q = abs(p)-b; return length(max(q,0.0)) + min(max(q.x,max(q.y,q.z)),0.0); }
float sdRBox(vec3 p, vec3 b, float r){ vec3 q = abs(p)-b+r; return length(max(q,0.0)) + min(max(q.x,max(q.y,q.z)),0.0) - r; }
float sdBox2(vec2 p, vec2 b){ vec2 q = abs(p)-b; return length(max(q,0.0)) + min(max(q.x,q.y),0.0); }
float sdSph(vec3 p, float r){ return length(p)-r; }
float sdEll(vec3 p, vec3 r){ float k0=length(p/r); float k1=length(p/(r*r)); return k0*(k0-1.0)/k1; }
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-r; }
float sdCylY(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h); return min(max(d.x,d.y),0.0) + length(max(d,0.0)); }
float sdCylZ(vec3 p, float r, float h){ return sdCylY(p.xzy, r, h); }
float sdCylX(vec3 p, float r, float h){ return sdCylY(p.yxz, r, h); }
float sdRCylY(vec3 p, float r, float h, float rr){ vec2 d = vec2(length(p.xz)-r+rr, abs(p.y)-h+rr); return min(max(d.x,d.y),0.0) + length(max(d,0.0)) - rr; }
float sdTorus(vec3 p, vec2 t){ vec2 q = vec2(length(p.xz)-t.x, p.y); return length(q)-t.y; }
// cone arredondado entre a e b com raios r1 e r2
float sdRC(vec3 p, vec3 a, vec3 b, float r1, float r2){
  vec3 ba = b-a; float l2 = dot(ba,ba); float rr = r1-r2; float a2 = l2-rr*rr; float il2 = 1.0/l2;
  vec3 pa = p-a; float y = dot(pa,ba); float z = y-l2; vec3 xv = pa*l2-ba*y; float x2 = dot(xv,xv);
  float y2 = y*y*l2; float z2 = z*z*l2; float k = sign(rr)*rr*rr*x2;
  if (sign(z)*a2*z2 > k) return sqrt(x2+z2)*il2-r2;
  if (sign(y)*a2*y2 < k) return sqrt(x2+y2)*il2-r1;
  return (sqrt(x2*a2*il2)+y*rr)*il2-r1;
}
vec2 opU(vec2 a, vec2 b){ return a.x < b.x ? a : b; }

// ---------------- luz ----------------
float ggx(vec3 n, vec3 v, vec3 l, float r){
  vec3 h = normalize(v+l); float nh = max(dot(n,h),0.); float a = r*r; float a2=a*a;
  float dd = nh*nh*(a2-1.)+1.; float D = a2/(PI*dd*dd);
  float nl = max(dot(n,l),0.), nv = max(dot(n,v),0.02);
  float k = a*0.5; float G = nl/(nl*(1.-k)+k) * nv/(nv*(1.-k)+k);
  float F = 0.04 + 0.96*pow(1.0-max(dot(h,v),0.),5.0);
  return D*G*F/(4.*nv);
}
float fres(vec3 n, vec3 v, float f0){ return f0 + (1.0-f0)*pow(1.0-max(dot(n,v),0.0), 5.0); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0., 1.); }
// brilho de um ponto de luz visto pela câmera (halo), respeitando o que está na frente
float glowPt(vec3 ro, vec3 rd, vec3 c, float tHit, float k){
  float s = dot(c - ro, rd); if (s < 0.0 || s > tHit + 0.05) return 0.0;
  float h = length(ro + rd*s - c);
  float r = max(1.0/k, s*1.6/(focal*R.y));   // nunca menor que ~1,5 pixel
  return 1.0/(1.0 + h*h/(r*r));
}
// distância entre o raio e um segmento (para linhas de luz) — devolve (distância, profundidade no raio, parâmetro no segmento)
vec3 raySeg(vec3 ro, vec3 rd, vec3 a, vec3 b){
  vec3 ba = b-a, oa = ro-a; float d = dot(rd, ba), e = dot(ba, ba), f = dot(rd, oa), g = dot(ba, oa);
  float den = e - d*d; float s = den > 1e-6 ? clamp((g - d*f)/den, 0.0, 1.0) : 0.0;
  float t = max(dot(a + ba*s - ro, rd), 0.0);
  s = clamp(dot(ro + rd*t - a, ba)/e, 0.0, 1.0);
  return vec3(length(ro + rd*t - (a + ba*s)), t, s);
}

// ---------------- câmera e acabamento ----------------
vec3 gRo;
vec3 camRay(vec2 fc){
  vec2 uv = (fc - 0.5*R)/R.y;
  uv = rot2(-camRoll)*uv;
  gRo = camPos + vec3(shake, 0.);
  vec3 fw = normalize(camTgt - camPos);
  vec3 rt = normalize(cross(fw, vec3(0,1,0)));
  vec3 up = cross(rt, fw);
  return normalize(uv.x*rt + uv.y*up + focal*fw);
}
vec4 finish(vec3 col, vec2 fc){
  col *= expo;
  col = aces(col);
  col = pow(col, vec3(1.0/2.2));
  vec2 v = fc/R - 0.5;
  col *= clamp(1.0 - 1.05*dot(v*vec2(1.2,0.9), v*vec2(1.2,0.9)), 0., 1.);
  col += (hash12(fc + fract(T*7.31)*517.0) - 0.5) * 0.016;
  col *= fade;
  return vec4(clamp(col, 0., 1.), 1.);
}

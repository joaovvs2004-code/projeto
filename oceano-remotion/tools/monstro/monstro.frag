#version 300 es
// Criatura abissal do gancho (0–3 s). Renderizada por raymarching, só com matemática:
// cabeça com mandíbula articulada, fileiras de presas translúcidas, olhos múltiplos que brilham,
// chifres, espinhos, isca bioluminescente que ilumina a cena, pele molhada com escamas, névoa e neve marinha.
precision highp float;
precision highp int;
out vec4 O;

uniform vec2 R;
uniform float T;
uniform vec3 camPos;
uniform vec3 camTgt;
uniform float camRoll;
uniform float focal;
uniform vec3 headPos;
uniform vec3 headRot;
uniform float jaw;
uniform float eyeMain;
uniform vec4 eyeSmall;
uniform float pupil;
uniform float lureI;
uniform vec3 lureOff;
uniform float photo;
uniform float expo;
uniform float fade;
uniform vec2 shake;
uniform float focusD;
uniform float lidOpen;
uniform float throat;
uniform float farEyes;
uniform vec2 barbSw;

#define PI 3.14159265

mat3 HR;
vec3 camL;
vec3 bulbL;
float cj, sj;
float gMat;
float gSide;

const vec3 EM  = vec3(0.50, 0.335, 0.925);
const vec3 ES0 = vec3(0.27, 0.575, 0.905);
const vec3 ES1 = vec3(0.80, 0.470, 0.610);
const vec3 ES2 = vec3(0.13, 0.715, 0.760);
const vec3 ES3 = vec3(0.62, 0.700, 0.470);
const float RM = 0.112;
const vec4 RS = vec4(0.046, 0.054, 0.036, 0.042);
const vec3 HJ = vec3(0.0, -0.08, -0.70);

// ---------------- utilidades ----------------
float hash13(vec3 p3){ p3 = fract(p3*.1031); p3 += dot(p3, p3.zyx+31.32); return fract((p3.x+p3.y)*p3.z); }
vec3 hash33(vec3 p3){ p3 = fract(p3*vec3(.1031,.1030,.0973)); p3 += dot(p3, p3.yxz+33.33); return fract((p3.xxy+p3.yxx)*p3.zyx); }
float hash11(float p){ p = fract(p*.1031); p *= p+33.33; p *= p+p; return fract(p); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }

float noise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),f.x),
                 mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),f.x),
                 mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5;} return s; }
float fbm3(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<3;i++){ s+=a*noise(p); p=p*2.07+vec3(5.1,1.3,7.7); a*=0.5;} return s; }

vec2 voro(vec3 x){
  vec3 i=floor(x), f=fract(x); float f1=8., f2=8.;
  for(int k=-1;k<=1;k++) for(int j=-1;j<=1;j++) for(int l=-1;l<=1;l++){
    vec3 g=vec3(l,j,k); vec3 r=g+hash33(i+g)-f; float d=dot(r,r);
    if(d<f1){f2=f1;f1=d;} else if(d<f2) f2=d;
  }
  return vec2(sqrt(f1),sqrt(f2));
}

mat3 rotX(float a){float c=cos(a),s=sin(a);return mat3(1,0,0, 0,c,s, 0,-s,c);}
mat3 rotY(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s, 0,1,0, s,0,c);}
mat3 rotZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0, -s,c,0, 0,0,1);}

float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.0)/k; return min(a,b)-h*h*k*0.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float sdEll(vec3 p, vec3 r){ float k0=length(p/r); float k1=length(p/(r*r)); return k0*(k0-1.0)/k1; }
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-r; }
float sdRC(vec3 p, vec3 a, vec3 b, float r1, float r2){
  vec3 ba = b - a; float l2 = dot(ba,ba); float rr = r1 - r2; float a2 = l2 - rr*rr; float il2 = 1.0/l2;
  vec3 pa = p - a; float y = dot(pa,ba); float z = y - l2;
  vec3 xv = pa*l2 - ba*y; float x2 = dot(xv,xv); float y2 = y*y*l2; float z2 = z*z*l2;
  float k = sign(rr)*rr*rr*x2;
  if( sign(z)*a2*z2 > k ) return sqrt(x2 + z2)*il2 - r2;
  if( sign(y)*a2*y2 < k ) return sqrt(x2 + y2)*il2 - r1;
  return (sqrt(x2*a2*il2)+y*rr)*il2 - r1;
}

vec3 jawSpace(vec3 q){ vec2 yz = q.yz - HJ.yz; return vec3(q.x, cj*yz.x + sj*yz.y + HJ.y, -sj*yz.x + cj*yz.y + HJ.z); }

// ---------------- forma ----------------
float upperHead(vec3 q){
  vec3 qa=vec3(abs(q.x),q.yz);
  float d = sdEll(q-vec3(0.,0.30,-0.50), vec3(1.00,0.80,1.45));
  d = smin(d, sdEll(q-vec3(0.,0.06,0.32), vec3(0.86,0.36,1.08)), 0.38);
  d = smin(d, sdCap(q, vec3(0.,0.96,-0.25), vec3(0.,0.50,0.92), 0.065), 0.14);
  d = smin(d, sdCap(qa, vec3(0.18,0.50,0.97), vec3(0.82,0.63,0.52), 0.072), 0.09);
  d = smin(d, sdEll(qa-vec3(0.86,0.10,0.18), vec3(0.30,0.22,0.45)), 0.18);
  d = smin(d, sdCap(qa, vec3(0.62,0.08,0.86), vec3(0.98,0.18,0.10), 0.06), 0.12);
  d = smax(d, -sdEll(qa-vec3(0.17,0.30,1.20), vec3(0.055,0.035,0.08)), 0.03);
  d = smax(d, -0.10 - q.y, 0.05);
  return d;
}
float lowerJaw(vec3 j){
  float d = sdEll(j-vec3(0.,-0.26,0.20), vec3(1.02,0.30,1.06));
  d = smin(d, sdEll(j-vec3(0.,-0.40,0.95), vec3(0.45,0.22,0.30)), 0.20);
  vec3 ja = vec3(abs(j.x), j.yz);
  d = smin(d, sdCap(ja, vec3(0.55,-0.42,0.80), vec3(1.0,-0.36,0.05), 0.07), 0.12);
  d = smax(d, j.y + 0.12, 0.05);
  return d;
}
// pálpebras: casca sobre o olho, inclinada para o focinho (expressão de raiva)
float lids(vec3 qa){
  vec3 le = qa - EM;
  float shell = length(le) - (RM + 0.022);
  vec3 nu = normalize(vec3(-0.50, 1.0, 0.22));
  vec3 nl = normalize(vec3(0.25, -1.0, 0.20));
  float cu = mix(-0.075, 0.020, lidOpen);
  float cl = mix(-0.010, 0.058, lidOpen);
  float du = max(shell, cu - dot(le, nu));
  float dl = max(shell, cl - dot(le, nl));
  return min(du, dl);
}

// fileira de dentes ao longo de uma borda elíptica
float teeth(vec3 p, float yb, float dir, float rx, float rz, float z0, float stp, float sd, float big, float sc, float lb){
  vec2 u = vec2(p.x/rx, (p.z-z0)/rz);
  float th = atan(u.x, u.y);
  float c0 = floor(th/stp + 0.5);
  float d = 1e5;
  for(int k=-1;k<=1;k++){
    float c = c0 + float(k);
    if (abs(c*stp) > 1.36) continue;
    float h1 = hash11(c*7.13+sd), h2 = hash11(c*3.71+sd+5.), h3 = hash11(c*1.97+sd+9.);
    float tc = c*stp + (h3-0.5)*0.35*stp;
    vec3 nO = normalize(vec3(sin(tc)/rx, 0., cos(tc)/rz));
    vec3 b = vec3(rx*sin(tc), yb, z0 + rz*cos(tc)) - nO*0.05;
    float L = (0.17 + 0.27*h1)*sc;
    float r0 = (0.020 + 0.014*h2)*sc;
    float fang = 1.0 - step(0.5, abs(abs(c) - big));
    L = mix(L, 0.60*sc, fang); r0 = mix(r0, 0.046*sc, fang);
    L *= 1.0 - 0.35*smoothstep(0.9, 1.36, abs(tc));
    float lean = (h2-0.4)*0.55 + lb;
    vec3 up = vec3(0., dir, 0.);
    // presa curva: base -> 40% -> 75% -> ponta, com raio que afina devagar e depois vira agulha
    vec3 a = b - up*0.06;
    vec3 m1 = b + up*L*0.40 + nO*L*(0.07 + lean*0.45);
    vec3 m2 = b + up*L*0.75 + nO*L*(0.06 + lean*0.65);
    vec3 e  = b + up*L + nO*L*(lean*0.55 - 0.10);
    d = min(d, sdRC(p, a, m1, r0, r0*0.74));
    d = min(d, sdRC(p, m1, m2, r0*0.74, r0*0.38));
    d = min(d, sdRC(p, m2, e, r0*0.38, 0.0018));
  }
  return d;
}

float horn(vec3 qa){
  vec3 p0=vec3(0.86,0.52,-0.12), p1=vec3(1.40,0.80,-0.42), p2=vec3(1.82,1.24,-0.52), p3=vec3(1.93,1.74,-0.30), p4=vec3(1.78,2.10,0.08);
  float d = sdRC(qa,p0,p1,0.21,0.15);
  d = min(d, sdRC(qa,p1,p2,0.15,0.10));
  d = min(d, sdRC(qa,p2,p3,0.10,0.055));
  d = min(d, sdRC(qa,p3,p4,0.055,0.005));
  // espinhos curtos na sobrancelha
  d = min(d, sdRC(qa, vec3(0.34,0.62,0.86), vec3(0.40,0.86,0.96), 0.035, 0.003));
  d = min(d, sdRC(qa, vec3(0.58,0.67,0.72), vec3(0.70,0.94,0.78), 0.040, 0.003));
  d = min(d, sdRC(qa, vec3(0.80,0.63,0.54), vec3(1.00,0.86,0.52), 0.040, 0.003));
  return d;
}
float crest(vec3 q){
  if (abs(q.x) > 0.25) return 1e5;
  float d = 1e5;
  for (int i=0;i<5;i++){
    float fi = float(i);
    float z = 0.15 - fi*0.48;
    float zz = (z+0.45)/1.45; float y = 0.30 + 0.80*sqrt(max(1.0-zz*zz,0.0)) - 0.06;
    float L = 0.24 + 0.30*sin((fi+0.5)/5.0*PI);
    vec3 b = vec3(0., y, z); vec3 tp = b + vec3(0., L, -0.38*L/0.5);
    d = min(d, sdRC(q, b, tp, 0.055, 0.004));
  }
  return d;
}
float frill(vec3 qa){
  float d = 1e5;
  vec3 b = vec3(0.92, 0.02, -0.40);
  d = min(d, sdRC(qa, b, vec3(1.50, 0.30, -1.05), 0.085, 0.006));
  d = min(d, sdRC(qa, b+vec3(0.02,-0.16,0.04), vec3(1.42, -0.36, -0.95), 0.075, 0.006));
  return d;
}
vec3 bez3(vec3 a, vec3 b, vec3 c, vec3 e, float s){ vec3 ab=mix(a,b,s), bc=mix(b,c,s), ce=mix(c,e,s); return mix(mix(ab,bc,s), mix(bc,ce,s), s); }
// barbilhões pendurados no queixo (no espaço da mandíbula)
float barbels(vec3 j, out float tipd){
  float d = 1e5; tipd = 1e5;
  for (int k=0;k<3;k++){
    float sx = k==0 ? 1.0 : k==1 ? -1.0 : 0.0;
    float sw = k==0 ? barbSw.x : k==1 ? barbSw.y : 0.5*(barbSw.x - barbSw.y);
    float lk = k==0 ? 1.0 : k==1 ? 0.82 : 1.18;
    vec3 a = vec3(sx*0.24, -0.52, 0.96 + (k==2 ? 0.12 : 0.0));
    vec3 b = a + vec3(sx*0.20 + sw*0.25, -0.42*lk, 0.22);
    vec3 c = a + vec3(-sx*0.14 + sw*0.65 - (k==2 ? 0.15 : 0.0), -0.92*lk, 0.06);
    vec3 e = a + vec3(sx*0.22 + sw*1.0 + (k==2 ? 0.12 : 0.0), -1.32*lk, -0.08);
    vec3 pr = a;
    for (int i=1;i<=7;i++){ float s = float(i)/7.0; vec3 pn = bez3(a,b,c,e,s); d = min(d, sdCap(j, pr, pn, mix(0.020, 0.004, s))); pr = pn; }
    tipd = min(tipd, length(j - e) - 0.022);
  }
  return d;
}
vec3 bez(vec3 a, vec3 b, vec3 c, float s){ return mix(mix(a,b,s), mix(b,c,s), s); }
float lureStalk(vec3 q){
  vec3 a = vec3(0.04, 1.00, 0.30), b = vec3(0.24, 1.80, 1.20), c = bulbL;
  float d = 1e5; vec3 pr = a;
  for (int i=1;i<=5;i++){ float s = float(i)/5.0; vec3 pn = bez(a,b,c,s); d = min(d, sdCap(q, pr, pn, mix(0.030, 0.011, s))); pr = pn; }
  return d;
}
// fios de muco entre as mandíbulas
float slime(vec3 q){
  float d = 1e5;
  for (int i=0;i<3;i++){
    float fi = float(i);
    float x = (fi-1.0)*0.36 + 0.07;
    float tc = asin(clamp(x/0.80, -1., 1.));
    vec3 a = vec3(x, -0.12, 0.30 + 0.80*cos(tc) - 0.12);
    // ponto da mandíbula de baixo, levado do espaço da mandíbula para o da cabeça
    vec3 jb = vec3(x*0.98, -0.13, 0.17 + 0.78*cos(tc) - 0.14);
    vec2 yz = jb.yz - HJ.yz; vec3 b = vec3(jb.x, cj*yz.x - sj*yz.y + HJ.y, sj*yz.x + cj*yz.y + HJ.z);
    float sag = 0.05 + 0.10*jaw;
    vec3 m = mix(a,b,0.5) - vec3(0., sag, -0.02);
    float r = mix(0.010, 0.0045, smoothstep(0.1, 0.6, jaw)) * (0.7 + 0.5*hash11(fi*3.3));
    d = min(d, min(sdCap(q, a, m, r), sdCap(q, m, b, r)));
  }
  return d;
}

float map(vec3 q){
  vec3 qa = vec3(abs(q.x), q.yz);
  vec3 j = jawSpace(q);
  float dh = upperHead(q);
  float dl = lowerJaw(j);
  float d = smin(dh, dl, 0.10);
  d = smax(d, -(length(qa-EM)-RM-0.022), 0.03);
  d = smin(d, lids(qa), 0.05);
  d = smax(d, -(length(qa-ES0)-RS.x-0.016), 0.02);
  d = smax(d, -(length(qa-ES1)-RS.y-0.016), 0.02);
  d = smin(d, sdEll(q-vec3(0.,0.12,-2.9), vec3(1.40,1.08,2.8)), 0.6);
  float mat = 1.0;
  float db = 1e5;
  if (q.y > 0.35) db = min(horn(qa), crest(q));
  if (qa.x > 0.85 && q.z < 0.2) db = min(db, frill(qa));
  float dd = smin(d, db, 0.07);
  if (db < d) mat = 6.0;
  d = dd;
  if (q.y > -1.0 && q.y < 0.7 && length(q.xz-vec2(0.,0.25)) < 1.45) {
    float dt = teeth(q, -0.10, -1., 0.82, 0.90, 0.30, 0.17, 1.0, 2., 1.0, 0.0);
    dt = min(dt, teeth(j, -0.12, 1., 0.86, 0.90, 0.20, 0.20, 7.0, 1., 1.0, 0.08));
    dt = min(dt, teeth(q, -0.10, -1., 0.64, 0.70, 0.24, 0.24, 13.0, 9., 0.6, -0.6));
    if (dt < d) { d = dt; mat = 2.0; }
  }
  if (q.z > 0.4 && q.y > 0.15 && qa.x < 1.0) {
    float de = length(qa-EM) - RM;
    if (de < d) { d = de; mat = 3.0; }
    float ds = min(min(length(qa-ES0)-RS.x, length(qa-ES1)-RS.y), min(length(qa-ES2)-RS.z, length(qa-ES3)-RS.w));
    if (ds < d) { d = ds; mat = 4.0; }
  }
  if (q.y > 0.4 && q.x > -0.3 && q.x < 0.9 && q.z > 0.1) {
    float dsk = lureStalk(q);
    if (dsk < d) { d = dsk; mat = 1.0; }
  }
  float dbu = length(q - bulbL) - 0.055;
  if (dbu < d) { d = dbu; mat = 5.0; }
  gMat = mat;
  return d;
}
float mapS(vec3 q){ return map(q); }

vec3 calcNormal(vec3 p){
  const vec2 k = vec2(1.,-1.); const float h = 0.0018;
  return normalize(k.xyy*mapS(p+k.xyy*h) + k.yyx*mapS(p+k.yyx*h) + k.yxy*mapS(p+k.yxy*h) + k.xxx*mapS(p+k.xxx*h));
}
float calcAO(vec3 p, vec3 n){ float o=0., s=1.; for(int i=0;i<5;i++){ float h = 0.015 + 0.075*float(i); float d = mapS(p + n*h); o += (h-d)*s; s*=0.72;} return clamp(1.-2.2*o,0.,1.); }
float gJit;
float softShadow1(vec3 ro, vec3 rd, float tmax, float jit){
  // penumbra estimada entre amostras (triangulação) e só para oclusores afastados da superfície
  float res = 1.0, t = 0.02 + 0.012*jit, ph = 1e10;
  for (int i=0;i<56;i++){
    float h = mapS(ro + rd*t);
    if (h < 0.0006) return 0.0;
    float y = h*h/(2.0*ph); float dd = sqrt(max(h*h - y*y, 0.0));
    if (t > 0.07) res = min(res, 10.0*dd/max(0.001, t - y));
    ph = h; t += clamp(h, 0.006, 0.09);
    if (res < 0.003 || t > tmax) break;
  }
  res = clamp(res, 0., 1.);
  return res*res*(3.0 - 2.0*res);
}
// na penumbra, mais duas amostras com deslocamentos diferentes (tira o chuvisco sem criar faixas)
float softShadow(vec3 ro, vec3 rd, float tmax){
  float a = softShadow1(ro, rd, tmax, gJit);
  if (a < 0.015 || a > 0.985) return a;
  float b = softShadow1(ro, rd, tmax, fract(gJit + 0.333));
  float c = softShadow1(ro, rd, tmax, fract(gJit + 0.667));
  return (a + b + c)/3.0;
}

float march(vec3 ro, vec3 rd, out float mat){
  vec3 bc = vec3(0.,0.10,-0.8); float br = 4.6;
  vec3 oc = ro - bc; float b = dot(oc, rd); float c = dot(oc,oc) - br*br; float h = b*b - c;
  mat = 0.;
  if (h < 0.) return -1.;
  h = sqrt(h); float t = max(-b - h, 0.0); float tmax = -b + h;
  for (int i=0;i<200;i++){
    float d = map(ro + rd*t);
    if (d < 0.00022*t) { mat = gMat; return t; }
    t += d*0.85;
    if (t > tmax) break;
  }
  return -1.;
}

// ---------------- material e luz ----------------
float skinH(vec3 x, out float cr){
  vec3 w = x + 0.30*vec3(fbm3(x*2.0), fbm3(x*2.0+7.1), fbm3(x*2.0+3.3));
  vec2 v = voro(w*10.0);
  float leather = smoothstep(0.0, 0.16, v.y - v.x);
  float folds = 1.0 - abs(fbm3(w*vec3(3.5,10.0,3.5))*2.0 - 1.0);
  cr = leather;
  return 0.40*leather + 0.60*folds*folds;
}
float ggx(vec3 n, vec3 v, vec3 l, float r){
  vec3 h = normalize(v+l); float nh = max(dot(n,h),0.); float a = r*r; float a2=a*a;
  float dd = nh*nh*(a2-1.)+1.; float D = a2/(PI*dd*dd);
  float nl = max(dot(n,l),0.), nv = max(dot(n,v),0.02);
  float k = a*0.5; float G = nl/(nl*(1.-k)+k) * nv/(nv*(1.-k)+k);
  float F = 0.04 + 0.96*pow(1.0-max(dot(h,v),0.),5.0);
  return D*G*F/(4.*nv);
}

vec3 eyeColor(vec3 p, vec3 c, float r, vec3 base, float I){
  vec3 en = normalize(p - c);
  vec3 lk = normalize(camL - c);
  vec3 fw = normalize(vec3(sign(c.x)*0.30, 0.0, 1.0));
  lk = normalize(mix(fw, lk, 0.85));
  float ca = dot(en, lk);
  vec3 sv = normalize(cross(vec3(0,1,0), lk)); vec3 uv = cross(lk, sv);
  vec2 ep = vec2(dot(en, sv), dot(en, uv));
  float rr = length(ep);
  float front = smoothstep(-0.05, 0.15, ca);
  float iris = front * smoothstep(0.86, 0.78, rr);
  float pu = smoothstep(1.0, 0.80, length(ep/vec2(pupil, 0.70))) * front;
  float ang = atan(ep.y, ep.x);
  float streak = 0.55 + 0.45*noise(vec3(ang*7.0, rr*9.0, c.x*10.));
  vec3 ic = mix(base*vec3(1.0,1.25,1.6), base, smoothstep(0.05, 0.7, rr)) * streak;
  ic *= 1.0 + 1.2*smoothstep(0.20, 0.0, abs(length(ep/vec2(pupil*1.6+0.05, 0.86)) - 1.0));
  ic *= 1.0 - 0.75*smoothstep(0.45, 0.84, rr);
  ic *= 0.55 + 0.45*smoothstep(-0.6, 0.3, ep.y);
  return ic * iris * (1.0 - pu) * I;
}

vec3 shade(vec3 p, vec3 rd, float mat, out float alpha){
  alpha = 1.0;
  vec3 n = calcNormal(p);
  vec3 qa = vec3(abs(p.x), p.yz);
  vec3 j = jawSpace(p);
  bool inJaw = (mat < 1.5 || mat > 6.5) && lowerJaw(j) < upperHead(p);
  vec3 tp = inJaw ? j : p;
  vec3 V = -rd;
  vec3 alb = vec3(0.05); float rough = 0.32; float specK = 1.0; vec3 emi = vec3(0.); float trans = 0.0; float wrap = 0.2;

  if (mat < 1.5) {
    float cr; float h0 = skinH(tp, cr);
    float mouthPre = smoothstep(0.06, 0.0, abs(p.y + 0.10)) + smoothstep(0.06, 0.0, abs(j.y + 0.12));
    mouthPre *= smoothstep(1.05, 0.85, length(vec2(p.x/0.9, (p.z-0.25)/0.95)));
    float dmy; const float e = 0.006;
    float hx = skinH(tp+vec3(e,0,0), dmy), hy = skinH(tp+vec3(0,e,0), dmy), hz = skinH(tp+vec3(0,0,e), dmy);
    vec3 g = vec3(hx-h0, hy-h0, hz-h0)/e;
    if (inJaw) g = vec3(g.x, cj*g.y - sj*g.z, sj*g.y + cj*g.z);
    float crust = smoothstep(0.58, 0.70, fbm3(tp*2.2+10.)) * smoothstep(0.35, 0.85, p.y);
    float bs = (0.014 + 0.012*crust) * (1.0 - 0.85*clamp(mouthPre, 0., 1.));
    n = normalize(n - bs*(g - n*dot(g,n)));
    float m1 = fbm3(tp*1.4 + 4.0);
    alb = mix(vec3(0.032,0.036,0.042), vec3(0.10,0.098,0.096), smoothstep(0.35,0.72,m1));
    alb = mix(alb, vec3(0.15,0.15,0.14), smoothstep(0.66, 0.74, noise(tp*7.0+2.0))*0.6);
    alb *= 0.60 + 0.40*cr;
    alb = mix(alb, vec3(0.12,0.10,0.11), smoothstep(-0.15,-0.48,p.y)*0.55);
    alb = mix(alb, vec3(0.13,0.14,0.12)*(0.6+0.5*cr), crust);
    rough = mix(0.22, 0.75, crust) + 0.10*(1.0-cr);
    // interior da boca
    float pal = smoothstep(0.05, 0.0, abs(p.y + 0.10)) * step(n.y, -0.15);
    float nyj = cj*n.y - sj*n.z;
    float jt = smoothstep(0.05, 0.0, abs(j.y + 0.12)) * step(0.15, nyj);
    float deep = smoothstep(0.75, 0.25, length(vec2(p.x/0.9, (p.z-0.25)/0.95))) * step(-0.62, p.y) * step(p.y, 0.0) * step(-0.15, j.y);
    float mouth = clamp(pal + jt + deep, 0., 1.);
    float cav = smoothstep(0.75, 0.10, length(vec2(p.x/0.85, (p.z-0.20)/0.90)));
    vec3 flesh = vec3(0.13,0.016,0.022) * (0.75 + 0.25*sin(p.z*55.0 + sin(p.x*9.0)*2.0)) * (1.0 - 0.85*cav);
    alb = mix(alb, flesh, mouth);
    rough = mix(rough, 0.16, mouth);
    float tdist = length(p - vec3(0., -0.20, -0.05));
    emi += vec3(1.0,0.30,0.06) * throat * mouth * exp(-tdist*tdist*9.0) * 0.12;
    // fotóforos
    vec3 gq = tp*vec3(8.5); vec3 gi = floor(gq); vec3 gf = fract(gq)-0.5;
    float hs = hash13(gi);
    float band = smoothstep(0.07, 0.0, abs(tp.y + 0.30)) * step(0.30, abs(tp.x))
               + smoothstep(0.06, 0.0, abs(tp.y - 0.02 + 0.10*tp.z)) * step(0.80, abs(tp.x));
    float spot = smoothstep(0.20, 0.06, length(gf)) * step(0.62, hs) * clamp(band, 0., 1.) * (1.0 - mouth);
    float fl = 0.55 + 0.45*sin(T*7.0 + hs*40.0);
    emi += vec3(0.20,0.85,1.0) * spot * photo * fl * 1.8;
    wrap = 0.25;
  } else if (mat < 2.5) {
    float tip = inJaw ? 0.0 : 0.0;
    float up = smoothstep(0.0, 0.42, -0.10 - p.y);
    float lo = smoothstep(0.0, 0.42, j.y + 0.12);
    float tt = max(up, lo);
    alb = mix(vec3(0.46,0.38,0.28), vec3(0.86,0.82,0.72), tt);
    rough = 0.09; specK = 1.8; trans = 0.55 + 0.45*tt; wrap = 0.08;
  } else if (mat < 3.5) {
    emi = eyeColor(p, vec3(sign(p.x)*EM.x, EM.yz), RM, vec3(1.0,0.50,0.08), eyeMain*2.6);
    alb = vec3(0.012); rough = 0.04; specK = 2.0;
  } else if (mat < 4.5) {
    float d0 = length(qa-ES0)-RS.x, d1 = length(qa-ES1)-RS.y, d2 = length(qa-ES2)-RS.z, d3 = length(qa-ES3)-RS.w;
    vec3 c = ES0; float I = eyeSmall.x;
    if (d1 < d0 && d1 < d2 && d1 < d3) { c = ES1; I = eyeSmall.y; }
    else if (d2 < d0 && d2 < d3) { c = ES2; I = eyeSmall.z; }
    else if (d3 < d0) { c = ES3; I = eyeSmall.w; }
    emi = eyeColor(p, vec3(sign(p.x)*c.x, c.yz), 0.05, vec3(1.0,0.22,0.05), I*2.4);
    alb = vec3(0.012); rough = 0.05; specK = 2.0;
  } else if (mat < 5.5) {
    float f = pow(max(dot(n, V), 0.), 1.5);
    emi = vec3(0.30,0.85,0.75) * lureI * (0.7 + 1.1*f);
    alb = vec3(0.3);
  } else if (mat < 6.5) {
    float rings = 0.5 + 0.5*sin(dot(qa, vec3(0.4,0.9,-0.6))*38.0);
    alb = vec3(0.15,0.135,0.11) * (0.55 + 0.45*fbm3(p*9.0)) * (0.75 + 0.25*rings);
    float dmy; float cr; float h0 = skinH(p*1.6, cr);
    rough = 0.45; wrap = 0.15;
  } else if (mat < 7.5) {
    alb = vec3(0.10,0.09,0.08); rough = 0.06; specK = 1.6; trans = 0.5; wrap = 0.5;
  } else {
    emi = vec3(0.25,0.95,0.85) * photo * (2.5 + 2.0*sin(T*5.0)) ;
    alb = vec3(0.2);
  }

  // luzes (espaço da cabeça)
  float ao = calcAO(p, n);
  vec3 col = vec3(0.);
  vec3 Lv = bulbL - p; float Ld = length(Lv); vec3 L = Lv/Ld;
  float att = lureI / (1.0 + 2.4*Ld*Ld);
  if (mat != 5.0 && att > 0.002) {
    float sh = softShadow(p + n*0.004, L, Ld - 0.09);
    vec3 lc = vec3(0.45,0.90,0.95) * att * 6.0;
    float dif = clamp((dot(n,L)+wrap)/(1.0+wrap), 0., 1.);
    col += alb * lc * dif * sh * mix(1.0, ao, 0.5);
    col += lc * ggx(n, V, L, rough) * specK * sh;
    col += alb * lc * trans * pow(clamp(dot(-n, L)*0.5+0.5, 0., 1.), 2.0) * 0.18 * mix(1.0, sh, 0.4);
  }
  // luz da garganta: só passa pela boca aberta, contraluz nos dentes
  if (throat > 0.01 && mat != 5.0) {
    vec3 Tv = vec3(0., -0.19, -0.22) - p; float Td = length(Tv); vec3 TL = Tv/Td;
    float tat = throat / (0.20 + 3.0*Td*Td);
    if (tat > 0.02 && dot(n, TL) > -0.6) {
      float sh2 = softShadow(p + n*0.004, TL, Td - 0.05);
      vec3 tcol = vec3(1.0, 0.40, 0.09) * tat * 3.0;
      col += alb * tcol * clamp((dot(n,TL)+wrap)/(1.+wrap),0.,1.) * sh2;
      col += tcol * ggx(n, V, TL, rough) * specK * sh2;
      col += alb * tcol * trans * 1.4 * pow(clamp(dot(-n,TL)*0.5+0.6,0.,1.),2.) * mix(1.0, sh2, 0.25);
    }
  }
  vec3 Lt = normalize(vec3(0.25, 1.0, 0.45)*HR);
  vec3 tc = vec3(0.045,0.12,0.24);
  col += alb * tc * (0.35 + 0.65*clamp(dot(n,Lt)*0.5+0.5,0.,1.)) * ao * 0.35;
  col += tc * ggx(n, V, Lt, max(rough,0.18)) * specK * ao * 0.9;
  float fr = pow(1.0 - max(dot(n,V),0.), 4.0);
  col += tc * fr * 0.55 * ao * specK;
  vec3 Lb = normalize(vec3(-0.3, 0.7, -1.0)*HR);
  col += vec3(0.06,0.17,0.32) * (ggx(n, V, Lb, max(rough,0.2)) * specK * 1.2 + fr * clamp(dot(n, Lb)+0.3, 0., 1.) * 0.9);
  // brilho âmbar dos olhos sobre a pele próxima
  for (int s=0;s<2;s++){
    vec3 ec = vec3(s==0 ? EM.x : -EM.x, EM.yz) + vec3(0.,0.,0.06);
    vec3 el = ec - p; float ed = length(el);
    col += alb * vec3(1.0,0.45,0.08) * eyeMain * 0.030 / (0.004 + ed*ed) * clamp(dot(n, el/ed)*0.8+0.2, 0., 1.) * step(0.0, ed - RM*0.9);
  }
  // preenchimento fraco vindo da câmera: dá volume aos dentes e ao focinho
  col += alb * vec3(0.10,0.20,0.26) * pow(max(dot(n, V), 0.), 2.0) * (mat > 1.5 && mat < 2.5 ? 0.9 : 0.25) * ao;
  col += emi;
  return col;
}

vec3 water(vec3 rd){
  float y = rd.y;
  vec3 c = mix(vec3(0.0010,0.0040,0.0095), vec3(0.006,0.024,0.052), smoothstep(-0.35, 0.75, y));
  float a = atan(rd.x, -rd.z);
  float rays = noise(vec3(a*10.0 + y*2.0, 0.5, T*0.18)) * noise(vec3(a*27.0 - y*3.0, 2.5, T*0.25));
  c += vec3(0.014,0.045,0.085) * pow(rays, 2.0) * smoothstep(0.0, 0.5, y) * 1.4;
  return c;
}

// espalhamento da luz na água (halo volumétrico) de uma fonte pontual
float scat(vec3 ro, vec3 rd, vec3 c, float tmax){
  float s0 = dot(c - ro, rd);
  float h = max(length(ro + rd*s0 - c), 0.02);
  return (atan((tmax - s0)/h) - atan(-s0/h))/h;
}

vec3 snow(vec3 ro, vec3 rd, float tHit, vec3 Lw){
  vec3 acc = vec3(0.);
  for (int i=0;i<16;i++){
    float fi = float(i);
    float zp = 8.6 - fi*0.62;
    float s = (zp - ro.z)/rd.z;
    if (s < 0.30 || s > tHit) continue;
    vec3 P = ro + rd*s;
    vec2 g = (P.xy + vec2(fi*1.37 + 0.03*sin(T*0.7+fi), T*0.085*(0.6+0.8*hash11(fi*5.1)))) * 4.2;
    vec2 cell = floor(g); vec2 f = fract(g);
    float h = hash12(cell + fi*17.3);
    if (h > 0.42) continue;
    vec2 off = vec2(hash12(cell+3.1+fi), hash12(cell+7.7+fi))*0.5 + 0.25;
    float dist = length(f - off)/4.2;
    float sz = 0.0035 + 0.0075*hash12(cell+11.3);
    float br = max(sz, 0.020*abs(s - focusD)/max(focusD, 0.5) * 1.2);
    float a = smoothstep(br, br*0.25, dist) * (sz*sz)/(br*br);
    vec3 dP = P - Lw;
    float lit = 0.08 + 1.8*lureI/(1.0 + 3.0*dot(dP,dP));
    acc += vec3(0.62,0.82,0.92) * lit * a * exp(-0.12*s) * 1.6;
  }
  return acc;
}

vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0., 1.); }

void main(){
  vec2 fc = gl_FragCoord.xy;
  gJit = hash12(fc + fract(T*3.7)*91.0);
  vec2 uv = (fc - 0.5*R)/R.y;
  float cr=cos(camRoll), sr=sin(camRoll); uv = mat2(cr,-sr,sr,cr)*uv;
  vec3 ro = camPos + vec3(shake, 0.);
  vec3 fw = normalize(camTgt - camPos);
  vec3 rt = normalize(cross(fw, vec3(0,1,0)));
  vec3 up = cross(rt, fw);
  vec3 rd = normalize(uv.x*rt + uv.y*up + focal*fw);

  HR = rotY(headRot.y)*rotX(headRot.x)*rotZ(headRot.z);
  vec3 roL = (ro - headPos)*HR; vec3 rdL = rd*HR;
  camL = roL;
  bulbL = vec3(0.42, 0.80, 1.80) + lureOff;
  cj = cos(jaw); sj = sin(jaw);

  float mat;
  float t = march(roL, rdL, mat);
  vec3 bg = water(rd);
  float tt = t < 0. ? 30. : t;
  vec3 col = bg;
  if (t > 0.) { float al; col = shade(roL + rdL*t, rdL, mat, al); }
  float ext = exp(-0.13*tt);
  col = col*ext + bg*(1.0-ext);

  // halos volumétricos: isca e olhos
  col += vec3(0.25,0.62,0.70) * lureI * 0.008 * scat(roL, rdL, bulbL, tt);
  float s0 = dot(bulbL - roL, rdL); float hb = length(roL + rdL*s0 - bulbL);
  if (t < 0. || t > s0 - 0.1) col += vec3(0.4,0.9,0.8) * lureI * 0.008 * exp(-hb*hb*140.0) / (0.02 + hb*6.0);
  for (int s=0;s<2;s++){
    vec3 ec = vec3(s==0 ? EM.x : -EM.x, EM.yz);
    col += vec3(1.0,0.45,0.06) * eyeMain * 0.0035 * scat(roL, rdL, ec, tt);
    float se = dot(ec - roL, rdL); float he = length(roL + rdL*se - ec);
    if (t < 0. || t > se - 0.2) col += vec3(1.0,0.55,0.12) * eyeMain * 0.010 * exp(-he*he*60.0) / (0.015 + he*5.0);
  }
  for (int s=0;s<8;s++){
    vec3 c = s<2 ? ES0 : s<4 ? ES1 : s<6 ? ES2 : ES3;
    float I = s<2 ? eyeSmall.x : s<4 ? eyeSmall.y : s<6 ? eyeSmall.z : eyeSmall.w;
    c.x *= (s % 2 == 0) ? 1.0 : -1.0;
    float se = dot(c - roL, rdL); float he = length(roL + rdL*se - c);
    if (t < 0. || t > se - 0.15) col += vec3(1.0,0.25,0.05) * I * 0.0035 * exp(-he*he*200.0) / (0.012 + he*5.0);
  }
  // outros olhos, longe, no escuro (há mais criaturas lá embaixo)
  if (farEyes > 0.001) {
    for (int k=0;k<3;k++){
      vec3 c = k==0 ? vec3(-2.6,-3.3,-9.5) : k==1 ? vec3(3.0,-4.3,-12.5) : vec3(-0.6,-5.6,-15.5);
      float on = farEyes * smoothstep(0.0, 0.2, T - 0.9 - float(k)*0.25) * (fract(T*0.7 + float(k)*0.37) > 0.93 ? 0.1 : 1.0);
      for (int e=0;e<2;e++){
        vec3 pe = c + vec3(e==0 ? -0.16 : 0.16, 0., 0.);
        float se = dot(pe - ro, rd); if (se <= 0.0) continue;
        float he = length(ro + rd*se - pe);
        if (t < 0. || se < tt + 0.5) col += vec3(1.0,0.42,0.06) * on * exp(-he*he/(0.0009*se*se/49.0)) * 0.55 * exp(-0.06*se);
      }
    }
  }
  vec3 Lw = headPos + HR*bulbL;
  col += snow(ro, rd, tt, Lw);

  col *= expo;
  col = aces(col);
  col = pow(col, vec3(1.0/2.2));
  vec2 v = fc/R - 0.5;
  col *= clamp(1.0 - 1.15*dot(v*vec2(1.25,0.95), v*vec2(1.25,0.95)), 0., 1.);
  col += (hash12(fc + fract(T*7.31)*517.0) - 0.5) * 0.018;
  col *= fade;
  O = vec4(clamp(col, 0., 1.), 1.);
}

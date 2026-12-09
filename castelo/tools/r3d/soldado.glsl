// Apresentador oficial em low-poly como soldado do fim do século XIII (referência: castelo/ref/apresentador_soldado.png).
// Mesma cabeça do apresentador do canal: cabelo grisalho volumoso e ondulado (sempre descoberto), bigode grisalho grande,
// óculos pretos retangulares, sobrancelhas escuras marcadas e sorriso. Roupa: gambeson cinza-chumbo acolchoado em
// quadrados, de manga curta, até o meio da coxa, com uma pequena abertura na barra da frente; cota de malha por baixo,
// visível nos braços até o cotovelo e como barra abaixo do gambeson; gola de linho branca; cinto marrom com fivela
// quadrada dourada; espada na bainha de couro marrom do lado esquerdo (pomo e guarda dourados); elmo redondo de aço
// rebitado pendurado no lado direito do cinto (nunca na cabeça); calça azul-marinho; botas altas de couro marrom com
// o cano dobrado logo abaixo do joelho. Sem brasão no peito. Pés em y = 0, de frente para +z no espaço do corpo.
uniform vec3 hP;        // posição dos pés
uniform float hYaw;     // giro do corpo
uniform float hScale;   // tamanho (1 = 1,95 m de altura)
uniform vec4 legs;      // perna direita, perna esquerda (ângulo para frente), joelho dir., joelho esq.
uniform float lean;     // inclinação do tronco para frente
uniform vec3 armR;      // braço direito: (para frente, para fora, cotovelo)
uniform vec3 armL;
uniform vec3 headR;     // cabeça: (aceno, virar, inclinar)
uniform float mouth, browUp, blink, smileK;
uniform float tool;     // 0 nada, 1 marreta, 2 tijolo/pedra, 3 estaca
uniform float hOn;      // 0 esconde o personagem

const vec3 SHR = vec3(-0.385, 1.36, 0.0), SHL = vec3(0.385, 1.36, 0.0);
const vec3 HIPR = vec3(-0.155, 0.80, 0.0), HIPL = vec3(0.155, 0.80, 0.0);
const vec3 NECK = vec3(0.0, 1.47, 0.0);
mat3 gUp, gHead, gArmR, gArmL, gForeR, gForeL, gLegR, gLegL, gKneeR, gKneeL;
float gFlip;  // 1 se o personagem já foi preparado neste pixel

void homemSetup(){
  gUp = rotX(lean);
  gHead = rotZ(-headR.z)*rotX(headR.x)*rotY(-headR.y);
  // braço: geometria em repouso aponta para -y; para frente = +z; para fora = afastado do corpo
  gArmR = rotX(armR.x)*rotZ(armR.y);
  gArmL = rotX(armL.x)*rotZ(-armL.y);
  gForeR = rotX(armR.z); gForeL = rotX(armL.z);
  gLegR = rotX(legs.x); gLegL = rotX(legs.y);
  gKneeR = rotX(-legs.z); gKneeL = rotX(-legs.w);
}
float rb(vec3 p, vec3 b){ return sdRBox(p, b, 0.018); }

vec2 hArm(vec3 q, float sgn, mat3 A, mat3 F, bool right){
  // q: relativo ao ombro, no espaço do tronco
  vec3 v = A*q;
  vec2 r = vec2(rb(v - vec3(0., -0.075, 0.), vec3(0.128, 0.105, 0.128)), 27.0);           // manga curta do gambeson
  float ml = rb(v - vec3(0., -0.215, 0.), vec3(0.106, 0.085, 0.106));                       // malha até o cotovelo
  if (ml < r.x) r = vec2(ml, 38.0);
  vec3 w = F*(v - vec3(0., -0.28, 0.));
  float fa = rb(w - vec3(0., -0.15, 0.), vec3(0.078, 0.16, 0.078));                      // antebraço
  if (fa < r.x) r = vec2(fa, 20.0);
  vec3 hq = w - vec3(0., -0.36, 0.01);
  float hd = rb(hq, vec3(0.085, 0.085, 0.06));                                            // mão
  hd = min(hd, rb(hq - vec3(-sgn*0.075, 0.03, 0.055), vec3(0.03, 0.055, 0.03)));          // polegar
  if (hd < r.x) r = vec2(hd, 20.0);
  if (right && tool > 0.5) {
    if (tool < 1.5) {                                                                     // marreta
      float hn = rb(w - vec3(0., -0.36, 0.28), vec3(0.026, 0.026, 0.30));
      if (hn < r.x) r = vec2(hn, 35.0);
      float hh = rb(w - vec3(0., -0.36, 0.60), vec3(0.10, 0.17, 0.10));
      if (hh < r.x) r = vec2(hh, 36.0);
    } else if (tool < 2.5) {                                                              // pedra clara
      float st = rb(w - vec3(0., -0.40, 0.14), vec3(0.17, 0.10, 0.12));
      if (st < r.x) r = vec2(st, 37.0);
    } else {                                                                              // estaca
      float sk = sdPrismY(w - vec3(0., -0.36, 0.10), 6.0, 0.05, 0.42);
      if (sk < r.x) r = vec2(sk, 35.0);
    }
  }
  return r;
}
vec2 hLeg(vec3 q, mat3 L, mat3 K){
  vec3 v = L*q;
  vec2 r = vec2(rb(v - vec3(0., -0.19, 0.), vec3(0.128, 0.19, 0.135)), 30.0);            // coxa (calça)
  vec3 k = K*(v - vec3(0., -0.37, 0.));
  float kn = rb(k - vec3(0., -0.01, 0.), vec3(0.122, 0.05, 0.128));                       // joelho (calça)
  if (kn < r.x) r = vec2(kn, 30.0);
  float bt = rb(k - vec3(0., -0.18, 0.), vec3(0.136, 0.15, 0.142));                       // cano da bota
  if (bt < r.x) r = vec2(bt, 31.0);
  float cf = sdRBox(k - vec3(0., -0.05, 0.), vec3(0.158, 0.055, 0.164), 0.02);            // cano dobrado
  if (cf < r.x) r = vec2(cf, 31.5);
  float ft = sdRBox(k - vec3(0., -0.37, 0.06), vec3(0.14, 0.07, 0.21), 0.04);             // pé da bota
  if (ft < r.x) r = vec2(ft, k.y < -0.415 ? 32.0 : 31.0);
  return r;
}
vec2 hHead(vec3 v){
  // v: relativo ao pescoço, já girado com a cabeça
  vec3 h = v - vec3(0., 0.36, 0.02);
  float sk = sdRBox(h, vec3(0.29, 0.30, 0.275), 0.06);
  sk = min(sk, rb(vec3(abs(h.x), h.yz) - vec3(0.30, 0.0, -0.01), vec3(0.035, 0.075, 0.06)));      // orelhas
  sk = min(sk, sdRBox(h - vec3(0., -0.03, 0.30), vec3(0.048, 0.062, 0.05), 0.02));                 // nariz
  // boca: abertura sob o bigode
  vec3 mq = h - vec3(0., -0.205, 0.28);
  float mo = sdRBox(mq, vec3(0.085 + 0.02*smileK, 0.008 + 0.055*mouth, 0.07), 0.01);
  sk = max(sk, -mo);
  vec2 r = vec2(sk, 20.0);
  // dentro da boca
  float inn = sdBox(mq - vec3(0., 0., -0.05), vec3(0.09, 0.07, 0.03));
  if (inn < r.x) r = vec2(inn, mq.y > 0.03*mouth ? 34.0 : 33.0);
  // olhos
  vec3 e = vec3(abs(h.x), h.yz) - vec3(0.12, 0.06, 0.272);
  float ey = rb(e, vec3(0.034, 0.048*(1.0 - 0.9*blink) + 0.004, 0.012));
  if (ey < r.x) r = vec2(ey, 24.0);
  // óculos: aros retangulares, ponte e hastes
  vec3 g = vec3(abs(h.x), h.yz) - vec3(0.125, 0.06, 0.30);
  float fr = max(sdBox(g, vec3(0.108, 0.080, 0.014)), -sdBox(g, vec3(0.080, 0.054, 0.05)));
  fr = min(fr, sdBox(h - vec3(0., 0.075, 0.30), vec3(0.03, 0.013, 0.012)));
  fr = min(fr, sdBox(vec3(abs(h.x), h.yz) - vec3(0.292, 0.075, 0.13), vec3(0.012, 0.013, 0.17)));
  if (fr < r.x) r = vec2(fr, 23.0);
  // sobrancelhas
  vec3 b = vec3(abs(h.x), h.yz) - vec3(0.125, 0.185 + 0.035*browUp, 0.29);
  b.xy = rot2(0.12 - 0.22*browUp)*b.xy;
  float br = rb(b, vec3(0.092, 0.032, 0.026));
  if (br < r.x) r = vec2(br, 22.0);
  // bigode grande, caído nas pontas
  vec3 m = vec3(abs(h.x), h.yz);
  float mu = sdRBox(m - vec3(0.075, -0.14, 0.31), vec3(0.095, 0.05, 0.05), 0.018);
  vec3 m2 = m - vec3(0.175, -0.17, 0.295); m2.xy = rot2(0.65)*m2.xy;
  mu = min(mu, sdRBox(m2, vec3(0.075, 0.048, 0.045), 0.018));
  vec3 m3 = m - vec3(0.22, -0.23, 0.275); m3.xy = rot2(1.05)*m3.xy;
  mu = min(mu, sdRBox(m3, vec3(0.05, 0.038, 0.04), 0.014));
  if (mu < r.x) r = vec2(mu, 21.5);
  // cabelo grisalho volumoso, penteado para cima e para trás em mechas onduladas facetadas
  float ha = sdRBox(h - vec3(0., 0.27, -0.05), vec3(0.305, 0.10, 0.27), 0.06);                // calota
  ha = min(ha, sdRBox(h - vec3(0., 0.04, -0.255), vec3(0.30, 0.26, 0.06), 0.05));             // nuca
  ha = min(ha, sdRBox(m - vec3(0.295, 0.16, -0.10), vec3(0.04, 0.12, 0.17), 0.03));           // laterais
  // mechas: posição, rotação (pitch, yaw, roll) e meia-medida
  const vec3 LP[18] = vec3[18](
    vec3(-0.19, 0.46, 0.15), vec3(-0.06, 0.49, 0.17), vec3(0.07, 0.49, 0.17), vec3(0.20, 0.46, 0.15),
    vec3(-0.22, 0.49, -0.02), vec3(-0.07, 0.52, 0.00), vec3(0.08, 0.52, -0.01), vec3(0.22, 0.49, -0.02),
    vec3(-0.18, 0.45, -0.18), vec3(0.0, 0.47, -0.18), vec3(0.18, 0.45, -0.18),
    vec3(-0.33, 0.29, 0.04), vec3(0.33, 0.29, 0.04), vec3(-0.35, 0.18, -0.13), vec3(0.35, 0.18, -0.13),
    vec3(-0.14, 0.24, -0.29), vec3(0.14, 0.24, -0.29), vec3(0.0, 0.02, -0.30));
  const vec3 LR[18] = vec3[18](
    vec3(-0.95, -0.55, 0.0), vec3(-1.05, -0.18, 0.0), vec3(-1.0, 0.18, 0.0), vec3(-0.95, 0.55, 0.0),
    vec3(-0.30, -0.30, 0.10), vec3(-0.25, -0.08, 0.0), vec3(-0.25, 0.08, 0.0), vec3(-0.30, 0.30, -0.10),
    vec3(0.40, -0.25, 0.10), vec3(0.45, 0.0, 0.0), vec3(0.40, 0.25, -0.10),
    vec3(-0.20, 0.70, 0.75), vec3(-0.20, -0.70, -0.75), vec3(0.15, 0.85, 0.55), vec3(0.15, -0.85, -0.55),
    vec3(1.25, 0.10, 0.08), vec3(1.25, -0.10, -0.08), vec3(1.45, 0.0, 0.0));
  const vec3 LS[18] = vec3[18](
    vec3(0.072, 0.052, 0.15), vec3(0.078, 0.056, 0.16), vec3(0.078, 0.056, 0.16), vec3(0.072, 0.052, 0.15),
    vec3(0.08, 0.055, 0.16), vec3(0.085, 0.058, 0.17), vec3(0.085, 0.058, 0.17), vec3(0.08, 0.055, 0.16),
    vec3(0.09, 0.055, 0.15), vec3(0.095, 0.058, 0.16), vec3(0.09, 0.055, 0.15),
    vec3(0.06, 0.045, 0.13), vec3(0.06, 0.045, 0.13), vec3(0.06, 0.045, 0.12), vec3(0.06, 0.045, 0.12),
    vec3(0.13, 0.05, 0.13), vec3(0.13, 0.05, 0.13), vec3(0.22, 0.05, 0.12));
  for (int i = int(min(T, 0.0)); i < 18; i++) {   // limite não constante: o compilador não desenrola (código menor no SwiftShader)
    vec3 c = rotZ(LR[i].z)*rotY(LR[i].y)*rotX(LR[i].x)*(h - LP[i]);
    vec3 b = LS[i];
    // mecha: bloco alongado com a ponta afinada e curvada
    vec3 cc = vec3(c.x, c.y - c.z*c.z*1.4, c.z);
    float w = 1.0 - 0.35*clamp(c.z/b.z, 0.0, 1.0);
    ha = min(ha, sdRBox(cc, vec3(b.x*w, b.y*w, b.z), 0.012)*0.8);
  }
  if (ha < r.x) r = vec2(ha, 21.0);
  return r;
}
vec2 homem(vec3 p){
  if (hOn < 0.5) return vec2(1e3, 0.);
  vec3 q = rotY(hYaw)*(p - hP)/hScale;
  float bound = length(q - vec3(0., 1.05, 0.)) - 1.6;
  if (bound > 0.3) return vec2((bound + 0.1)*hScale, -1.);
  vec2 r = vec2(1e3, 0.);
  // pernas
  vec2 lr = hLeg(q - HIPR, gLegR, gKneeR); if (lr.x < r.x) r = lr;
  vec2 ll = hLeg(q - HIPL, gLegL, gKneeL); if (ll.x < r.x) r = ll;
  float hip = rb(q - vec3(0., 0.80, 0.), vec3(0.29, 0.08, 0.145));
  if (hip < r.x) r = vec2(hip, 30.0);
  // barra do gambeson e da malha (presas ao quadril, não seguem as pernas)
  float sk = rb(q - vec3(0., 0.665, 0.), vec3(0.325, 0.135, 0.18));
  sk = max(sk, -sdBox(q - vec3(0., 0.56, 0.19), vec3(0.03, 0.09, 0.06)));                   // abertura da frente
  float mh = rb(q - vec3(0., 0.555, 0.), vec3(0.315, 0.04, 0.172));
  if (mh < r.x) r = vec2(mh, 38.0);
  if (sk < r.x) r = vec2(sk, 27.0);
  // tronco inclinado a partir do quadril
  vec3 u = gUp*(q - vec3(0., 0.84, 0.)) + vec3(0., 0.84, 0.);
  float gb = rb(u - vec3(0., 1.13, 0.), vec3(0.315, 0.33, 0.172));                          // gambeson
  if (gb < r.x) r = vec2(gb, 27.0);
  float belt = rb(u - vec3(0., 0.885, 0.), vec3(0.33, 0.042, 0.186));
  if (belt < r.x) r = vec2(belt, 28.0);
  float bk = max(sdBox(u - vec3(0., 0.885, 0.19), vec3(0.06, 0.05, 0.012)), -sdBox(u - vec3(0.012, 0.885, 0.19), vec3(0.03, 0.026, 0.05)));
  if (bk < r.x) r = vec2(bk, 29.0);                                                         // fivela quadrada
  vec3 co = vec3(abs(u.x), u.yz) - vec3(0.07, 1.47, 0.07); co = rotZ(-0.35)*rotY(0.45)*co;
  float col = rb(co, vec3(0.085, 0.045, 0.05));                                             // gola de linho
  if (col < r.x) r = vec2(col, 26.0);
  float nk = rb(u - vec3(0., 1.49, 0.), vec3(0.085, 0.06, 0.08));
  if (nk < r.x) r = vec2(nk, 20.0);
  // espada do lado esquerdo: bainha inclinada para trás, guarda e pomo dourados
  vec3 sq = u - vec3(0.36, 0.86, 0.10); sq = rotX(-0.32)*rotZ(-0.10)*sq;
  float sc = sdRBox(sq - vec3(0., -0.40, 0.), vec3(0.035, 0.40, 0.022), 0.012);             // bainha
  if (sc < r.x) r = vec2(sc, 28.5);
  float gd = rb(sq - vec3(0., 0.035, 0.), vec3(0.11, 0.022, 0.03));                         // guarda
  float pm = length(sq - vec3(0., 0.24, 0.)) - 0.042;                                       // pomo
  if (min(gd, pm) < r.x) r = vec2(min(gd, pm), 29.0);
  float gp = sdCylY(sq - vec3(0., 0.14, 0.), 0.024, 0.09);                                 // punho
  if (gp < r.x) r = vec2(gp, 28.0);
  // elmo redondo pendurado do lado direito (aberto para fora)
  vec3 hq = u - vec3(-0.40, 0.66, 0.08); hq = rotZ(-1.25)*rotY(0.3)*hq;
  float hm = max(length(hq) - 0.17, -hq.y - 0.0);
  hm = max(hm, -(length(hq) - 0.15));
  hm = min(hm, max(abs(hq.y + 0.005) - 0.012, length(hq.xz) - 0.235));                      // aba
  if (hm < r.x) r = vec2(hm, 39.0);
  float st = max(abs(u.x + 0.33) - 0.02, max(abs(u.y - 0.80) - 0.07, abs(u.z - 0.10) - 0.015));
  if (st < r.x) r = vec2(st, 28.0);                                                         // tira de couro
  vec2 ar = hArm(u - SHR, -1.0, gArmR, gForeR, true); if (ar.x < r.x) r = ar;
  vec2 al = hArm(u - SHL, 1.0, gArmL, gForeL, false); if (al.x < r.x) r = al;
  vec2 hd = hHead(gHead*(u - NECK)); if (hd.x < r.x) r = hd;
  r.x *= hScale;
  return r;
}
vec3 homemAlb(float m, vec3 p, vec3 n){
  vec3 q = rotY(hYaw)*(p - hP)/hScale;
  if (m == 20.0) return vec3(1.0, 0.33, 0.14);               // pele
  if (m == 21.0) { float k = hash13(floor(q*18.0)); return vec3(0.19, 0.19, 0.20)*(0.80 + 0.35*k) + 0.10*max(n.y, 0.); }  // grisalho
  if (m == 21.5) return vec3(0.075, 0.075, 0.08);              // bigode
  if (m == 22.0) return vec3(0.12, 0.05, 0.02);               // sobrancelhas
  if (m == 23.0) return vec3(0.03, 0.03, 0.035);              // óculos
  if (m == 24.0) return vec3(0.02);                           // olhos
  if (m == 26.0) return vec3(0.93, 0.92, 0.88);               // gola de linho
  if (m == 27.0) {                                            // gambeson acolchoado em quadrados
    vec2 c = vec2(abs(n.x) > abs(n.z) ? q.z : q.x, q.y)*vec2(10.0, 10.0);
    vec2 f = abs(fract(c) - 0.5);
    float seam = smoothstep(0.42, 0.48, max(f.x, f.y));
    return mix(vec3(0.115, 0.11, 0.115), vec3(0.06, 0.058, 0.062), seam);
  }
  if (m == 38.0) {                                            // cota de malha
    vec2 c = vec2(atan(q.z, q.x)*6.0 + q.y*0.0, q.y*55.0);
    float ring = 0.5 + 0.5*sin(c.y*3.0 + sin(c.x*9.0)*1.5)*sin(c.x*14.0 + c.y*1.5);
    return mix(vec3(0.22, 0.23, 0.25), vec3(0.50, 0.52, 0.55), ring);
  }
  if (m == 39.0) {                                            // aço do elmo, com rebites
    vec3 c = vec3(0.42, 0.44, 0.47);
    return c*(0.85 + 0.15*step(0.8, fract(atan(q.z, q.x)*3.0)));
  }
  if (m == 28.0) return vec3(0.27, 0.13, 0.05);               // cinto, punho
  if (m == 28.5) return vec3(0.33, 0.17, 0.07);               // bainha
  if (m == 29.0) return vec3(0.88, 0.62, 0.16);               // fivela, guarda e pomo dourados
  if (m == 30.0) return vec3(0.035, 0.055, 0.16);             // calça azul-marinho
  if (m == 31.0) return vec3(0.27, 0.12, 0.045);              // bota
  if (m == 31.5) return vec3(0.33, 0.16, 0.065);              // cano dobrado
  if (m == 32.0) return vec3(0.12, 0.06, 0.03);               // sola
  if (m == 33.0) return vec3(0.55, 0.07, 0.08);               // boca
  if (m == 34.0) return vec3(0.96);                           // dentes
  if (m == 35.0) return vec3(0.70, 0.46, 0.22);               // madeira do cabo / estaca
  if (m == 36.0) return vec3(0.52, 0.33, 0.17);               // cabeça da marreta
  if (m == 37.0) return vec3(0.92, 0.90, 0.84);               // pedra clara
  return vec3(0.8);
}

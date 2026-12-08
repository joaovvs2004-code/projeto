// Avião comercial genérico (sem marca), em coordenadas locais: nariz para +z, asas em x, para cima em y.
// Comprimento ~6,2, envergadura ~5,8. airliner() devolve a distância e grava a peça em gPart.
float gPart;
float wingSlab(vec3 p, float root, float tip, float span, float sweep, float th, float dihedral, float x0){
  float ax = abs(p.x);
  float u = clamp((ax - x0)/(span - x0), 0.0, 1.0);
  float ch = mix(root, tip, u);
  float zc = -sweep*(ax - x0);
  float y = p.y - dihedral*(ax - x0);
  float dz = abs(p.z - zc) - ch;
  float dx = ax - span;
  float thick = th*mix(1.0, 0.45, u)*(1.0 - pow(clamp((p.z - zc)/ch, -1., 1.), 2.0)*0.7);
  float dy = abs(y) - thick;
  return max(max(dz, dx), dy)*0.75;
}
float airliner(vec3 p){
  // fuselagem
  float body = sdRC(p, vec3(0.,0.,-1.7), vec3(0.,0.,2.25), 0.33, 0.33);
  float nose = sdEll(p - vec3(0.,-0.03,2.25), vec3(0.33,0.32,0.80));
  float tail = sdRC(p, vec3(0.,0.02,-1.7), vec3(0.,0.24,-3.05), 0.33, 0.06);
  float f = smin(smin(body, nose, 0.12), tail, 0.15);
  float d = f; gPart = 1.0;
  // asas
  float w = wingSlab(p - vec3(0.,-0.17,0.35), 0.74, 0.19, 2.85, 0.52, 0.075, 0.075, 0.25);
  float wl = sdRBox(p - vec3(sign(p.x)*2.86, 0.05, -1.10), vec3(0.015, 0.20, 0.11), 0.01);
  w = min(w, wl);
  if (w < d) { d = w; gPart = 2.0; }
  // estabilizadores horizontais
  float hs = wingSlab(p - vec3(0.,0.22,-2.62), 0.30, 0.12, 1.15, 0.45, 0.03, 0.10, 0.08);
  if (hs < d) { d = hs; gPart = 2.0; }
  // deriva (leme)
  vec3 q = p - vec3(0., 0.30, -2.55);
  float u = clamp(q.y/1.05, 0., 1.);
  float fin = max(max(abs(q.x) - 0.035*(1.0 - 0.6*u), abs(q.z + 0.55*q.y) - mix(0.45, 0.17, u)), max(-q.y, q.y - 1.05))*0.75;
  if (fin < d) { d = fin; gPart = 4.0; }
  // motores e pilones
  vec3 e = vec3(abs(p.x) - 1.0, p.y + 0.42, p.z - 0.95);
  float nac = sdRC(e, vec3(0.,0.,-0.45), vec3(0.,0.,0.40), 0.13, 0.19);
  nac = max(nac, -sdCylZ(e - vec3(0.,0.,0.44), 0.15, 0.08));
  float pyl = sdBox(e - vec3(0., 0.17, -0.1), vec3(0.03, 0.10, 0.30));
  float en = min(nac, pyl);
  if (en < d) { d = en; gPart = 3.0; }
  return d;
}
// cor e acabamento do avião: devolve albedo; rough e metal por saída
vec3 airlinerAlbedo(vec3 p, vec3 n, float part, out float rough, out float emis){
  rough = 0.32; emis = 0.0;
  vec3 c = vec3(0.92, 0.93, 0.95);
  if (part == 1.0) {
    // faixa azul na barriga e janelas
    float belly = smoothstep(-0.10, -0.14, p.y);
    c = mix(c, vec3(0.10, 0.22, 0.55), belly);
    float stripe = smoothstep(0.012, 0.0, abs(p.y + 0.06) - 0.025) * step(p.z, 2.1);
    c = mix(c, vec3(0.95, 0.55, 0.12), stripe);
    float side = smoothstep(0.25, 0.5, abs(n.x));
    vec2 wg = vec2(fract(p.z*5.2) - 0.5, (p.y - 0.085)/0.035);
    float win = smoothstep(0.32, 0.22, length(vec2(wg.x*2.4, wg.y))) * step(p.z, 1.9) * step(-2.0, p.z) * side;
    c = mix(c, vec3(0.03, 0.04, 0.06), win);
    emis = win*0.25;
    // para-brisa
    vec3 cq = p - vec3(0., 0.12, 2.55);
    float ws = smoothstep(0.02, 0.0, sdBox2(vec2(abs(cq.x) - 0.12, cq.y), vec2(0.09, 0.045))) * step(2.35, p.z) * step(0.0, n.y + 0.3);
    c = mix(c, vec3(0.02, 0.03, 0.05), ws); rough = mix(rough, 0.05, ws + win);
  } else if (part == 2.0) {
    c = vec3(0.70, 0.72, 0.76); rough = 0.38;
  } else if (part == 3.0) {
    vec3 e = vec3(abs(p.x) - 1.0, p.y + 0.42, p.z - 0.95);
    c = mix(vec3(0.90), vec3(0.10, 0.22, 0.55), smoothstep(0.0, -0.05, e.z - 0.25)*0.0);
    if (e.z > 0.30 && length(e.xy) < 0.155) c = vec3(0.04);
  } else if (part == 4.0) {
    c = vec3(0.10, 0.22, 0.55);
    float arc = smoothstep(0.02, 0.0, abs(length((p.yz - vec2(0.7, -2.75))*vec2(1.0, 1.4)) - 0.32) - 0.05);
    c = mix(c, vec3(0.95, 0.55, 0.12), arc);
  }
  return c;
}

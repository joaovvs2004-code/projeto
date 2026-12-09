// Luz do estilo low-poly (depois de "light", usa softShadow e calcAO da cena).
// luz padrão do estilo: sol + céu + rebatida do chão, sombra suave e oclusão
vec3 lpLight(vec3 p, vec3 n, vec3 alb, float aoK){
  float sh = softShadow(p + n*0.02, sunDir, 30.0, 12.0);
  float ao = calcAO(p, n, aoK);
  float dif = max(dot(n, sunDir), 0.0);
  vec3 c = alb*(vec3(1.0, 0.95, 0.86)*1.75*dif*sh
              + vec3(0.50, 0.64, 0.92)*0.50*(0.55 + 0.45*n.y)*ao
              + vec3(0.55, 0.62, 0.35)*0.18*max(-n.y, 0.0)*ao);
  return c;
}
// saturação do estilo (cores vivas de jogo)
vec3 lpSat(vec3 c, float k){ float l = dot(c, vec3(0.299, 0.587, 0.114)); return max(mix(vec3(l), c, k), 0.0); }
// acabamento: tonemap + saturação pós (cores vivas, como nos vídeos de referência)
vec4 lpFinish(vec3 col, vec2 fc){
  // tonemap por luminância (preserva a saturação) + contraste suave + vinheta leve
  col *= expo;
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col *= (l*(1.0 + l/5.0)/(1.0 + l))/max(l, 1e-4);
  col = pow(max(col, 0.0), vec3(1.0/2.2));
  col = lpSat(col, 1.22);
  col = clamp(col, 0.0, 1.0);
  col = mix(col, col*col*(3.0 - 2.0*col), 0.45);
  vec2 v = fc/R - 0.5;
  col *= 1.0 - 0.55*dot(v*vec2(1.0, 0.8), v*vec2(1.0, 0.8));
  col += (hash12(fc + fract(T*7.31)*517.0) - 0.5)*0.012;
  col *= fade;
  return vec4(clamp(col, 0.0, 1.0), 1.0);
}

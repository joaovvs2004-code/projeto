import * as THREE from "three";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

import { digitos } from "./digitos";

/** Modelos do site, em unidades próprias. `tick` recebe o tempo e, no presente, o quanto ele está aberto (0 a 1). */
export type Modelo = { g: THREE.Group; tick: (t: number, aberto?: number) => void };

const LIME = "#d7ff3c";
const FONTE = '"Bricolage Grotesque", system-ui, sans-serif';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const fis = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o);
const limitar = (x: number) => Math.min(1, Math.max(0, x));
const suave = (x: number) => { const k = limitar(x); return k * k * (3 - 2 * k); };

const M = {
  preto: fis({ color: "#24242b", metalness: 0.85, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.06 }),
  cromo: fis({ color: "#d5d8e0", metalness: 1, roughness: 0.14, clearcoat: 0.6 }),
  aco: fis({ color: "#7d808a", metalness: 1, roughness: 0.32 }),
  creme: fis({ color: "#f1efe3", metalness: 0, roughness: 0.5, clearcoat: 0.3 }),
  papel: fis({ color: "#e9e4d2", metalness: 0, roughness: 0.9 }),
  lima: fis({ color: "#c4f01c", metalness: 0, roughness: 0.42, clearcoat: 0.5, emissive: "#b4e600", emissiveIntensity: 0.22, envMapIntensity: 0.6, side: THREE.DoubleSide }),
  luz: new THREE.MeshStandardMaterial({ color: "#1a2204", emissive: LIME, emissiveIntensity: 1.5 }),
};

function por(pai: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  pai.add(m);
  return m;
}
const caixa = (w: number, h: number, d: number, r = 0.05) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const cil = (r: number, h: number, r2 = r, s = 56) => new THREE.CylinderGeometry(r, r2, h, s);
function extrudar(forma: THREE.Shape | THREE.Shape[], depth: number, b = 0.02) {
  const g = new THREE.ExtrudeGeometry(forma, { depth, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 24 });
  g.translate(0, 0, -depth / 2);
  return g;
}
function furo(s: THREE.Shape, x: number, y: number, r: number) {
  const p = new THREE.Path();
  p.absarc(x, y, r, 0, Math.PI * 2, true);
  s.holes.push(p);
}
function rotulo(w: number, h: number, desenha: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const c = cv.getContext("2d")!;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const pinta = () => { c.clearRect(0, 0, w, h); desenha(c); tex.needsUpdate = true; };
  pinta();
  void document.fonts?.load(`800 40px ${FONTE}`).then(pinta); // refaz quando a fonte do site chega
  return new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.4, depthWrite: false });
}

function dentes(n: number, r: number, sinal = 1) {
  const pts: THREE.Vector2[] = [];
  const ponta = r + 0.066 * sinal, raiz = r - 0.08 * sinal;
  const perfil: [number, number][] = [[-0.32, raiz], [-0.14, ponta], [0.14, ponta], [0.32, raiz]];
  for (let i = 0; i < n; i++) for (const [a, raio] of perfil) {
    const t = ((i + a) * Math.PI * 2) / n;
    pts.push(new THREE.Vector2(Math.cos(t) * raio, Math.sin(t) * raio));
  }
  return pts;
}

/** Conjunto planetário: 12 + 12 + 36 dentes, com as fases calculadas para encaixar. */
export function engrenagens(): Modelo {
  const g = new THREE.Group();
  const aro = new THREE.Shape().absarc(0, 0, 1.88, 0, Math.PI * 2) as THREE.Shape;
  aro.holes.push(new THREE.Path(dentes(36, 1.5, -1).reverse()));
  for (let i = 0; i < 12; i++) furo(aro, Math.cos((i * Math.PI) / 6) * 1.74, Math.sin((i * Math.PI) / 6) * 1.74, 0.045);
  por(g, extrudar(aro, 0.42, 0.03), M.preto);
  por(g, new THREE.TorusGeometry(1.885, 0.018, 10, 140), M.luz);
  const formaSol = new THREE.Shape(dentes(12, 0.5));
  furo(formaSol, 0, 0, 0.2);
  const sol = por(g, extrudar(formaSol, 0.5), M.lima);
  por(sol, cil(0.2, 0.62), M.cromo, 0, 0, 0, Math.PI / 2);
  const braco = new THREE.Group();
  g.add(braco);
  const forma = new THREE.Shape(dentes(12, 0.5));
  furo(forma, 0, 0, 0.13);
  for (let i = 0; i < 5; i++) furo(forma, Math.cos((i * Math.PI * 2) / 5) * 0.28, Math.sin((i * Math.PI * 2) / 5) * 0.28, 0.062);
  const geoPlaneta = extrudar(forma, 0.36);
  const planetas = [0, 1, 2].map((k) => {
    const a = (k * Math.PI * 2) / 3, x = Math.cos(a), y = Math.sin(a);
    por(braco, cil(0.125, 0.78), M.preto, x, y, 0, Math.PI / 2);
    por(braco, cil(0.2, 0.06), M.preto, x, y, 0.36, Math.PI / 2);
    por(braco, caixa(1, 0.16, 0.07, 0.03), M.aco, x / 2, y / 2, 0.37, 0, 0, a);
    return { m: por(g, geoPlaneta, M.cromo), a };
  });
  por(braco, cil(0.24, 0.12), M.preto, 0, 0, 0.38, Math.PI / 2);
  por(braco, cil(0.1, 0.02), M.luz, 0, 0, 0.45, Math.PI / 2);
  return {
    g,
    tick(t) {
      braco.rotation.z = t;
      sol.rotation.z = 4 * t;
      for (const { m, a } of planetas) {
        const f = t + a;
        m.position.set(Math.cos(f), Math.sin(f), 0);
        m.rotation.z = 2 * f - 4 * t - Math.PI / 12;
      }
    },
  };
}

/** Os três cursos empilhados, com o capelo flutuando. */
export function livros(titulos: string[]): Modelo {
  const g = new THREE.Group();
  const livro = (w: number, h: number, d: number, mat: THREE.Material, y: number, ry: number, titulo: string) => {
    const b = new THREE.Group();
    b.position.y = y; b.rotation.y = ry;
    g.add(b);
    const capa = caixa(w, 0.055, d, 0.025);
    por(b, capa, mat, 0, h / 2 - 0.027); por(b, capa, mat, 0, -h / 2 + 0.027);
    const n = 9, folha = caixa(w - 0.14, (h - 0.12) / n - 0.004, d - 0.12, 0.004);
    for (let i = 0; i < n; i++) por(b, folha, M.papel, 0, -h / 2 + 0.06 + ((i + 0.5) * (h - 0.12)) / n, -0.03);
    const s = new THREE.Shape();
    s.absellipse(0, 0, 0.09, h / 2, -Math.PI / 2, Math.PI / 2);
    por(b, extrudar(s, w - 0.03, 0.012), mat, 0, 0, d / 2 - 0.03, 0, -Math.PI / 2);
    por(b, new THREE.PlaneGeometry(w * 0.72, h * 0.62), rotulo(1024, 160, (c) => {
      c.fillStyle = mat === M.preto ? LIME : "#14140f";
      c.textBaseline = "middle"; c.textAlign = "center"; c.font = `800 100px ${FONTE}`;
      c.fillText(titulo, 512, 88, 1000);
    }), 0, 0, d / 2 + 0.064);
  };
  livro(2.7, 0.44, 1.85, M.preto, -1.12, 0.1, titulos[1] ?? "");
  livro(2.45, 0.38, 1.7, M.lima, -0.71, -0.16, titulos[2] ?? "");
  livro(2.25, 0.42, 1.6, M.creme, -0.31, 0.14, titulos[0] ?? "");
  const capelo = new THREE.Group();
  g.add(capelo);
  por(capelo, new THREE.CylinderGeometry(0.62, 0.68, 0.42, 56, 1, true), fis({ color: "#26262d", roughness: 0.55, side: THREE.DoubleSide }), 0, 0.2);
  por(capelo, new THREE.TorusGeometry(0.68, 0.025, 10, 64), M.lima, 0, 0, 0, Math.PI / 2);
  por(capelo, caixa(1.95, 0.075, 1.95, 0.03), M.preto, 0, 0.44, 0, 0, Math.PI / 4);
  por(capelo, cil(0.075, 0.05), M.lima, 0, 0.5);
  por(capelo, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.51, 0), V(0.45, 0.5, 0.35), V(0.86, 0.49, 0.62), V(0.95, 0.42, 0.68)]), 32, 0.02, 8), M.lima);
  const borla = new THREE.Group();
  borla.position.set(0.95, 0.42, 0.68);
  capelo.add(borla);
  por(borla, cil(0.02, 0.36, 0.02, 10), M.lima, 0, -0.18);
  por(borla, new THREE.SphereGeometry(0.065, 20, 14), M.lima, 0, -0.37);
  por(borla, cil(0.05, 0.34, 0.08, 14), M.lima, 0, -0.55);
  return {
    g,
    tick(t) {
      capelo.position.y = 0.2 + 0.09 * Math.sin(t * 1.3);
      capelo.rotation.set(0.05 * Math.sin(t * 0.9), 0.12 * Math.sin(t * 0.6), -0.1);
      borla.rotation.set(0.16 * Math.sin(t * 1.7), 0, 0.1 + 0.12 * Math.sin(t * 1.3 + 1));
    },
  };
}

const N_FOGOS = 5, N_FAISCAS = 70;

/** Presente de Ano Novo: ao abrir, o 6 de 2026 cai, o 7 entra e saem fogos. */
export function presente(curso: string, preco: string): Modelo {
  const g = new THREE.Group();

  // caixa
  const cx = new THREE.Group();
  cx.position.y = -1; cx.rotation.set(0.24, -0.5, 0); cx.scale.setScalar(0.86);
  g.add(cx);
  const L = 1.9, y0 = -0.35, parede = caixa(L, 1.35, 0.08, 0.03), fita = caixa(0.34, 1.37, 0.03, 0.012);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2, s = Math.sin(a), c = Math.cos(a);
    por(cx, parede, M.preto, s * (L / 2 - 0.04), y0, c * (L / 2 - 0.04), 0, a);
    por(cx, fita, M.lima, s * (L / 2 + 0.01), y0, c * (L / 2 + 0.01), 0, a);
  }
  por(cx, new THREE.PlaneGeometry(L - 0.16, L - 0.16), M.luz, 0, y0 + 0.2, 0, -Math.PI / 2);

  const tampa = new THREE.Group();
  cx.add(tampa);
  por(tampa, caixa(L + 0.16, 0.34, L + 0.16), M.preto);
  por(tampa, caixa(0.35, 0.36, L + 0.2, 0.02), M.lima); por(tampa, caixa(L + 0.2, 0.36, 0.35, 0.02), M.lima);
  for (const s of [1, -1]) {
    const curva = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.34 * s, 0.34, 0), V(0.74 * s, 0.42, 0), V(0.82 * s, 0.16, 0), V(0.42 * s, 0, 0)], true, "catmullrom", 0.6);
    const n = 56, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const p = curva.getPoint(i / n), w = 0.07 + 0.11 * Math.min(1, Math.abs(p.x) / 0.5);
      pos.push(p.x, p.y, -w, p.x, p.y, w);
      if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    por(tampa, geo, M.lima, 0, 0.2);
  }
  por(tampa, caixa(0.26, 0.22, 0.28, 0.08), M.lima, 0, 0.27);

  // cartão com o preço
  const cartao = new THREE.Group();
  cx.add(cartao);
  por(cartao, caixa(1.5, 0.92, 0.06, 0.03), M.creme);
  const face = rotulo(1024, 620, (c) => {
    c.fillStyle = "#14140f"; c.textAlign = "center";
    c.font = `600 84px ${FONTE}`; c.fillText(curso, 512, 190, 940);
    c.font = `800 210px ${FONTE}`; c.fillText(preco, 512, 430, 960);
  });
  por(cartao, new THREE.PlaneGeometry(1.48, 0.896), face, 0, 0, 0.032);

  // 2026 -> 2027
  const fonte = new FontLoader().parse(digitos as unknown as Parameters<FontLoader["parse"]>[0]);
  const digito = (ch: string, x: number, mat: THREE.Material) => {
    const geo = extrudar(fonte.generateShapes(ch, 1.15), 0.3, 0.03);
    geo.center();
    return por(g, geo, mat, x, 1.55, -0.7);
  };
  const fixos = ["2", "0", "2"].map((ch, i) => digito(ch, -1.53 + i * 1.02, M.creme));
  const seis = digito("6", 1.53, M.aco), sete = digito("7", 1.53, M.lima);

  // fogos
  const n = N_FOGOS * N_FAISCAS, dir = new Float32Array(n * 3), posF = new Float32Array(n * 3), corF = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const z = 1 - (2 * ((i % N_FAISCAS) + 0.5)) / N_FAISCAS, a = i * 2.39996, r = Math.sqrt(1 - z * z), k = 0.75 + ((i * 7919) % 100) / 400;
    dir.set([Math.cos(a) * r * k, Math.sin(a) * r * k, z * k], i * 3);
  }
  const geoF = new THREE.BufferGeometry();
  geoF.setAttribute("position", new THREE.BufferAttribute(posF, 3));
  geoF.setAttribute("color", new THREE.BufferAttribute(corF, 3));
  const fogos = new THREE.Points(geoF, new THREE.PointsMaterial({ size: 0.055, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  fogos.frustumCulled = false;
  g.add(fogos);
  const cores = [LIME, "#ffffff", "#ff9a3c", "#e6ff8a", "#f1efe3"].map((c) => new THREE.Color(c));

  return {
    g,
    tick(t, aberto = 1) {
      const b = Math.sin(t * 1.1) * 0.05, salta = suave(aberto / 0.55), sobe = suave((aberto - 0.18) / 0.6);
      const treme = aberto < 0.02 ? Math.sin(t * 22) * 0.02 * Math.max(0, Math.sin(t * 1.6)) : 0; // fechado, chama atenção
      tampa.position.set(1.2 * salta, 0.4 + (0.55 + b) * salta + Math.sin(salta * Math.PI) * 0.5, -0.55 * salta);
      tampa.rotation.set(-0.2 * salta, 0.15 * salta, treme - (0.75 + b) * salta);
      cartao.position.set(-0.16, -0.45 + (1.12 + b) * sobe, 0.12);
      cartao.rotation.set(-0.2 * sobe, 0.4 * sobe + 0.08 * Math.sin(t * 0.8), 0.07 * sobe);
      cartao.visible = aberto > 0.1;

      fixos.forEach((d, i) => { d.position.y = 1.55 + 0.04 * Math.sin(t * 1.4 + i * 0.8); });
      const cai = limitar((aberto - 0.15) / 0.45), entra = limitar((aberto - 0.45) / 0.55);
      seis.visible = cai < 1;
      seis.position.y = 1.55 - 5 * cai * cai; seis.rotation.z = -2.2 * cai;
      sete.visible = entra > 0;
      const quica = 1 - Math.abs(Math.cos(entra * Math.PI * 2.5)) * (1 - entra) ** 1.5;
      sete.position.y = 1.55 + (1 - quica) * 2 + 0.04 * Math.sin(t * 1.4 + 2.4);

      fogos.visible = aberto > 0.6;
      if (!fogos.visible) return;
      for (let f = 0; f < N_FOGOS; f++) {
        const ciclo = t / 2.6 + f / N_FOGOS, v = Math.floor(ciclo), u = ciclo - v;
        const ox = Math.sin(v * 12.9 + f * 4.1) * 2, oy = 1.1 + Math.sin(v * 7.3 + f * 2.7) * 1, r = 1.1 * (1 - Math.exp(-4 * u)), luz = (1 - u) ** 2;
        const cor = cores[(v + f) % cores.length]!;
        for (let i = f * N_FAISCAS; i < (f + 1) * N_FAISCAS; i++) {
          const j = i * 3;
          posF[j] = ox + dir[j]! * r; posF[j + 1] = oy + dir[j + 1]! * r - 0.7 * u * u; posF[j + 2] = -1.3 + dir[j + 2]! * r;
          corF[j] = cor.r * luz; corF[j + 1] = cor.g * luz; corF[j + 2] = cor.b * luz;
        }
      }
      geoF.attributes.position!.needsUpdate = true;
      geoF.attributes.color!.needsUpdate = true;
    },
  };
}

/** Caixas de luz que aparecem refletidas no metal. */
export function estudio(gl: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color("#15151a");
  const luz = (w: number, h: number, x: number, y: number, z: number, k: number, cor = "#ffffff") => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  luz(7, 3, 0, 8, 2, 9); luz(2, 8, -8, 1, 3, 7); luz(1.2, 8, 8, 1, 2, 9); luz(5, 1, 2, -5, 6, 2.5, LIME); luz(7, 5, -3, 2, 9, 1.5); luz(8, 1, 0, 3, -9, 5);
  const p = new THREE.PMREMGenerator(gl), t = p.fromScene(s, 0.02).texture;
  p.dispose();
  return t;
}

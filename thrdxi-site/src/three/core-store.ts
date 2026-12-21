/** Estado por quadro dos modelos 3D, fora do React (lido em useFrame). */
export const coreStore = {
  paused: false,
  dragging: false,
  hot: false,
  rotX: 0,
  rotY: 0,
  velX: 0,
  velY: 0,
  /** Ponteiro normalizado (-1..1) para variação de luz e perspectiva. */
  px: 0,
  py: 0,
  /** Presente: alvo (0 fechado, 1 aberto) e progresso da abertura. */
  aberto: 0,
  abertura: 0,
};

export function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

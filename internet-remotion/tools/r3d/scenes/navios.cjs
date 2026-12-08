// 38,22–42,12 s: "E os navios? Também possuem equipamentos próprios para navegar." Navio porta-contêineres no mar ao anoitecer.
module.exports = {
  frag: 'mar.glsl',
  params(t, S) {
    const u = t / S.dur; const z = 1.6 * t;
    const a = 0.75 - 0.35 * S.ease(u); const d = 21 - 4 * S.ease(u);
    return {
      camPos: [d * Math.sin(a), 4.2 - 1.0 * u, z + d * Math.cos(a)], camTgt: [0, 1.6, z - 1.0], camRoll: 0.02 * Math.sin(t * 0.8), focal: 1.75,
      shake: [0.01 * Math.sin(t * 1.3), 0.012 * Math.sin(t * 1.1)],
      shipZ: z, portOn: 0, warn: 0, dusk: 0.8, radarOn: 1, expo: 1.1, fade: 1,
    };
  },
};

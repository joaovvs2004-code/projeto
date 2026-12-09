// Teste do personagem: poses em quadros diferentes.
const POSE = [
  { armR: [0.0, 0.12, 0.1], armL: [0.0, 0.12, 0.1], legs: [0, 0, 0, 0], headR: [0, 0, 0], yaw: 0 },
  { armR: [1.4, 0.15, 0.3], armL: [0.2, 0.25, 0.9], legs: [0.35, -0.35, 0.2, 0.0], headR: [0.05, 0.3, 0.05], yaw: 0.6 },
  { armR: [2.6, 0.1, 1.2], armL: [0.5, 0.3, 1.3], legs: [0.1, -0.1, 0, 0], headR: [-0.15, 0, 0], yaw: -0.5, tool: 1 },
  { armR: [2.9, 0.5, 0.2], armL: [2.9, 0.5, 0.2], legs: [0, 0, 0, 0], headR: [-0.1, 0, 0.1], yaw: 3.14 },
  { armR: [1.0, 0.2, 0.9], armL: [0.0, 0.12, 0.1], legs: [0, 0, 0, 0], headR: [0, 0, 0], yaw: 0, cam: [[0.3, 1.95, 2.2], [0, 1.85, 0]] },
  { armR: [0.0, 0.12, 0.1], armL: [0.0, 0.12, 0.1], legs: [0, 0, 0, 0], headR: [0, 0, 0], yaw: 1.2, cam: [[0.3, 1.95, 2.2], [0, 1.85, 0]] },
];
module.exports = {
  frag: 'teste.glsl', scene: 'terreno',
  params(t, S) {
    const P = POSE[Math.min(POSE.length - 1, Math.floor(t))];
    return {
      sunDir: [-0.45, 0.75, 0.48].map(v => v / Math.hypot(-0.45, 0.75, 0.48)),
      hP: [0, 0, 0], hYaw: P.yaw, hScale: 1, legs: P.legs, lean: 0, armR: P.armR, armL: P.armL, headR: P.headR,
      mouth: (t % 1) > 0.5 ? 0.8 : 0.2, browUp: 0.5, blink: 0, smileK: 0.5, tool: P.tool || 0, hOn: 1,
      camPos: P.cam ? P.cam[0] : [0.8, 1.7, 5.2], camTgt: P.cam ? P.cam[1] : [0, 1.0, 0], camRoll: 0, focal: 1.9, shake: [0, 0], expo: 1.25, fade: 1,
    };
  },
};

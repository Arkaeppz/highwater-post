// Seeded RNG: every flight over the Vayra chain is the same archipelago.
window.HP = window.HP || {};
HP.makeRng = function (seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};
HP.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
HP.lerp = (a, b, t) => a + (b - a) * t;
HP.wrapAngle = function (a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};

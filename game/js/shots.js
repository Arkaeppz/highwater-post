// Staged deterministic scenes for screenshots: ?shot=cover|ring|runway|debrief
// v6 staging rules (flight_game_dev + cover-komposisi-kuat):
//  · Hero on a third, whole — wingtips inside the frame, never cropped.
//  · The objective (next ring / strip) whole and clear of the dilemma card.
//  · Three depth layers every frame: foreground island/trees, hero +
//    objective midground, headlands/sky background.
//  · VESK is placed by ROUTE DISTANCE (HP.placeRival), so her letters and
//    her visible position agree; she is in frame in every shot.
//  · Cameras are absolute (cam.at / cam.aim) so framing is exact, and the
//    fixed elapsed phase in main keeps every frame byte-stable.
HP.stageShot = function (name, st, world) {
  const route = HP.routePoints(world);
  const set = (x, y, z, heading, pitch, bank, speed, score, letters, spent, earned, rivalDist) => {
    st.pos.set(x, y, z); st.heading = heading; st.pitch = pitch; st.bank = bank;
    st.speedKt = speed; st.score = score; st.letters = letters; st.ringsTaken = letters;
    st.heightSpent = spent; st.heightEarned = earned;
    st.windKt = y * 8 > 2600 ? 14 : (y * 8 < 900 ? -9 : 4);
    st.varioFpm = Math.sin(pitch) * speed * 16.5 - 330;
    st.strip = null; st.burst = null;
    st.feel = { ringPulse: 0, fovKick: 0, shake: 0, flash: 0 };
    world.rings.forEach((r, i) => {
      r.taken = i < letters;
      r.mesh.material.color.set(r.taken ? 0x7ef0c9 : 0xffb84d);
      r.inner.material.color.set(r.taken ? 0x7ef0c9 : 0xffd166);
      if (r.envelope) r.envelope.visible = !r.taken;
      if (r.flags) r.flags.visible = !r.taken;
    });
    HP.placeRival(st, world, rivalDist);   // letters derive from position
    HP.updateGuidance(st, world);
  };
  // Show rings in [first..last] only (taken hero ring + next + one beyond
  // for depth); hide the rest and every thermal except the listed indices.
  const declutter = (first, last, keepThermals) => {
    world.rings.forEach((r, i) => {
      const show = i >= first && i <= last;
      [r.mesh, r.rim, r.inner, r.beacon].forEach(m => { if (m) m.visible = show; });
      if (r.envelope) r.envelope.visible = show && !r.taken;
      if (r.flags) r.flags.visible = show && !r.taken;
    });
    if (world.thermals) world.thermals.children.forEach(child => {
      if (child.userData.thermalIndex !== undefined)
        child.visible = keepThermals.includes(child.userData.thermalIndex) && child.userData.thermalRing === undefined;
    });
  };

  if (name === "cover") {
    // Diving at the Ternwick ring (next, gold, whole, right of centre);
    // VESK already through it and climbing away upper-right — she leads
    // 2–1 and the frame says so. Brinewick/Ternwick harbour below-left is
    // the foreground layer, headlands + thermal the background.
    set(-128, 260, -302, 0.9, -0.16, -0.12, 124, 860, 1, 1840, 620, route.cum[2] + 130);
    st.timeSec = 74; st.hull = 100; st.minAltFt = 1180;
    st.feel.fovKick = 0.35;
    st.cam = { at: [-176, 274, -244], aim: [34, 202, -410], exposure: 1.14 };
    declutter(1, 3, [2]);
  } else if (name === "ring") {
    // The delivery instant at Mothlight: hero just through the ring
    // (burst mid-pop, ring turned mint), VESK neck-and-neck beyond it
    // toward Cinderhold, Cinderhold — next, with its emergency strip — the
    // guidance target. Front-quarter camera so hero, burst ring and
    // rival are all whole in one frame.
    const ring = world.rings[2];
    set(428, 212, -648, 0.82, -0.18, -0.18, 116, 1760, 2, 3260, 1410, route.cum[3] + 120);
    st.timeSec = 138; st.hull = 92; st.minAltFt = 940;
    st.burst = null;
    st.feel.ringPulse = 0.35; st.feel.fovKick = 0.45; st.feel.flash = 0;
    st.cam = { at: [378, 232, -588], aim: [516, 160, -726], exposure: 1.16 };
    declutter(2, 3, [4, 5]);
  } else if (name === "runway") {
    // Final approach to Gullrest: hero whole on the left third, the full
    // strip + hangar centre-right, VESK also 12/12 on her own final in
    // the background — a race to land — far-shore peaks closing
    // the sky. Foreground trees/houses bottom edge.
    set(-60, 108, -4042, 0.02, -0.12, 0.05, 79, 6840, 12, 14920, 11840, route.cum[12] + 250);
    st.timeSec = 512; st.hull = 86; st.minAltFt = 512;
    st.cam = { at: [-20, 118, -3962], aim: [-60, 70, -4280], exposure: 1.18 };
    declutter(12, 12, [22, 23]);
  } else if (name === "thermal") {
    set(-350, 285, -330, 2.25, 0.1, 0.72, 76, 900, 1, 2100, 2600, route.cum[2] - 60);
    st.varioFpm = 940; st.inThermal = true; st.timeSec = 96;
    declutter(1, 2, [1, 2]);
  } else if (name === "debrief") {
    // Parked ON the strip (wheels touching), hero whole lower-left
    // clear of the panel, strip running away under it, VESK (12/12)
    // still on final in the background — beaten to the landing. Brighter exposure + fill (main) so the scene reads
    // as dusk, not night; panel shifted right in main so it never
    // covers the hero.
    set(-60, 46.6, -4176, 0, 0, 0, 0, 8920, 12, 16480, 13920, route.cum[12] + 430);
    st.landed = true; st.finished = true; st.hull = 86;
    st.timeSec = 812; st.minAltFt = 512; st.varioFpm = 0;
    st.cam = { at: [28, 68, -4108], aim: [-30, 47, -4220], exposure: 1.3 };
    declutter(12, 12, [22, 23]);
  }
  HP.updateGuidance(st, world);
  return st;
};

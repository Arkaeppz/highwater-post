// Staged deterministic scenes for screenshots: ?shot=cover|ring|runway|debrief
// v6 staging rules (flight_game_dev + cover-komposisi-kuat), re-measured
// against the round-2 sample band 51–100 (hero 25–40% of frame width):
//  · CLOSE chase camera, 61–65 units from the hero (v5: 77–113): hero
//    bounding box 35–38% of frame width, centre x≈0.30 in flight shots,
//    whole — wingtips inside the frame, never cropped, clear of the
//    law bar above and the instrument/dilemma panels below.
//  · The objective (next ring / strip) whole, large, right of the hero
//    and clear of the dilemma card; hero banks toward it, so the ring
//    sits right of the nose and the turn reads in one frame.
//  · Three depth layers every frame: foreground island/sea, hero +
//    objective midground, headlands/sky background.
//  · VESK is placed by ROUTE DISTANCE (HP.placeRival), so her letters and
//    her visible position agree. She is in frame where she is actually
//    near (cover 2/12, ring 3/12, both ahead); by the runway she is
//    10/12 and 1,000+ units south, so she is honestly off-frame there
//    and in the debrief — beaten, not pasted into the background.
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
    // Banking right and diving onto the Ternwick ring (next, gold,
    // whole, centre-right, ~18% of frame width); VESK already through
    // it and climbing away upper-right — she leads 2–1 and the frame
    // says so. Ternwick island below the ring is the foreground layer,
    // the Mothlight ring + thermal the background. Cam→hero 61 units,
    // hero box x 0.12–0.49 (36% wide), centre (0.31, 0.41).
    set(-82, 208, -322, 0.46, -0.20, 0.22, 124, 860, 1, 1840, 620, route.cum[2] + 130);
    st.timeSec = 74; st.hull = 100; st.minAltFt = 1180;
    st.feel.fovKick = 0.35;
    st.cam = { at: [-102, 221, -265], aim: [-18, 167, -393], exposure: 1.14 };
    declutter(1, 3, [2]);
  } else if (name === "ring") {
    // Diving onto the Mothlight ring (next, gold, whole, ~24% of frame
    // width right of the hero); VESK has just threaded it (3/12) and is
    // climbing away beyond it, upper-centre. Cam→hero 61 units, hero
    // box x 0.10–0.48 (38% wide), centre (0.30, 0.35); ring bottom
    // stays clear of the dilemma card.
    set(428, 194, -640, 0.30, -0.18, 0.20, 116, 1760, 2, 3260, 1410, route.cum[3] + 60);
    st.timeSec = 138; st.hull = 92; st.minAltFt = 940;
    st.burst = null;
    st.feel.ringPulse = 0.35; st.feel.fovKick = 0.45; st.feel.flash = 0;
    st.cam = { at: [416, 208, -583], aim: [475, 149, -699], exposure: 1.16 };
    declutter(2, 3, [4, 5]);
  } else if (name === "runway") {
    // Final approach to Gullrest: hero whole on the left third, strip
    // running away centre-frame, hangar right of the far end, far-shore
    // peaks closing the sky. VESK is 10/12, 1,000+ units south — off
    // frame, beaten to the landing. Cam→hero 65 units, hero box
    // x 0.12–0.50 (37% wide), centre (0.31, 0.41).
    set(-63, 96, -4104, -0.02, -0.13, 0.06, 79, 6840, 12, 14920, 11840, route.cum[10] + 60);
    st.timeSec = 512; st.hull = 86; st.minAltFt = 512;
    st.cam = { at: [-52, 108, -4046], aim: [-44, 55, -4195], exposure: 1.18 };
    declutter(12, 12, [22, 23]);
  } else if (name === "thermal") {
    set(-350, 285, -330, 2.25, 0.1, 0.72, 76, 900, 1, 2100, 2600, route.cum[2] - 60);
    st.varioFpm = 940; st.inThermal = true; st.timeSec = 96;
    declutter(1, 2, [1, 2]);
  } else if (name === "debrief") {
    // Parked ON the strip just past the threshold (wheels touching),
    // hero big in the left foreground, strip running away under it to
    // the hangar behind the panel. Camera sits inside the tree-free
    // strip corridor, so no tree crosses the hero; the panel takes the
    // right ~54vw (main) and the hero box ends at x 0.39, clear of it.
    // VESK is 10/12, ~1,000 units south — not in frame, beaten clearly.
    // Brighter exposure + fill (main) so the scene reads as dusk, not
    // night. Cam→hero 63 units, hero box x 0.04–0.39 (35% wide),
    // centre (0.20, 0.63).
    set(-60, 46.6, -4208, 0, 0, 0, 0, 8920, 12, 16480, 13920, route.cum[10] + 430);
    st.landed = true; st.finished = true; st.hull = 86;
    st.timeSec = 812; st.minAltFt = 512; st.varioFpm = 0;
    st.cam = { at: [-14, 56, -4166], aim: [-85, 44, -4390], exposure: 1.3 };
    declutter(12, 12, [22, 23]);
  }
  HP.updateGuidance(st, world);
  return st;
};

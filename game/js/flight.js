// Energy flight model: altitude and speed are one purse, spent both ways.
// Dive and speed is bought with feet; climb and feet are bought with knots.
//
// v6 gameplay truth (every claim the HUD makes is now a mechanism):
//  · Letters are an ORDERED route — only the next ring pays; flying through
//    a later ring is a named, throttled "out of order" event, never a score.
//  · The two emergency strips (Cinderhold, Lowtide) and an early Gullrest
//    arrival are real landings: roll out, repair hull at a priced rate
//    while VESK keeps flying, then pay the winch to relaunch.
//  · VESK flies the same route polyline the player does. Her letters are
//    counted when her position crosses a ring, her pace varies per leg
//    (slow climb after each ring, fast dive into the next), and her
//    position/heading/bank are exposed for the renderer every step.
//  · Guidance + energy forecast are computed here (st.guide / st.forecast)
//    so any HUD can render bearing, turn, ETA, arrival height and the
//    priced alternative without re-deriving physics.
HP.STRIP_PRICE = { repairPerHull: 6, relaunch: 250 };   // points, shown in HUD
HP.GLIDE_RATIO = 15;                                     // still-air, manoeuvring

HP.emergencyStrips = function () {
  // Derived from the island table the world was built from — same centres,
  // same plateau height (HP.runwayTopY), strip visual is 24 wide × 190 long.
  return HP.ISLANDS.filter(i => i.strip).map(i => ({
    name: i.name, x: i.x, z: i.z, y: HP.runwayTopY(i) + 0.55,
    halfW: 15, halfL: 98, emergency: true
  }));
};

// Route polyline: cliff start → 12 rings in order → Gullrest threshold.
HP.routePoints = function (world) {
  if (world && world._route) return world._route;
  const pts = [new THREE.Vector3(-560, 300, 240)];
  if (world && world.rings) for (const r of world.rings) pts.push(new THREE.Vector3(r.x, r.y, r.z));
  const rw = (world && world.runway) || { x: -60, y: 39, z: -4340 };
  pts.push(new THREE.Vector3(rw.x, rw.y + 8, rw.z + 60));
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const route = { pts, cum, total: cum[cum.length - 1] };
  if (world) world._route = route;
  return route;
};

// Place the rival at an exact route distance. Letters = rings crossed.
HP.placeRival = function (st, world, dist) {
  const route = HP.routePoints(world);
  const d = HP.clamp(dist, 0, route.total);
  let leg = 0;
  while (leg < route.cum.length - 2 && route.cum[leg + 1] < d) leg++;
  const a = route.pts[leg], b = route.pts[leg + 1];
  const legLen = Math.max(1, route.cum[leg + 1] - route.cum[leg]);
  const f = HP.clamp((d - route.cum[leg]) / legLen, 0, 1);
  const pos = a.clone().lerp(b, f);
  // She pays the same law: climb out of each ring, dive into the next.
  pos.y += Math.sin(f * Math.PI) * 52;
  const heading = Math.atan2(b.x - a.x, -(b.z - a.z));
  const next = route.pts[Math.min(leg + 2, route.pts.length - 1)];
  const headingNext = Math.atan2(next.x - b.x, -(next.z - b.z));
  const turn = HP.wrapAngle(headingNext - heading);
  const r = st.rival || (st.rival = {});
  r.dist = d; r.leg = leg; r.legFrac = f; r.pos = pos;
  r.heading = heading;
  r.pitch = HP.clamp(Math.atan2((b.y - a.y) + Math.cos(f * Math.PI) * 52 * Math.PI / legLen * legLen / 8, legLen) * 2.2, -0.34, 0.3);
  r.bank = HP.clamp(turn * f * f * 0.85, -0.8, 0.8) + Math.sin((st.timeSec || 0) * 0.9 + leg) * 0.05;
  r.letters = 0;
  for (let i = 1; i <= 12 && i < route.cum.length; i++) if (d >= route.cum[i]) r.letters = i;
  r.nextIsland = r.letters < 12 && world && world.rings[r.letters]
    ? world.rings[r.letters].island : "GULLREST";
  r.finished = d >= route.total - 1;
  st.rivalLetters = r.letters;
  return r;
};

function rivalStep(st, world, dt, events) {
  const route = HP.routePoints(world);
  const before = st.rival ? st.rival.letters : 0;
  const leg = st.rival ? st.rival.leg : 0;
  const f = st.rival ? st.rival.legFrac : 0;
  // Per-leg pace is fixed (deterministic): some legs she is simply faster.
  const legPace = 0.9 + ((leg * 37) % 5) * 0.045;          // 0.90–1.08
  // Slow while climbing away from a ring, fast on the dive in.
  const phasePace = f < 0.38 ? 0.74 : (f > 0.78 ? 1.14 : 0.97);
  let speed = 41 * legPace * phasePace;                    // world units/sec
  if (st.rival) for (const s of HP.STORMS || [])
    if (Math.hypot(st.rival.pos.x - s.x, st.rival.pos.z - s.z) < 175) speed *= 0.86;
  const r = HP.placeRival(st, world, (st.rival ? st.rival.dist : 0) + speed * dt);
  r.speed = speed;
  if (r.letters > before) events.push({ type: "rivalLetter", island: r.nextIsland, count: r.letters });
  if (r.finished && !st._rivalDoneTold) {
    st._rivalDoneTold = true;
    events.push({ type: "rivalFinished", count: r.letters });
  }
  return r;
}

HP.newFlightState = function () {
  const st = {
    pos: new THREE.Vector3(-560, 300, 240),
    heading: 0.72, pitch: -0.06, bank: 0,
    speedKt: 92, varioFpm: -320, windKt: 4,
    score: 0, hull: 100, letters: 0, ringsTaken: 0, nextRingIndex: 0,
    heightSpent: 0, heightEarned: 0, rivalLetters: 0, rival: null,
    stalled: false, landed: false, crashed: false, finished: false,
    inThermal: false, inStorm: false, thermalLiftFpm: 0,
    timeSec: 0, minAltFt: 99999,
    strip: null, stripCount: 0, repairSpent: 0,
    guide: null, forecast: null,
    feel: { ringPulse: 0, fovKick: 0, shake: 0, flash: 0 },
    _wrongRingAt: -99, _stripGrace: 0, _stallTold: false
  };
  return st;
};

// Guidance + forecast: one computation, rendered by HUD/main, staged by shots.
HP.updateGuidance = function (st, world) {
  if (!world || !world.rings) return null;
  const route = HP.routePoints(world);
  const nextIdx = world.rings.findIndex(r => !r.taken);
  st.nextRingIndex = nextIdx < 0 ? 12 : nextIdx;
  const target = nextIdx >= 0 ? world.rings[nextIdx]
    : { x: world.runway.x, y: world.runway.y + 8, z: world.runway.z, island: "GULLREST", pay: 500 };
  const dx = target.x - st.pos.x, dz = target.z - st.pos.z;
  const dist = Math.hypot(dx, dz);
  const bearing = Math.atan2(dx, -dz);
  const rel = HP.wrapAngle(bearing - st.heading);
  const altFt = st.pos.y * 8;
  // Kinetic height: speed above best-glide is feet in the bank (v²/2g).
  const energyFt = altFt + (st.speedKt * st.speedKt - 88 * 88) * 0.0442;
  const glideCostFt = dist * 8 / HP.GLIDE_RATIO;
  const arrivalFt = energyFt - glideCostFt;
  const marginFt = arrivalFt - target.y * 8;
  const groundSpeed = Math.max(12, (st.speedKt + (st.windKt || 0)) * 0.62);
  const status = st.strip ? "ON STRIP"
    : marginFt > 650 ? "RICH" : marginFt > 180 ? "OK"
    : marginFt > -160 ? "TIGHT" : "SHORT";
  // Nearest thermal and nearest strip are the two priced alternatives.
  let thermal = null;
  for (const t of HP.THERMALS || []) {
    const d = Math.hypot(t.x - st.pos.x, t.z - st.pos.z);
    if (!thermal || d < thermal.dist) thermal = {
      dist: d, distNm: d * 0.008,
      relDeg: Math.round(THREE.MathUtils.radToDeg(HP.wrapAngle(Math.atan2(t.x - st.pos.x, -(t.z - st.pos.z)) - st.heading)))
    };
  }
  let strip = null;
  for (const s of HP.emergencyStrips().concat([{ name: "GULLREST", x: world.runway.x, z: world.runway.z, y: world.runway.y }])) {
    const d = Math.hypot(s.x - st.pos.x, s.z - st.pos.z);
    const margin = energyFt - d * 8 / HP.GLIDE_RATIO - s.y * 8;
    if (!strip || d < strip.dist) strip = { name: s.name, dist: d, distNm: d * 0.008, marginFt: Math.round(margin), reachable: margin > -80 };
  }
  const turnArrow = Math.abs(rel) < 0.1 ? "▲" : rel > 0 ? (rel > 0.75 ? "▶▶" : "▶") : (rel < -0.75 ? "◀◀" : "◀");
  const advice = st.strip
    ? "REPAIR −" + HP.STRIP_PRICE.repairPerHull + " PTS/% · WINCH −" + HP.STRIP_PRICE.relaunch
    : st.stalled ? "DIVE — BUY SPEED BACK"
    : status === "SHORT" ? "SHORT — THERMAL " + (thermal && thermal.relDeg >= 0 ? "▶" : "◀") + " " + (thermal ? thermal.distNm.toFixed(1) : "?") + " NM"
    : status === "TIGHT" ? "TIGHT — CLIP A THERMAL OR DIVE LATE"
    : st.hull < 45 && strip && strip.reachable ? "HULL " + Math.round(st.hull) + "% — STRIP " + strip.name + " IN REACH"
    : "ON THE LINE — SPEND IT LOW";
  // Race gap in seconds of route, not a fake letter clock.
  const playerDist = HP.clamp(route.cum[Math.min(st.nextRingIndex + 1, 13)] - dist,
    route.cum[Math.min(st.nextRingIndex, 13)], route.total);
  const rivalDist = st.rival ? st.rival.dist : 0;
  st.guide = {
    targetName: target.island, targetIndex: st.nextRingIndex,
    bearingDeg: ((Math.round(THREE.MathUtils.radToDeg(bearing)) % 360) + 360) % 360,
    relDeg: Math.round(THREE.MathUtils.radToDeg(rel)), turnArrow,
    dist, distNm: dist * 0.008, etaSec: Math.round(dist / groundSpeed),
    dropFt: Math.round((st.pos.y - target.y) * 8), advice, thermal, strip,
    rivalGapSec: Math.round((rivalDist - playerDist) / 41),
    rivalNext: st.rival ? st.rival.nextIsland : "BRINEWICK"
  };
  st.forecast = {
    altFt: Math.round(altFt), energyFt: Math.round(energyFt),
    glideCostFt: Math.round(glideCostFt), arrivalFt: Math.round(arrivalFt),
    marginFt: Math.round(marginFt), status,
    // Feet you may still spend and arrive; negative = feet you must earn.
    spendableFt: Math.round(marginFt)
  };
  // Aliases the HUD reads (nextObjective / energyForecast / arrivalAltFt).
  st.nextObjective = {
    island: target.island, name: target.island,
    x: target.x, y: target.y, z: target.z,
    bearingDeg: st.guide.bearingDeg, turnDeg: st.guide.relDeg,
    distNm: st.guide.distNm, etaSec: st.guide.etaSec
  };
  st.arrivalAltFt = Math.round(arrivalFt);
  const sinkNow = st.varioFpm < -60 ? -st.varioFpm : 300;
  st.energyForecast = Object.assign({}, st.forecast, {
    // HUD reads afterDiveAltFt as the objective's own altitude (the dive
    // price); arrivalFt/marginFt carry the forecast itself.
    afterDiveAltFt: Math.round(target.y * 8),
    glideMinutes: altFt / sinkNow,
    label: st.strip
      ? "ON STRIP · REPAIR −" + HP.STRIP_PRICE.repairPerHull + "/% · WINCH −" + HP.STRIP_PRICE.relaunch
      : status === "SHORT"
        ? "SHORT " + Math.round(marginFt) + " FT — THERMAL " +
          (thermal && thermal.relDeg >= 0 ? "▶" : "◀") + " " +
          (thermal ? thermal.distNm.toFixed(1) : "?") + " NM"
        : "ENERGY MARGIN " + (marginFt >= 0 ? "+" : "−") +
          Math.abs(Math.round(marginFt)).toLocaleString("en-US") + " FT · " + status
  });
  return st.guide;
};

function stripStep(st, input, dt, world, events) {
  const s = st.strip;
  s.t += dt;
  st.pitch = HP.lerp(st.pitch, s.phase === "launch" ? 0.3 : 0, dt * 2.4);
  st.bank = HP.lerp(st.bank, 0, dt * 3);
  st.varioFpm = s.phase === "launch" ? 1500 : 0;
  if (s.phase === "roll") {
    st.speedKt = Math.max(0, st.speedKt - 15 * dt);
    st.pos.x += Math.sin(st.heading) * st.speedKt * 0.62 * dt;
    st.pos.z += -Math.cos(st.heading) * st.speedKt * 0.62 * dt;
    st.pos.x = HP.clamp(st.pos.x, s.x - s.halfW, s.x + s.halfW);
    st.pos.z = HP.clamp(st.pos.z, s.z - s.halfL, s.z + s.halfL);
    if (st.speedKt < 1) { s.phase = "parked"; events.push({ type: "stripParked", name: s.name, hull: st.hull }); }
  }
  if (s.phase === "roll" || s.phase === "parked") {
    st.pos.y = s.y + 7.6;
    // Repair is priced twice: points per hull percent, and VESK's time.
    if (st.hull < 100) {
      const fixed = Math.min(100 - st.hull, 2.4 * dt);
      st.hull += fixed; s.repaired += fixed;
      const cost = fixed * HP.STRIP_PRICE.repairPerHull;
      st.score -= cost; s.repairCost += cost; st.repairSpent += cost;
    }
    if ((input.launch || input.pitch > 0.6) && st.speedKt < 14) {
      s.phase = "launch"; s.t = 0; s.launchFromY = st.pos.y;
      st.score -= HP.STRIP_PRICE.relaunch;
      events.push({ type: "relaunch", name: s.name, cost: HP.STRIP_PRICE.relaunch,
        repaired: Math.round(s.repaired), repairCost: Math.round(s.repairCost) });
    }
  } else if (s.phase === "launch") {
    // Winch launch up the strip the way you face (N or S): bought height,
    // honestly labelled. Guidance points you back to the route after.
    st.heading = HP.lerp(st.heading, Math.round(st.heading / Math.PI) * Math.PI, dt * 1.6);
    st.speedKt = HP.lerp(st.speedKt, 84, dt * 1.15);
    const f = HP.clamp(s.t / 2.6, 0, 1);
    st.pos.y = s.launchFromY + f * f * 102;
    st.pos.x += Math.sin(st.heading) * st.speedKt * 0.62 * dt;
    st.pos.z += -Math.cos(st.heading) * st.speedKt * 0.62 * dt;
    if (f >= 1) {
      events.push({ type: "airborne", name: s.name, hull: Math.round(st.hull) });
      st.strip = null; st._stripGrace = 4; st.pitch = 0.08;
    }
  }
}

HP.stepFlight = function (st, input, dt, world) {
  if (st.landed || st.crashed) return [];
  const events = [];
  st.timeSec += dt;
  st._stripGrace = Math.max(0, (st._stripGrace || 0) - dt);
  for (const k of ["ringPulse", "fovKick", "shake", "flash"])
    st.feel[k] = Math.max(0, st.feel[k] - dt * (k === "shake" ? 2.6 : 1.5));
  rivalStep(st, world, dt, events);

  if (st.strip) {
    stripStep(st, input, dt, world, events);
    st.minAltFt = Math.min(st.minAltFt, st.pos.y * 8);
    HP.updateGuidance(st, world);
    return events;
  }

  // Pitch and bank answer at every speed; authority fades near the stall.
  const authority = HP.clamp(st.speedKt / 85, 0.35, 1.15);
  st.pitch = HP.clamp(st.pitch + input.pitch * 0.85 * authority * dt, -0.62, 0.5);
  if (!input.pitch) st.pitch = HP.lerp(st.pitch, -0.05, dt * 0.55);
  const targetBank = input.bank * 0.95;
  st.bank = HP.lerp(st.bank, targetBank, dt * 3.2);
  st.heading += Math.sin(st.bank) * 0.62 * authority * dt * (92 / Math.max(st.speedKt, 40));

  // The purse: gravity along the flight path trades feet for knots 1:1.
  const gravityKt = -Math.sin(st.pitch) * 58;      // dive +, climb −
  const dragKt = (st.speedKt - 88) * 0.16 + Math.abs(st.bank) * 7;
  st.speedKt = HP.clamp(st.speedKt + (gravityKt - dragKt) * dt, 28, 178);

  st.stalled = st.speedKt < 54;
  if (st.stalled) {
    st.pitch = HP.lerp(st.pitch, -0.5, dt * 1.8);  // nose drops, buy speed back
    st.feel.shake = Math.max(st.feel.shake, 0.3);
    if (!st._stallTold) { events.push({ type: "stall" }); st._stallTold = true; }
  } else st._stallTold = false;

  // Sink is the rent: a glider always pays height to stay a glider.
  let sinkFpm = 300 + Math.abs(st.bank) * 260 + (st.stalled ? 1500 : 0);
  const wasThermal = st.inThermal, wasStorm = st.inStorm;
  st.inThermal = false; st.thermalLiftFpm = 0;
  for (const t of HP.THERMALS) {
    if (Math.hypot(st.pos.x - t.x, st.pos.z - t.z) < 58 && st.pos.y < 470) {
      sinkFpm -= 1250; st.inThermal = true; st.thermalLiftFpm = 1250;
    }
  }
  if (st.inThermal && !wasThermal) events.push({ type: "thermalEnter", liftFpm: 1250 });
  if (!st.inThermal && wasThermal) events.push({ type: "thermalExit" });
  st.inStorm = false;
  for (const s of HP.STORMS) {
    if (Math.hypot(st.pos.x - s.x, st.pos.z - s.z) < 175) {
      sinkFpm += 850; st.inStorm = true;
      st.bank += Math.sin(st.timeSec * 7.3) * dt * 0.7;
      st.feel.shake = Math.max(st.feel.shake, 0.22);
    }
  }
  if (st.inStorm && !wasStorm) events.push({ type: "stormEnter" });
  const climbFpm = Math.sin(st.pitch) * st.speedKt * 16.5;
  // Wind layers: the sky itself is priced by altitude band.
  const altFtNow = st.pos.y * 8;
  const windKt = altFtNow > 2600 ? 14 : (altFtNow < 900 ? -9 : 4);
  st.windKt = windKt;
  st.varioFpm = climbFpm - sinkFpm;
  // The debt ledger: every foot spent and earned is accounted.
  if (st.varioFpm < 0) st.heightSpent += -st.varioFpm * dt / 60;
  else st.heightEarned += st.varioFpm * dt / 60;

  const speedWorld = (st.speedKt + (st.windKt || 0)) * 0.62;            // knots → world units/sec
  st.pos.x += Math.sin(st.heading) * Math.cos(st.pitch) * speedWorld * dt;
  st.pos.z += -Math.cos(st.heading) * Math.cos(st.pitch) * speedWorld * dt;
  st.pos.y += (st.varioFpm / 60) * 0.62 * dt;
  st.minAltFt = Math.min(st.minAltFt, st.pos.y * 8);

  // Ordered delivery: ONLY the next ring pays. Later rings are scenery
  // with a name — threading one early earns a correction, not a letter.
  const nextIdx = world.rings.findIndex(r => !r.taken);
  st.nextRingIndex = nextIdx < 0 ? 12 : nextIdx;
  world.rings.forEach((ring, i) => {
    if (ring.taken) return;
    const d = Math.hypot(st.pos.x - ring.x, st.pos.y - ring.y, st.pos.z - ring.z);
    if (d >= 34) return;
    if (i !== nextIdx) {
      if (st.timeSec - st._wrongRingAt > 5) {
        st._wrongRingAt = st.timeSec;
        events.push({ type: "wrongRing", island: ring.island,
          nextIsland: world.rings[nextIdx].island, nextCount: nextIdx + 1 });
      }
      return;
    }
    ring.taken = true; ring.mesh.material.color.set(0x7ef0c9);
    ring.inner.material.color.set(0x7ef0c9);
    st.ringsTaken++; st.letters = Math.min(12, st.ringsTaken);
    const lowBonus = st.pos.y < ring.y ? 120 : 0;
    const centreBonus = d < 14 ? 60 : d < 24 ? 30 : 0;
    const points = (ring.pay || 300) + lowBonus + centreBonus;
    st.score += points;
    st.feel.ringPulse = 1; st.feel.fovKick = 1; st.feel.flash = 1;
    events.push({ type: "letter", island: ring.island, points, count: st.letters,
      centreBonus, ringIndex: i, x: ring.x, y: ring.y, z: ring.z });
  });

  // Ground truth, in order: Gullrest finish (12 aboard only), priced
  // strip landing, hard arrival, then hillside/sea.
  const groundY = HP.terrainHeight(st.pos.x, st.pos.z);
  const rw = world.runway;
  const surfaces = HP.emergencyStrips().concat([{
    name: "GULLREST", x: rw.x, z: rw.z, y: rw.y, halfW: 20, halfL: 128, finish: true
  }]);
  let touched = null;
  if (st._stripGrace <= 0) for (const s of surfaces)
    if (Math.abs(st.pos.x - s.x) < s.halfW && Math.abs(st.pos.z - s.z) < s.halfL &&
        st.pos.y <= s.y + 8.4) { touched = s; break; }
  if (touched) {
    const gentle = st.speedKt < 96 && st.varioFpm > -950 && Math.abs(st.bank) < 0.35;
    st.pos.y = touched.y + 7.6;
    if (gentle && touched.finish && st.letters >= 12) {
      st.landed = true; st.finished = true;
      const bonus = 500 + Math.round(st.hull * 4) + st.letters * 120;
      st.score += bonus;
      events.push({ type: "landed", bonus });
    } else if (gentle) {
      // Emergency strip (or Gullrest with letters still aboard): the
      // priced choice — repair here while VESK flies, or winch out now.
      st.strip = { name: touched.name, x: touched.x, z: touched.z, y: touched.y,
        halfW: touched.halfW, halfL: touched.halfL,
        phase: "roll", t: 0, repaired: 0, repairCost: 0 };
      st.stripCount++;
      st.feel.shake = Math.max(st.feel.shake, 0.35);
      events.push({ type: "stripLanding", name: touched.name, hull: Math.round(st.hull),
        lettersAboard: 12 - st.letters, early: !!touched.finish });
    } else {
      st.hull -= 46; st.speedKt = 64; st.pitch = 0.12; st.pos.y = touched.y + 26;
      st._stripGrace = 2.5; st.feel.shake = 1;
      events.push({ type: "hardLanding", hull: st.hull, name: touched.name });
      if (st.hull <= 0) { st.crashed = true; events.push({ type: "crashed", why: "the strip" }); }
    }
  } else if (st.pos.y <= Math.max(groundY, 0) + 7.6) {
    st.crashed = true; st.feel.shake = 1;
    events.push({ type: "crashed", why: groundY > 2 ? "the hillside" : "the sea" });
  }
  HP.updateGuidance(st, world);
  return events;
};

HP.altitudeFt = st => Math.max(0, Math.round(st.pos.y * 8));
HP.headingDeg = st => ((Math.round(THREE.MathUtils.radToDeg(st.heading)) % 360) + 360) % 360;

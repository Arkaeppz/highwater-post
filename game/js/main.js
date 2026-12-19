// Main loop: fixed-step energy flight, chase/cockpit camera, input.
// v6: pause/mute/touch, ordered-ring visuals, rival synced to her route
// position with an on-screen label, ring burst + speed FOV/shake feel,
// priced strip prompt. All extra DOM is created here (index untouched)
// and hidden in staged shots except the VESK / next-ring markers.
(function () {
  const canvas = document.getElementById("sky");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 1, 0.5, 15000);
  const world = HP.buildWorld(scene);
  const plane = HP.buildAircraft();
  scene.add(plane);
  const rival = HP.buildAircraft(true);   // VESK, the rival post-rider
  scene.add(rival);
  // Warm fill that follows the hero: debrief/approach never read as night.
  const heroFill = new THREE.DirectionalLight(0xffd8b0, 0.3);
  scene.add(heroFill); scene.add(heroFill.target);
  const hud = HP.Hud(), sound = HP.Sound();
  let st = HP.newFlightState();
  HP.placeRival(st, world, 0);
  HP.updateGuidance(st, world);
  const params = new URLSearchParams(location.search);
  const shot = params.get("shot");
  let playing = false, paused = false, cameraMode = 0, elapsed = 0;
  let launchQueued = false;

  // Toast de-duplication: identical messages inside 1.5 s are dropped, so
  // no system (thermal, stall, wrong ring) can ever spam the banner.
  const rawToast = hud.toast.bind(hud);
  let lastToastMsg = "", lastToastAt = -9;
  hud.toast = function (msg, color) {
    const now = performance.now() / 1000;
    if (msg === lastToastMsg && now - lastToastAt < 1.5) return;
    lastToastMsg = msg; lastToastAt = now;
    rawToast(msg, color);
  };

  // ---- DOM created in main: controls, labels, prompts (guarded) ----
  const mk = (tag, css, text) => {
    const n = document.createElement(tag);
    n.style.cssText = css;
    if (text) n.textContent = text;
    document.body.appendChild(n);
    return n;
  };
  const btnCss = "position:fixed;right:14px;z-index:20;padding:8px 14px;border-radius:10px;" +
    "border:1.5px solid rgba(255,209,102,.8);background:rgba(24,12,48,.82);color:#ffe9b8;" +
    "font:800 14px 'Trebuchet MS',sans-serif;letter-spacing:1px;cursor:pointer;min-width:104px";
  const pauseBtn = mk("button", btnCss + ";top:104px", "❚❚ PAUSE");
  const muteBtn = mk("button", btnCss + ";top:148px", "SOUND ON");
  const camBtn = mk("button", btnCss + ";top:192px", "CAMERA");
  const pauseVeil = mk("div",
    "position:fixed;inset:0;z-index:19;display:none;align-items:center;justify-content:center;" +
    "background:rgba(16,8,36,.45);color:#ffd166;font:900 42px 'Trebuchet MS',sans-serif;" +
    "letter-spacing:4px;text-shadow:0 4px 18px #000;pointer-events:none",
    "PAUSED — P TO FLY");
  const stripPrompt = mk("button",
    "position:fixed;left:50%;bottom:118px;transform:translateX(-50%);z-index:20;display:none;" +
    "padding:12px 22px;border-radius:14px;border:2px solid #7a2d12;" +
    "background:linear-gradient(180deg,#ffe29a,#ffb84d);color:#2a1408;" +
    "font:900 17px 'Trebuchet MS',sans-serif;letter-spacing:1px;cursor:pointer;" +
    "box-shadow:0 8px 24px rgba(0,0,0,.55);white-space:nowrap", "");
  const labelCss = "position:fixed;z-index:6;transform:translate(-50%,-140%);pointer-events:none;" +
    "padding:2px 9px;border-radius:9px;font:900 13px 'Trebuchet MS',sans-serif;letter-spacing:1px;" +
    "white-space:nowrap;text-shadow:0 1px 3px #000;display:none";
  const rivalLabel = mk("div", labelCss + ";background:rgba(42,16,64,.78);color:#e6b3ff;border:1px solid rgba(230,179,255,.7)", "VESK");
  const ringMarker = mk("div", labelCss + ";background:rgba(64,36,8,.78);color:#ffd166;border:1px solid rgba(255,209,102,.8)", "");
  const flashVeil = mk("div",
    "position:fixed;inset:0;z-index:3;pointer-events:none;opacity:0;" +
    "background:radial-gradient(ellipse at 50% 46%,rgba(255,225,160,.85),rgba(255,180,90,0) 55%)");
  if (shot) [pauseBtn, muteBtn, camBtn, stripPrompt].forEach(n => { n.style.display = "none"; });

  function setPaused(p) {
    if (!playing || shot) return;
    paused = !!p;
    pauseVeil.style.display = paused ? "flex" : "none";
    pauseBtn.textContent = paused ? "▶ RESUME" : "❚❚ PAUSE";
    sound.setPaused(paused);
  }
  function toggleMute() {
    const m = sound.toggleMute();
    muteBtn.textContent = m ? "SOUND OFF" : "SOUND ON";
    if (!m) hud.toast("SOUND ON");
  }
  pauseBtn.addEventListener("click", () => setPaused(!paused));
  muteBtn.addEventListener("click", toggleMute);
  camBtn.addEventListener("click", () => { cameraMode = (cameraMode + 1) % 2; });
  stripPrompt.addEventListener("click", () => { launchQueued = true; });

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize); resize();

  const keys = {};
  window.addEventListener("keydown", e => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (k === "c") cameraMode = (cameraMode + 1) % 2;
    if (k === "r" && playing && !paused) restart();
    if (k === "p" || k === "escape") setPaused(!paused);
    if (k === "m") toggleMute();
    if (k === " ") launchQueued = true;
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  });
  window.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
  let mouseX = 0, mouseY = 0, mouseActive = false;
  window.addEventListener("mousemove", e => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    mouseActive = true;
  });
  // Touch drag steering: drag from touch-down point, release to level.
  let touchSteer = null;
  canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", e => {
    if (e.pointerType === "touch") touchSteer = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  });
  canvas.addEventListener("pointermove", e => {
    if (touchSteer && e.pointerType === "touch") {
      touchSteer.dx = HP.clamp((e.clientX - touchSteer.x) / 90, -1, 1);
      touchSteer.dy = HP.clamp((e.clientY - touchSteer.y) / 90, -1, 1);
    }
  });
  const endTouch = e => {
    if (e.pointerType === "touch") { touchSteer = null; mouseActive = false; }
  };
  canvas.addEventListener("pointerup", endTouch);
  canvas.addEventListener("pointercancel", endTouch);

  function readInput() {
    let pitch = 0, bank = 0;
    if (keys["arrowup"] || keys["w"]) pitch += 1;
    if (keys["arrowdown"] || keys["s"]) pitch -= 1;
    if (keys["arrowleft"] || keys["a"]) bank -= 1;
    if (keys["arrowright"] || keys["d"]) bank += 1;
    if (touchSteer && !pitch && !bank) {
      pitch = -touchSteer.dy; bank = touchSteer.dx;
    } else if (mouseActive && !pitch && !bank) {
      pitch = HP.clamp(-mouseY * 1.4, -1, 1);
      bank = HP.clamp(mouseX * 1.5, -1, 1);
    }
    const launch = launchQueued;
    launchQueued = false;
    return { pitch, bank, launch };
  }

  // Ring burst: one seeded Points pool, age-driven (deterministic in shots).
  const BURST_N = 90, burstDirs = [];
  {
    const rng = HP.makeRng(1912);
    for (let i = 0; i < BURST_N; i++) {
      const a = rng() * Math.PI * 2, r = 0.35 + rng() * 0.85;
      burstDirs.push([Math.cos(a) * r, Math.sin(a) * r, (rng() - 0.5) * 0.9, 0.6 + rng() * 0.8]);
    }
  }
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(BURST_N * 3), 3));
  // Soft round sprite (canvas radial) — never square points.
  const spriteCv = document.createElement("canvas"); spriteCv.width = spriteCv.height = 64;
  const sctx = spriteCv.getContext("2d");
  const grad = sctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, "rgba(255,244,200,1)");
  grad.addColorStop(0.45, "rgba(255,209,102,.85)");
  grad.addColorStop(1, "rgba(255,160,60,0)");
  sctx.fillStyle = grad; sctx.fillRect(0, 0, 64, 64);
  const burstMat = new THREE.PointsMaterial({
    color: 0xffd166, size: 4.6, transparent: true, opacity: 0,
    map: new THREE.CanvasTexture(spriteCv),
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const burstPts = new THREE.Points(burstGeo, burstMat);
  burstPts.frustumCulled = false;
  scene.add(burstPts);
  let burst = null;                       // {x,y,z,start}
  const pops = {};                        // ringIndex -> elapsed start

  // Speed streaks: seeded line pool around the hero, opacity by airspeed.
  const STREAK_N = 36, streakSeeds = [];
  {
    const rng = HP.makeRng(777);
    for (let i = 0; i < STREAK_N; i++)
      streakSeeds.push([(rng() - 0.5) * 90, (rng() - 0.5) * 44, rng()]);
  }
  const streakGeo = new THREE.BufferGeometry();
  streakGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(STREAK_N * 6), 3));
  const streakMat = new THREE.LineBasicMaterial({
    color: 0xcfe8ff, transparent: true, opacity: 0, depthWrite: false
  });
  const streaks = new THREE.LineSegments(streakGeo, streakMat);
  streaks.frustumCulled = false;
  scene.add(streaks);

  function restart() {
    st = HP.newFlightState();
    HP.placeRival(st, world, 0);
    HP.updateGuidance(st, world);
    world.rings.forEach(r => {
      r.taken = false;
      r.mesh.visible = r.rim.visible = r.inner.visible = r.beacon.visible = true;
      if (r.envelope) r.envelope.visible = true;
      if (r.flags) r.flags.visible = true;
      r.mesh.material.color.set(0xffb84d);
      r.inner.material.color.set(0xffd166);
    });
    burst = null; launchQueued = false;
    for (const k in pops) delete pops[k];
    const deb = document.getElementById("debrief");
    if (deb) deb.hidden = true;
    const app = document.getElementById("app");
    if (app) app.classList.remove("debrief-open");
    setPaused(false);
    hud.toast("OFF THE CLIFF — 2,400 FT OF FUEL · NEXT: BRINEWICK ▲", "#ffd166");
  }

  function showDebrief() {
    hud.debrief(st);
    // Lighter, right-shifted panel: hero and strip stay in the light.
    const panel = document.getElementById("debrief");
    if (panel) {
      panel.style.alignItems = "flex-end";
      panel.style.paddingRight = "4%";
      panel.style.background =
        "radial-gradient(ellipse at 72% 42%,rgba(64,32,84,.18),rgba(24,12,44,.38))";
    }
    const rows = document.getElementById("debriefRows");
    if (rows) {
      rows.style.background = "rgba(54,36,88,.8)";
      rows.style.backdropFilter = "blur(3px)";
      // Panel takes the right ~60% only: parked hero + strip stay visible.
      rows.style.width = "min(700px, 54vw)";
      rows.style.minWidth = "0";
    }
    if (panel) {
      const h1 = panel.querySelector("h1");
      if (h1) h1.style.fontSize = "clamp(36px, 4.6vw, 64px)";
    }
    rivalLabel.style.display = ringMarker.style.display = "none";
    stripPrompt.style.display = "none";
  }

  function handleEvents(events) {
    for (const ev of events) {
      if (ev.type === "letter") {
        hud.toast("✉ " + ev.island + " DELIVERED +" + ev.points + " · " + ev.count + "/12" +
          (ev.centreBonus ? " · CENTRE +" + ev.centreBonus : ""));
        sound.cue("letter");
        burst = { x: ev.x, y: ev.y, z: ev.z, start: elapsed };
        pops[ev.ringIndex] = elapsed;
      } else if (ev.type === "wrongRing") {
        hud.toast("✉ " + ev.island + " IS NOT NEXT — " + ev.nextCount + "/12 " +
          ev.nextIsland + " FIRST", "#ffb3a0");
        sound.cue("wrong");
      } else if (ev.type === "thermalEnter") {
        sound.cue("thermal");           // HUD toasts entry once itself
      } else if (ev.type === "stormEnter") {
        hud.toast("STORM — SINK +850 FT/MIN, BANK HARD", "#ffb3a0");
        sound.cue("bad");
      } else if (ev.type === "rivalLetter") {
        hud.toast("VESK DELIVERED — " + ev.count + "/12 · NEXT " + ev.island, "#e6b3ff");
        sound.cue("rival");
      } else if (ev.type === "rivalFinished") {
        hud.toast("VESK IS DOWN AT GULLREST — BRING YOURS HOME", "#e6b3ff");
        sound.cue("rival");
      } else if (ev.type === "stall") {
        hud.toast("STALL — DIVE TO BUY SPEED BACK", "#ff8c66"); sound.cue("bad");
      } else if (ev.type === "stripLanding") {
        hud.toast(ev.early
          ? "GULLREST EARLY — " + ev.lettersAboard + " LETTERS STILL ABOARD · REPAIR −6 PTS/% · WINCH −250"
          : "DOWN AT " + ev.name + " STRIP — REPAIR −6 PTS/% · WINCH −250 · VESK STILL FLIES", "#ffd166");
        sound.cue("strip");
      } else if (ev.type === "stripParked") {
        hud.toast("PARKED AT " + ev.name + " — HULL " + Math.round(ev.hull) +
          "% · ↑ / SPACE / TAP TO WINCH OUT (−250)", "#ffd166");
      } else if (ev.type === "relaunch") {
        hud.toast("WINCH AWAY FROM " + ev.name + " −" + ev.cost + " PTS" +
          (ev.repaired ? " · REPAIRED +" + ev.repaired + "% FOR −" + ev.repairCost : ""), "#7ef0c9");
        sound.cue("relaunch");
      } else if (ev.type === "airborne") {
        hud.toast("AIRBORNE — HULL " + ev.hull + "% · HEIGHT IS FUEL AGAIN", "#7ef0c9");
      } else if (ev.type === "hardLanding") {
        hud.toast("HARD ARRIVAL AT " + ev.name + " — HULL " + Math.round(ev.hull) + "%, GO AROUND", "#ff8c66");
        sound.cue("bad");
      } else if (ev.type === "landed") {
        hud.toast("LANDED AT GULLREST +" + ev.bonus); sound.cue("letter");
        setTimeout(showDebrief, 900);
      } else if (ev.type === "crashed") {
        hud.toast("DOWN IN " + ev.why.toUpperCase(), "#ff8c66"); sound.cue("bad");
        setTimeout(showDebrief, 900);
      }
    }
  }

  const camPos = new THREE.Vector3(-620, 340, 330);
  let curFov = 58;
  function placeCamera(dt) {
    const fwd = new THREE.Vector3(Math.sin(st.heading), 0, -Math.cos(st.heading));
    const right = new THREE.Vector3(fwd.z, 0, -fwd.x);
    let target, look;
    const cam = st.cam || {};
    if (cam.at && cam.aim) {
      // Staged framing: absolute camera + aim, exact thirds every run.
      target = new THREE.Vector3(cam.at[0], cam.at[1], cam.at[2]);
      look = new THREE.Vector3(cam.aim[0], cam.aim[1], cam.aim[2]);
    } else if (cameraMode === 1 && playing && !shot) {
      target = st.pos.clone().add(new THREE.Vector3(0, 3.4, 0)).addScaledVector(fwd, 1.5);
      look = st.pos.clone().addScaledVector(fwd, 220);
      look.y += Math.sin(st.pitch) * 120;
    } else {
      // Chase with a shoulder offset: hero on a third, objective ahead.
      // Look leads into the bank so turns read before they arrive.
      target = st.pos.clone().addScaledVector(fwd, -(cam.back || 42))
        .addScaledVector(right, cam.side === undefined ? -17 : cam.side);
      target.y = st.pos.y + (cam.up === undefined ? 12 : cam.up);
      look = st.pos.clone().addScaledVector(fwd, cam.ahead || 96)
        .addScaledVector(right, -st.bank * 26);
      look.y = st.pos.y - (cam.down === undefined ? 7 : cam.down) + Math.sin(st.pitch) * 34;
    }
    const k = shot ? 1 : 1 - Math.exp(-dt * 4.2);
    camPos.lerp(target, k);
    camera.position.copy(camPos);
    // Deterministic shake: stall/storm/hard-arrival buffet, fixed in shots.
    const shake = (st.feel ? st.feel.shake : 0) * 0.55 +
      HP.clamp((st.speedKt - 138) / 90, 0, 0.3);
    if (shake > 0.01) {
      camera.position.x += Math.sin(elapsed * 31.7) * shake;
      camera.position.y += Math.cos(elapsed * 27.3) * shake * 0.8;
    }
    camera.lookAt(look);
    camera.rotation.z += st.bank * 0.22;
    // Speed FOV: the dive widens the world; ring capture punches it.
    const targetFov = 58 + HP.clamp((st.speedKt - 95) * 0.085, 0, 7) +
      (st.feel ? st.feel.fovKick * 5 : 0);
    curFov = shot ? targetFov : HP.lerp(curFov, targetFov, 1 - Math.exp(-dt * 3.2));
    if (Math.abs(camera.fov - curFov) > 0.01) {
      camera.fov = curFov;
      camera.updateProjectionMatrix();
    }
    renderer.toneMappingExposure = cam.exposure || 1.12;
    heroFill.intensity = shot === "debrief" ? 0.9 : 0.3;
    heroFill.position.copy(st.pos).add(new THREE.Vector3(-260, 320, 340));
    heroFill.target.position.copy(st.pos);
  }

  function syncAircraft(obj, pos, heading, pitch, bank) {
    obj.position.copy(pos);
    obj.rotation.order = "YXZ";
    obj.rotation.y = -heading;
    obj.rotation.x = pitch;
    obj.rotation.z = -bank;
    const scarf = obj.getObjectByName("scarf");
    if (scarf) scarf.rotation.y = Math.sin(elapsed * 9) * 0.22;
  }

  const easeOutBack = t => { const c = 1.70158, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
  function animateBirdsAndRings() {
    for (const bird of world.birds) {
      const u = bird.userData, a = u.ph + elapsed * u.sp;
      bird.position.set(u.cx + Math.cos(a) * u.r, u.h + Math.sin(elapsed * 0.7 + u.ph) * 8,
        u.cz + Math.sin(a) * u.r);
      bird.rotation.y = -a;
      bird.children.forEach(w => { w.rotation.z = w.userData.side * (0.25 + Math.sin(elapsed * 7 + u.ph) * 0.55); });
    }
    const nextIdx = world.rings.findIndex(r => !r.taken);
    world.rings.forEach((ring, i) => {
      const isNext = i === nextIdx;
      // Ordered read: next ring saturated gold with envelope + beacon;
      // future rings muted violet, no envelope; taken rings mint ghosts.
      const popAge = pops[i] !== undefined ? elapsed - pops[i] : 99;
      const pop = popAge < 0.55 ? 1 + 0.18 * easeOutBack(HP.clamp(popAge / 0.55, 0, 1)) * (1 - popAge / 0.55) : 1;
      const pulse = (ring.taken ? 0.82 : isNext ? 1 + Math.sin(elapsed * 2.6) * 0.05 : 0.94) * pop;
      ring.mesh.scale.setScalar(pulse);
      ring.mesh.rotation.z = elapsed * (isNext ? 0.25 : 0.08);
      ring.mesh.material.transparent = !isNext;
      ring.mesh.material.opacity = ring.taken ? 0.4 : isNext ? 1 : 0.55;
      ring.mesh.material.color.set(ring.taken ? 0x7ef0c9 : isNext ? 0xffb84d : 0x9a86b8);
      ring.inner.material.color.set(ring.taken ? 0x7ef0c9 : isNext ? 0xffd166 : 0x8a76a8);
      ring.inner.material.opacity = ring.taken ? 0.035 : isNext ? 0.2 : 0.05;
      if (ring.rim) {
        ring.rim.scale.setScalar(pulse);
        ring.rim.rotation.z = -elapsed * 0.18;
        ring.rim.material.transparent = !isNext;
        ring.rim.material.opacity = ring.taken ? 0.35 : isNext ? 1 : 0.45;
        ring.rim.material.color.set(ring.taken ? 0x7ef0c9 : isNext ? 0xfff0c8 : 0xa894c0);
      }
      if (ring.beacon) {
        ring.beacon.visible = ring.mesh.visible && isNext;
        ring.beacon.material.opacity = 0.34 + Math.sin(elapsed * 2.6) * 0.12;
      }
      if (ring.flags) {
        ring.flags.visible = ring.mesh.visible && isNext;
        ring.flags.rotation.z = elapsed * 0.35;
      }
      if (ring.envelope) {
        ring.envelope.visible = ring.mesh.visible && isNext;
        ring.envelope.position.y = ring.y + Math.sin(elapsed * 2.2 + i * 1.7) * 3.2;
        ring.envelope.rotation.y = Math.sin(elapsed * 1.4 + i) * 0.4;
        const es = 1 + Math.sin(elapsed * 2.6) * 0.07;
        ring.envelope.scale.setScalar(es);
      }
    });
    (world.windmills || []).forEach((w, i) => { w.rotation.z = elapsed * (0.55 + i * 0.07); });
    world.thermals.children.forEach(child => {
      if (child.userData.thermalRing !== undefined)
        child.position.y = 70 + ((elapsed * 34 + child.userData.thermalRing * 130) % 360);
    });
    // Burst particles from the staged/live capture age.
    const b = burst || (st.burst ? { x: st.burst.x, y: st.burst.y, z: st.burst.z, start: elapsed - st.burst.age } : null);
    if (b) {
      const age = elapsed - b.start;
      if (age >= 0 && age < 0.95) {
        const arr = burstGeo.attributes.position.array;
        for (let i = 0; i < BURST_N; i++) {
          const d = burstDirs[i], reach = age * 52 * d[3];
          arr[i * 3] = b.x + d[0] * reach;
          arr[i * 3 + 1] = b.y + d[1] * reach - age * age * 22;
          arr[i * 3 + 2] = b.z + d[2] * reach;
        }
        burstGeo.attributes.position.needsUpdate = true;
        burstMat.opacity = 0.95 * (1 - age / 0.95);
        burstMat.size = 4.6 + age * 3.2;
      } else burstMat.opacity = 0;
    } else burstMat.opacity = 0;
    // Speed streaks around the hero.
    const streakAmt = HP.clamp((st.speedKt - 104) / 64, 0, 0.55);
    streakMat.opacity = streakAmt;
    if (streakAmt > 0.01) {
      const fwd = new THREE.Vector3(Math.sin(st.heading), 0, -Math.cos(st.heading));
      const right = new THREE.Vector3(fwd.z, 0, -fwd.x);
      const arr = streakGeo.attributes.position.array;
      for (let i = 0; i < STREAK_N; i++) {
        const s = streakSeeds[i];
        const along = 46 - ((s[2] + elapsed * st.speedKt * 0.011) % 1) * 92;
        const base = st.pos.clone().addScaledVector(right, s[0])
          .add(new THREE.Vector3(0, s[1], 0)).addScaledVector(fwd, along);
        const tail = base.clone().addScaledVector(fwd, 5 + st.speedKt * 0.045);
        arr.set([base.x, base.y, base.z, tail.x, tail.y, tail.z], i * 6);
      }
      streakGeo.attributes.position.needsUpdate = true;
    }
    flashVeil.style.opacity = st.feel ? (st.feel.flash * 0.32).toFixed(3) : "0";
  }

  const projV = new THREE.Vector3();
  function placeLabel(node, worldPos, text, allowEdge) {
    if (!worldPos || (!playing && !shot)) { node.style.display = "none"; return; }
    projV.copy(worldPos).project(camera);
    const behind = projV.z > 1 || projV.z < -1;
    let x = (projV.x * 0.5 + 0.5) * window.innerWidth;
    let y = (-projV.y * 0.5 + 0.5) * window.innerHeight;
    const off = behind || x < 40 || x > window.innerWidth - 40 || y < 70 || y > window.innerHeight - 60;
    if (off && !allowEdge) { node.style.display = "none"; return; }
    if (off) {
      x = HP.clamp(x, 76, window.innerWidth - 76);
      y = HP.clamp(y, 118, window.innerHeight - 150);
      if (behind) x = window.innerWidth - x;
    }
    node.textContent = text;
    node.style.left = x + "px";
    node.style.top = y + "px";
    node.style.display = "block";
  }

  function updateLabelsAndPrompt() {
    const debriefOpen = document.getElementById("app") &&
      document.getElementById("app").classList.contains("debrief-open");
    if (debriefOpen && shot !== "debrief") {
      rivalLabel.style.display = ringMarker.style.display = "none";
    } else {
      const r = st.rival;
      placeLabel(rivalLabel, r ? r.pos.clone().add(new THREE.Vector3(0, 13, 0)) : null,
        "VESK " + (st.rivalLetters || 0) + "/12", false);
      const obj = st.nextObjective;
      const g = st.guide;
      // In staged shots the dilemma card already carries guidance; the
      // marker would only stack on the ring/VESK labels.
      if (obj && g && st.letters < 12 && !shot) {
        const arrow = g.turnArrow || "▲";
        placeLabel(ringMarker, new THREE.Vector3(obj.x, obj.y + 46, obj.z),
          "✉ " + (st.letters + 1) + "/12 " + obj.island + " " + arrow + " " + g.distNm.toFixed(1) + " NM",
          !shot);
      } else ringMarker.style.display = "none";
    }
    if (!shot && playing && st.strip && st.strip.phase !== "launch") {
      stripPrompt.style.display = "block";
      stripPrompt.textContent = st.strip.name + " STRIP · HULL " + Math.round(st.hull) +
        "% (REPAIR −6 PTS/%) · WINCH OUT −250 PTS ▸";
    } else if (!shot) stripPrompt.style.display = "none";
  }

  if (shot) {
    HP.stageShot(shot, st, world);
    document.getElementById("overlay").style.display = "none";
    playing = true;
    if (st.burst) pops[Math.max(0, st.letters - 1)] = 3.7 - st.burst.age;
    if (shot === "debrief") showDebrief();
    elapsed = 3.7; // fixed phase: staged shots render identically every time
  }

  document.getElementById("startBtn").addEventListener("click", () => {
    document.getElementById("overlay").style.display = "none";
    playing = true; sound.start(); restart();
  });
  document.getElementById("againBtn").addEventListener("click", () => {
    playing = true; sound.start(); restart();
  });

  let last = performance.now(), acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const rawDt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
    const dt = paused ? 0 : rawDt;
    if (!shot) elapsed += dt;
    if (playing && !shot && !paused) {
      acc += dt;
      const step = 1 / 60;
      while (acc >= step) {
        handleEvents(HP.stepFlight(st, readInput(), step, world));
        acc -= step;
      }
      sound.update(st);
    } else if (!playing) {
      // Title orbit: the route itself is the menu backdrop, VESK flying it.
      st.pos.set(-300 + Math.cos(elapsed * 0.05) * 60, 300, -240);
      st.heading = 0.66; st.bank = -0.3; st.pitch = -0.12;
      HP.placeRival(st, world, (elapsed * 26) % HP.routePoints(world).total);
      HP.updateGuidance(st, world);
    }
    syncAircraft(plane, st.pos, st.heading, st.pitch, st.bank);
    if (st.rival) syncAircraft(rival, st.rival.pos, st.rival.heading, st.rival.pitch, st.rival.bank);
    placeCamera(dt);
    animateBirdsAndRings();
    hud.update(st, world);
    updateLabelsAndPrompt();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
})();

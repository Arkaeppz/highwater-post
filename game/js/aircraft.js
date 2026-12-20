// The mail glider, hero class — v7 premium refinement of the v6 silhouette:
// deep cream/burgundy/brass, tone-on-tone shading, human pilot in a dark
// coat and leather cap (no Santa red/white), finer authored detail. Round-2 board
// (#1088/10544) vs the 51-100 sample: winners fill 25-40% of frame with a
// huge chase-cam plane, authored silhouette, readable cockpit. Ours was
// small/thin/toy, so within the SAME footprint (wheel bottom -6.97 local
// is tuned to the strip; overall scale stays 1.12) the airframe grows:
// span 32->36.4, root chord 4.4->5.7, root thickness 0.62->1.0, hull
// section +18%, wing/tailplane painted saturated red (cream washed out
// against sky/sea) with cream tips, strut rigging, wing-top registration,
// bigger fin/tailplane/horn/nav lights. Pilot is rebuilt to human crew
// proportions (head narrower than shoulders, cap/goggles/scarf kept for
// the 320 px read) with BOTH hands on the stick — no mascot wave. Tail
// goes red like the wing, cargo saddlebags move aft of the trailing edge
// so nothing is buried in the fatter hull. Nose -z, tail +z.
// HP.buildAircraft(true) builds VESK, the rival in black/violet/gold.
HP.buildAircraft = function (rival) {
  const g = new THREE.Group();
  const M = (color, basic, rough, metal) => {
    const material = basic
      ? new THREE.MeshBasicMaterial({ color })
      : new THREE.MeshStandardMaterial({
          color, roughness: rough === undefined ? 0.68 : rough,
          metalness: metal || 0.03 });
    material.userData.rough = rough === undefined ? 0.68 : rough;
    material.userData.metal = metal || 0.03;
    return material;
  };
  const cream = M(rival ? 0x44345e : 0xf0deb8, false, 0.52);
  const creamShade = M(rival ? 0x34284c : 0xd3b98c, false, 0.62);
  const red = M(rival ? 0x5e2ea6 : 0x7e2438, false, 0.44);       // burgundy
  const redDark = M(rival ? 0x3e1e78 : 0x541827, false, 0.5);
  const teal = M(rival ? 0x1a1232 : 0x17494f, false, 0.54);
  const gold = M(0xc9a24d, false, 0.42, 0.45);
  const wood = M(0x6e4526, false, 0.78), dark = M(0x2a2438, false, 0.52);
  const brass = M(0xb98c3e, false, 0.3, 0.78);
  const steel = M(0x7e8698, false, 0.34, 0.7);
  const leather = M(0x4e3018, false, 0.8);
  const skin = M(rival ? 0xc0825e : 0xe2a075, false, 0.68);
  const glass = new THREE.MeshStandardMaterial({
    color: 0x7fb8c9, transparent: true, opacity: 0.3, roughness: 0.08,
    metalness: 0.1, side: THREE.DoubleSide });

  // A limb/strut exactly between two points — arms and gear never dangle.
  function limb(a, b, r, material) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va), len = dir.length();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, len, 14), material);
    mesh.position.copy(va).add(vb).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return mesh;
  }
  function ball(r, material, x, y, z, sx, sy, sz) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 26, 18), material);
    mesh.position.set(x, y, z);
    if (sx) mesh.scale.set(sx, sy, sz);
    return mesh;
  }
  // A painted stripe / wire that follows the hull instead of floating off it.
  function tube(points, r, material) {
    const curve = new THREE.CatmullRomCurve3(
      points.map(p => new THREE.Vector3(...p)));
    return new THREE.Mesh(new THREE.TubeGeometry(curve, 40, r, 10), material);
  }
  // Registration lettering painted on a transparent canvas decal.
  function lettering(text, w, h, color) {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 96;
    const ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, 512, 96);
    ctx.fillStyle = color; ctx.font = "600 58px Georgia, serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 52);
    const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true,
        polygonOffset: true, polygonOffsetFactor: -2 }));
  }

  // ---- Fuselage: lathe hull, slim elliptical section, needle tail -------
  // v4 read toy-like because the hull was short and fat (r 2.3 on a 20-long
  // body, scaled wider than tall). The section is now narrower than deep,
  // the taper runs longer, and panel/rivet detail breaks the blank shell.
  const profile = [];
  [[0.36, -9.2], [0.8, -9.05], [1.25, -8.7], [1.62, -7.95], [1.9, -7.2],
   [2.14, -6.1], [2.3, -5.0], [2.4, -3.7], [2.45, -2.4], [2.49, -1.1],
   [2.48, 0.2], [2.44, 1.4], [2.32, 2.6], [2.18, 3.9], [2.0, 5.2],
   [1.76, 6.5], [1.5, 7.8], [1.22, 8.9], [0.95, 10.0], [0.7, 10.6],
   [0.48, 11.1], [0.3, 11.4], [0.18, 11.6]].forEach(([r, z]) => profile.push(new THREE.Vector2(r, z)));
  const hullGeo = new THREE.LatheGeometry(profile, 48);
  hullGeo.rotateX(Math.PI / 2);           // lathe axis y -> longitudinal z
  const hull = new THREE.Mesh(hullGeo, cream);
  hull.scale.set(0.9, 1.0, 1);
  g.add(hull);
  const hullR = z => {                    // section radius at a station
    for (let i = 1; i < profile.length; i++)
      if (z <= profile[i].y) {
        const a = profile[i - 1], b = profile[i];
        return a.x + (b.x - a.x) * (z - a.y) / (b.y - a.y);
      }
    return 0.16;
  };
  // Hull flank x at a station/height (section is scaled 0.9 wide): decals,
  // rivets, hatches and vents sit ON this surface, never floating/buried.
  const hullX = (z, y) => 0.9 * Math.sqrt(Math.max(hullR(z) * hullR(z) - y * y, 0.01));
  // Shaded belly crescent: a flattened cream-shade keel fairing whose
  // lower arc alone breaks the hull surface, giving the fuselage a
  // painted two-tone read instead of one blank shell.
  g.add(ball(2.2, creamShade, 0, -1.58, -0.5, 0.76, 0.5, 2.2));
  // Painted cheatlines + fine panel seams, radius matched at each station.
  for (const [z, tubeR, material] of [[-6.4, 0.15, red], [-5.6, 0.09, brass],
      [4.9, 0.13, red], [-3.1, 0.045, creamShade], [0.9, 0.045, creamShade],
      [6.8, 0.04, creamShade], [8.9, 0.04, creamShade]]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(hullR(z) + 0.02, tubeR, 10, 48), material);
    ring.position.z = z; ring.scale.set(0.9, 1.0, 1); g.add(ring);
  }
  // Broad cheatline hugging each flank (gold on VESK), nose to tailpost —
  // thick enough to read as a painted band at 320 px, not a wire.
  for (const side of [-1, 1]) {
    const pts = [];
    for (let z = -7.6; z <= 9.6; z += 1.6) {
      const y = 1.05 - Math.max(0, z - 4) * 0.09;
      pts.push([side * (hullX(z, y) + 0.02), y, z]);
    }
    g.add(tube(pts, 0.16, rival ? gold : red));
    const pts2 = pts.map(([, y, z]) =>
      [side * (hullX(z, y - 0.58) + 0.02), y - 0.58, z]);
    g.add(tube(pts2, 0.07, brass));
    // Rivet rows along the cheatline, on the flank surface.
    for (let z = -6.8; z <= 8.8; z += 1.3) {
      const y = 1.05 - Math.max(0, z - 4) * 0.09 + 0.42;
      g.add(ball(0.055, brass, side * (hullX(z, y) + 0.04), y, z));
    }
    // Registration aft, yawed to follow the tail taper so the flat decal
    // stays flush nose-to-tail instead of buried fwd / floating aft.
    const reg = lettering(rival ? "VESK" : "HIGHWATER POST", 4.0, 0.75,
      rival ? "#c9a24d" : "#6e1f30");
    reg.position.set(side * (hullX(7.3, 0.05) + 0.05), 0.05, 7.3);
    reg.rotation.y = side * (Math.PI / 2 - 0.19); g.add(reg);
  }
  // Mail hatch on both flanks: framed door, hinges, handle, envelope mark.
  for (const side of [-1, 1]) {
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.95, 3.3), teal);
    hatch.position.set(side * 2.24, -0.15, -4.6); hatch.rotation.z = side * -0.08; g.add(hatch);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.12, 3.48), brass);
    frame.position.set(side * 2.18, -0.15, -4.6); frame.rotation.z = side * -0.08; g.add(frame);
    const env = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 1.3), M(0xf3e6c8, false, 0.85));
    env.position.set(side * 2.36, -0.1, -4.6);
    env.rotation.y = side * Math.PI / 2; g.add(env);
    const flap = new THREE.Mesh(new THREE.CircleGeometry(1.02, 3), red);
    flap.position.set(side * 2.38, 0.22, -4.6);
    flap.rotation.y = side * Math.PI / 2; flap.rotation.x = Math.PI; flap.scale.set(1, 0.55, 1);
    g.add(flap);
    for (const hz of [-6.05, -3.15]) {
      const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.4, 0.36), brass);
      hinge.position.set(side * 2.28, -0.15, hz); g.add(hinge);
    }
    g.add(limb([side * 2.4, -0.62, -3.55], [side * 2.4, -0.62, -3.05], 0.09, brass));
    // Louvred vents ahead of the hatch, on the flank surface.
    for (let v = 0; v < 3; v++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 1.35), dark);
      const vy = 0.7 - v * 0.35;
      vent.position.set(side * (hullX(-6.9, vy) + 0.03), vy, -6.9);
      vent.rotation.z = side * -0.18; g.add(vent);
    }
  }
  // Post horn where an engine would be: smaller bell, ringed throat, braces.
  const cowl = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.68, 1.8, 32), redDark);
  cowl.rotation.x = -Math.PI / 2; cowl.position.z = -9.15; cowl.scale.set(0.9, 1, 1); g.add(cowl);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.92, 1.3, 24), brass);
  neck.rotation.x = -Math.PI / 2; neck.position.z = -10.3; g.add(neck);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 0.64, 1.8, 36, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xb98c3e, roughness: 0.26,
      metalness: 0.82, side: THREE.DoubleSide }));
  bell.rotation.x = -Math.PI / 2; bell.position.z = -11.55; g.add(bell);
  const throat = new THREE.Mesh(new THREE.CircleGeometry(0.62, 18), M(0x1c1428, true));
  throat.position.z = -11.2; throat.rotation.y = Math.PI; g.add(throat);
  for (const [rz, rr] of [[-11.95, 1.1], [-12.22, 1.32]]) {
    const inner = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.05, 8, 36), redDark);
    inner.position.z = rz; g.add(inner);
  }
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.13, 12, 40), red);
  lip.position.z = -12.42; g.add(lip);
  for (const side of [-1, 1])
    g.add(limb([side * 1.1, 0.95, -8.9], [side * 0.74, 0.58, -10.7], 0.11, steel));

  // ---- Low wing: cambered airfoil loft, one dihedral group per side -----
  // v4's wing was a uniform extruded slab with box ribs. This lofts real
  // sections: thick cambered root thinning to the tip, swept leading edge,
  // rounded tip cap, painted tip slice, stitched rib tapes and spar lines
  // that follow the top skin, and an aileron cut from the same airfoil.
  function wingSection(span, rootChord, tipChord, rootThick, tipThick, f) {
    let chord = rootChord + (tipChord - rootChord) * f;
    if (f > 0.9) chord *= Math.sqrt(1 - Math.pow((f - 0.9) / 0.1, 2) * 0.52);
    return {
      x: span * f, chord,
      le: -rootChord / 2 + f * (rootChord - tipChord) * 0.62,
      thick: rootThick + (tipThick - rootThick) * Math.pow(f, 0.8)
    };
  }
  function airfoilY(sec, u, top) {
    const t = sec.thick / sec.chord;
    const yt = 5 * t * (0.2969 * Math.sqrt(Math.max(u, 0.0001)) - 0.126 * u
      - 0.3516 * u * u + 0.2843 * u * u * u - 0.1036 * Math.pow(u, 4)) * sec.chord;
    const camber = 0.045 * sec.chord * Math.sin(Math.PI * Math.pow(u, 0.85));
    return top ? camber + yt : camber - yt * 0.8;
  }
  function airfoilGeo(side, span, rootChord, tipChord, rootThick, tipThick,
      f0, f1, u0, u1, yPad) {
    u0 = u0 || 0; u1 = u1 === undefined ? 1 : u1; yPad = yPad || 0;
    const fracs = [0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.7, 0.8, 0.82, 0.88, 0.94, 0.98, 1]
      .filter(f => f >= f0 - 0.001 && f <= f1 + 0.001);
    if (fracs[0] > f0) fracs.unshift(f0);
    if (fracs[fracs.length - 1] < f1) fracs.push(f1);
    const loop = [];
    for (let i = 16; i >= 0; i--) loop.push([u0 + (u1 - u0) * (0.5 - 0.5 * Math.cos(i / 16 * Math.PI)), true]);
    for (let i = 1; i < 16; i++) loop.push([u0 + (u1 - u0) * (0.5 - 0.5 * Math.cos(i / 16 * Math.PI)), false]);
    const verts = [], idx = [];
    fracs.forEach(f => {
      const sec = wingSection(span, rootChord, tipChord, rootThick, tipThick, f);
      loop.forEach(([u, top]) => verts.push(side * sec.x,
        airfoilY(sec, u, top) + (top ? yPad : -yPad), sec.le + u * sec.chord));
    });
    const L = loop.length;
    for (let s = 0; s < fracs.length - 1; s++) for (let j = 0; j < L; j++) {
      const a = s * L + j, b = (s + 1) * L + j;
      const c = s * L + (j + 1) % L, d = (s + 1) * L + (j + 1) % L;
      if (side > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, c, d, b);
    }
    if (f1 >= 0.999) {                       // rounded tip cap, fan to centroid
      const sec = wingSection(span, rootChord, tipChord, rootThick, tipThick, 1);
      const ci = verts.length / 3;
      verts.push(side * (sec.x + 0.12), 0.02, sec.le + sec.chord * 0.45);
      const base = (fracs.length - 1) * L;
      for (let j = 0; j < L; j++) {
        const a = base + j, b = base + (j + 1) % L;
        if (side > 0) idx.push(ci, b, a); else idx.push(ci, a, b);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    return geo;
  }
  function wingPanel(side, span, rootChord, tipChord, rootThick, tipThick, mainMat, tipMat) {
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(airfoilGeo(side, span, rootChord, tipChord,
      rootThick, tipThick, 0, 0.82), mainMat));
    if (tipMat) grp.add(new THREE.Mesh(airfoilGeo(side, span, rootChord, tipChord,
      rootThick, tipThick, 0.82, 1, 0, 1, 0.014), tipMat));
    // Painted leading-edge strip following the sweep.
    const lePts = [];
    for (let f = 0.04; f <= 0.99; f += 0.12) {
      const sec = wingSection(span, rootChord, tipChord, rootThick, tipThick, f);
      lePts.push([side * sec.x, airfoilY(sec, 0.03, true) + 0.01, sec.le + sec.chord * 0.03]);
    }
    grp.add(tube(lePts, Math.min(0.09, rootThick * 0.12), brass));
    return grp;
  }
  // Red/violet wing with cream tips: the saturated top surface is what the
  // chase cam reads against sea and sky; cream-on-cream was the washout.
  const W = { span: 18.2, root: 5.7, tip: 3.0, rThick: 1.0, tThick: 0.34 };
  for (const side of [-1, 1]) {
    const wing = wingPanel(side, W.span, W.root, W.tip, W.rThick, W.tThick, red, cream);
    wing.position.set(0, -0.75, -0.35);
    wing.rotation.z = side * 0.04;         // dihedral, tips rise together
    const secAt = f => wingSection(W.span, W.root, W.tip, W.rThick, W.tThick, f);
    // Stitched rib tapes + two spar lines, draped on the top skin.
    for (let i = 1; i <= 8; i++) {
      const f = 0.1 + i * 0.1, sec = secAt(f), pts = [];
      for (let u = 0.06; u <= 0.96; u += 0.15)
        pts.push([side * sec.x, airfoilY(sec, u, true) + 0.018, sec.le + u * sec.chord]);
      wing.add(tube(pts, 0.026, redDark));
    }
    for (const u of [0.27, 0.6]) {
      const pts = [];
      for (let f = 0.06; f <= 0.97; f += 0.13) {
        const sec = secAt(f);
        pts.push([side * sec.x, airfoilY(sec, u, true) + 0.015, sec.le + u * sec.chord]);
      }
      wing.add(tube(pts, 0.024, brass));
    }
    // Aileron cut from the airfoil's trailing slice, dark hinge line.
    const ail = new THREE.Mesh(airfoilGeo(side, W.span, W.root, W.tip,
      W.rThick * 0.82, W.tThick * 0.82, 0.47, 0.94, 0.68, 1.005, 0.012), redDark);
    wing.add(ail);
    const hingePts = [];
    for (let f = 0.47; f <= 0.95; f += 0.12) {
      const sec = secAt(f);
      hingePts.push([side * sec.x, airfoilY(sec, 0.68, true) + 0.03, sec.le + 0.68 * sec.chord]);
    }
    wing.add(tube(hingePts, 0.03, dark));
    for (const f of [0.55, 0.78]) {        // aileron horn + pushrod
      const sec = secAt(f);
      wing.add(limb([side * sec.x, airfoilY(sec, 0.72, true), sec.le + 0.72 * sec.chord],
        [side * sec.x, airfoilY(sec, 0.72, true) + 0.42, sec.le + 0.8 * sec.chord], 0.055, steel));
    }
    // Roundel painted on the top skin, tilted with the camber slope so
    // its trailing edge hugs the skin instead of floating off it.
    const rSec = secAt(0.56);
    const roundel = new THREE.Mesh(new THREE.CircleGeometry(0.95, 36), gold);
    roundel.rotation.x = -Math.PI / 2 + 0.14;
    roundel.position.set(side * rSec.x, airfoilY(rSec, 0.42, true) + 0.035,
      rSec.le + rSec.chord * 0.42); wing.add(roundel);
    const roundelIn = new THREE.Mesh(new THREE.CircleGeometry(0.52, 32), teal);
    roundelIn.rotation.x = roundel.rotation.x;
    roundelIn.position.copy(roundel.position); roundelIn.position.y += 0.015; wing.add(roundelIn);
    const roundelDot = new THREE.Mesh(new THREE.CircleGeometry(0.23, 24), cream);
    roundelDot.rotation.x = roundel.rotation.x;
    roundelDot.position.copy(roundel.position); roundelDot.position.y += 0.03; wing.add(roundelDot);
    if (side < 0) {                        // wing-top registration, left wing
      const lSec = secAt(0.3);
      const wingReg = lettering(rival ? "VESK" : "HIGHWATER POST", 4.6, 0.86,
        rival ? "#c9a24d" : "#f0deb8");
      wingReg.rotation.x = -Math.PI / 2 + 0.12;
      wingReg.position.set(side * lSec.x, airfoilY(lSec, 0.45, true) + 0.04,
        lSec.le + lSec.chord * 0.45); wing.add(wingReg);
    }
    // Nav light in a brass housing on the very tip.
    const tipSec = secAt(0.99);
    wing.add(ball(0.15, brass, side * (W.span - 0.05), 0.05, tipSec.le + tipSec.chord * 0.3));
    wing.add(ball(0.21, M(side < 0 ? 0xe83a30 : 0x2ec87a, true),
      side * (W.span + 0.08), 0.05, tipSec.le + tipSec.chord * 0.3));
    if (side < 0) {                        // pitot mast under the left wing
      const pSec = secAt(0.42);
      wing.add(limb([side * pSec.x, airfoilY(pSec, 0.3, false), pSec.le + pSec.chord * 0.3],
        [side * pSec.x, airfoilY(pSec, 0.3, false) - 0.85, pSec.le + pSec.chord * 0.3], 0.06, steel));
      wing.add(limb([side * pSec.x, airfoilY(pSec, 0.3, false) - 0.85, pSec.le + pSec.chord * 0.3],
        [side * pSec.x, airfoilY(pSec, 0.3, false) - 0.85, pSec.le + pSec.chord * 0.3 - 0.9], 0.055, steel));
    }
    g.add(wing);
    // Root fairing blending wing into hull, longer and flatter than v4.
    const fairing = ball(1.45, cream, side * 1.55, -0.55, -0.35, 1.15, 0.34, 1.7);
    g.add(fairing);
    // Lift struts from the lower longeron to the wing underside spars.
    g.add(limb([side * 1.35, -1.75, -2.2], [side * 6.9, -0.55, -1.55], 0.07, redDark));
    g.add(limb([side * 1.35, -1.75, 0.1], [side * 6.9, -0.45, -0.35], 0.07, redDark));
  }

  // ---- Tail: tailplane on top of the stern, fin + rudder at the post -----
  // Same airfoil loft as the wing at tail scale; fin is lower and rounder
  // than v4's billboard, with a hinge line, trim tab and smaller flash.
  for (const side of [-1, 1]) {
    const tp = wingPanel(side, 5.8, 2.7, 1.7, 0.36, 0.18, red, cream);
    tp.position.set(0, 0.95, 9.9);
    tp.rotation.z = side * 0.025;
    const elev = new THREE.Mesh(airfoilGeo(side, 5.8, 2.7, 1.7, 0.3, 0.15,
      0.12, 0.96, 0.66, 1.005, 0.01), redDark);
    tp.add(elev);
    g.add(tp);
    g.add(limb([0, 3.5, 9.65], [side * 5.0, 1.22, 10.25], 0.055, steel)); // tail brace
    g.add(limb([side * 0.45, -0.3, 10.3], [side * 4.8, 1.02, 10.25], 0.05, steel));
  }
  function finPiece(points, material) {
    const shape = new THREE.Shape();
    points.forEach(([x, y], i) => {
      if (!i) shape.moveTo(x, y);
      else if (points[i - 1].curve) shape.quadraticCurveTo(
        points[i - 1].curve[0], points[i - 1].curve[1], x, y);
      else shape.lineTo(x, y);
    });
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.3, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.09,
      bevelSegments: 4, curveSegments: 24 });
    geo.rotateY(-Math.PI / 2);             // shape x -> +z (aft), depth -> -x
    geo.translate(0.15, 0, 0);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(0, 0.5, 7.3);
    return mesh;
  }
  const finPts = [[0, 0], [0.5, 1.9], [1.35, 3.25], [2.35, 3.55], [2.5, 0]];
  finPts[1].curve = [0.28, 1.15]; finPts[2].curve = [0.95, 2.95];
  finPts[3].curve = [1.95, 3.62];
  g.add(finPiece(finPts, red));
  const rudPts = [[2.5, 3.55], [3.55, 2.9], [3.72, 0.55], [3.55, 0.05], [2.5, 0]];
  rudPts[1].curve = [3.35, 3.42]; rudPts[2].curve = [3.78, 1.7];
  g.add(finPiece(rudPts, redDark));
  g.add(limb([0, 0.65, 9.82], [0, 3.95, 9.82], 0.055, dark));   // rudder hinge
  for (const side of [-1, 1]) {
    const flash = new THREE.Mesh(new THREE.CircleGeometry(0.5, 32), cream);
    flash.position.set(side * 0.26, 2.62, 8.85);
    flash.rotation.y = side * Math.PI / 2; g.add(flash);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.24, 24), gold);
    dot.position.set(side * 0.28, 2.62, 8.85);
    dot.rotation.y = side * Math.PI / 2; g.add(dot);
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.62), creamShade);
    tab.position.set(side * 0.2, 1.35, 10.78); g.add(tab);      // trim tab
  }
  g.add(ball(0.13, M(0xf5e2b8, true), 0, 1.15, 11.12));         // tail light
  // Dorsal spine fairing from cockpit to fin.
  const spine = finPiece([[0, 0], [1.1, 0.7], [2.5, 1.25], [2.5, 0]], cream);
  spine.position.set(0, 1.32, 4.7); spine.scale.x = 0.5; g.add(spine);

  // ---- Cockpit behind the trailing edge; pilot sized to the airframe ----
  // Human crew proportions: head (1.2 wide) clearly narrower than the
  // shoulders (1.9), both hands on the stick, elbows bent at the coaming.
  // Cap, goggles and scarf keep her readable at 320 px without toy scale.
  const opening = new THREE.Mesh(new THREE.CircleGeometry(1.22, 40), M(0x1e1628, false, 0.9));
  opening.rotation.x = -Math.PI / 2;
  opening.position.set(0, 2.26, 2.35); opening.scale.set(0.8, 1.32, 1); g.add(opening);
  const coaming = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.17, 14, 44), leather);
  coaming.rotation.x = Math.PI / 2;
  coaming.position.set(0, 2.34, 2.35); coaming.scale.set(0.8, 1.32, 0.75); g.add(coaming);
  // Instrument panel at the front lip: bezelled dials facing the pilot.
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.05, 0.26), dark);
  panel.position.set(0, 2.5, 0.98); panel.rotation.x = -0.3; g.add(panel);
  for (let i = 0; i < 4; i++) {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 10, 28), brass);
    bezel.position.set(-0.66 + i * 0.44, 2.64, 1.13); bezel.rotation.x = -0.3; g.add(bezel);
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.24, 28),
      M([0xd8b46a, 0x7fb8a4, 0xc97a5a, 0x8fb8c9][i], true));
    dial.position.set(-0.66 + i * 0.44, 2.64, 1.14); dial.rotation.x = -0.3; g.add(dial);
    g.add(limb([-0.66 + i * 0.44, 2.64, 1.16],
      [-0.66 + i * 0.44 + 0.13, 2.76, 1.16], 0.028, dark));   // needle
  }
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.15), glass);
  screen.position.set(0, 3.15, 0.78); screen.rotation.x = -0.38; g.add(screen);
  for (const [a, b] of [[[-0.92, 2.68, 0.98], [-0.92, 3.62, 0.55]], [[0.92, 2.68, 0.98], [0.92, 3.62, 0.55]],
      [[-0.92, 3.62, 0.55], [0.92, 3.62, 0.55]], [[-0.92, 2.68, 0.98], [0.92, 2.68, 0.98]]])
    g.add(limb(a, b, 0.06, brass));
  g.add(ball(0.62, leather, 0, 3.32, 3.88, 0.72, 0.95, 1.2));  // headrest fairing
  // Antenna mast rooted in the spine + sagging wire to the fin.
  g.add(limb([0, 2.05, 4.55], [0, 3.8, 4.82], 0.06, wood));
  g.add(tube([[0, 3.8, 4.82], [0, 3.5, 7.1], [0, 3.95, 9.5]], 0.025, dark));

  const coat = M(rival ? 0x241a38 : 0x3d3049, false, 0.74);  // dark plum coat
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.92, 2.2, 28), coat);
  torso.position.set(0, 2.95, 2.45); torso.rotation.x = 0.06;
  torso.scale.set(1.2, 1, 0.82); g.add(torso);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.09, 12, 36), leather);
  belt.rotation.x = Math.PI / 2; belt.position.set(0, 2.32, 2.48);
  belt.scale.set(1.14, 0.84, 1); g.add(belt);
  g.add(limb([0, 3.9, 1.84], [0, 2.55, 1.72], 0.04, leather)); // coat seam
  for (let i = 0; i < 3; i++)
    g.add(ball(0.1, brass, 0.15, 3.62 - i * 0.4, 1.82 + i * 0.03));
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.15, 14, 32),
    M(rival ? 0x6a4a9e : 0xe2cda2, false, 0.9));
  collar.rotation.x = Math.PI / 2 - 0.12; collar.position.set(0, 4.1, 2.42); g.add(collar);
  for (const side of [-1, 1]) g.add(ball(0.36, coat, side * 0.88, 3.82, 2.42));
  g.add(limb([0, 3.95, 2.42], [0, 4.35, 2.4], 0.24, skin));   // neck

  // Both hands on the stick, elbows bent down at the coaming — flying,
  // not waving. Hero and rival share the pose; colour tells them apart.
  for (const side of [-1, 1]) {
    g.add(limb([side * 0.88, 3.82, 2.42], [side * 1.14, 3.08, 2.02], 0.22, coat));
    g.add(limb([side * 1.14, 3.08, 2.02], [side * 0.3, 2.64, 1.64], 0.185, coat));
    g.add(ball(0.23, leather, side * 0.3, 2.64, 1.64));        // glove on grip
  }
  g.add(limb([0, 2.02, 1.88], [0, 2.68, 1.62], 0.09, dark));      // stick
  g.add(limb([-0.3, 2.64, 1.64], [0.3, 2.64, 1.64], 0.08, dark)); // grip bar

  // Head: faced, capped, goggles pushed up on the forehead.
  const head = ball(0.58, skin, 0, 4.56, 2.35, 0.9, 1.12, 0.96);
  g.add(head);
  g.add(ball(0.11, skin, 0, 4.44, 1.78));                              // nose
  for (const side of [-1, 1]) {
    g.add(ball(0.055, M(0x241a30, true), side * 0.2, 4.62, 1.8));     // eyes
    g.add(limb([side * 0.1, 4.76, 1.79], [side * 0.3, 4.79, 1.77], 0.032, leather)); // brow
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.54, 0.5), leather);
    flap.position.set(side * 0.54, 4.48, 2.42); g.add(flap);           // ear flaps
    g.add(ball(0.09, brass, side * 0.63, 4.48, 2.42));                 // flap stud
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 10, 24, Math.PI),
    M(0x7a4034, true));
  smile.position.set(0, 4.26, 1.84); smile.rotation.z = Math.PI; g.add(smile);
  g.add(ball(0.3, M(0x3a2818, false, 0.85), 0, 4.62, 2.82, 0.85, 0.9, 0.7)); // hair bun
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.63, 32, 20, 0, Math.PI * 2, 0, 1.38),
    M(rival ? 0x1c142e : 0x4a3428, false, 0.72));   // dark leather flying cap
  cap.position.set(0, 4.68, 2.4); cap.rotation.x = -0.14; g.add(cap);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.07, 28), leather);
  brim.position.set(0, 5.02, 2.0); brim.scale.set(1, 1, 1.18); brim.rotation.x = 0.13; g.add(brim);
  g.add(ball(0.1, brass, 0, 5.28, 2.36));                                // cap button
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.07, 12, 36), leather);
  band.rotation.x = Math.PI / 2 - 0.3; band.position.set(0, 4.86, 2.38); g.add(band);
  for (const side of [-1, 1]) {
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 12, 28), brass);
    frame.position.set(side * 0.24, 4.84, 1.82); frame.rotation.x = -0.3; g.add(frame);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), glass);
    lens.position.set(side * 0.24, 4.84, 1.8); lens.rotation.x = -0.3; lens.rotation.y = Math.PI;
    g.add(lens);
  }
  // Scarf streaming aft, striped, animated by name in main.
  const scarf = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.48 - i * 0.06, 0.11, 1.3),
      M(rival ? 0x5e2ea6 : (i === 3 ? 0xe2cda2 : 0x7e2438), false, 0.9));
    seg.position.set(i * 0.16, -i * 0.16, 0.65 + i * 1.16);
    seg.rotation.x = 0.08 + i * 0.08; seg.rotation.y = -i * 0.06; scarf.add(seg);
  }
  for (let f = -1; f <= 1; f++)
    scarf.add(limb([0.48 + f * 0.11, -0.58, 4.55], [0.52 + f * 0.14, -0.7, 5.0], 0.04,
      M(rival ? 0x5e2ea6 : 0x7e2438, false, 0.9)));
  scarf.position.set(0.22, 4.16, 3.05); scarf.name = "scarf"; g.add(scarf);

  // ---- Cargo: streamlined belly pod + saddlebags -------------------------
  // Pod hangs below the belly line with straps proud of its skin; bags sit
  // aft of the trailing edge so the fatter hull cannot swallow them.
  const pod = ball(1.35, teal, 0, -2.62, -2.7, 0.82, 0.68, 1.85);
  g.add(pod);
  for (const pz of [-4.1, -2.7, -1.3]) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.07, 12, 36), brass);
    strap.position.set(0, -2.62, pz); strap.scale.set(0.92, 0.78, 1); g.add(strap);
  }
  // Saddlebags aft of the trailing edge, clear of wing and cockpit:
  // inner face buried in the flank, body and letters proud of it.
  for (const side of [-1, 1]) {
    g.add(ball(1.12, M(0x7a4a26, false, 0.85), side * 2.05, -0.85, 3.6, 0.55, 0.92, 1.35));
    const flapTop = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.3, 2.6), red);
    flapTop.position.set(side * 2.12, 0.12, 3.6); flapTop.rotation.z = side * -0.05; g.add(flapTop);
    for (const sz of [2.85, 4.35]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.7, 0.24), leather);
      strap.position.set(side * 2.6, -0.7, sz); g.add(strap);
      g.add(ball(0.13, brass, side * 2.7, -0.45, sz));        // buckle
    }
    for (let e = 0; e < 3; e++) {
      const env = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 1.35),
        M(0xefe0c0, false, 0.88));
      env.position.set(side * (2.0 + e * 0.22), 0.42, 2.95 + e * 0.65);
      env.rotation.z = side * (0.06 + e * 0.06); env.rotation.x = -0.06 + e * 0.05;
      g.add(env);
      const seal = ball(0.13, red, side * (2.06 + e * 0.22), 0.55, 2.95 + e * 0.65, 0.35, 1, 1);
      g.add(seal);
    }
  }
  // Cockpit step on the left flank, aft of the saddlebag.
  g.add(limb([-1.3, -1.35, 5.45], [-2.2, -2.0, 5.45], 0.09, steel));
  const step = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 0.55), dark);
  step.position.set(-2.25, -2.05, 5.45); g.add(step);

  // ---- Fixed gear: faired V legs, axle, spoked wheels in spats, tailwheel
  // Wheel bottom stays at local y = -6.97 (x1.12 scale = -7.81 world), the
  // offset the parked debrief shot and the runway return height are tuned
  // to, so the tyres touch the strip instead of sinking or floating.
  for (const side of [-1, 1]) {
    g.add(limb([side * 1.25, -1.55, -2.6], [side * 2.85, -5.2, -1.2], 0.26, redDark));
    g.add(limb([side * 1.25, -1.55, 0.25], [side * 2.85, -5.2, -1.2], 0.26, redDark));
    g.add(limb([side * 1.25, -1.55, -2.6], [side * 2.85, -5.2, -1.2], 0.13, steel));
    const legFairing = ball(1.05, red, side * 2.05, -3.35, -1.95, 0.3, 1.5, 0.58);
    legFairing.rotation.z = side * -0.4; g.add(legFairing);
    const bungee = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 12, 28), leather);
    bungee.position.set(side * 2.8, -4.95, -1.2); bungee.rotation.y = Math.PI / 2; g.add(bungee);
    const spat = ball(1.25, red, side * 3.05, -4.78, -1.2, 0.34, 0.72, 1.38);
    g.add(spat);
    const spatStripe = ball(1.27, cream, side * 3.05, -4.95, -1.2, 0.35, 0.4, 1.39);
    g.add(spatStripe);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.4, 18, 40),
      M(0x24202e, false, 0.9));
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(side * 3.05, -5.39, -1.2); g.add(wheel);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.8, 24), brass);
    hub.rotation.z = Math.PI / 2; hub.position.copy(wheel.position); g.add(hub);
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 0.08),
        M(0xc9b48c, false, 0.55));
      spoke.position.set(side * 3.4, -5.39, -1.2);
      spoke.rotation.x = s * Math.PI / 4; g.add(spoke);
    }
    g.add(tube([[side * 2.7, -5.0, -1.0], [side * 2.1, -3.6, -0.5],
      [side * 1.45, -1.9, -0.2]], 0.045, dark));               // brake line
  }
  g.add(limb([-2.85, -5.2, -1.2], [2.85, -5.2, -1.2], 0.19, steel));  // axle
  for (const side of [-1, 1])
    g.add(limb([side * 0.22, -0.35, 10.35], [side * 0.22, -1.9, 10.85], 0.09, steel));
  const tailwheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.2, 14, 30),
    M(0x24202e, false, 0.9));
  tailwheel.rotation.y = Math.PI / 2; tailwheel.position.set(0, -2.02, 10.88); g.add(tailwheel);
  g.add(ball(0.16, brass, 0, -2.02, 10.88));

  // Bake the ~250 authored parts into a handful of draw calls; the scarf
  // (animated by name in main), glass and lettering stay separate.
  if (HP.bakeStatic) HP.bakeStatic(g, { excludeName: "scarf" });
  g.scale.setScalar(1.12);
  return g;
};

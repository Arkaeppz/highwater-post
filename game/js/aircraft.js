// The mail glider, hero class — geometry authored from vintage low-wing
// mailplane proportions (Boeing Monomail / Pitcairn Mailwing class):
// long slim hull, tapered cantilever low wing with a real cambered airfoil
// section (thick root, thin tip, swept leading edge), open cockpit BEHIND
// the trailing edge, pilot sized to the airframe rather than the frame,
// tailplane on top of the rear fuselage, fin + rudder at the sternpost,
// faired fixed gear + tailwheel. Nose is -z, tail +z, span x, up y.
// Every decal sits flush on its surface; wing children live in a dihedral
// group so tips, ribs and roundels can never float off the wing. Painted
// surfaces are smooth standard materials (canvas/fabric roughness, brass
// actually metallic); flat shading is kept only where a facet is authored.
// No engine: the nose carries the post horn.
// HP.buildAircraft(true) builds VESK, the rival post-rider in black/violet.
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
  const cream = M(rival ? 0x4a3a66 : 0xf7e3bc, false, 0.62);
  const creamShade = M(rival ? 0x3a2c52 : 0xe8cf9e, false, 0.72);
  const red = M(rival ? 0x8a3ae8 : 0xc93e2c, false, 0.52);
  const redDark = M(rival ? 0x5e28b8 : 0x9c2c1e, false, 0.58);
  const teal = M(rival ? 0x241842 : 0x146666, false, 0.6);
  const wood = M(0x7c4e2c, false, 0.8), dark = M(0x2a2644, false, 0.55);
  const brass = M(0xc9963e, false, 0.34, 0.72);
  const steel = M(0x8a90a4, false, 0.38, 0.65);
  const leather = M(0x5e3620, false, 0.82);
  const skin = M(rival ? 0xc98a68 : 0xeda87e, false, 0.72);
  const glass = new THREE.MeshStandardMaterial({
    color: 0x9fe8ff, transparent: true, opacity: 0.42, roughness: 0.12,
    metalness: 0.1, side: THREE.DoubleSide });

  // A limb/strut exactly between two points — arms and gear never dangle.
  function limb(a, b, r, material) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va), len = dir.length();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.12, len, 9), material);
    mesh.position.copy(va).add(vb).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return mesh;
  }
  function ball(r, material, x, y, z, sx, sy, sz) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), material);
    mesh.position.set(x, y, z);
    if (sx) mesh.scale.set(sx, sy, sz);
    return mesh;
  }
  // A painted stripe / wire that follows the hull instead of floating off it.
  function tube(points, r, material) {
    const curve = new THREE.CatmullRomCurve3(
      points.map(p => new THREE.Vector3(...p)));
    return new THREE.Mesh(new THREE.TubeGeometry(curve, 28, r, 7), material);
  }
  // Registration lettering painted on a transparent canvas decal.
  function lettering(text, w, h, color) {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 96;
    const ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, 512, 96);
    ctx.fillStyle = color; ctx.font = "bold 62px Arial";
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
  [[0.3, -9.2], [1.05, -8.7], [1.62, -7.2], [1.95, -5.0], [2.08, -2.4],
   [2.1, 0.2], [1.98, 2.6], [1.72, 5.2], [1.3, 7.8], [0.82, 10.0],
   [0.42, 11.1], [0.16, 11.6]].forEach(([r, z]) => profile.push(new THREE.Vector2(r, z)));
  const hullGeo = new THREE.LatheGeometry(profile, 30);
  hullGeo.rotateX(Math.PI / 2);           // lathe axis y -> longitudinal z
  const hull = new THREE.Mesh(hullGeo, cream);
  hull.scale.set(0.84, 1.0, 1);
  g.add(hull);
  const hullR = z => {                    // section radius at a station
    for (let i = 1; i < profile.length; i++)
      if (z <= profile[i].y) {
        const a = profile[i - 1], b = profile[i];
        return a.x + (b.x - a.x) * (z - a.y) / (b.y - a.y);
      }
    return 0.16;
  };
  // Painted cheatlines + fine panel seams, radius matched at each station.
  for (const [z, tubeR, material] of [[-6.4, 0.15, red], [-5.6, 0.09, teal],
      [4.9, 0.13, red], [-3.1, 0.045, creamShade], [0.9, 0.045, creamShade],
      [6.8, 0.04, creamShade], [8.9, 0.035, creamShade]]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(hullR(z) + 0.02, tubeR, 8, 34), material);
    ring.position.z = z; ring.scale.set(0.84, 1.0, 1); g.add(ring);
  }
  // Longitudinal speed stripe hugging each flank, nose to tailpost.
  for (const side of [-1, 1]) {
    const pts = [];
    for (let z = -7.6; z <= 9.6; z += 1.6)
      pts.push([side * (hullR(z) * 0.84 + 0.03), 0.98 - Math.max(0, z - 4) * 0.09, z]);
    g.add(tube(pts, 0.13, red));
    const pts2 = pts.map(([x, y, z]) => [x * 0.995, y - 0.42, z]);
    g.add(tube(pts2, 0.07, teal));
    // Rivet rows along the stripe.
    for (let z = -6.8; z <= 8.8; z += 1.3)
      g.add(ball(0.055, brass, side * (hullR(z) * 0.84 + 0.1),
        0.98 - Math.max(0, z - 4) * 0.09 + 0.3, z));
    // Registration lettering aft, reading nose-to-tail on both flanks.
    const reg = lettering(rival ? "VESK" : "HIGHWATER POST", 4.6, 0.86,
      rival ? "#c9a8ff" : "#9c2c1e");
    reg.position.set(side * (hullR(6.2) * 0.84 + 0.06), 0.24, 6.2);
    reg.rotation.y = side * Math.PI / 2; g.add(reg);
  }
  // Mail hatch on both flanks: framed door, hinges, handle, envelope mark.
  for (const side of [-1, 1]) {
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.7, 2.9), teal);
    hatch.position.set(side * 1.68, -0.15, -3.6); hatch.rotation.z = side * -0.08; g.add(hatch);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.86, 3.06), brass);
    frame.position.set(side * 1.64, -0.15, -3.6); frame.rotation.z = side * -0.08; g.add(frame);
    const env = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.12), M(0xfff3d6, false, 0.85));
    env.position.set(side * 1.78, -0.1, -3.6);
    env.rotation.y = side * Math.PI / 2; g.add(env);
    const flap = new THREE.Mesh(new THREE.CircleGeometry(0.88, 3), red);
    flap.position.set(side * 1.8, 0.18, -3.6);
    flap.rotation.y = side * Math.PI / 2; flap.rotation.x = Math.PI; flap.scale.set(1, 0.55, 1);
    g.add(flap);
    for (const hz of [-4.85, -2.35]) {
      const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.3), brass);
      hinge.position.set(side * 1.72, -0.15, hz); g.add(hinge);
    }
    g.add(limb([side * 1.82, -0.55, -2.6], [side * 1.82, -0.55, -2.15], 0.07, brass));
    // Louvred vents ahead of the hatch.
    for (let v = 0; v < 3; v++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 1.15), dark);
      vent.position.set(side * 1.62, 0.75 - v * 0.34, -6.1);
      vent.rotation.z = side * -0.18; g.add(vent);
    }
  }
  // Post horn where an engine would be: smaller bell, ringed throat, braces.
  const cowl = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.42, 1.7, 22), redDark);
  cowl.rotation.x = -Math.PI / 2; cowl.position.z = -9.15; cowl.scale.set(0.9, 1, 1); g.add(cowl);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.78, 1.3, 16), brass);
  neck.rotation.x = -Math.PI / 2; neck.position.z = -10.25; g.add(neck);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 0.54, 1.7, 22, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xc9963e, roughness: 0.32,
      metalness: 0.72, side: THREE.DoubleSide }));
  bell.rotation.x = -Math.PI / 2; bell.position.z = -11.45; g.add(bell);
  const throat = new THREE.Mesh(new THREE.CircleGeometry(0.52, 18), M(0x1c1428, true));
  throat.position.z = -11.15; throat.rotation.y = Math.PI; g.add(throat);
  for (const [rz, rr] of [[-11.85, 0.92], [-12.12, 1.1]]) {
    const inner = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.055, 7, 24), redDark);
    inner.position.z = rz; g.add(inner);
  }
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.15, 9, 26), red);
  lip.position.z = -12.28; g.add(lip);
  for (const side of [-1, 1])
    g.add(limb([side * 0.95, 0.85, -8.9], [side * 0.62, 0.5, -10.6], 0.09, steel));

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
    const fracs = [0, 0.16, 0.34, 0.52, 0.7, 0.82, 0.9, 0.96, 1]
      .filter(f => f >= f0 - 0.001 && f <= f1 + 0.001);
    if (fracs[0] > f0) fracs.unshift(f0);
    if (fracs[fracs.length - 1] < f1) fracs.push(f1);
    const loop = [];
    for (let i = 10; i >= 0; i--) loop.push([u0 + (u1 - u0) * (0.5 - 0.5 * Math.cos(i / 10 * Math.PI)), true]);
    for (let i = 1; i < 10; i++) loop.push([u0 + (u1 - u0) * (0.5 - 0.5 * Math.cos(i / 10 * Math.PI)), false]);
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
    grp.add(tube(lePts, Math.min(0.075, rootThick * 0.16), redDark));
    return grp;
  }
  const W = { span: 16, root: 4.4, tip: 2.2, rThick: 0.62, tThick: 0.2 };
  for (const side of [-1, 1]) {
    const wing = wingPanel(side, W.span, W.root, W.tip, W.rThick, W.tThick, cream, red);
    wing.position.set(0, -0.55, -0.35);
    wing.rotation.z = side * 0.055;        // dihedral, tips rise together
    const secAt = f => wingSection(W.span, W.root, W.tip, W.rThick, W.tThick, f);
    // Stitched rib tapes + two spar lines, draped on the top skin.
    for (let i = 1; i <= 8; i++) {
      const f = 0.1 + i * 0.1, sec = secAt(f), pts = [];
      for (let u = 0.06; u <= 0.96; u += 0.15)
        pts.push([side * sec.x, airfoilY(sec, u, true) + 0.018, sec.le + u * sec.chord]);
      wing.add(tube(pts, 0.032, creamShade));
    }
    for (const u of [0.27, 0.6]) {
      const pts = [];
      for (let f = 0.06; f <= 0.97; f += 0.13) {
        const sec = secAt(f);
        pts.push([side * sec.x, airfoilY(sec, u, true) + 0.015, sec.le + u * sec.chord]);
      }
      wing.add(tube(pts, 0.028, creamShade));
    }
    // Aileron cut from the airfoil's trailing slice, dark hinge line.
    const ail = new THREE.Mesh(airfoilGeo(side, W.span, W.root, W.tip,
      W.rThick * 0.82, W.tThick * 0.82, 0.47, 0.94, 0.68, 1.005, 0.012), creamShade);
    wing.add(ail);
    const hingePts = [];
    for (let f = 0.47; f <= 0.95; f += 0.12) {
      const sec = secAt(f);
      hingePts.push([side * sec.x, airfoilY(sec, 0.68, true) + 0.03, sec.le + 0.68 * sec.chord]);
    }
    wing.add(tube(hingePts, 0.04, dark));
    for (const f of [0.55, 0.78]) {        // aileron horn + pushrod
      const sec = secAt(f);
      wing.add(limb([side * sec.x, airfoilY(sec, 0.72, true), sec.le + 0.72 * sec.chord],
        [side * sec.x, airfoilY(sec, 0.72, true) + 0.42, sec.le + 0.8 * sec.chord], 0.055, steel));
    }
    // Roundel painted on the top skin, sized to the local chord.
    const rSec = secAt(0.56);
    const roundel = new THREE.Mesh(new THREE.CircleGeometry(1.28, 28), M(0xe8b84e, false, 0.6));
    roundel.rotation.x = -Math.PI / 2;
    roundel.position.set(side * rSec.x, airfoilY(rSec, 0.42, true) + 0.035,
      rSec.le + rSec.chord * 0.42); wing.add(roundel);
    const roundelIn = new THREE.Mesh(new THREE.CircleGeometry(0.68, 24), red);
    roundelIn.rotation.x = -Math.PI / 2;
    roundelIn.position.copy(roundel.position); roundelIn.position.y += 0.015; wing.add(roundelIn);
    const roundelDot = new THREE.Mesh(new THREE.CircleGeometry(0.3, 18), cream);
    roundelDot.rotation.x = -Math.PI / 2;
    roundelDot.position.copy(roundel.position); roundelDot.position.y += 0.03; wing.add(roundelDot);
    // Nav light in a brass housing on the very tip.
    const tipSec = secAt(0.99);
    wing.add(ball(0.2, brass, side * (W.span - 0.05), 0.05, tipSec.le + tipSec.chord * 0.3));
    wing.add(ball(0.3, M(side < 0 ? 0xff4a3c : 0x3ce88a, true),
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
  }

  // ---- Tail: tailplane on top of the stern, fin + rudder at the post -----
  // Same airfoil loft as the wing at tail scale; fin is lower and rounder
  // than v4's billboard, with a hinge line, trim tab and smaller flash.
  for (const side of [-1, 1]) {
    const tp = wingPanel(side, 5.2, 2.5, 1.55, 0.32, 0.16, cream, red);
    tp.position.set(0, 0.82, 9.9);
    tp.rotation.z = side * 0.025;
    const elev = new THREE.Mesh(airfoilGeo(side, 5.2, 2.5, 1.55, 0.26, 0.13,
      0.12, 0.96, 0.66, 1.005, 0.01), creamShade);
    tp.add(elev);
    g.add(tp);
    g.add(limb([0, 3.55, 9.7], [side * 4.6, 1.05, 10.15], 0.07, steel)); // tail brace
    g.add(limb([side * 0.5, -0.35, 10.3], [side * 4.4, 0.72, 10.2], 0.06, steel));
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
      bevelSegments: 2 });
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
    const flash = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), cream);
    flash.position.set(side * 0.26, 2.62, 8.85);
    flash.rotation.y = side * Math.PI / 2; g.add(flash);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.3, 18), redDark);
    dot.position.set(side * 0.28, 2.62, 8.85);
    dot.rotation.y = side * Math.PI / 2; g.add(dot);
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.62), creamShade);
    tab.position.set(side * 0.2, 1.35, 10.78); g.add(tab);      // trim tab
  }
  g.add(ball(0.17, M(0xfff2cc, true), 0, 1.15, 11.12));         // tail light
  // Dorsal spine fairing from cockpit to fin.
  const spine = finPiece([[0, 0], [1.1, 0.7], [2.5, 1.25], [2.5, 0]], cream);
  spine.position.set(0, 1.32, 4.7); spine.scale.x = 0.5; g.add(spine);

  // ---- Cockpit behind the trailing edge; pilot sized to the airframe ----
  // v4's pilot was a mascot: 3.0-wide head and 3.3-tall torso on a hull
  // barely wider. Head, torso, arms and cockpit furniture all come down
  // ~26% so the aeroplane reads as the machine and the pilot as its crew,
  // while cap, goggles, scarf and the wave keep her readable at 320 px.
  const opening = new THREE.Mesh(new THREE.CircleGeometry(1.28, 26), M(0x1e1628, false, 0.9));
  opening.rotation.x = -Math.PI / 2;
  opening.position.set(0, 1.94, 2.35); opening.scale.set(0.78, 1.35, 1); g.add(opening);
  const coaming = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.22, 10, 28), leather);
  coaming.rotation.x = Math.PI / 2;
  coaming.position.set(0, 2.04, 2.35); coaming.scale.set(0.78, 1.35, 0.7); g.add(coaming);
  // Instrument panel at the front lip: bezelled dials facing the pilot.
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.05, 0.26), dark);
  panel.position.set(0, 2.42, 0.95); panel.rotation.x = -0.3; g.add(panel);
  for (let i = 0; i < 4; i++) {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.055, 8, 18), brass);
    bezel.position.set(-0.66 + i * 0.44, 2.56, 1.1); bezel.rotation.x = -0.3; g.add(bezel);
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.24, 18),
      M([0xffd166, 0x7ef0c9, 0xff8c66, 0x9fe8ff][i], true));
    dial.position.set(-0.66 + i * 0.44, 2.56, 1.11); dial.rotation.x = -0.3; g.add(dial);
    g.add(limb([-0.66 + i * 0.44, 2.56, 1.13],
      [-0.66 + i * 0.44 + 0.13, 2.68, 1.13], 0.028, dark));   // needle
  }
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.3), glass);
  screen.position.set(0, 3.2, 0.72); screen.rotation.x = -0.38; g.add(screen);
  for (const [a, b] of [[[-1, 2.72, 0.95], [-1, 3.68, 0.5]], [[1, 2.72, 0.95], [1, 3.68, 0.5]],
      [[-1, 3.68, 0.5], [1, 3.68, 0.5]], [[-1, 2.72, 0.95], [1, 2.72, 0.95]]])
    g.add(limb(a, b, 0.06, brass));
  g.add(ball(0.78, leather, 0, 3.5, 3.95, 0.72, 1.0, 1.35));  // headrest fairing
  // Antenna mast + sagging wire to the fin.
  g.add(limb([0, 2.9, 4.6], [0, 4.35, 4.85], 0.06, wood));
  g.add(tube([[0, 4.35, 4.85], [0, 3.95, 7.1], [0, 3.98, 9.55]], 0.025, dark));

  const coat = M(rival ? 0x2c1c46 : 0xd65324, false, 0.78);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.12, 2.5, 18), coat);
  torso.position.set(0, 3.05, 2.45); torso.rotation.x = 0.06;
  torso.scale.set(1.08, 1, 0.82); g.add(torso);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.14, 9, 24), leather);
  belt.rotation.x = Math.PI / 2; belt.position.set(0, 2.28, 2.48);
  belt.scale.set(1.08, 0.82, 1); g.add(belt);
  g.add(limb([0, 4.05, 1.66], [0, 2.5, 1.55], 0.045, leather)); // coat seam
  for (let i = 0; i < 3; i++)
    g.add(ball(0.12, brass, 0.18, 3.78 - i * 0.44, 1.64 + i * 0.04));
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.26, 10, 22),
    M(rival ? 0x8a3ae8 : 0xf7e3bc, false, 0.9));
  collar.rotation.x = Math.PI / 2 - 0.12; collar.position.set(0, 4.24, 2.4); g.add(collar);
  for (const side of [-1, 1]) g.add(ball(0.42, coat, side * 0.95, 3.95, 2.42));

  // Arms: left hand on the stick; hero waves with the right, rival flies.
  g.add(limb([-0.95, 3.95, 2.42], [-1.5, 3.15, 1.95], 0.32, coat));
  g.add(limb([-1.5, 3.15, 1.95], [-0.55, 2.68, 1.45], 0.27, coat));
  g.add(ball(0.36, leather, -0.55, 2.68, 1.45));
  g.add(limb([0, 1.95, 1.68], [-0.55, 2.68, 1.45], 0.1, dark));      // stick
  if (rival) {
    g.add(limb([0.95, 3.95, 2.42], [1.5, 3.15, 1.95], 0.32, coat));
    g.add(limb([1.5, 3.15, 1.95], [0.55, 2.68, 1.45], 0.27, coat));
    g.add(ball(0.36, leather, 0.55, 2.68, 1.45));
  } else {
    g.add(limb([0.95, 3.95, 2.42], [1.85, 4.78, 2.2], 0.32, coat));
    g.add(limb([1.85, 4.78, 2.2], [2.16, 6.02, 2.05], 0.27, coat));
    g.add(ball(0.38, skin, 2.16, 6.26, 2.05));
    for (let f = -1; f <= 1; f++)
      g.add(limb([2.16 + f * 0.21, 6.52, 2.05], [2.2 + f * 0.3, 7.02, 2.05], 0.09, skin));
  }

  // Head: faced, capped, goggles pushed up on the forehead.
  const head = ball(1.08, skin, 0, 5.12, 2.35, 0.92, 1.05, 0.98);
  g.add(head);
  g.add(ball(0.21, skin, 0, 4.94, 1.38));                              // nose
  for (const side of [-1, 1]) {
    g.add(ball(0.105, M(0x241a30, true), side * 0.37, 5.24, 1.42));    // eyes
    g.add(limb([side * 0.2, 5.44, 1.4], [side * 0.54, 5.5, 1.36], 0.05, leather)); // brow
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.21, 14), M(0xe87a58, true));
    cheek.position.set(side * 0.63, 4.84, 1.52);
    cheek.rotation.y = side * 0.55; g.add(cheek);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.92, 0.84), leather);
    flap.position.set(side * 1.0, 4.98, 2.42); g.add(flap);           // ear flaps
    g.add(ball(0.16, brass, side * 1.14, 4.98, 2.42));                 // flap stud
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.06, 8, 18, Math.PI),
    M(0x8a3a2a, true));
  smile.position.set(0, 4.68, 1.44); smile.rotation.z = Math.PI; g.add(smile);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1.15, 22, 14, 0, Math.PI * 2, 0, 1.38),
    M(rival ? 0x160e28 : 0xc93e2c, false, 0.7));
  cap.position.set(0, 5.24, 2.42); cap.rotation.x = -0.14; g.add(cap);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.82, 0.12, 20), redDark);
  brim.position.set(0, 5.74, 1.58); brim.scale.set(1, 1, 1.2); brim.rotation.x = 0.13; g.add(brim);
  g.add(ball(0.2, brass, 0, 6.34, 2.36));                               // cap button
  const band = new THREE.Mesh(new THREE.TorusGeometry(1.07, 0.14, 9, 26), leather);
  band.rotation.x = Math.PI / 2 - 0.32; band.position.set(0, 5.54, 2.36); g.add(band);
  for (const side of [-1, 1]) {
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.1, 9, 20), brass);
    frame.position.set(side * 0.43, 5.64, 1.48); frame.rotation.x = -0.3; g.add(frame);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.32, 18), glass);
    lens.position.set(side * 0.43, 5.64, 1.46); lens.rotation.x = -0.3; lens.rotation.y = Math.PI;
    g.add(lens);
  }
  // Scarf streaming aft, striped, animated by name in main.
  const scarf = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.72 - i * 0.09, 0.17, 1.55),
      M(rival ? 0x8a3ae8 : (i % 2 ? 0xc93e2c : 0xf7e3bc), false, 0.9));
    seg.position.set(i * 0.22, -i * 0.2, 0.78 + i * 1.38);
    seg.rotation.x = 0.08 + i * 0.08; seg.rotation.y = -i * 0.06; scarf.add(seg);
  }
  for (let f = -1; f <= 1; f++)
    scarf.add(limb([0.66 + f * 0.14, -0.72, 5.55], [0.7 + f * 0.18, -0.86, 6.05], 0.045,
      M(rival ? 0x8a3ae8 : 0xc93e2c, false, 0.9)));
  scarf.position.set(0.3, 4.34, 3.2); scarf.name = "scarf"; g.add(scarf);

  // ---- Cargo: streamlined belly pod + tucked satchels --------------------
  // v4's envelopes were white slabs taller than the fuselage. Everything
  // here is smaller, strapped down, and shaded like paper/leather.
  const pod = ball(1.35, teal, 0, -2.45, -2.7, 0.82, 0.68, 2.0);
  g.add(pod);
  for (const pz of [-4.3, -2.7, -1.1]) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.09, 8, 24), brass);
    strap.position.set(0, -2.45, pz); strap.scale.set(0.84, 0.7, 1); g.add(strap);
  }
  for (const side of [-1, 1]) {
    g.add(ball(1.12, M(0x8a5228, false, 0.85), side * 1.78, -1.05, 1.15, 0.55, 0.92, 1.35));
    const flapTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.32, 2.7), red);
    flapTop.position.set(side * 1.78, 0.0, 1.15); flapTop.rotation.z = side * -0.06; g.add(flapTop);
    for (const sz of [0.35, 1.95]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.5, 0.22), leather);
      strap.position.set(side * 1.82, -0.55, sz); g.add(strap);
      g.add(ball(0.14, brass, side * 2.34, -0.35, sz));        // buckle
    }
    for (let e = 0; e < 3; e++) {
      const env = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.02, 1.62),
        M(0xf7ecd2, false, 0.88));
      env.position.set(side * (1.62 + e * 0.24), 0.58, 0.42 + e * 0.78);
      env.rotation.z = side * (0.08 + e * 0.07); env.rotation.x = -0.06 + e * 0.05;
      g.add(env);
      const seal = ball(0.15, red, side * (1.7 + e * 0.24), 0.72, 0.42 + e * 0.78, 0.35, 1, 1);
      g.add(seal);
    }
  }
  // Cockpit step on the left flank.
  g.add(limb([-1.55, -1.5, 2.9], [-2.35, -2.15, 2.9], 0.09, steel));
  const step = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 0.55), dark);
  step.position.set(-2.4, -2.2, 2.9); g.add(step);

  // ---- Fixed gear: faired V legs, axle, spoked wheels in spats, tailwheel
  // Wheel bottom stays at local y = -6.97 (x1.12 scale = -7.81 world), the
  // offset the parked debrief shot and the runway return height are tuned
  // to, so the tyres touch the strip instead of sinking or floating.
  for (const side of [-1, 1]) {
    g.add(limb([side * 1.25, -1.55, -2.6], [side * 2.85, -5.2, -1.2], 0.27, redDark));
    g.add(limb([side * 1.25, -1.55, 0.25], [side * 2.85, -5.2, -1.2], 0.27, redDark));
    g.add(limb([side * 1.25, -1.55, -2.6], [side * 2.85, -5.2, -1.2], 0.13, steel));
    const legFairing = ball(1.05, red, side * 2.05, -3.35, -1.95, 0.3, 1.5, 0.58);
    legFairing.rotation.z = side * -0.4; g.add(legFairing);
    const bungee = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.11, 8, 16), leather);
    bungee.position.set(side * 2.8, -4.95, -1.2); bungee.rotation.y = Math.PI / 2; g.add(bungee);
    const spat = ball(1.25, red, side * 3.05, -4.78, -1.2, 0.34, 0.72, 1.28);
    g.add(spat);
    const spatStripe = ball(1.27, cream, side * 3.05, -4.95, -1.2, 0.35, 0.4, 1.29);
    g.add(spatStripe);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.36, 12, 26),
      M(0x24202e, false, 0.9));
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(side * 3.05, -5.39, -1.2); g.add(wheel);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.8, 14), brass);
    hub.rotation.z = Math.PI / 2; hub.position.copy(wheel.position); g.add(hub);
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.28, 0.11),
        M(0xd8c8a8, false, 0.6));
      spoke.position.set(side * 3.4, -5.39, -1.2);
      spoke.rotation.x = s * Math.PI / 4; g.add(spoke);
    }
    g.add(tube([[side * 2.7, -5.0, -1.0], [side * 2.1, -3.6, -0.5],
      [side * 1.45, -1.9, -0.2]], 0.045, dark));               // brake line
  }
  g.add(limb([-2.85, -5.2, -1.2], [2.85, -5.2, -1.2], 0.17, steel));  // axle
  for (const side of [-1, 1])
    g.add(limb([side * 0.22, -0.35, 10.35], [side * 0.22, -1.9, 10.85], 0.09, steel));
  const tailwheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.2, 9, 18),
    M(0x24202e, false, 0.9));
  tailwheel.rotation.y = Math.PI / 2; tailwheel.position.set(0, -2.02, 10.88); g.add(tailwheel);
  g.add(ball(0.16, brass, 0, -2.02, 10.88));

  // Bake the ~250 authored parts into a handful of draw calls; the scarf
  // (animated by name in main), glass and lettering stay separate.
  if (HP.bakeStatic) HP.bakeStatic(g, { excludeName: "scarf" });
  g.scale.setScalar(1.12);
  return g;
};

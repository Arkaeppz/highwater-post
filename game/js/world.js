// The Vayra chain at dusk: painted sky, glittering sea, terraced letter islands.
// v5 visual class: authored forms first (airfoil-loft hero, instanced
// irregular pines, gabled towns, ridged slate mountains), then materials
// (smooth standard surfaces, canvas-painted runway/sea/clouds), then light
// (one dusk palette feeding sky, fog, sea and mountains so nothing drifts
// pink on its own). No flat pillars, no empty sea, no cone-tree spikes.
HP.PALETTE = {
  zenith: 0x2a1850, midSky: 0x7a3a68, horizon: 0xff8a4a, sun: 0xffd166,
  seaDeep: 0x0f3a63, seaMid: 0x1a6f96, seaGlint: 0xffc98a,
  sand: 0xeebd8a, grass: 0x3d9450, grassDry: 0xaeb85c, rock: 0x5c465e,
  pine: 0x174f36, pine2: 0x2a7a4a, roof: 0xb8382a, cream: 0xfff0d0, cliff: 0x8a5a44
};

// Twelve letter islands in route order, then the Gullrest runway island.
// Each letter is a named contract: recipient, payoff, urgency.
HP.ISLANDS = [
  { name: "BRINEWICK",    x: -420, z: -260,  r: 165, h: 66,  who: "Mara the net-mender", pay: 300 },
  { name: "TERNWICK",     x: 60,   z: -560,  r: 190, h: 92,  who: "Old Pell, lighthouse", pay: 340 },
  { name: "MOTHLIGHT",    x: 520,  z: -820,  r: 160, h: 76,  who: "Sister Vane", pay: 380 },
  { name: "CINDERHOLD",   x: 180,  z: -1180, r: 205, h: 118, strip: true, who: "the forge twins", pay: 420 },
  { name: "PALE HARBOUR", x: -380, z: -1420, r: 180, h: 82,  who: "Captain Ilo", pay: 460 },
  { name: "SALTSTAIR",    x: -720, z: -1780, r: 170, h: 96,  who: "Widow Ans", pay: 500 },
  { name: "GLOAMFERRY",   x: -260, z: -2140, r: 195, h: 88,  who: "Ferryman Rusk", pay: 540 },
  { name: "KESTREL NEST", x: 340,  z: -2440, r: 155, h: 128, who: "falconer Dain", pay: 580 },
  { name: "AMBERQUAY",    x: 760,  z: -2820, r: 185, h: 78,  who: "the amber guild", pay: 620 },
  { name: "LOWTIDE",      x: 300,  z: -3200, r: 175, h: 70,  strip: true, who: "tide-priest Oru", pay: 660 },
  { name: "EMBERFALL",    x: -240, z: -3560, r: 200, h: 112, who: "glassblower Fen", pay: 720 },
  { name: "LASTLIGHT",    x: -640, z: -3920, r: 165, h: 90,  who: "keeper of the bell", pay: 800 },
  { name: "GULLREST",     x: -60,  z: -4340, r: 250, h: 62,  runway: true }
];
HP.LETTER_COUNT = 12;

HP.buildSkyDome = function (scene) {
  const geo = new THREE.SphereGeometry(9800, 40, 22);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      cTop: { value: new THREE.Color(HP.PALETTE.zenith) },
      cMid: { value: new THREE.Color(HP.PALETTE.midSky) },
      cBot: { value: new THREE.Color(HP.PALETTE.horizon) },
      sunDir: { value: new THREE.Vector3(-0.55, 0.13, -0.82).normalize() },
      sunCol: { value: new THREE.Color(HP.PALETTE.sun) }
    },
    vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position);" +
      " gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader:
      "varying vec3 vDir; uniform vec3 cTop; uniform vec3 cMid; uniform vec3 cBot;" +
      "uniform vec3 sunDir; uniform vec3 sunCol;" +
      "float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }" +
      "void main(){ vec3 d = normalize(vDir); float h = clamp(d.y, -0.08, 1.0);" +
      " vec3 col = mix(cBot, cMid, smoothstep(0.0, 0.30, h));" +
      " col = mix(col, cTop, smoothstep(0.26, 0.82, h));" +
      " float s = max(dot(d, sunDir), 0.0);" +
      " col += sunCol * (pow(s, 1400.0) * 2.6 + pow(s, 110.0) * 0.8 + pow(s, 7.0) * 0.36);" +
      " float band = sin(d.x * 26.0 + d.y * 74.0 + sin(d.z * 18.0) * 2.0) * 0.5 + 0.5;" +
      " col += vec3(1.0, 0.55, 0.38) * band * 0.075 * (1.0 - smoothstep(0.02, 0.34, h));" +
      " float band2 = sin(d.z * 34.0 - d.y * 96.0) * 0.5 + 0.5;" +
      " col += vec3(0.85, 0.42, 0.62) * band2 * 0.05 * smoothstep(0.08, 0.3, h) * (1.0 - smoothstep(0.3, 0.62, h));" +
      // Painted strata: violet cloud shelves with lit rims, so no heading
      // (least of all the low northbound Gullrest approach) is flat orange.
      " float az = atan(d.x, -d.z);" +
      " float warp = sin(az * 3.0 + h * 9.0) * 1.6 + sin(az * 7.0 + 1.3) * 0.9" +
      "   + sin(az * 13.0 - h * 22.0) * 0.45;" +
      " float shelf = sin(h * 42.0 + warp);" +
      " float shelf2 = sin(h * 21.0 - az * 2.0 + sin(az * 5.0 + 1.7) * 1.4 + warp * 0.4);" +
      " float broken = 0.55 + 0.45 * sin(az * 9.0 + sin(az * 4.0) * 2.2);" +
      " float lowBand = (1.0 - smoothstep(0.03, 0.42, h)) * smoothstep(-0.02, 0.05, h);" +
      " col = mix(col, vec3(0.29, 0.16, 0.36), smoothstep(0.25, 0.95, shelf) * 0.40 * lowBand * broken);" +
      " col = mix(col, vec3(0.42, 0.21, 0.42), smoothstep(0.35, 1.0, shelf2) * 0.32 * lowBand * (1.15 - broken * 0.4));" +
      " col += vec3(1.0, 0.62, 0.34) * smoothstep(0.75, 0.98, -shelf) * 0.28 * lowBand * broken;" +
      " col += vec3(1.0, 0.78, 0.48) * smoothstep(0.82, 0.99, -shelf2) * 0.20 * lowBand;" +
      " col = mix(col, vec3(0.98, 0.58, 0.36), (1.0 - smoothstep(-0.02, 0.055, h)) * 0.55);" +
      " vec3 cell = floor(d * 220.0); float star = step(0.9975, hash(cell));" +
      " col += vec3(1.0, 0.95, 0.85) * star * smoothstep(0.32, 0.75, h) * 0.8;" +
      " gl_FragColor = vec4(col, 1.0); }"
  });
  scene.add(new THREE.Mesh(geo, mat));
  scene.fog = new THREE.Fog(0x94586e, 2400, 13200);
};

function seaTexture() {
  // Tileable wave-stroke canvas: every stroke is drawn wrapped on both
  // axes so the repeat never seams; short strokes + foam speckle read as
  // water at contact-sheet size instead of v4's long dark smears.
  const cv = document.createElement("canvas"); cv.width = cv.height = 512;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, 512, 512);
  const rng = HP.makeRng(777);
  const wrapped = (x, y, draw) => {
    // Only strokes near an edge need wrapped copies for a seamless tile.
    const oxs = x < 70 ? [0, 512] : x > 442 ? [0, -512] : [0];
    const oys = y < 40 ? [0, 512] : y > 472 ? [0, -512] : [0];
    for (const ox of oxs) for (const oy of oys) {
      ctx.save(); ctx.translate(ox, oy); draw(); ctx.restore();
    }
  };
  for (let i = 0; i < 1150; i++) {
    const x = rng() * 512, y = rng() * 512, w = 8 + rng() * 30;
    const warm = rng() > 0.78;
    ctx.strokeStyle = warm ? "rgba(255,196,140,0.72)" : "rgba(205,240,255,0.62)";
    ctx.lineWidth = 1 + rng() * 1.6;
    wrapped(x, y, () => {
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + w / 2, y - 2 - rng() * 3, x + w, y); ctx.stroke();
    });
  }
  for (let i = 0; i < 420; i++) {
    const x = rng() * 512, y = rng() * 512, r = 5 + rng() * 20;
    ctx.fillStyle = "rgba(10,38,78,0.34)";
    wrapped(x, y, () => {
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.22, 0, 0, 7); ctx.fill();
    });
  }
  for (let i = 0; i < 700; i++) {
    const x = rng() * 512, y = rng() * 512;
    ctx.fillStyle = "rgba(255,244,220,0.5)";
    wrapped(x, y, () => ctx.fillRect(x, y, 2.4, 1.3));
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(34, 34);
  tex.anisotropy = 4;
  return tex;
}

HP.buildSea = function (scene) {
  const geo = new THREE.PlaneGeometry(12400, 12400, 168, 168);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, colors = [];
  const deep = new THREE.Color(HP.PALETTE.seaDeep), mid = new THREE.Color(HP.PALETTE.seaMid);
  const shallow = new THREE.Color(0x2a9a9e);
  const glint = new THREE.Color(HP.PALETTE.seaGlint), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i) - 2400;
    pos.setY(i, Math.sin(x * 0.011) * Math.cos(z * 0.009) * 1.7
      + Math.sin(x * 0.031 + z * 0.017) * 0.55);
    const cell = Math.sin(x * 0.019) * Math.cos(z * 0.015)
      + Math.sin((x + z) * 0.007) + Math.sin(x * 0.004 - z * 0.011) * 0.7;
    c.copy(deep).lerp(mid, HP.clamp(0.5 + cell * 0.44, 0, 1));
    // Teal shallows breathing around the island chain.
    let near2 = 1e18;
    for (const isl of HP.ISLANDS) {
      const ddx = x - isl.x, ddz = z - isl.z;
      near2 = Math.min(near2, ddx * ddx + ddz * ddz);
    }
    const near = Math.sqrt(near2) - 185;
    c.lerp(shallow, HP.clamp(1 - near / 340, 0, 1) * 0.42);
    // Sun glitter path toward the dusk sun, broken into sparkle bands.
    const sunPath = Math.exp(-Math.pow((x + z * 0.62 + 500) / 300, 2));
    const sparkle = 0.5 + 0.5 * Math.sin(x * 0.11 + z * 0.16)
      * Math.sin(x * 0.043 - z * 0.07);
    c.lerp(glint, sunPath * (0.06 + 0.2 * sparkle));
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const tex = seaTexture();
  const sea = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    vertexColors: true, map: tex, bumpMap: tex, bumpScale: 0.15,
    roughness: 0.52, metalness: 0.02 }));
  sea.position.set(0, 0, -2400);
  scene.add(sea);
  // Whitecap speckle along the route corridor — deterministic, seeded.
  const rng = HP.makeRng(4242), pts = [];
  for (let i = 0; i < 1700; i++)
    pts.push((rng() - 0.5) * 3800, 1.3 + rng() * 0.8, 320 - rng() * 5200);
  const capGeo = new THREE.BufferGeometry();
  capGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.Points(capGeo, new THREE.PointsMaterial({
    color: 0xffe8cc, size: 4.0, transparent: true, opacity: 0.58,
    depthWrite: false })));
  return sea;
};

// Runway plateau: the strip is graded INTO the island, never a slab
// floating over a cone. Terrain blends to one flat height inside the
// runway rectangle and falls away outside it, so strip, shoulders,
// lamps and hangar all sit on the same ground the collision uses.
HP.runwayTopY = isl => isl.h * (isl.runway ? 0.62 : 0.66);
function islandHeightAt(isl, x, z) {
  const dx = x - isl.x, dz = z - isl.z;
  const d = Math.hypot(dx, dz) / isl.r;
  if (d >= 1) return -7;
  const ang = Math.atan2(dz, dx);
  const cone = Math.pow(1 - d, 1.3) * isl.h;
  const ridge = Math.sin(ang * 5 + isl.x * 0.7) * 7 * (1 - d) + Math.sin(ang * 11 + isl.z) * 3 * (1 - d);
  // Value-noise detail so slopes are land, not a lathed cone with contour
  // bands. The runway blend below still grades the strip flat, and every
  // prop/collision query reads this same function, so nothing floats.
  const detail = (valueNoise(x * 0.016 + isl.x * 0.01, z * 0.016, 7) - 0.5) * 6.5 * (1 - d)
    + (valueNoise(x * 0.055, z * 0.055 + isl.z * 0.01, 13) - 0.5) * 2.2 * (1 - d);
  const terrace = Math.round(cone / 11) * 11 * 0.2 + cone * 0.8;
  let h = terrace + ridge + detail - 4;
  if (isl.runway || isl.strip) {
    const halfW = isl.runway ? 52 : 40, halfL = isl.runway ? 172 : 112;
    const ox = Math.max(0, Math.abs(dx) - halfW), oz = Math.max(0, Math.abs(dz) - halfL);
    const out = Math.hypot(ox, oz);
    const f = 1 - HP.clamp(out / 95, 0, 1);
    const blend = f * f * (3 - 2 * f);
    h = h + (HP.runwayTopY(isl) - h) * blend;
  }
  return h;
}
HP.terrainHeight = function (x, z) {
  let h = -7;
  for (const isl of HP.ISLANDS) h = Math.max(h, islandHeightAt(isl, x, z));
  return h;
};

const MAT = {};
function mat(color, opts) {
  opts = opts || {};
  const key = color + (opts.basic ? "b" : "") + (opts.smooth ? "s" : "")
    + (opts.rough || "") + (opts.metal || "");
  if (!MAT[key]) {
    MAT[key] = opts.basic
      ? new THREE.MeshBasicMaterial({ color })
      : new THREE.MeshStandardMaterial({ color,
          roughness: opts.rough === undefined ? 0.82 : opts.rough,
          metalness: opts.metal || 0.02, flatShading: !opts.smooth });
    MAT[key].userData.rough = opts.rough === undefined ? 0.82 : opts.rough;
    MAT[key].userData.metal = opts.metal || 0.02;
  }
  return MAT[key];
}
// Shared unit geometries, scaled per mesh — towns stop allocating a fresh
// box for every wall, window and crate.
const GEO = {};
function unitGeo(kind) {
  if (!GEO[kind]) GEO[kind] = kind === "box" ? new THREE.BoxGeometry(1, 1, 1)
    : kind === "cyl" ? new THREE.CylinderGeometry(0.5, 0.5, 1, 10)
    : kind === "cone" ? new THREE.ConeGeometry(0.5, 1, 10)
    : new THREE.SphereGeometry(0.5, 12, 9);
  return GEO[kind];
}
function part(kind, material, x, y, z, sx, sy, sz, ry) {
  const m = new THREE.Mesh(unitGeo(kind), material);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  if (ry) m.rotation.y = ry;
  return m;
}
// A beam/strut exactly between two points (pier rails, rigging, braces).
function beam(a, b, r, material) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va), len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 7), material);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}
// Deterministic vertex jitter: breaks perfect cones/spheres into authored
// rock and foliage. Same input coords -> same offset, so shared vertices
// and staged shots stay byte-stable.
function jitterGeo(geo, amt, seed) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const h1 = hash2(Math.round(x * 7), Math.round(y * 7 + z * 3), seed) - 0.5;
    const h2 = hash2(Math.round(z * 7), Math.round(x * 3 - y * 5), seed + 4) - 0.5;
    pos.setXYZ(i, x + h1 * amt, y + h2 * amt * 0.6, z + h2 * amt);
  }
  geo.computeVertexNormals();
  return geo;
}
// Merge transformed, vertex-coloured parts into one geometry (trees,
// boats, bushes) so a whole forest is one InstancedMesh per island.
function mergeParts(parts) {
  // Single pass: expand indices and transform straight into the output
  // arrays. Parts may carry a ready matrix (bakeStatic) or x/y/z+rotation.
  let total = 0;
  const prepared = parts.map(pt => {
    const matrix = pt.matrix || new THREE.Matrix4().compose(
      new THREE.Vector3(pt.x || 0, pt.y || 0, pt.z || 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(pt.rx || 0, pt.ry || 0, pt.rz || 0)),
      new THREE.Vector3(pt.sx === undefined ? 1 : pt.sx,
        pt.sy === undefined ? 1 : pt.sy, pt.sz === undefined ? 1 : pt.sz));
    const geo = pt.geo;
    const count = geo.index ? geo.index.count : geo.attributes.position.count;
    total += count;
    return { geo, count, e: matrix.elements,
      ne: new THREE.Matrix3().getNormalMatrix(matrix).elements,
      color: new THREE.Color(pt.color) };
  });
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  let off = 0;
  for (const { geo, count, e, ne, color } of prepared) {
    const pa = geo.attributes.position.array, na = geo.attributes.normal.array;
    const ia = geo.index ? geo.index.array : null;
    for (let i = 0; i < count; i++) {
      const vi = (ia ? ia[i] : i) * 3, o = (off + i) * 3;
      const x = pa[vi], y = pa[vi + 1], z = pa[vi + 2];
      pos[o] = e[0] * x + e[4] * y + e[8] * z + e[12];
      pos[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      pos[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const nx = na[vi], ny = na[vi + 1], nz = na[vi + 2];
      let tx = ne[0] * nx + ne[3] * ny + ne[6] * nz;
      let ty = ne[1] * nx + ne[4] * ny + ne[7] * nz;
      let tz = ne[2] * nx + ne[5] * ny + ne[8] * nz;
      const il = 1 / (Math.hypot(tx, ty, tz) || 1);
      nor[o] = tx * il; nor[o + 1] = ty * il; nor[o + 2] = tz * il;
      col[o] = color.r; col[o + 1] = color.g; col[o + 2] = color.b;
    }
    off += count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  out.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return out;
}
// Gabled roof prism (ridge along z) with overhang — replaces pyramid roofs.
function gableGeo(w, h, d) {
  const x = w / 2, z = d / 2;
  const v = [
    // left slope, right slope
    -x, 0, -z, 0, h, -z, 0, h, z, -x, 0, -z, 0, h, z, -x, 0, z,
    x, 0, -z, x, 0, z, 0, h, z, x, 0, -z, 0, h, z, 0, h, -z,
    // gable ends
    -x, 0, -z, x, 0, -z, 0, h, -z,
    -x, 0, z, 0, h, z, x, 0, z,
    // underside
    -x, 0, -z, -x, 0, z, x, 0, z, -x, 0, -z, x, 0, z, x, 0, -z
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  geo.computeVertexNormals();
  return geo;
}

// Bake a static group's plain-coloured meshes into one vertex-coloured
// mesh per material class (basic / standard-flat / standard-smooth, split
// by roughness+metalness). Textured, transparent, double-sided and
// excluded subtrees (animated scarves, sails, beams) stay untouched.
// This is what keeps the authored detail affordable: a 19-part house
// becomes 2 draw calls, a whole cloud becomes 1.
HP.bakeStatic = function (root, opts) {
  opts = opts || {};
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map(), remove = [];
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    let node = o, excluded = false;
    while (node && node !== root) {
      if (opts.excludeName && node.name === opts.excludeName) excluded = true;
      node = node.parent;
    }
    if (excluded) return;
    const m = o.material;
    if (!m || Array.isArray(m) || m.map || m.transparent || m.side !== THREE.FrontSide) return;
    if (!o.geometry || !o.geometry.attributes.position || !o.geometry.attributes.normal) return;
    if (o.geometry.attributes.color) return;
    const rough = m.userData.rough === undefined ? 0.82 : m.userData.rough;
    const metal = m.userData.metal || 0.02;
    const key = m.isMeshBasicMaterial ? "basic"
      : "std" + (m.flatShading ? "f" : "s") + rough + "/" + metal;
    if (!buckets.has(key)) buckets.set(key, { parts: [], basic: !!m.isMeshBasicMaterial,
      flat: !!m.flatShading, rough, metal });
    buckets.get(key).parts.push({ geo: o.geometry, color: m.color.getHex(),
      matrix: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld) });
    remove.push(o);
  });
  for (const o of remove) o.parent.remove(o);
  for (const bucket of buckets.values()) {
    if (!bucket.parts.length) continue;
    const mesh = new THREE.Mesh(mergeParts(bucket.parts), bucket.basic
      ? new THREE.MeshBasicMaterial({ vertexColors: true })
      : new THREE.MeshStandardMaterial({ vertexColors: true,
          flatShading: bucket.flat, roughness: bucket.rough,
          metalness: bucket.metal }));
    root.add(mesh);
  }
  return root;
};

HP.buildIsland = function (scene, isl, rng, idx) {
  const seg = 80, rings = 26, verts = [], cols = [], idxArr = [];
  const sand = new THREE.Color(HP.PALETTE.sand), wetSand = new THREE.Color(0xc99a68);
  const grass = new THREE.Color(HP.PALETTE.grass), dry = new THREE.Color(HP.PALETTE.grassDry);
  const rock = new THREE.Color(HP.PALETTE.rock), cliff = new THREE.Color(HP.PALETTE.cliff);
  const field = new THREE.Color(0xd8a84e), olive = new THREE.Color(0x7a9a4a);
  const hedge = new THREE.Color(0x2a6a3e), c = new THREE.Color();
  const heightGrid = [];
  for (let ring = 0; ring <= rings; ring++) {
    heightGrid.push([]);
    for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * Math.PI * 2, rr = (ring / rings) * isl.r * 1.14;
      heightGrid[ring].push(islandHeightAt(isl,
        isl.x + Math.cos(a) * rr, isl.z + Math.sin(a) * rr));
    }
  }
  for (let ring = 0; ring <= rings; ring++) {
    for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * Math.PI * 2, rr = (ring / rings) * isl.r * 1.14;
      const x = isl.x + Math.cos(a) * rr, z = isl.z + Math.sin(a) * rr;
      const h = heightGrid[ring][s];
      verts.push(x, h, z);
      // Slope from the height grid: steep = bare rock/cliff, gentle =
      // grass/fields. v4 coloured by height alone, so every summit was
      // a pink cap and every slope the same green.
      const dr = isl.r * 1.14 / rings, arc = Math.max(rr, 4) * Math.PI * 2 / seg;
      const slope = Math.hypot(
        (heightGrid[Math.min(rings, ring + 1)][s] - heightGrid[Math.max(0, ring - 1)][s]) / (2 * dr),
        (heightGrid[ring][(s + 1) % seg] - heightGrid[ring][(s + seg - 1) % seg]) / (2 * arc));
      const grain = valueNoise(x * 0.045 + idx * 9, z * 0.045, 21);
      if ((isl.runway || isl.strip) && Math.abs(x - isl.x) < (isl.runway ? 54 : 42) &&
          Math.abs(z - isl.z) < (isl.runway ? 176 : 116))
        c.set(0x7fae4e).lerp(dry, 0.3 + grain * 0.35);
      else if (h < 1.4) c.copy(wetSand).lerp(sand, HP.clamp(h / 1.4, 0, 1));
      else if (h < 4) c.copy(sand).lerp(grass, (h - 1.4) / 2.6 * 0.55);
      else if (slope > 0.62) c.copy(rock).lerp(cliff, HP.clamp(grain + slope - 0.62, 0, 1));
      else if (h > isl.h * 0.74) c.copy(rock).lerp(cliff, 0.3 + grain * 0.45);
      else {
        // Patchwork fields with hedgerow seams on the gentle low ground.
        const sector = Math.floor((a + Math.PI) / (Math.PI / 5)) + Math.floor(rr / (isl.r * 0.3));
        const seam = Math.abs(((a + Math.PI) / (Math.PI / 5)) % 1 - 0.5) > 0.46
          || Math.abs((rr / (isl.r * 0.3)) % 1 - 0.5) > 0.47;
        if (h < isl.h * 0.52 && grain > 0.42 && sector % 2 === 0)
          c.copy(seam ? hedge : (sector % 4 === 0 ? field : olive))
            .lerp(dry, grain * 0.25);
        else c.copy(grass).lerp(dry, HP.clamp(h / isl.h * 0.8 + grain * 0.45 - 0.18, 0, 1));
        if (slope > 0.42) c.lerp(cliff, (slope - 0.42) * 1.6);
      }
      cols.push(c.r, c.g, c.b);
    }
  }
  for (let ring = 0; ring < rings; ring++) for (let s = 0; s < seg; s++) {
    const a = ring * (seg + 1) + s, b = a + seg + 1;
    idxArr.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g2 = new THREE.BufferGeometry();
  g2.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  g2.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  g2.setIndex(idxArr); g2.computeVertexNormals();
  const land = new THREE.Mesh(g2, new THREE.MeshStandardMaterial({
    vertexColors: true, flatShading: true, roughness: 0.95 }));
  scene.add(land);

  const group = new THREE.Group(); scene.add(group);
  const onStrip = (x, z, pad) => (isl.runway || isl.strip) &&
    Math.abs(x - isl.x) < (isl.runway ? 62 : 50) + (pad || 0) &&
    Math.abs(z - isl.z) < (isl.runway ? 188 : 126) + (pad || 0);
  // Foam collar: irregular ribbon following the shore noise, not v4's
  // perfect grey ring that read as a road around every island.
  for (const [scaleF, opacity] of [[1, 0.42], [1.13, 0.16]]) {
    const fv = [], fi = [], fSeg = 72;
    for (let s = 0; s <= fSeg; s++) {
      const a = (s / fSeg) * Math.PI * 2;
      const wob = 1 + (valueNoise(Math.cos(a) * 2.4 + idx * 7, Math.sin(a) * 2.4, 31) - 0.5) * 0.13;
      const rIn = isl.r * 0.97 * wob * scaleF, rOut = isl.r * 1.09 * wob * scaleF;
      fv.push(isl.x + Math.cos(a) * rIn, 0.8, isl.z + Math.sin(a) * rIn,
        isl.x + Math.cos(a) * rOut, 0.65, isl.z + Math.sin(a) * rOut);
      if (s < fSeg) { const b = s * 2; fi.push(b, b + 2, b + 1, b + 2, b + 3, b + 1); }
    }
    const foamGeo = new THREE.BufferGeometry();
    foamGeo.setAttribute("position", new THREE.Float32BufferAttribute(fv, 3));
    foamGeo.setIndex(fi);
    group.add(new THREE.Mesh(foamGeo, new THREE.MeshBasicMaterial({
      color: 0xfff0d8, transparent: true, opacity, depthWrite: false,
      side: THREE.DoubleSide })));
  }

  // Forest: instanced authored trees. Pines are four jittered, flattened
  // tiers over a trunk; broadleaf are three offset foliage masses. One
  // draw call per species per island, smaller than v4's 45-unit spikes.
  if (!HP._treeGeos) HP._treeGeos = {};
  const pineGeo = HP._treeGeos.pine || (HP._treeGeos.pine = mergeParts([
    { geo: new THREE.CylinderGeometry(0.55, 0.95, 6, 7), y: 3, color: 0x5a3a26 },
    { geo: jitterGeo(new THREE.ConeGeometry(6.0, 10.5, 9), 1.1, 3), y: 9.5, color: 0x174f36 },
    { geo: jitterGeo(new THREE.ConeGeometry(4.6, 9, 9), 0.95, 5), y: 14.5, color: 0x1d5c3e },
    { geo: jitterGeo(new THREE.ConeGeometry(3.1, 7.5, 8), 0.8, 7), y: 19, color: 0x2a7a4a },
    { geo: jitterGeo(new THREE.ConeGeometry(1.6, 5, 7), 0.55, 9), y: 23, color: 0x35965a }
  ]));
  const broadGeo = HP._treeGeos.broad || (HP._treeGeos.broad = mergeParts([
    { geo: new THREE.CylinderGeometry(0.6, 1.0, 7, 7), y: 3.5, color: 0x6a452c },
    { geo: new THREE.CylinderGeometry(0.32, 0.45, 5.5, 6), x: 1.5, y: 7.5, rz: -0.55, color: 0x6a452c },
    { geo: new THREE.CylinderGeometry(0.32, 0.45, 5.5, 6), x: -1.5, y: 7.5, rz: 0.55, color: 0x6a452c },
    { geo: jitterGeo(new THREE.IcosahedronGeometry(4.7, 0), 0.9, 11), y: 11.5, sy: 0.82, color: 0x2e7d46 },
    { geo: jitterGeo(new THREE.IcosahedronGeometry(3.5, 0), 0.8, 13), x: 3.1, y: 9.6, sy: 0.8, color: 0x3d9450 },
    { geo: jitterGeo(new THREE.IcosahedronGeometry(3.2, 0), 0.8, 15), x: -3.0, y: 10.2, sy: 0.8, color: 0x57a83e }
  ]));
  const bushGeo = HP._treeGeos.bush || (HP._treeGeos.bush = mergeParts([
    { geo: jitterGeo(new THREE.IcosahedronGeometry(1.9, 0), 0.5, 17), y: 1.5, sy: 0.72, color: 0x2a6a3e },
    { geo: jitterGeo(new THREE.IcosahedronGeometry(1.35, 0), 0.45, 19), x: 1.6, y: 1.2, sy: 0.7, color: 0x3d9450 },
    { geo: jitterGeo(new THREE.IcosahedronGeometry(1.2, 0), 0.45, 23), x: -1.5, y: 1.1, sy: 0.7, color: 0x57a83e }
  ]));
  const treeMat = new THREE.MeshStandardMaterial({
    vertexColors: true, flatShading: true, roughness: 0.92 });
  const pines = [], broads = [], bushes = [];
  for (let i = 0; i < 230; i++) {
    const a = rng() * Math.PI * 2, rr = isl.r * (0.12 + Math.pow(rng(), 0.8) * 0.76);
    const x = isl.x + Math.cos(a) * rr, z = isl.z + Math.sin(a) * rr;
    const h = islandHeightAt(isl, x, z);
    if (h < 5 || onStrip(x, z)) continue;
    // Cluster: keep trees where the noise grove is, thin them elsewhere.
    if (valueNoise(x * 0.02 + idx * 3, z * 0.02, 41) < 0.34 && rng() > 0.25) continue;
    const sc = 0.6 + rng() * 0.55;
    (rng() > 0.3 ? pines : broads).push({ x, y: h - 0.4, z, sc, rot: rng() * 6.28,
      tint: 0.82 + rng() * 0.36 });
  }
  for (let i = 0; i < 110; i++) {
    const a = rng() * Math.PI * 2, rr = isl.r * (0.16 + rng() * 0.74);
    const x = isl.x + Math.cos(a) * rr, z = isl.z + Math.sin(a) * rr;
    const h = islandHeightAt(isl, x, z);
    if (h < 4 || onStrip(x, z)) continue;
    bushes.push({ x, y: h - 0.2, z, sc: 0.8 + rng() * 1.1, rot: rng() * 6.28,
      tint: 0.85 + rng() * 0.4 });
  }
  const dummy = new THREE.Object3D(), tintC = new THREE.Color();
  for (const [geo, list] of [[pineGeo, pines], [broadGeo, broads], [bushGeo, bushes]]) {
    if (!list.length) continue;
    const inst = new THREE.InstancedMesh(geo, treeMat, list.length);
    list.forEach((t, i) => {
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.set(t.sc, t.sc * (0.9 + (i % 5) * 0.05), t.sc);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      inst.setColorAt(i, tintC.setScalar(t.tint));
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    group.add(inst);
  }
  // Shore rocks: jittered, half-sunk, varied.
  for (let i = 0; i < 20; i++) {
    const a = rng() * Math.PI * 2, rr = isl.r * (0.84 + rng() * 0.2);
    const x = isl.x + Math.cos(a) * rr, z = isl.z + Math.sin(a) * rr;
    const rockMesh = new THREE.Mesh(
      jitterGeo(new THREE.DodecahedronGeometry(3 + rng() * 6.5, 0), 1.4, i + idx),
      mat(rng() > 0.5 ? HP.PALETTE.rock : HP.PALETTE.cliff));
    rockMesh.position.set(x, Math.max(-1, islandHeightAt(isl, x, z)) + 1.2, z);
    rockMesh.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    rockMesh.scale.set(1, 0.55 + rng() * 0.3, 0.8 + rng() * 0.4);
    group.add(rockMesh);
  }

  // Harbour town: gabled houses with foundations, doors, framed lit
  // windows, shutters, chimneys with caps; a clock tower landmark and
  // market stalls by the quay. Clustered shoreward, facing the water.
  const winMat = mat(0xffd98a, { basic: true });
  const townA = rng() * Math.PI * 2;
  const wallCols = [0xfff0d0, 0xf6d9b8, 0xe8c8d8, 0xd8e4c8, 0xf2c9a0];
  const roofCols = [HP.PALETTE.roof, 0x8a3a5e, 0x3a6a7a, 0xa85a2e];
  for (let i = 0; i < 24; i++) {
    const a = townA + (rng() - 0.5) * 1.6, rr = isl.r * (0.48 + rng() * 0.36);
    const x = isl.x + Math.cos(a) * rr, z = isl.z + Math.sin(a) * rr;
    const h = islandHeightAt(isl, x, z);
    if (h < 3 || onStrip(x, z, 6)) continue;
    const w = 9 + rng() * 7, d = 8 + rng() * 6, hh = 6.5 + rng() * 4.5;
    const rot = -a + Math.PI / 2 + (rng() - 0.5) * 0.45;
    const house = new THREE.Group();
    house.add(part("box", mat(0x8a7a68), 0, 0.7, 0, w + 1.2, 1.6, d + 1.2));
    house.add(part("box", mat(wallCols[i % wallCols.length]), 0, hh / 2 + 1.2, 0, w, hh, d));
    const roofH = 4.6 + rng() * 1.6;
    const roof = new THREE.Mesh(gableGeo(w + 2.2, roofH, d + 2.2),
      mat(roofCols[i % roofCols.length]));
    roof.position.y = hh + 1.2; house.add(roof);
    const ridge = part("cyl", mat(0x5e3a2a), 0, hh + 1.2 + roofH, 0, 0.55, d + 1.8, 0.55);
    ridge.rotation.x = Math.PI / 2; house.add(ridge);
    const chim = part("box", mat(0x7a4a3a), w * 0.24, hh + 5.2, d * 0.18, 1.7, 4.2, 1.7);
    house.add(chim);
    house.add(part("box", mat(0x4a3428), w * 0.24, hh + 7.5, d * 0.18, 2.3, 0.6, 2.3));
    house.add(part("box", mat(0x4a2e1e), 0, 3.1, d / 2 + 0.15, 2.2, 4.4, 0.35)); // door
    const awning = part("box", mat(roofCols[(i + 1) % roofCols.length]),
      0, 5.6, d / 2 + 1.1, 4.6, 0.28, 2.4);
    awning.rotation.x = 0.42; house.add(awning);
    for (const off of [-w * 0.28, w * 0.28]) {
      house.add(part("box", mat(0x4a3428), off, hh * 0.62 + 1.2, d / 2 + 0.1, 2.7, 3.3, 0.3));
      const win = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.7), winMat);
      win.position.set(off, hh * 0.62 + 1.2, d / 2 + 0.28); house.add(win);
      house.add(part("box", mat(roofCols[i % roofCols.length]),
        off - 1.85, hh * 0.62 + 1.2, d / 2 + 0.12, 0.95, 3.1, 0.24));
      house.add(part("box", mat(roofCols[i % roofCols.length]),
        off + 1.85, hh * 0.62 + 1.2, d / 2 + 0.12, 0.95, 3.1, 0.24));
    }
    const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.4), winMat);
    sideWin.position.set(w / 2 + 0.16, hh * 0.6 + 1.2, 0);
    sideWin.rotation.y = Math.PI / 2; house.add(sideWin);
    house.position.set(x, h - 0.6, z); house.rotation.y = rot;
    HP.bakeStatic(house);
    group.add(house);
  }
  // Clock tower landmark above the town.
  {
    const a = townA + 0.42, rr = isl.r * 0.56;
    const x = isl.x + Math.cos(a) * rr, z = isl.z + Math.sin(a) * rr;
    const h = islandHeightAt(isl, x, z);
    if (h > 3 && !onStrip(x, z, 10)) {
      const tower = new THREE.Group();
      tower.add(part("box", mat(0xe8dcc2), 0, 13, 0, 9, 26, 9));
      tower.add(part("box", mat(0xc9b490), 0, 26.8, 0, 10.6, 1.8, 10.6));
      const spire = new THREE.Mesh(new THREE.ConeGeometry(7.6, 13, 4), mat(0x3a6a7a));
      spire.position.y = 34.2; spire.rotation.y = Math.PI / 4; tower.add(spire);
      tower.add(part("sphere", mat(0xd8a84e, { rough: 0.35, metal: 0.6 }), 0, 41.4, 0, 1.7, 1.7, 1.7));
      for (let k = 0; k < 4; k++) {
        const clock = new THREE.Mesh(new THREE.CircleGeometry(3.1, 20),
          mat(0xfff3d6, { basic: true }));
        const ca = k * Math.PI / 2;
        clock.position.set(Math.sin(ca) * 4.62, 21.5, Math.cos(ca) * 4.62);
        clock.rotation.y = ca; tower.add(clock);
        tower.add(beam([Math.sin(ca) * 4.75, 21.5, Math.cos(ca) * 4.75],
          [Math.sin(ca) * 4.75 + Math.cos(ca) * 1.7, 23.1,
           Math.cos(ca) * 4.75 - Math.sin(ca) * 1.7], 0.22, mat(0x2e2a4a)));
      }
      tower.add(part("box", mat(0x4a2e1e), 0, 3.4, 4.62, 3, 6.8, 0.4));
      const tw = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.4), winMat);
      tw.position.set(0, 13.5, 4.62); tower.add(tw);
      tower.position.set(x, h - 0.5, z); tower.rotation.y = -a + Math.PI / 2;
      HP.bakeStatic(tower);
      group.add(tower);
    }
  }
  // Quay street + market stalls along the shore arc.
  for (let i = 0; i < 7; i++) {
    const a = townA + (i - 3) * 0.24, rr = isl.r * 0.86;
    const x = isl.x + Math.cos(a) * rr, z = isl.z + Math.sin(a) * rr;
    const h = islandHeightAt(isl, x, z);
    if (h < 1 || onStrip(x, z)) continue;
    const street = part("box", mat(0xb59a72), x, h + 0.32, z, isl.r * 0.24, 0.65, 13);
    street.rotation.y = -a - Math.PI / 2; group.add(street);
    if (i % 2 === 0) {
      const stall = new THREE.Group();
      stall.add(part("box", mat(0x9a6a42), 0, 2.2, 0, 7.5, 4.4, 5));
      const canopy = part("box", mat(i % 4 ? 0xc23b2e : 0x2a7a8a), 0, 6.4, 0, 9.5, 0.4, 7);
      canopy.rotation.z = 0.1; stall.add(canopy);
      for (const [px, pz] of [[-4.2, -3], [4.2, -3], [-4.2, 3], [4.2, 3]])
        stall.add(part("cyl", mat(0x5a3a26), px, 3.1, pz, 0.55, 6.2, 0.55));
      for (let cr = 0; cr < 3; cr++)
        stall.add(part("box", mat([0xd8a84e, 0xc23b2e, 0x57a83e][cr]),
          -2.4 + cr * 2.4, 4.9, 1.2, 1.9, 1.1, 1.9));
      stall.position.set(x + Math.cos(a) * 9, h + 0.5, z + Math.sin(a) * 9);
      stall.rotation.y = -a + Math.PI / 2;
      HP.bakeStatic(stall);
      group.add(stall);
    }
  }

  // Pier with planks, posts and rope rail; authored boats with cabins,
  // booms, jibs, rigging and wakes; harbour lamps on posts.
  const pierA = townA, px = isl.x + Math.cos(pierA) * isl.r * 1.04,
    pz = isl.z + Math.sin(pierA) * isl.r * 1.04;
  const pierDir = [Math.cos(pierA), Math.sin(pierA)];
  const pierSide = [-Math.sin(pierA), Math.cos(pierA)];
  const pier = new THREE.Group();
  const deck = part("box", mat(0x7a5230), 0, 0, 0, 8.5, 1.6, 78);
  pier.add(deck);
  for (let i = 0; i < 13; i++)
    pier.add(part("box", mat(i % 2 ? 0x8a6238 : 0x6e4828), 0, 0.95, -36 + i * 6, 8.7, 0.35, 2.6));
  for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) {
    pier.add(part("cyl", mat(0x4e3420), sd * 3.7, -3.4, -34 + i * 13.6, 1.15, 9, 1.15));
    pier.add(part("cyl", mat(0x4e3420), sd * 3.9, 2.6, -34 + i * 13.6, 0.6, 4.4, 0.6));
  }
  for (const sd of [-1, 1])
    pier.add(beam([sd * 3.9, 4.7, -36], [sd * 3.9, 4.7, 36], 0.16, mat(0xd8c8a8)));
  for (let i = 0; i < 4; i++) {
    const lz = -30 + i * 20;
    pier.add(part("cyl", mat(0x2e2a4a), 3.9, 5.6, lz, 0.55, 6.4, 0.55));
    pier.add(part("sphere", mat(0xffe2a0, { basic: true }), 3.9, 9.4, lz, 2.3, 2.3, 2.3));
    pier.add(part("cone", mat(0x2e2a4a), 3.9, 11, lz, 3.2, 1.9, 3.2));
  }
  pier.position.set(px, 2.4, pz); pier.rotation.y = -pierA + Math.PI / 2;
  HP.bakeStatic(pier);
  group.add(pier);
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xfff3d6,
    side: THREE.DoubleSide, flatShading: true, roughness: 0.85 });
  for (let i = 0; i < 5; i++) {
    const bx = px + pierDir[0] * (i * 14 - 24) + pierSide[0] * (i % 2 ? 15 : -15);
    const bz = pz + pierDir[1] * (i * 14 - 24) + pierSide[1] * (i % 2 ? 15 : -15);
    const boat = new THREE.Group();
    const hullShape = new THREE.Shape();
    hullShape.moveTo(-7, 2.6); hullShape.lineTo(5.4, 2.6);
    hullShape.quadraticCurveTo(8.2, 2.2, 8.6, 0.6);
    hullShape.quadraticCurveTo(4, -1.7, -2, -1.9);
    hullShape.quadraticCurveTo(-6.4, -1.6, -7, 2.6);
    const hullGeo = new THREE.ExtrudeGeometry(hullShape,
      { depth: 3.4, bevelEnabled: true, bevelThickness: 0.9, bevelSize: 0.8, bevelSegments: 2 });
    hullGeo.translate(0, 0, -1.7);
    boat.add(new THREE.Mesh(hullGeo, mat([0xc23b2e, 0x2a7a8a, 0xe8a83c][i % 3])));
    boat.add(part("box", mat(0xe8dcc2), -0.6, 2.85, 0, 12.6, 0.5, 4.4));   // deck
    boat.add(part("box", mat(0xfff0d0), -2.6, 4.3, 0, 4.6, 2.6, 3.6));     // cabin
    const cabinRoof = new THREE.Mesh(gableGeo(4.4, 1.3, 5.4), mat(0x8a3a5e));
    cabinRoof.rotation.y = Math.PI / 2; cabinRoof.position.set(-2.6, 5.6, 0);
    boat.add(cabinRoof);
    boat.add(part("cyl", mat(0x5a3a26), 1.4, 10.4, 0, 0.62, 16.5, 0.62));  // mast
    boat.add(beam([1.4, 4.6, 0], [-5.6, 5.6, 0], 0.24, mat(0x5a3a26)));   // boom
    const sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0); sailShape.lineTo(-6.8, 0.9); sailShape.lineTo(0, 12.6);
    sailShape.closePath();
    const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), sailMat);
    sail.position.set(1.15, 5.2, 0.12); boat.add(sail);
    const jibShape = new THREE.Shape();
    jibShape.moveTo(0, 0); jibShape.lineTo(6.4, -1.6); jibShape.lineTo(0, 10.8);
    jibShape.closePath();
    const jib = new THREE.Mesh(new THREE.ShapeGeometry(jibShape), sailMat);
    jib.position.set(1.65, 5.4, -0.12); boat.add(jib);
    boat.add(beam([1.4, 18.4, 0], [8.2, 3.2, 0], 0.07, mat(0x2e2a4a)));
    boat.add(beam([1.4, 18.4, 0], [-6.8, 3.4, 0], 0.07, mat(0x2e2a4a)));
    const flag = part("box", mat(0xd84a38, { basic: true }), 0.4, 18.6, 0, 2.6, 1.1, 0.14);
    boat.add(flag);
    boat.position.set(bx, 1.1, bz); boat.rotation.y = rng() * 6.28;
    boat.rotation.z = (rng() - 0.5) * 0.05;
    HP.bakeStatic(boat);                     // sails stay (double-sided)
    group.add(boat);
    const wake = new THREE.Mesh(new THREE.RingGeometry(6.5, 9.5, 26),
      new THREE.MeshBasicMaterial({ color: 0xffe8cc, transparent: true,
        opacity: 0.22, depthWrite: false }));
    wake.rotation.x = -Math.PI / 2; wake.position.set(bx, 0.75, bz);
    wake.scale.set(1.5, 0.75, 1); wake.rotation.z = boat.rotation.y;
    group.add(wake);
  }
  // Windmill on the high ground — lattice sails turn (animated via userData).
  if (!isl.runway && idx % 2 === 0) {
    const wx = isl.x + isl.r * 0.3, wz = isl.z - isl.r * 0.24;
    const wh = islandHeightAt(isl, wx, wz);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 6.6, 30, 11), mat(0xf2e2c4));
    tower.position.set(wx, wh + 15, wz); group.add(tower);
    for (const by of [8, 18, 27]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(6.1 - by * 0.07, 0.42, 7, 18),
        mat(0xc9b490));
      band.rotation.x = Math.PI / 2; band.position.set(wx, wh + by, wz); group.add(band);
    }
    const capM = new THREE.Mesh(new THREE.ConeGeometry(5.8, 7.5, 11), mat(HP.PALETTE.roof));
    capM.position.set(wx, wh + 33.4, wz); group.add(capM);
    group.add(part("box", mat(0x4a2e1e), wx, wh + 3.4, wz + 6.1, 3, 6.8, 0.5));
    const ww = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.8), winMat);
    ww.position.set(wx, wh + 20, wz + 5.15); group.add(ww);
    const balcony = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 7.4, 0.7, 16), mat(0x7a5230));
    balcony.position.set(wx, wh + 24.5, wz); group.add(balcony);
    const sails = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const holder = new THREE.Group(); holder.rotation.z = k * Math.PI / 2;
      holder.add(part("box", mat(0x5a3a26), 0, 9, 0, 0.65, 18.5, 0.65));
      for (let r2 = 0; r2 < 5; r2++)
        holder.add(part("box", mat(0x7a5230), 2.1, 3.4 + r2 * 3.4, 0, 4.4, 0.42, 0.42));
      holder.add(part("box", mat(0x7a5230), 4.2, 10.2, 0, 0.42, 14.5, 0.42));
      const canvas = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 13.6),
        new THREE.MeshStandardMaterial({ color: 0xfff3d6, side: THREE.DoubleSide,
          roughness: 0.9 }));
      canvas.position.set(2.1, 10.2, 0.3); holder.add(canvas);
      sails.add(holder);
    }
    sails.add(part("sphere", mat(0xd8a84e, { rough: 0.35, metal: 0.6 }), 0, 0, 0.6, 2.6, 2.6, 2.6));
    sails.position.set(wx, wh + 29, wz + 5.6);
    HP.bakeStatic(sails);                    // canvas stays (double-sided)
    sails.userData.windmill = true;
    group.add(sails);
    (HP._windmills = HP._windmills || []).push(sails);
  }
  return group;
};

HP.buildLighthouse = function (scene, x, z, baseY) {
  const g = new THREE.Group();
  // Rock plinth the tower actually stands on.
  const plinth = new THREE.Mesh(jitterGeo(new THREE.DodecahedronGeometry(13, 0), 2.2, x),
    mat(HP.PALETTE.cliff));
  plinth.position.y = -3; plinth.scale.set(1.15, 0.55, 1.15); g.add(plinth);
  [0xf4ead8, 0xc23b2e, 0xf4ead8, 0xc23b2e, 0xf4ead8].forEach((col, i) => {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(6.3 - i * 0.68, 7.0 - i * 0.68, 11, 16),
      mat(col, { smooth: true, rough: 0.62 }));
    seg.position.y = 5.5 + i * 11; g.add(seg);
    const seam = new THREE.Mesh(new THREE.TorusGeometry(6.55 - i * 0.68, 0.32, 7, 20),
      mat(0x8a7a68));
    seam.rotation.x = Math.PI / 2; seam.position.y = 11 + i * 11; g.add(seam);
  });
  for (let i = 0; i < 3; i++) {              // stair windows up the tower
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.8),
      mat(0xffd98a, { basic: true }));
    const wa = 0.7 + i * 1.9, wr = 6.15 - i * 0.75;
    win.position.set(Math.sin(wa) * wr, 15 + i * 15, Math.cos(wa) * wr);
    win.rotation.y = wa; g.add(win);
  }
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 5.6, 1.7, 16), mat(0x2e2a4a));
  gallery.position.y = 55.8; g.add(gallery);
  for (let i = 0; i < 12; i++) {             // gallery rail
    const a = i / 12 * Math.PI * 2;
    g.add(part("cyl", mat(0x2e2a4a), Math.cos(a) * 6.3, 58.2, Math.sin(a) * 6.3, 0.34, 3.4, 0.34));
  }
  const rail = new THREE.Mesh(new THREE.TorusGeometry(6.3, 0.2, 7, 24), mat(0x2e2a4a));
  rail.rotation.x = Math.PI / 2; rail.position.y = 59.9; g.add(rail);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(3.9, 16, 12),
    mat(0xffe9a8, { basic: true }));
  lamp.position.y = 60.4; g.add(lamp);
  for (let i = 0; i < 8; i++) {              // lamp-room mullions
    const a = i / 8 * Math.PI * 2;
    g.add(part("box", mat(0x2e2a4a), Math.cos(a) * 4.35, 60.4, Math.sin(a) * 4.35,
      0.55, 8.6, 0.55, -a));
  }
  const lampRing = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.34, 7, 20), mat(0x2e2a4a));
  lampRing.rotation.x = Math.PI / 2; lampRing.position.y = 64.6; g.add(lampRing);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(6.4, 7.5, 16), mat(0x2e2a4a));
  cap.position.y = 68.4; g.add(cap);
  g.add(part("sphere", mat(0xd8a84e, { rough: 0.35, metal: 0.6 }), 0, 72.8, 0, 1.6, 1.6, 1.6));
  // Twin soft beams, additive, fading by construction (open cones).
  for (const dir of [1, -1]) {
    const beamMesh = new THREE.Mesh(new THREE.ConeGeometry(27, 230, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffdf9a, transparent: true, opacity: 0.07,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beamMesh.rotation.z = dir * Math.PI / 2.25;
    beamMesh.position.set(dir * 102, 52, 0); g.add(beamMesh);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(3.2, 5.8, 0.7), mat(0x4a2e1e));
  door.position.set(0, 2.9, 6.95); g.add(door);
  const doorStep = part("box", mat(0x8a7a68), 0, 0.4, 8.2, 5, 0.9, 3.4);
  g.add(doorStep);
  HP.bakeStatic(g);                          // beams stay (transparent)
  g.position.set(x, baseY, z);
  scene.add(g);
  return g;
};

// Runway surface painted as one canvas: asphalt patches and cracks, sealed
// joints, worn edge lines, centreline, threshold piano keys, touchdown
// bars, numbers, tyre streaks. Canvas top = north end (plane local +y
// maps to -z after rotateX). 512x2048 so markings stay crisp on approach.
const TEX_CACHE = {};
function runwayTexture(small) {
  if (TEX_CACHE["runway" + small]) return TEX_CACHE["runway" + small];
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 2048;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "#343b54"; ctx.fillRect(0, 0, 512, 2048);
  const rng = HP.makeRng(small ? 4242 : 3636);
  for (let i = 0; i < 46; i++) {             // patched slabs, tonal drift
    ctx.fillStyle = rng() > 0.5 ? "rgba(96,108,142,0.20)" : "rgba(22,26,44,0.24)";
    ctx.fillRect(rng() * 512, rng() * 2048, 70 + rng() * 190, 90 + rng() * 260);
  }
  for (let i = 0; i < 5200; i++) {           // aggregate grain
    ctx.fillStyle = rng() > 0.5 ? "rgba(210,220,240,0.12)" : "rgba(8,10,24,0.20)";
    ctx.fillRect(rng() * 512, rng() * 2048, 2.4, 2.4);
  }
  ctx.strokeStyle = "rgba(12,14,28,0.55)"; ctx.lineWidth = 3;
  for (let y = 0; y <= 2048; y += 256) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(256, 0); ctx.lineTo(256, 2048); ctx.stroke();
  ctx.strokeStyle = "rgba(10,12,24,0.5)"; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {             // cracks
    let x = rng() * 512, y = rng() * 2048;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (rng() - 0.5) * 90; y += rng() * 70; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  for (const tx of [192, 320]) {             // tyre streaks
    const grad = ctx.createLinearGradient(tx - 34, 0, tx + 34, 0);
    grad.addColorStop(0, "rgba(10,10,18,0)");
    grad.addColorStop(0.5, "rgba(10,10,18,0.40)");
    grad.addColorStop(1, "rgba(10,10,18,0)");
    ctx.fillStyle = grad; ctx.fillRect(tx - 34, 180, 68, 1688);
  }
  ctx.fillStyle = "#ffe9b8";
  for (let y = 0; y < 2048; y += 128) {      // worn edge lines
    ctx.globalAlpha = 0.75 + rng() * 0.25;
    ctx.fillRect(18, y, 11, 112); ctx.fillRect(483, y, 11, 112);
  }
  ctx.globalAlpha = 1;
  for (let y = 240; y < 1840; y += 184) ctx.fillRect(244, y, 24, 104); // centreline
  for (const endY of [36, 2048 - 184])       // threshold piano keys
    for (let i = 0; i < 6; i++) ctx.fillRect(52 + i * 72, endY, 40, 148);
  for (const ty of [340, 2048 - 392])        // touchdown bars
    for (const tx of [104, 356]) ctx.fillRect(tx, ty, 52, 116);
  ctx.fillStyle = "#fff3d6";
  ctx.font = "bold 128px Arial"; ctx.textAlign = "center";
  ctx.save(); ctx.translate(256, 1904); ctx.rotate(Math.PI);   // read on approach
  ctx.fillText(small ? "09" : "36", 0, 44); ctx.restore();
  ctx.fillText(small ? "27" : "18", 256, 336);
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 8;
  TEX_CACHE["runway" + small] = tex;
  return tex;
}
function gravelTexture() {
  if (TEX_CACHE.gravel) return TEX_CACHE.gravel;
  const cv = document.createElement("canvas"); cv.width = cv.height = 256;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "#8f7a5c"; ctx.fillRect(0, 0, 256, 256);
  const rng = HP.makeRng(8181);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = ["rgba(210,190,150,0.5)", "rgba(120,96,66,0.5)",
      "rgba(160,140,105,0.55)"][i % 3];
    ctx.beginPath();
    ctx.ellipse(rng() * 256, rng() * 256, 1.6 + rng() * 3.4, 1.2 + rng() * 2.2,
      rng() * 3, 0, 7);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(7, 16);
  TEX_CACHE.gravel = tex;
  return tex;
}
function hangarTexture() {
  if (TEX_CACHE.hangar) return TEX_CACHE.hangar;
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "#8a4a3e"; ctx.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 16) {        // corrugated cladding
    ctx.fillStyle = "rgba(255,210,180,0.16)"; ctx.fillRect(x, 0, 5, 256);
    ctx.fillStyle = "rgba(40,16,12,0.28)"; ctx.fillRect(x + 9, 0, 5, 256);
  }
  ctx.fillStyle = "rgba(40,16,12,0.35)"; ctx.fillRect(0, 238, 512, 18);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(3, 1);
  TEX_CACHE.hangar = tex;
  return tex;
}
function signTexture(text) {
  if (TEX_CACHE["sign" + text]) return TEX_CACHE["sign" + text];
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 160;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "#2e2a4a"; ctx.fillRect(0, 0, 1024, 160);
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 8; ctx.strokeRect(12, 12, 1000, 136);
  ctx.fillStyle = "#ffd166"; ctx.font = "bold 92px Arial";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, 512, 86);
  return TEX_CACHE["sign" + text] = new THREE.CanvasTexture(cv);
}

HP.buildRunway = function (scene, isl, small) {
  const g = new THREE.Group();
  const topY = HP.runwayTopY(isl);            // graded plateau height
  const len = small ? 190 : 300, wid = small ? 24 : 34;
  const surfY = topY + 0.55;
  // Gravel apron with rounded corners lying on the plateau — v4's tan box
  // read as a floating slab; this is a painted surface with soft edges.
  const apronW = wid + 38, apronL = len + 62, rad = 26;
  const apronShape = new THREE.Shape();
  apronShape.moveTo(-apronW / 2 + rad, -apronL / 2);
  apronShape.lineTo(apronW / 2 - rad, -apronL / 2);
  apronShape.quadraticCurveTo(apronW / 2, -apronL / 2, apronW / 2, -apronL / 2 + rad);
  apronShape.lineTo(apronW / 2, apronL / 2 - rad);
  apronShape.quadraticCurveTo(apronW / 2, apronL / 2, apronW / 2 - rad, apronL / 2);
  apronShape.lineTo(-apronW / 2 + rad, apronL / 2);
  apronShape.quadraticCurveTo(-apronW / 2, apronL / 2, -apronW / 2, apronL / 2 - rad);
  apronShape.lineTo(-apronW / 2, -apronL / 2 + rad);
  apronShape.quadraticCurveTo(-apronW / 2, -apronL / 2, -apronW / 2 + rad, -apronL / 2);
  const apron = new THREE.Mesh(new THREE.ShapeGeometry(apronShape, 6),
    new THREE.MeshStandardMaterial({ map: gravelTexture(), roughness: 0.96 }));
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(isl.x, topY + 0.08, isl.z); g.add(apron);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(wid, 0.5, len), mat(0x2c3348));
  strip.position.set(isl.x, topY + 0.28, isl.z); g.add(strip);
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(wid, len),
    new THREE.MeshStandardMaterial({ map: runwayTexture(small), roughness: 0.88 }));
  surface.rotation.x = -Math.PI / 2;
  surface.position.set(isl.x, surfY + 0.03, isl.z); g.add(surface);
  if (!small) {                              // taxiway to the hangar
    const taxi = part("box", mat(0x3a415c), isl.x + wid / 2 + 30, topY + 0.14,
      isl.z - 28, 64, 0.28, 27);
    g.add(taxi);
    g.add(part("box", mat(0xffd166, { basic: true }), isl.x + wid / 2 + 30,
      topY + 0.32, isl.z - 28, 64, 0.06, 1.1));
  }
  // Edge lamps in housings on short posts, threshold bars green/red.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const lz = isl.z - len / 2 + 10 + i * (len - 20) / 10;
      const lx = isl.x + side * (wid / 2 + 4.5);
      g.add(part("cyl", mat(0x3a3a52), lx, surfY + 1.1, lz, 0.75, 2.6, 0.75));
      g.add(part("cone", mat(0x2e2a4a), lx, surfY + 4.15, lz, 2.5, 1.5, 2.5));
      g.add(part("sphere", mat(i % 2 ? 0xffd166 : 0x7ef0c9, { basic: true }),
        lx, surfY + 2.95, lz, 2.1, 2.1, 2.1));
    }
    for (let i = 0; i < 4; i++) {
      const tx = isl.x + side * (wid / 2 - 3 - i * 4.6);
      g.add(part("sphere", mat(0x3ce88a, { basic: true }), tx, surfY + 1.5,
        isl.z + len / 2 + 3, 1.9, 1.9, 1.9));
      g.add(part("sphere", mat(0xff4a3c, { basic: true }), tx, surfY + 1.5,
        isl.z - len / 2 - 3, 1.9, 1.9, 1.9));
    }
  }
  // Approach light bar south of the threshold, bases on real terrain.
  for (let i = 0; i < 5; i++) {
    const az = isl.z + len / 2 + 22 + i * 26;
    const baseY = islandHeightAt(isl, isl.x, az);
    g.add(part("cyl", mat(0x3a3a52), isl.x, baseY + 2.2, az, 0.7, 4.5, 0.7));
    g.add(part("box", mat(0x3a3a52), isl.x, baseY + 4.6, az, 11 - i, 0.5, 0.5));
    for (const off of [-4, 0, 4])
      g.add(part("sphere", mat(0xffe9a8, { basic: true }),
        isl.x + off * (1 - i * 0.08), baseY + 5.2, az, 1.8, 1.8, 1.8));
  }
  // Windsock: striped tapered segments on the plateau edge.
  const sockX = isl.x + wid / 2 + 17, sockZ = isl.z + len / 2 - 34;
  g.add(part("cyl", mat(0xd8d8e8), sockX, surfY + 8.5, sockZ, 0.8, 17, 0.8));
  g.add(part("sphere", mat(0xd84a38), sockX, surfY + 17.4, sockZ, 1.3, 1.3, 1.3));
  [[2.3, 1.85, 0xff7a3c, 2.4], [1.85, 1.4, 0xfff3d6, 6.1], [1.4, 0.75, 0xff7a3c, 9.7]]
    .forEach(([r1, r2, col, off]) => {
      const segSock = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, 3.9, 12),
        mat(col, { smooth: true }));
      segSock.rotation.z = Math.PI / 2.1;
      segSock.position.set(sockX + off, surfY + 16.6 - off * 0.14, sockZ);
      g.add(segSock);
    });
  if (!small) {
    // Hangar, crates, drums and a flag beside the strip — foreground layer,
    // every base planted on the plateau, doors facing the runway.
    const hx = isl.x + 67, hz = isl.z - 28, hy = islandHeightAt(isl, hx, hz);
    const hangar = new THREE.Group();
    hangar.add(part("box", mat(0x8a7a68), 0, 0.8, 0, 48, 1.8, 58));
    const walls = new THREE.Mesh(new THREE.BoxGeometry(46, 17, 56),
      new THREE.MeshStandardMaterial({ map: hangarTexture(), roughness: 0.78 }));
    walls.position.y = 9.3; hangar.add(walls);
    const roofGeo = new THREE.CylinderGeometry(24, 24, 57, 22, 1, false, 0, Math.PI);
    roofGeo.rotateZ(Math.PI / 2); roofGeo.rotateY(Math.PI / 2);
    const roof = new THREE.Mesh(roofGeo, mat(0x2e5a68, { smooth: true, rough: 0.55, metal: 0.25 }));
    roof.position.y = 17.8; roof.scale.set(1, 0.62, 1); hangar.add(roof);
    for (const ez of [-28.4, 28.4]) {        // arched gable ends
      const gable = new THREE.Mesh(new THREE.CircleGeometry(23.6, 22, 0, Math.PI),
        mat(0x7a4238));
      gable.position.set(0, 17.8, ez); gable.scale.set(1, 0.62, 1);
      if (ez < 0) gable.rotation.y = Math.PI;
      hangar.add(gable);
    }
    for (let i = 0; i < 5; i++) {            // sliding door panels + rails
      hangar.add(part("box", mat(i % 2 ? 0x36304e : 0x2e2a44),
        -23.3, 8.2, -16 + i * 8, 0.9, 15.5, 7.6));
      hangar.add(part("box", mat(0x7ef0c9, { basic: true }),
        -23.85, 13.6, -16 + i * 8, 0.3, 2.6, 5.6));
    }
    hangar.add(part("box", mat(0xd8a84e, { rough: 0.4, metal: 0.55 }),
      -23.9, 16.4, 0, 0.5, 0.8, 42));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(34, 5.3),
      new THREE.MeshBasicMaterial({ map: signTexture("GULLREST POST") }));
    sign.position.set(-23.6, 20.6, 0); sign.rotation.y = -Math.PI / 2;
    hangar.add(sign);
    hangar.position.set(hx, hy - 0.5, hz);
    g.add(hangar);
    const rng = HP.makeRng(99);
    for (let i = 0; i < 9; i++) {
      const cx = isl.x + wid / 2 + 9 + rng() * 11, cz = isl.z - 6 + rng() * 66;
      const cy = topY + 2.3 + (i > 6 ? 4.6 : 0), crate = new THREE.Group();
      crate.add(part("box", mat([0xb87a42, 0x9a5a2e, 0xc8a878][i % 3]), 0, 0, 0, 4.6, 4.6, 4.6));
      for (const ey of [-2.05, 2.05])
        crate.add(part("box", mat(0x6e4828), 0, ey, 0, 4.85, 0.55, 4.85));
      crate.add(part("box", mat(0xfff3d6, { basic: true }), -2.36, 0.6, 0, 0.18, 1.7, 2.6));
      crate.position.set(cx, cy, cz); crate.rotation.y = rng() * 0.8;
      g.add(crate);
    }
    for (let i = 0; i < 5; i++) {
      const dx = isl.x - wid / 2 - 13, dz = isl.z + 18 + i * 6.4;
      g.add(part("cyl", mat([0xc23b2e, 0x2a7a8a, 0xe8a83c][i % 3], { smooth: true }),
        dx, topY + 2.8, dz, 4.2, 5.6, 4.2));
      for (const ry of [1.4, 4.2]) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(2.14, 0.22, 7, 18), mat(0x2e2a4a));
        rib.rotation.x = Math.PI / 2; rib.position.set(dx, topY + ry, dz); g.add(rib);
      }
    }
    for (let i = 0; i < 6; i++) {            // cones with reflective bands
      const cx = isl.x - wid / 2 - 8, cz = isl.z - len / 2 + 26 + i * 44;
      g.add(part("box", mat(0xd84a38), cx, topY + 0.35, cz, 3.6, 0.7, 3.6));
      g.add(part("cone", mat(0xff7a3c), cx, topY + 2.7, cz, 3.3, 4.4, 3.3));
      g.add(part("cyl", mat(0xfff3d6, { basic: true }), cx, topY + 2.9, cz, 2.05, 1.15, 2.05));
    }
    const flagPoleX = isl.x - wid / 2 - 16, flagPoleZ = isl.z - len / 2 + 18;
    g.add(part("cyl", mat(0xd8d8e8), flagPoleX, surfY + 17, flagPoleZ, 0.75, 34, 0.75));
    g.add(part("sphere", mat(0xd8a84e, { rough: 0.35, metal: 0.6 }),
      flagPoleX, surfY + 34.6, flagPoleZ, 1.7, 1.7, 1.7));
    const flagGeo = new THREE.PlaneGeometry(13, 6.5, 10, 3);
    const fPos = flagGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const fx = fPos.getX(i);
      fPos.setZ(i, Math.sin((fx + 6.5) * 0.55) * 1.15 * (fx + 6.5) / 13);
    }
    flagGeo.computeVertexNormals();
    const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({
      color: 0xd84a38, side: THREE.DoubleSide, roughness: 0.85 }));
    flag.position.set(flagPoleX + 6.8, surfY + 30.5, flagPoleZ);
    flag.rotation.y = 0.5; g.add(flag);
    const flagStripe = part("box", mat(0xffd166, { basic: true }),
      flagPoleX + 6.8, surfY + 30.5, flagPoleZ, 12.6, 1.15, 0.2);
    flagStripe.rotation.y = 0.5; g.add(flagStripe);
  }
  HP.bakeStatic(g);                          // textures/flag stay separate
  scene.add(g);
  // Return height is tuned so the tyres touch: flight.js parks the origin
  // 7.6 above rw.y and the aircraft's wheel bottom is 7.81 below origin,
  // so rw.y sits 0.21 above the painted surface datum (surfY).
  return { x: isl.x, z: isl.z, y: surfY + 0.21, heading: Math.PI };
};

function cloudTexture() {
  // Painted cumulus: warm lit crown, rose mid, violet flat base. v4's
  // five soft discs read as flat ellipses; form here comes from the
  // vertical light gradient and overlapping lobes with a hard-ish base.
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 160;
  const ctx = cv.getContext("2d");
  const lobes = [[128, 92, 62], [76, 104, 44], [182, 104, 46], [104, 70, 44],
    [152, 66, 40], [52, 116, 30], [208, 116, 32], [128, 52, 34]];
  for (const [x, y, r] of lobes) {
    const grad = ctx.createRadialGradient(x, y - r * 0.45, 2, x, y, r);
    grad.addColorStop(0, "rgba(255,238,214,0.98)");
    grad.addColorStop(0.45, "rgba(246,186,178,0.88)");
    grad.addColorStop(0.78, "rgba(190,120,158,0.62)");
    grad.addColorStop(1, "rgba(120,74,128,0)");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // Flatten and shade the base so the mass sits on its own shadow side.
  const base = ctx.createLinearGradient(0, 96, 0, 160);
  base.addColorStop(0, "rgba(96,58,110,0)");
  base.addColorStop(1, "rgba(82,48,102,0.55)");
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = base; ctx.fillRect(0, 0, 256, 160);
  const crown = ctx.createLinearGradient(0, 0, 0, 74);
  crown.addColorStop(0, "rgba(255,214,160,0.5)");
  crown.addColorStop(1, "rgba(255,214,160,0)");
  ctx.fillStyle = crown; ctx.fillRect(0, 0, 256, 160);
  ctx.globalCompositeOperation = "source-over";
  return new THREE.CanvasTexture(cv);
}
function rainTexture() {
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 256;
  const ctx = cv.getContext("2d");
  ctx.clearRect(0, 0, 256, 256);
  const rng = HP.makeRng(60606);
  for (let i = 0; i < 340; i++) {
    const x = rng() * 256, y = rng() * 256, len = 26 + rng() * 44;
    ctx.strokeStyle = "rgba(190,214,255," + (0.16 + rng() * 0.3) + ")";
    ctx.lineWidth = 1 + rng() * 1.4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len * 0.24, y + len); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 2);
  return tex;
}

HP.buildCloudsAndStorms = function (scene, rng) {
  const tex = cloudTexture(), group = new THREE.Group();
  // Distant sprite banks, low enough to dress the horizon on approach.
  for (let i = 0; i < 64; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true,
      opacity: 0.27 + rng() * 0.2, depthWrite: false,
      color: [0xffffff, 0xf2d8e8, 0xd8c2e4][i % 3] }));
    const a = rng() * Math.PI * 2, rr = 600 + rng() * 2600;
    sp.position.set(Math.cos(a) * rr, 230 + rng() * 380, -2100 + Math.sin(a) * rr);
    const w = 300 + rng() * 440;
    sp.scale.set(w, w * 0.44, 1);
    group.add(sp);
  }
  // A painted cloud wall beyond Gullrest and west into the sunset, so the
  // final-approach and debrief frames have sky with shelves, not flat orange.
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true,
      opacity: 0.48 + rng() * 0.26, depthWrite: false, fog: false,
      color: i % 3 ? 0xffffff : 0xc9a8d8 }));
    sp.position.set(-1500 + i * 200 + (rng() - 0.5) * 160, 250 + rng() * 300,
      -4950 - rng() * 650);
    const w = 520 + rng() * 520;
    sp.scale.set(w, w * 0.46, 1);
    group.add(sp);
  }
  for (let i = 0; i < 10; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true,
      opacity: 0.52 + rng() * 0.3, depthWrite: false }));
    sp.position.set(-2100 - rng() * 700, 260 + rng() * 320, -3600 - i * 190);
    const w = 480 + rng() * 460;
    sp.scale.set(w, w * 0.44, 1);
    group.add(sp);
  }
  // Hero 3D cumulus near the route: cauliflower tops, flat shaded bases,
  // warm crown / violet belly, plus a soft shadow pooled on the sea.
  const puffMats = [0xffd9b8, 0xe8a0ac, 0xb47a9c, 0x7e5c8c].map(col =>
    new THREE.MeshStandardMaterial({ color: col, flatShading: true, roughness: 0.95 }));
  function puffCloud(cx, cy, cz, scale, dark) {
    const cloud = new THREE.Group();
    const puffs = 11 + Math.floor(rng() * 6);
    for (let p = 0; p < puffs; p++) {
      const f = p / puffs;
      const r = (17 + rng() * 26) * (1 - Math.abs(f - 0.45) * 0.55);
      const lift = Math.sin(f * Math.PI) * 30 + rng() * 16;
      const s = new THREE.Mesh(jitterGeo(new THREE.IcosahedronGeometry(r, 0), r * 0.14, p + 3),
        puffMats[dark ? 3 : (lift > 30 ? 0 : lift > 15 ? 1 : 2)]);
      s.position.set((f - 0.5) * 190 + (rng() - 0.5) * 34, lift, (rng() - 0.5) * 74);
      s.scale.y = 0.58;
      cloud.add(s);
    }
    for (let p = 0; p < 6; p++) {            // flat base shelf
      const s = new THREE.Mesh(jitterGeo(new THREE.IcosahedronGeometry(21 + rng() * 13, 0), 3, p + 21),
        puffMats[dark ? 3 : 3]);
      s.position.set((p / 5 - 0.5) * 175, -7 - rng() * 5, (rng() - 0.5) * 56);
      s.scale.y = 0.34;
      cloud.add(s);
    }
    cloud.position.set(cx, cy, cz);
    cloud.scale.setScalar(scale);
    cloud.rotation.y = rng() * 6.28;
    HP.bakeStatic(cloud);
    group.add(cloud);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(120 * scale, 26),
      new THREE.MeshBasicMaterial({ color: 0x14264e, transparent: true,
        opacity: dark ? 0.34 : 0.2, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(cx + 60, 0.85, cz + 30);
    shadow.scale.set(1.35, 0.72, 1);
    group.add(shadow);
    return cloud;
  }
  for (let i = 0; i < 26; i++) {
    const isl = HP.ISLANDS[Math.floor(rng() * HP.ISLANDS.length)];
    puffCloud(isl.x + (rng() - 0.5) * 1100, 540 + rng() * 220,
      isl.z + (rng() - 0.5) * 800, 0.42 + rng() * 0.22, false);
  }
  // Eight storm cells: dark 3D mass + sprite veil, slanted rain curtain,
  // streak lines, branched lightning, wet sea ring with whitecaps.
  HP.STORMS = [
    { x: 1020, z: -280 }, { x: -820, z: -980 }, { x: 520, z: -1560 },
    { x: -1080, z: -2050 }, { x: 820, z: -2280 }, { x: 1180, z: -3000 },
    { x: -760, z: -3380 }, { x: 420, z: -4080 }
  ];
  const rainMat = new THREE.LineBasicMaterial({ color: 0xbdd4ff, transparent: true, opacity: 0.24 });
  const curtainMat = new THREE.MeshBasicMaterial({ map: rainTexture(), transparent: true,
    opacity: 0.34, depthWrite: false, side: THREE.DoubleSide });
  for (const st of HP.STORMS) {
    puffCloud(st.x, 452, st.z, 1.05, true);
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true,
        opacity: 0.85, color: 0x46365e, depthWrite: false }));
      sp.position.set(st.x + (rng() - 0.5) * 300, 440 + rng() * 90, st.z + (rng() - 0.5) * 190);
      const w = 340 + rng() * 280;
      sp.scale.set(w, w * 0.5, 1);
      group.add(sp);
    }
    for (let k = 0; k < 2; k++) {            // crossed rain curtains
      const curtain = new THREE.Mesh(new THREE.PlaneGeometry(360, 430), curtainMat);
      curtain.position.set(st.x, 215, st.z);
      curtain.rotation.y = k * Math.PI / 2 + 0.4;
      curtain.rotation.z = 0.1;
      group.add(curtain);
    }
    const pts = [];
    for (let i = 0; i < 170; i++) {
      const x = st.x + (rng() - 0.5) * 320, z = st.z + (rng() - 0.5) * 320, y = rng() * 400;
      pts.push(x, y, z, x + 10, y + 36, z);
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    group.add(new THREE.LineSegments(rainGeo, rainMat));
    // Branched lightning: main channel + two forks, additive glow line.
    const boltMat = new THREE.LineBasicMaterial({ color: 0xfff2b0,
      transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending });
    let bx = st.x + 40, by = 440;
    const mainPts = [new THREE.Vector3(bx, by, st.z)];
    for (let i = 0; i < 7; i++) {
      bx += (rng() - 0.5) * 46; by -= 60;
      mainPts.push(new THREE.Vector3(bx, by, st.z + (rng() - 0.5) * 22));
    }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(mainPts), boltMat));
    for (const forkAt of [2, 4]) {
      const fp = [mainPts[forkAt].clone()];
      let fx = fp[0].x, fy = fp[0].y;
      for (let i = 0; i < 3; i++) {
        fx += (rng() - 0.2) * 52; fy -= 44;
        fp.push(new THREE.Vector3(fx, fy, st.z + (rng() - 0.5) * 30));
      }
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(fp), boltMat));
    }
    const wet = new THREE.Mesh(new THREE.CircleGeometry(205, 30),
      new THREE.MeshBasicMaterial({ color: 0x0c2a4e, transparent: true, opacity: 0.42, depthWrite: false }));
    wet.rotation.x = -Math.PI / 2; wet.position.set(st.x, 0.7, st.z); group.add(wet);
    const capPts = [];
    for (let i = 0; i < 90; i++) {
      const a = rng() * 6.28, rr = rng() * 195;
      capPts.push(st.x + Math.cos(a) * rr, 1.6, st.z + Math.sin(a) * rr);
    }
    const capGeo = new THREE.BufferGeometry();
    capGeo.setAttribute("position", new THREE.Float32BufferAttribute(capPts, 3));
    group.add(new THREE.Points(capGeo, new THREE.PointsMaterial({
      color: 0xe8f2ff, size: 3.4, transparent: true, opacity: 0.65, depthWrite: false })));
  }
  scene.add(group);
  return group;
};

// 24 thermals: one over every letter island, one on every leg between.
HP.THERMALS = [];
HP.ISLANDS.forEach((isl, i) => {
  HP.THERMALS.push({ x: isl.x + 60, z: isl.z - 40 });
  const next = HP.ISLANDS[i + 1];
  if (next) HP.THERMALS.push({ x: (isl.x + next.x) / 2 + 130, z: (isl.z + next.z) / 2 });
});
HP.THERMALS = HP.THERMALS.slice(0, 24);

HP.buildThermals = function (scene) {
  const group = new THREE.Group();
  HP.THERMALS.forEach((t, ti) => {
    // Rising helix of golden motes — visible lift, not a glass pillar.
    const pts = [];
    for (let i = 0; i < 90; i++) {
      const f = i / 90, a = f * Math.PI * 7;
      pts.push(t.x + Math.cos(a) * (34 - f * 13), 26 + f * 420, t.z + Math.sin(a) * (34 - f * 13));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const motes = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0xffd166, size: 3.1, transparent: true, opacity: 0.75,
      blending: THREE.AdditiveBlending, depthWrite: false }));
    motes.userData.thermalIndex = ti;
    group.add(motes);
    // Second strand half a turn out of phase + a faint spiral thread, so
    // the column reads as rising air, not scattered dust.
    const pts2 = [], threadPts = [];
    for (let i = 0; i < 90; i++) {
      const f = i / 90, a = f * Math.PI * 7 + Math.PI;
      pts2.push(t.x + Math.cos(a) * (30 - f * 11), 26 + f * 420, t.z + Math.sin(a) * (30 - f * 11));
    }
    for (let i = 0; i <= 70; i++) {
      const f = i / 70, a = f * Math.PI * 7;
      threadPts.push(new THREE.Vector3(t.x + Math.cos(a) * (34 - f * 13),
        26 + f * 420, t.z + Math.sin(a) * (34 - f * 13)));
    }
    const motes2 = new THREE.Points(
      new THREE.BufferGeometry().setAttribute("position",
        new THREE.Float32BufferAttribute(pts2, 3)),
      new THREE.PointsMaterial({ color: 0xffe9b8, size: 2.3, transparent: true,
        opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    motes2.userData.thermalIndex = ti;
    group.add(motes2);
    const thread = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(threadPts),
      new THREE.LineBasicMaterial({ color: 0xffc98a, transparent: true,
        opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }));
    thread.userData.thermalIndex = ti;
    group.add(thread);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(30 - i * 5, 1.5, 8, 40),
        new THREE.MeshBasicMaterial({ color: 0xffe29a, transparent: true, opacity: 0.4 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(t.x, 90 + i * 130, t.z);
      ring.userData.thermalRing = i;
      ring.userData.thermalIndex = ti;
      group.add(ring);
    }
    const base = new THREE.Mesh(new THREE.CircleGeometry(46, 30),
      new THREE.MeshBasicMaterial({ color: 0xffc98a, transparent: true, opacity: 0.13,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    base.rotation.x = -Math.PI / 2; base.position.set(t.x, 2.2, t.z);
    base.userData.thermalIndex = ti; group.add(base);
    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(46, 1.1, 7, 40),
      new THREE.MeshBasicMaterial({ color: 0xffe29a, transparent: true, opacity: 0.2,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    baseRing.rotation.x = Math.PI / 2; baseRing.position.set(t.x, 2.6, t.z);
    baseRing.userData.thermalIndex = ti; group.add(baseRing);
  });
  scene.add(group);
  return group;
};

// Delivery rings: double gilt torus, pennant flags, envelope heart, beacon.
function ringGlowTexture() {
  const cv = document.createElement("canvas"); cv.width = cv.height = 256;
  const ctx = cv.getContext("2d");
  const grad = ctx.createRadialGradient(128, 128, 30, 128, 128, 128);
  grad.addColorStop(0, "rgba(255,236,190,0.85)");
  grad.addColorStop(0.55, "rgba(255,200,110,0.38)");
  grad.addColorStop(1, "rgba(255,170,80,0)");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(cv);
}
HP.buildRings = function (scene) {
  const rings = [], glowTex = ringGlowTexture();
  HP.ISLANDS.slice(0, HP.LETTER_COUNT).forEach((isl, i) => {
    const y = isl.h + 84, ringX = isl.x, ringZ = isl.z + isl.r * 0.58;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(33, 3.6, 14, 52),
      new THREE.MeshBasicMaterial({ color: 0xffb84d }));
    ring.position.set(ringX, y, ringZ);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(38.5, 1.5, 10, 52),
      new THREE.MeshBasicMaterial({ color: 0xfff0c8 }));
    rim.position.copy(ring.position);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(33, 40),
      new THREE.MeshBasicMaterial({ color: 0xffd166, map: glowTex, transparent: true,
        opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false,
        side: THREE.DoubleSide }));
    inner.position.copy(ring.position);
    const flags = new THREE.Group();
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * Math.PI * 2;
      const flag = new THREE.Mesh(new THREE.CircleGeometry(5.6, 3),
        new THREE.MeshBasicMaterial({ color: k % 2 ? 0xd84a38 : 0x2a9a8a, side: THREE.DoubleSide }));
      flag.position.set(Math.cos(a) * 41, Math.sin(a) * 41, 0);
      flag.rotation.z = a - Math.PI / 2;
      flags.add(flag);
    }
    for (let k = 0; k < 18; k++) {           // gilt beads on the rim
      const a = k / 18 * Math.PI * 2;
      const bead = new THREE.Mesh(unitGeo("sphere"),
        mat(k % 2 ? 0xfff0c8 : 0xffb84d, { basic: true }));
      bead.position.set(Math.cos(a) * 38.5, Math.sin(a) * 38.5, 0);
      bead.scale.setScalar(3.3);
      flags.add(bead);
    }
    flags.position.copy(ring.position);
    HP.bakeStatic(flags);
    const envelope = new THREE.Group();
    const envBody = new THREE.Mesh(new THREE.BoxGeometry(15, 10, 1.2), mat(0xfff7e0, { basic: true }));
    envelope.add(envBody);
    const envFlap = new THREE.Mesh(new THREE.CircleGeometry(7.6, 3), mat(0xd84a38, { basic: true }));
    envFlap.position.set(0, 1.8, 0.8); envFlap.rotation.z = Math.PI; envFlap.scale.y = 0.62;
    envelope.add(envFlap);
    const seal = new THREE.Mesh(new THREE.CircleGeometry(1.7, 16),
      mat(0xc23b2e, { basic: true }));
    seal.position.set(0, -0.6, 0.85); envelope.add(seal);
    const stamp = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.7),
      mat(0x2a9a8a, { basic: true }));
    stamp.position.set(5.4, 3.1, 0.8); envelope.add(stamp);
    for (let ln = 0; ln < 3; ln++) {
      const addr = new THREE.Mesh(new THREE.PlaneGeometry(6.4 - ln * 1.3, 0.62),
        mat(0x8a7a68, { basic: true }));
      addr.position.set(-2.6, -2.2 - ln * 1.25, 0.8); envelope.add(addr);
    }
    envelope.position.set(ringX, y, ringZ);
    HP.bakeStatic(envelope);
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 4.4, y, 10),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.3,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    beacon.position.set(ringX, y / 2, ringZ);
    scene.add(ring, rim, inner, flags, envelope, beacon);
    rings.push({ mesh: ring, rim, flags, envelope, inner, beacon, x: ringX, y, z: ringZ,
      island: isl.name, who: isl.who, pay: isl.pay, index: i, taken: false });
  });
  return rings;
};

HP.buildBirds = function (scene, rng) {
  const group = new THREE.Group(), birds = [];
  const wingMat = new THREE.MeshStandardMaterial({ color: 0x3a2c58,
    side: THREE.DoubleSide, flatShading: true, roughness: 0.9 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfff0d8,
    flatShading: true, roughness: 0.9 });
  // Tapered gull wing planform, authored once and mirrored.
  function wingGeo(side) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 1.5);
    shape.quadraticCurveTo(side * 5.5, 1.9, side * 10.5, 0.4);
    shape.quadraticCurveTo(side * 11.4, -0.1, side * 10.2, -0.7);
    shape.quadraticCurveTo(side * 5, -1.5, 0, -1.6);
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape, 6);
    geo.rotateX(-Math.PI / 2);               // planform into xz
    return geo;
  }
  const wingGeos = { "-1": wingGeo(-1), "1": wingGeo(1) };
  for (let i = 0; i < 42; i++) {
    const bird = new THREE.Group();
    // Body subgroup carries userData.side = 0: main.js flaps every direct
    // child by its side, so no direct child may lack one.
    const body = new THREE.Group(); body.userData.side = 0;
    const hull = new THREE.Mesh(new THREE.SphereGeometry(1.55, 12, 9), bellyMat);
    hull.scale.set(0.78, 0.72, 2.5); body.add(hull);
    const back = new THREE.Mesh(new THREE.SphereGeometry(1.42, 12, 9), wingMat);
    back.scale.set(0.74, 0.6, 2.3); back.position.y = 0.42; body.add(back);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.92, 11, 8), bellyMat);
    head.position.set(0, 0.55, 3.7); body.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.9, 7),
      mat(0xe8a83c, { basic: true }));
    beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.45, 5.3); body.add(beak);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(1.35, 3.6, 4), wingMat);
    tail.rotation.x = -Math.PI / 2; tail.scale.set(1.5, 1, 0.32);
    tail.position.set(0, 0.15, -4.9); body.add(tail);
    HP.bakeStatic(body);
    bird.add(body);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(wingGeos[String(side)], wingMat);
      wing.position.set(side * 0.7, 0.55, 0.4);
      wing.userData.side = side; bird.add(wing);
    }
    const isl = HP.ISLANDS[Math.floor(rng() * HP.ISLANDS.length)];
    bird.userData = { cx: isl.x + (rng() - 0.5) * 500, cz: isl.z + (rng() - 0.5) * 500,
      r: 100 + rng() * 260, h: 200 + rng() * 210, ph: rng() * 6.28, sp: 0.05 + rng() * 0.06 };
    group.add(bird); birds.push(bird);
  }
  scene.add(group);
  return birds;
};

// Distant painted headlands so the horizon is never empty sea.
// Mountain ranges: ridged-noise heightfields, not cones. Height is
// (1-|noise|)^2 octaves under a radial envelope — sharp crests, spurs and
// gullies; vertex colour by altitude AND slope (snow only where high and
// gentle, bare rock where steep, pine low), so no heading reads as a flat
// pink silhouette. Deterministic hash noise, no textures.
function hash2(ix, iz, seed) {
  // Integer avalanche hash: deterministic like the sin hash it replaces,
  // but fast enough for terrain/mountain noise at build time.
  let n = Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263)
    + Math.imul(seed | 0, 974634211);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function valueNoise(x, z, seed) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
function ridgedFbm(x, z, seed, octaves) {
  let sum = 0, amp = 0.55, freq = 1, weight = 1;
  for (let o = 0; o < (octaves || 5); o++) {
    const n = valueNoise(x * freq, z * freq, seed + o * 13);
    let r = 1 - Math.abs(n * 2 - 1);
    r = r * r * weight;
    sum += r * amp;
    weight = HP.clamp(r * 1.6, 0.15, 1);
    amp *= 0.52; freq *= 2.15;
  }
  return sum;
}
function mountainMesh(cx, cz, radius, height, seed, tint) {
  const seg = 42, verts = [], cols = [], idxArr = [], heights = [];
  // Slate/plum/brown strata, not v4's pink: warm only where the dusk
  // catches scree, snow only high and gentle, pine foothills below.
  const pine = new THREE.Color(0x1a4634), pineDry = new THREE.Color(0x3a6a44);
  const rockLow = new THREE.Color(0x4e3c50), rockHigh = new THREE.Color(0x6e5560);
  const scree = new THREE.Color(0x96705e), strata = new THREE.Color(0x7a4e44);
  const snow = new THREE.Color(0xfff0e2), c = new THREE.Color();
  for (let j = 0; j <= seg; j++) {
    heights.push([]);
    for (let i = 0; i <= seg; i++) {
      const lx = (i / seg - 0.5) * 2 * radius, lz = (j / seg - 0.5) * 2 * radius;
      const ang = Math.atan2(lz, lx);
      // Irregular footprint: the envelope radius breathes with angle so
      // ranges interlock instead of reading as separate round hills.
      const wob = 1 + (valueNoise(Math.cos(ang) * 1.8 + seed, Math.sin(ang) * 1.8, seed) - 0.5) * 0.42;
      const d = Math.hypot(lx, lz) / (radius * wob);
      const env = Math.pow(HP.clamp(1 - d * d, 0, 1), 1.3);
      const ridge = ridgedFbm(lx * 0.0038 + seed, lz * 0.0038 - seed, seed);
      const detail = ridgedFbm(lx * 0.014 - seed, lz * 0.014 + seed, seed + 31, 3);
      const spur = 0.84 + 0.28 * Math.sin(ang * 6 + ridge * 5 + seed);
      const h = height * env * (0.14 + 0.92 * ridge + 0.16 * detail) * spur - 22;
      heights[j].push(h);
      verts.push(cx + lx, h, cz + lz);
    }
  }
  const cell = 2 * radius / seg;
  for (let j = 0; j <= seg; j++) for (let i = 0; i <= seg; i++) {
    const h = heights[j][i];
    const hx = heights[j][Math.min(seg, i + 1)] - heights[j][Math.max(0, i - 1)];
    const hz = heights[Math.min(seg, j + 1)][i] - heights[Math.max(0, j - 1)][i];
    const slope = Math.hypot(hx, hz) / (2 * cell);
    const frac = HP.clamp(h / height, 0, 1);
    const grain = hash2(i * 3, j * 3, seed + 7);
    const band = 0.5 + 0.5 * Math.sin(h * 0.055 + grain * 2.4);   // strata
    if (frac > 0.56 && slope < 0.85)
      c.copy(snow).lerp(scree, HP.clamp((0.78 - frac) * 2.4, 0, 0.6));
    else if (slope > 0.6) {
      c.copy(rockLow).lerp(rockHigh, frac);
      if (band > 0.72) c.lerp(strata, 0.45);
    } else if (frac > 0.36) {
      c.copy(scree).lerp(rockHigh, HP.clamp((frac - 0.36) * 1.7, 0, 1));
      if (band < 0.3) c.lerp(strata, 0.35);
    } else {
      // Pine foothills with dry clearings and rock outcrops.
      c.copy(pine).lerp(pineDry, grain * 0.75);
      c.lerp(rockLow, HP.clamp(frac * 1.9 + slope * 0.55 - 0.22, 0, 1));
      if (grain > 0.86) c.lerp(scree, 0.5);
    }
    c.multiplyScalar(tint * (0.9 + grain * 0.2));
    cols.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    idxArr.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  geo.setIndex(idxArr); geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    vertexColors: true, flatShading: true, roughness: 0.96 }));
}

HP.buildHeadlands = function (scene, rng) {
  const group = new THREE.Group();
  // Far shore north of Gullrest: overlapping ridged peaks closing the
  // horizon the player flies toward for the last three letters.
  for (let i = 0; i < 7; i++) {
    const x = -2400 + i * 800 + (rng() - 0.5) * 260;
    const z = -5680 - Math.abs(i - 3) * 110 - rng() * 220;
    group.add(mountainMesh(x, z, 1020 + rng() * 260, 470 + rng() * 170, 31 + i * 7, 1.08));
  }
  // Second, higher row behind for aerial depth.
  for (let i = 0; i < 5; i++) {
    const x = -2000 + i * 1000 + (rng() - 0.5) * 300;
    group.add(mountainMesh(x, -6520 - rng() * 240, 1180 + rng() * 280,
      660 + rng() * 210, 97 + i * 11, 0.98));
  }
  // Side ranges east and west along the whole route.
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (2550 + rng() * 700), z = -350 - i * 560 - rng() * 240;
    group.add(mountainMesh(x, z, 820 + rng() * 300, 430 + rng() * 210, 53 + i * 9, 0.96));
  }
  // Rocky islets mid-sea so the middle distance is never empty water.
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1;
    group.add(mountainMesh(side * (1250 + rng() * 450), -600 - i * 520 - rng() * 200,
      300 + rng() * 140, 120 + rng() * 90, 71 + i * 5, 1.02));
  }
  [[820, -430, 330, 155], [1180, -1020, 300, 130], [-1080, -780, 260, 110],
   [920, -1560, 280, 120], [-980, -1900, 300, 125]].forEach(([x, z, r, h], i) =>
    group.add(mountainMesh(x, z, r, h, 131 + i * 7, 1.02)));
  scene.add(group);
  return group;
};


HP.buildWorld = function (scene) {
  const rng = HP.makeRng(191219);
  HP._windmills = [];
  HP.buildSkyDome(scene);
  HP.buildSea(scene);
  HP.buildHeadlands(scene, rng);
  HP.ISLANDS.forEach((isl, i) => HP.buildIsland(scene, isl, rng, i));
  // Six lighthouses guarding the route.
  [[-330, -350, 24], [640, -900, 28], [-560, -1500, 30],
   [-420, -2220, 26], [880, -2920, 24], [-760, -4000, 28]
  ].forEach(([x, z, y]) => HP.buildLighthouse(scene, x, z, y));
  const runway = HP.buildRunway(scene, HP.ISLANDS[12], false);
  // Two emergency strips: land, patch the hull, pay height to leave again.
  HP.buildRunway(scene, { x: 180, z: -1180, r: 205, h: 118, strip: true }, true);
  HP.buildRunway(scene, { x: 300, z: -3200, r: 175, h: 70, strip: true }, true);
  HP.buildCloudsAndStorms(scene, rng);
  const thermals = HP.buildThermals(scene);
  const rings = HP.buildRings(scene);
  const birds = HP.buildBirds(scene, rng);
  const sun = new THREE.DirectionalLight(0xffc98a, 2.15);
  sun.position.set(-1100, 520, -1500); scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xe8b8e0, 0x2e4a72, 1.75));
  const fill = new THREE.DirectionalLight(0xffd8c8, 1.25);
  fill.position.set(800, 700, 1100); scene.add(fill);
  const rim = new THREE.DirectionalLight(0x7ef0c9, 0.45);
  rim.position.set(400, 300, -2400); scene.add(rim);
  return { runway, rings, birds, thermals, windmills: HP._windmills };
};

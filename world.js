import { passPose } from "./events.js";
import { drivers } from "./applicants.js";
import { createEffects } from "./effects.js";
import * as T from "./three.module.min.js";
import { RoundedBoxGeometry } from "./rounded.js";
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(54, 9 / 16, 0.1, 100),
  render = new T.WebGLRenderer({
    antialias: true,
    canvas: document.querySelector("canvas"),
  });
render.setSize(810, 1440, false);
render.shadowMap.enabled = true;
render.shadowMap.type = T.PCFShadowMap;
render.shadowMap.autoUpdate = false;
const { sin, cos, PI } = Math,
  v = (...a) => new T.Vector3(...a);
const group = (p, x = 0, y = 0, z = 0) => {
  let o = new T.Group();
  p.add(o);
  o.position.set(x, y, z);
  return o;
};
const mats = new Map(),
  shapes = new Map();
function mesh(p, g, c, x, y, z) {
  if (!mats.has(c))
    mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.66 }));
  const o = new T.Mesh(g, mats.get(c));
  p.add(o);
  o.position.set(x, y, z);
  return o;
}
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 14, 10),
  tube = new T.CylinderGeometry(1, 1, 1, 20);
function box(p, c, x, y, z, w, h, d, r = 0) {
  let k = [w, h, d, r].join();
  if (r && !shapes.has(k)) shapes.set(k, new RoundedBoxGeometry(w, h, d, 1, r));
  let o = mesh(p, r ? shapes.get(k) : cube, c, x, y, z);
  if (!r) o.scale.set(w, h, d);
  return o;
}
function orb(p, c, x, y, z, a, b = a, d = a) {
  let o = mesh(p, ball, c, x, y, z);
  o.scale.set(a, b, d);
  return o;
}
function cyl(p, c, x, y, z, a, b) {
  let o = mesh(p, tube, c, x, y, z);
  o.scale.set(a, b, a);
  return o;
}
function batch(p) {
  p.updateWorldMatrix(true, true);
  let inv = p.matrixWorld.clone().invert(),
    sets = new Map();
  p.traverse((o) => {
    if (
      !o.isMesh ||
      o.userData.keep ||
      o.material.transparent ||
      o.material.isMeshBasicMaterial ||
      o.material.map ||
      o.isInstancedMesh
    )
      return;
    let a = sets.get(o.geometry) || [];
    a.push(o);
    sets.set(o.geometry, a);
  });
  for (let [geo, a] of sets) {
    if (a.length < 2) continue;
    let m = new T.InstancedMesh(geo, white, a.length);
    a.forEach((o, i) => {
      m.setMatrixAt(i, inv.clone().multiply(o.matrixWorld));
      m.setColorAt(i, o.material.color);
      o.removeFromParent();
    });
    p.add(m);
  }
}
const white = new T.MeshStandardMaterial({ roughness: 0.66 }),
  ink = 0x132546,
  milk = 0xfff6dc,
  gold = 0xffb617,
  red = 0xf02b42,
  blue = 0x1557c7;
const colors = [
  0x14bba2, 0xff426e, 0xffad0e, 0x4579ff, 0xb774ee, 0x9ad930, 0xf15522,
];
function sign(p, str, x, y, z, w, h, bg = "#123461", fg = "#fff8de") {
  let c = document.createElement("canvas");
  c.width = 640;
  c.height = Math.round((640 * h) / w);
  let a = c.getContext("2d");
  a.fillStyle = bg;
  a.fillRect(0, 0, c.width, c.height);
  a.textAlign = "center";
  a.textBaseline = "middle";
  a.font =
    "900 " +
    Math.floor(Math.min(c.height * 0.77, 950 / str.length)) +
    "px Nunito, Arial";
  a.fillStyle = fg;
  a.fillText(str, 320, c.height * 0.55, 610);
  let tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  let o = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: tex }),
  );
  o.position.set(x, y, z);
  p.add(o);
  return o;
}
const sun = new T.DirectionalLight(0xfff2d9, 2.15),
  ambient = new T.HemisphereLight(0xfffaff, 0xffded0, 1.85);
sun.position.set(-6, 13, 5);
scene.add(sun, ambient);
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
Object.assign(sun.shadow.camera, {
  left: -12,
  right: 12,
  top: 12,
  bottom: -12,
  near: 0.1,
  far: 48,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.00038;
sun.shadow.normalBias = 0.026;
sun.shadow.radius = 2.2;
const shadowMat = new T.MeshBasicMaterial({
  color: 0x111630,
  opacity: 0.25,
  transparent: true,
  depthWrite: false,
});
function shade(p, x, z, w, d) {
  let o = new T.Mesh(ball, shadowMat);
  o.scale.set(w, 0.014, d);
  o.position.set(x, 0.023, z);
  p.add(o);
}
const snowWhite = 0xf5fbff,
  cyan = 0x4ef6ff,
  steel = 0x53637c;
function rover(root, i) {
  let r = group(root),
    paint = [0xff6817, 0x1b9eff, 0xffc336, 0xf33d66][i % 4];
  box(r, ink, 0, 0.64, 0, 1.59, 0.5, 2.37, 0.21);
  box(r, snowWhite, 0, 0.84, 0, 1.72, 0.49, 2.46, 0.19);
  box(r, paint, 0, 1.05, 0.71, 1.37, 0.15, 1, 0.064);
  box(r, ink, 0, 0.824, 1.226, 1.44, 0.292, 0.12, 0.061);
  for (let s of [-1, 1]) {
    box(r, cyan, s * 0.441, 0.846, 1.298, 0.452, 0.1, 0.045);
    for (let z of [-0.941, 0, 0.941]) {
      for (let k = 0; k < 3; k++)
        cyl(
          r,
          [0x20273c, steel, paint][k],
          s * (1.01 + k * 0.113),
          0.435,
          z,
          [0.422, 0.329, 0.192][k],
          [0.44, 0.255, 0.094][k],
        ).rotation.z = PI / 2;
    }
    box(r, paint, s * 0.875, 1.033, -0.32, 0.18, 0.34, 1.61, 0.071);
    box(r, ink, s * 0.627, 1.33, -0.911, 0.38, 1.31, 0.33, 0.095);
    cyl(r, cyan, s * 0.63, 1.94, -0.914, 0.151, 0.213);
    cyl(r, ink, s * 0.433, 0.721, -1.222, 0.263, 0.26).rotation.x = PI / 2;
    cyl(r, cyan, s * 0.433, 0.721, -1.357, 0.191, 0.054).rotation.x = PI / 2;
  }
  cyl(r, steel, 0.81, 1.856, -0.99, 0.03, 1.72);
  orb(r, red, 0.81, 2.76, -0.99, 0.093);
  batch(r);
  return r;
}
const helmets = [],
  hats = [];
function helmet(head, n, off) {
  const h = group(head),
    trim = off ? gold : [0xff762d, 0x29bce0, 0xfb5380, 0xffbc39][n % 4];
  // Open shell, gold pressure seal and a transparent curved visor.
  const shell = mesh(
    h,
    new T.SphereGeometry(0.734, 32, 20, 0, PI * 2, 0.887, PI - 0.887),
    snowWhite,
    0,
    0,
    0,
  );
  shell.rotation.x = PI / 2;
  shell.scale.z = 1.045;
  shell.material = shell.material.clone();
  shell.material.side = T.DoubleSide;
  for (let i = 0; i < 2; i++) {
    let rim = mesh(
      h,
      new T.TorusGeometry(i ? 0.569 : 0.612, i ? 0.032 : 0.066, 10, 40),
      i ? trim : snowWhite,
      0,
      0,
      i ? 0.523 : 0.466,
    );
    rim.scale.y = 1.01;
  }
  const glass = mesh(
    h,
    new T.SphereGeometry(0.778, 36, 16, 0, PI * 2, 0, 0.87),
    cyan,
    0,
    0,
    0,
  );
  glass.rotation.x = PI / 2;
  glass.material = new T.MeshPhongMaterial({
    color: 0xb2edff,
    transparent: true,
    opacity: 0.105,
    shininess: 48,
    depthWrite: false,
  });
  glass.renderOrder = 3;
  for (let s of [-1, 1]) {
    cyl(h, steel, s * 0.71, 0, 0, 0.244, 0.108).rotation.z = PI / 2;
    cyl(h, trim, s * 0.777, 0, 0, 0.187, 0.05).rotation.z = PI / 2;
    cyl(h, snowWhite, s * 0.812, 0, 0, 0.108, 0.036).rotation.z = PI / 2;
  }
  let glint = mesh(
    h,
    new T.TorusGeometry(0.478, 0.022, 6, 16, 0.56),
    milk,
    0,
    0,
    0.637,
  );
  glint.rotation.z = 1.67;
  orb(h, 0xffffff, 0.368, 0.247, 0.654, 0.033);
  if (off) {
    cyl(h, steel, 0.699, 0.417, 0, 0.025, 0.63);
    orb(h, red, 0.699, 0.764, 0, 0.084);
  }
  helmets.push(h);
}
const donuts = [],
  suits = [];
const complexions = [
  0xffc58b, 0xffd29a, 0x975035, 0xffad67, 0x713b30, 0xe49253, 0xffcf9e,
];
const ring = (parent, color, x, y, z, r, tube) =>
  mesh(parent, new T.TorusGeometry(r, tube, 7, 24), color, x, y, z);
function hairStyle(hat, style, hair, accent) {
  const tuft = (x, y, z, r, h, d) => orb(hat, hair, x, y, z, r, h, d);
  box(hat, hair, 0, 0.07, -0.315, 0.99, 0.805, 0.34, 0.155);
  if (style !== 1 && style !== 5)
    box(hat, hair, 0, 0.396, 0, 1.01, 0.232, 0.89, 0.116);
  for (const side of [-1, 1])
    box(hat, hair, side * 0.44, 0.238, 0.012, 0.115, 0.227, 0.72, 0.055);
  switch (style) {
    case 0: // swept fringe and a high bun
      tuft(0.04, 0.63, -0.19, 0.266, 0.245, 0.245);
      tuft(-0.17, 0.36, 0.365, 0.352, 0.139, 0.146).rotation.z = 0.29;
      tuft(0.285, 0.366, 0.35, 0.225, 0.13, 0.134).rotation.z = -0.34;
      for (const side of [-1, 1])
        orb(
          hat,
          accent,
          0.068 + side * 0.098,
          0.554,
          0.11,
          0.122,
          0.089,
          0.068,
        ).rotation.z = side * 0.26;
      orb(hat, gold, 0.068, 0.55, 0.17, 0.05);
      break;
    case 1: // knitted cap
      orb(hat, accent, 0, 0.443, -0.025, 0.55, 0.295, 0.504);
      box(hat, accent, 0, 0.387, 0, 1.09, 0.195, 0.982, 0.09);
      box(hat, milk, 0.253, 0.38, 0.491, 0.166, 0.104, 0.016, 0.008);
      orb(hat, milk, 0, 0.755, -0.04, 0.126);
      break;
    case 2: // curls
      for (let j = 0; j < 10; j++)
        tuft(
          0.404 * cos((j * PI) / 5),
          0.434 + 0.039 * sin(j * 4),
          0.344 * sin((j * PI) / 5),
          0.19,
          0.185,
          0.171,
        );
      for (let j = -1; j <= 1; j++)
        tuft(j * 0.229, 0.569, 0, 0.227, 0.196, 0.245);
      break;
    case 3: // high swept quiff
      for (let j = -2; j <= 2; j++)
        tuft(
          j * 0.168,
          0.467 - 0.046 * j,
          0.253,
          0.161,
          0.209,
          0.245,
        ).rotation.z = 0.74;
      break;
    case 4: // twin puffs and bands
      for (let s of [-1, 1]) {
        orb(hat, accent, 0.443 * s, 0.43, -0.11, 0.128);
        tuft(0.571 * s, 0.553, -0.15, 0.259, 0.244, 0.239);
        tuft(0.213 * s, 0.341, 0.359, 0.26, 0.123, 0.122).rotation.z =
          -s * 0.31;
      }
      break;
    case 5:
      box(hat, accent, 0, 0.393, 0, 1.034, 0.157, 0.931, 0.078);
      orb(hat, accent, 0, 0.427, 0, 0.534, 0.268, 0.47);
      box(
        hat,
        accent,
        0.036,
        0.35,
        0.429,
        1.016,
        0.079,
        0.544,
        0.039,
      ).rotation.z = -0.068;
      orb(hat, milk, 0, 0.505, 0.464, 0.102, 0.098, 0.024);
      orb(hat, accent, 0, 0.706, 0, 0.052);
      break;
    case 6:
      for (let s of [-1, 1])
        box(hat, hair, 0.467 * s, 0.006, -0.05, 0.173, 0.831, 0.836, 0.085);
      for (let j = -2; j <= 2; j++)
        box(
          hat,
          hair,
          j * 0.173,
          0.326,
          0.376,
          0.195,
          0.177 + 0.032 * (j % 2),
          0.172,
          0.068,
        );
      box(
        hat,
        gold,
        -0.368,
        0.25,
        0.475,
        0.169,
        0.044,
        0.03,
        0.014,
      ).rotation.z = 0.42;
  }
}
function person(p, n, off = false) {
  const legs = [],
    a = group(p),
    style = (n + 6) % 7,
    skin = off ? 0xffc44d : complexions[(n - 1) % 7],
    shirt = off
      ? blue
      : [0x00b59a, 0x554ac9, 0xff8828, 0xea4143, 0x21a4e7, 0x395bc2, 0xf6549b][
          style
        ],
    hair = off
      ? ink
      : [0x552531, 0x482225, 0x321c24, 0xffac27, 0x231925, 0x9f4026, 0x502f78][
          style
        ],
    accent = [0xff5276, 0xff8f21, 0x2856a4, milk, 0xff609f, 0x0cab90, gold][
      style
    ];
  box(a, shirt, 0, 0.76, 0, 0.74, 0.7, 0.44, 0.08);
  const jacket = group(a);
  for (let s of [-1, 1]) {
    legs.push(box(a, ink, 0.19 * s, 0.26, 0, 0.32, 0.49, 0.38, 0.055));
    box(a, shirt, s * 0.48, 0.84, 0, 0.23, 0.45, 0.4, 0.065);
    box(a, skin, s * 0.48, 0.57, 0.07, 0.23, 0.25, 0.35, 0.075);
    box(
      jacket,
      off ? gold : accent,
      s * 0.478,
      0.711,
      0,
      0.244,
      0.071,
      0.414,
      0.031,
    );
    if (off) {
      box(jacket, ink, s * 0.451, 1.05, 0, 0.26, 0.076, 0.4, 0.03);
      box(jacket, gold, s * 0.469, 1.058, 0.199, 0.098, 0.052, 0.026);
      box(
        jacket,
        milk,
        s * 0.103,
        1.016,
        0.232,
        0.172,
        0.116,
        0.043,
        0.018,
      ).rotation.z = s * 0.42;
    } else if (style % 3 === 0) {
      box(jacket, accent, s * 0.249, 0.903, 0.231, 0.09, 0.354, 0.045, 0.022);
      orb(jacket, gold, s * 0.249, 0.923, 0.26, 0.032);
    } else if (style % 3 === 1) {
      box(jacket, milk, s * 0.15, 0.91, 0.243, 0.028, 0.224, 0.032, 0.014);
      orb(jacket, milk, s * 0.15, 0.795, 0.245, 0.03);
    }
  }
  if (!off) {
    if (style % 3 === 0)
      box(jacket, accent, 0, 0.728, 0.23, 0.637, 0.322, 0.049, 0.024);
    else if (style % 3 === 1)
      box(jacket, accent, 0, 1.016, 0.031, 0.845, 0.14, 0.532, 0.068);
    else
      for (let j = 0; j < 2; j++)
        box(
          jacket,
          j ? accent : milk,
          0,
          0.831 + j * 0.126,
          0.222,
          0.688,
          0.106,
          0.028,
          0.012,
        );
  }
  batch(jacket);
  const head = group(a, 0, 1.49, 0);
  if (!off)
    head.scale.set(
      [1, 0.974, 1.015, 0.944, 0.957, 1.028, 0.978][style],
      style % 2 ? 1.033 : 0.984,
      1,
    );
  box(head, skin, 0, 0, 0, 0.93, 0.88, 0.8, 0.174);
  const glasses = !off && (style === 1 || style === 4),
    gap = off ? 0.176 : [0.18, 0.18, 0.164, 0.159, 0.182, 0.167, 0.19][style];
  const eyes = group(head, 0, 0.005, 0);
  for (let s of [-1, 1]) {
    const x = gap * s;
    orb(head, skin, 0.458 * s, -0.034, 0, 0.077, 0.112, 0.086);
    if (!off && style % 3 === 0)
      orb(head, gold, 0.477 * s, -0.12, 0.047, 0.037);
    orb(eyes, 0x21172b, x, 0, 0.407, 0.058, 0.079, 0.024);
    orb(eyes, milk, x - 0.013, 0.027, 0.429, 0.019);
    orb(eyes, 0xbb8964, x + 0.011, -0.037, 0.428, 0.012);
    if (glasses) {
      ring(head, style === 4 ? gold : ink, x, 0.005, 0.444, 0.137, 0.017);
      box(head, ink, s * 0.367, 0.021, 0.392, 0.117, 0.029, 0.092, 0.012);
    }
    box(
      head,
      off ? ink : hair,
      x,
      0.18 + (style === 3 && s === 1 ? 0.036 : 0),
      0.405,
      0.151,
      off ? 0.043 : 0.033,
      0.028,
      0.013,
    ).rotation.z = s * (off ? 0.149 : style === 5 ? 0.11 : -0.108);
    if (!off) {
      orb(
        head,
        [0xea9164, 0xed9472, 0xb66247, 0xef804c, 0x974c40, 0xcf7344, 0xf79580][
          style
        ],
        s * 0.267,
        -0.106,
        0.399,
        0.065,
        0.03,
        0.009,
      );
      if (style === 0 || style === 3)
        for (let j = 0; j < 3; j++)
          orb(
            head,
            0xaa5b31,
            s * (0.209 + j * 0.049),
            -0.091 + 0.025 * (j % 2),
            0.409,
            0.012,
          );
    }
  }
  if (glasses) box(head, ink, 0, 0.024, 0.44, 0.083, 0.024, 0.027, 0.01);
  if (!off && [0, 2, 5].includes(style)) {
    orb(head, 0x502034, 0, -0.176, 0.404, 0.12, 0.071, 0.016);
    box(head, milk, 0, -0.142, 0.418, 0.195, 0.048, 0.016, 0.008);
    orb(head, 0xff6c7e, 0, -0.215, 0.417, 0.07, 0.024, 0.007);
  } else {
    let smile = mesh(
      head,
      new T.TorusGeometry(style === 3 ? 0.095 : 0.119, 0.02, 7, 19, 2.17),
      0x391c27,
      style === 3 ? 0.03 : 0,
      -0.089,
      0.404,
    );
    smile.rotation.z = -2.66 + (style === 3 ? 0.21 : 0);
  }
  eyes.removeFromParent();
  batch(head);
  head.add(eyes);
  batch(eyes);
  const hat = group(head);
  hats.push(hat);
  if (off) {
    box(hat, ink, 0, 0.365, 0, 1.004, 0.158, 0.871, 0.077);
    cyl(hat, 0x184691, 0, 0.54, 0, 0.579, 0.231);
    cyl(hat, ink, 0, 0.466, 0, 0.589, 0.126);
    cyl(hat, gold, 0, 0.442, 0, 0.592, 0.03);
    box(hat, ink, 0, 0.369, 0.361, 0.995, 0.09, 0.536, 0.043);
    orb(hat, gold, 0, 0.535, 0.579, 0.11, 0.121, 0.031);
    orb(hat, ink, 0, 0.539, 0.61, 0.062, 0.072, 0.014);
    orb(hat, gold, 0, 0.539, 0.627, 0.032);
    box(a, red, 0, 0.817, 0.254, 0.107, 0.467, 0.055, 0.021);
    box(a, gold, 0.233, 0.901, 0.24, 0.128, 0.127, 0.05, 0.024);
    box(a, ink, -0.232, 0.893, 0.241, 0.162, 0.071, 0.049, 0.018);
    box(a, milk, -0.232, 0.893, 0.27, 0.11, 0.019, 0.01);
  } else hairStyle(hat, style, hair, accent);
  batch(hat);
  let suit = group(a);
  suits.push(suit);
  box(suit, 0xeaf6ff, 0, 0.78, 0, 0.82, 0.73, 0.55, 0.09);
  box(suit, blue, 0, 0.85, 0.3, 0.41, 0.28, 0.06);
  for (let s of [-1, 1])
    box(suit, 0xeaf6ff, s * 0.51, 0.8, 0, 0.26, 0.52, 0.46, 0.09);
  helmet(head, n, off);
  for (let s of [-1, 1])
    legs.push(box(suit, 0xf8fbff, 0.19 * s, 0.26, 0, 0.35, 0.52, 0.41, 0.075));
  let snack = group(a, 0.47, 1.025, 0.54);
  donuts.push(snack);
  mesh(snack, new T.TorusGeometry(0.19, 0.095, 8, 18), 0xcb7127, 0, 0, 0);
  mesh(snack, new T.TorusGeometry(0.19, 0.08, 8, 18), 0xff599a, 0, 0, 0.055);
  for (let j = 0; j < 8; j++)
    box(
      snack,
      j % 2 ? milk : gold,
      0.19 * cos(j * 0.785),
      0.19 * sin(j * 0.785),
      0.136,
      0.06,
      0.024,
      0.02,
    ).rotation.z = j;
  suit.visible = snack.visible = false;
  return { a, head, suit, snack, legs, eyes };
}
let cars = [];
function car(i) {
  const root = group(scene),
    body = group(root);
  const col = [
    0xff3469, 0x8658eb, 0x06bba1, 0xff692c, 0xffb400, 0x99ce25, 0x2185ef,
  ][i];
  const retro = i === 0 || i === 6,
    mini = i === 1,
    trail = i === 2 || i === 5,
    race = i === 3,
    taxi = i === 4;
  const trim = trail || race ? ink : milk,
    rim = 0xaac7dd,
    tire = 0x172037;
  const width = mini ? 1.89 : 2.02,
    wheel = trail ? 0.419 : mini ? 0.335 : 0.371,
    deck = trail ? 1.076 : race ? 0.907 : 1.004;
  shade(root, 0, 0, 1.21, 1.58);
  // Body and passenger compartment
  box(body, tire, 0, 0.39, 0, 1.86, 0.29, 2.51, 0.135);
  box(
    body,
    col,
    0,
    (deck + 0.344) / 2,
    0,
    width,
    deck - 0.344,
    2.655,
    mini ? 0.284 : trail ? 0.118 : 0.217,
  );
  box(body, col, 0, deck - 0.014, 0.85, width - 0.124, 0.197, 0.944, 0.097);
  box(body, ink, 0, deck - 0.024, -0.345, 1.741, 0.116, 1.555, 0.054);
  box(body, 0x293552, 0, 1.198, -0.767, 1.548, 0.663, 0.244, 0.12);
  for (let s of [-1, 1]) {
    box(body, trim, s * 0.456, 1.457, -0.757, 0.422, 0.309, 0.211, 0.101);
    box(
      body,
      col,
      s * (width / 2 - 0.092),
      deck + 0.037,
      -0.404,
      0.185,
      0.297,
      1.64,
      0.085,
    );
    box(
      body,
      trim,
      s * (width / 2 - 0.093),
      deck + 0.168,
      -0.407,
      0.192,
      0.044,
      1.64,
      0.021,
    );
    box(body, trim, s * (width / 2), 0.815, -0.235, 0.045, 0.057, 0.29, 0.021);
    box(body, ink, s * 1.005, 1.178, 0.295, 0.232, 0.051, 0.069, 0.022);
    box(body, col, s * 1.107, 1.215, 0.29, 0.211, 0.16, 0.195, 0.074);
    box(body, rim, s * 1.107, 1.222, 0.202, 0.166, 0.11, 0.046, 0.021);
    if (taxi)
      for (let j = -3; j <= 3; j++)
        box(
          body,
          j % 2 ? milk : ink,
          s * 1.014,
          0.923,
          j * 0.122,
          0.026,
          0.124,
          0.122,
        );
    for (let z of [-0.838, 0.838]) {
      const x = s * (width / 2 - 0.057);
      cyl(body, tire, x, wheel, z, wheel, 0.306).rotation.z = PI / 2;
      cyl(
        body,
        retro ? milk : rim,
        x + s * 0.158,
        wheel,
        z,
        wheel * 0.713,
        0.034,
      ).rotation.z = PI / 2;
      cyl(
        body,
        trail ? ink : col,
        x + s * 0.181,
        wheel,
        z,
        wheel * 0.512,
        0.037,
      ).rotation.z = PI / 2;
      cyl(body, rim, x + s * 0.202, wheel, z, wheel * 0.23, 0.045).rotation.z =
        PI / 2;
      // Rounded wheel arch trim
      mesh(
        body,
        new T.TorusGeometry(wheel + 0.022, trail ? 0.066 : 0.04, 6, 18, PI),
        trail ? ink : col,
        x + s * 0.094,
        wheel,
        z,
      ).rotation.y = PI / 2;
    }
    if (i === 6)
      box(body, milk, s * (width / 2), 0.921, 0, 0.033, 0.091, 2.233, 0.016);
    box(body, trim, s * (width / 2), 0.492, 0, 0.102, 0.088, 0.842, 0.04);
    // Raised fenders, chrome bezels and lamps
    let hx = s * (width / 2 - 0.303),
      hy = deck - 0.193;
    if (i === 0 || trail || mini) {
      box(
        body,
        col,
        hx,
        deck - 0.187,
        0.98,
        0.539,
        0.539,
        0.842,
        trail ? 0.128 : 0.243,
      );
      const radius = mini ? 0.176 : 0.193;
      for (const [r, c, z] of [
        [radius + 0.037, trim, 1.377],
        [radius, ink, 1.4],
        [radius - 0.025, 0xfff4a2, 1.42],
      ]) {
        cyl(body, c, hx, hy, z, r, 0.048).rotation.x = PI / 2;
      }
      orb(body, 0xffffff, hx - 0.042, hy + 0.044, 1.448, 0.068, 0.065, 0.015);
    } else {
      for (const [w, h, c, z] of [
        [0.497, 0.213, ink, 1.318],
        [0.421, 0.128, 0xfff3ac, 1.356],
        [0.342, 0.044, 0xffffff, 1.385],
      ])
        box(body, c, hx, hy, z, w, h, 0.067, 0.033).rotation.z =
          s * (race ? 0.224 : 0.036);
    }
    box(body, 0xff8a08, hx, 0.548, 1.356, 0.186, 0.061, 0.069, 0.03);
    box(body, ink, s * 0.709, 0.764, -1.316, 0.413, 0.222, 0.073, 0.036);
    box(body, red, s * 0.709, 0.774, -1.356, 0.354, 0.16, 0.068, 0.033);
    box(body, 0xffbd63, s * 0.793, 0.793, -1.397, 0.102, 0.084, 0.027, 0.013);
  }
  const gy = deck - 0.265;
  box(
    body,
    retro ? rim : ink,
    0,
    gy,
    1.334,
    0.893,
    trail ? 0.442 : 0.327,
    0.085,
    0.042,
  );
  box(body, ink, 0, gy, 1.378, 0.791, trail ? 0.39 : 0.252, 0.054, 0.027);
  if (trail)
    for (let j = -3; j <= 3; j++)
      box(body, col, j * 0.111, gy, 1.415, 0.049, 0.305, 0.042, 0.02);
  else
    for (let j = -1; j <= 1; j++)
      box(
        body,
        race ? 0x436075 : rim,
        0,
        gy + j * 0.063,
        1.412,
        0.684,
        0.021,
        0.037,
        0.01,
      );
  for (const s of [-1, 1]) {
    box(body, trim, 0, 0.422, s * 1.336, width, 0.147, 0.229, 0.073);
    box(body, ink, s * 0.712, 0.43, 1.384, 0.146, 0.184, 0.201, 0.053);
    if (i === 0 || race) {
      box(
        body,
        trim,
        s * 0.133,
        deck + 0.086,
        0.862,
        race ? 0.171 : 0.086,
        0.015,
        0.756,
        0.007,
      );
      box(
        body,
        trim,
        s * 0.133,
        deck - 0.036,
        1.312,
        race ? 0.171 : 0.086,
        0.105,
        0.035,
        0.014,
      );
    }
  }
  box(body, rim, 0, 0.683, -1.352, 0.549, 0.256, 0.058, 0.028);
  box(body, 0xffca39, 0, 0.679, -1.387, 0.491, 0.186, 0.024, 0.011);
  for (let j = -2; j <= 2; j++)
    box(body, ink, j * 0.072, 0.683, -1.405, 0.037, 0.092, 0.015);
  if (i === 6) {
    box(body, milk, 0, 1.089, 0.915, 1.283, 0.035, 0.174, 0.017);
  }
  if (retro || mini) {
    orb(body, gold, 0, gy, 1.446, 0.106, 0.071, 0.026);
    orb(body, col, 0, gy, 1.47, 0.063, 0.037, 0.014);
  }
  if (mini || taxi || i === 6) {
    const top = mini ? 2.679 : 2.546;
    for (let s of [-1, 1]) {
      box(body, col, s * 0.839, 1.754, -0.975, 0.171, 1.592, 0.269, 0.073);
      box(
        body,
        trim,
        s * 0.844,
        1.781,
        0.292,
        0.084,
        1.569,
        0.106,
        0.041,
      ).rotation.x = -0.141;
    }
    box(
      body,
      mini || i === 6 ? milk : col,
      0,
      top,
      -0.365,
      1.938,
      0.216,
      1.743,
      0.107,
    );
    if (taxi) {
      box(body, ink, 0, top + 0.24, -0.039, 0.768, 0.276, 0.364, 0.074);
      sign(
        body,
        "TAXI",
        0,
        top + 0.29,
        0.169,
        0.69,
        0.223,
        "#ffdd4e",
        "#132546",
      );
    }
  } else if (trail) {
    for (let s of [-1, 1])
      cyl(body, ink, s * 0.821, 1.751, -0.769, 0.063, 1.404);
    box(body, ink, 0, 2.444, -0.769, 1.765, 0.135, 0.147, 0.065);
    if (i === 2)
      for (let j = -1; j <= 1; j++)
        cyl(body, 0xffdc7e, 0.279 * j, 2.528, -0.723, 0.102, 0.108).rotation.x =
          PI / 2;
    cyl(body, tire, 0, 1.014, -1.372, 0.364, 0.22).rotation.x = PI / 2;
    cyl(body, rim, 0, 1.014, -1.493, 0.198, 0.041).rotation.x = PI / 2;
  } else if (race) {
    for (let s of [-1, 1])
      box(body, ink, s * 0.586, 1.202, -1.148, 0.106, 0.393, 0.144);
    box(body, ink, 0, 1.395, -1.15, 2.029, 0.112, 0.329, 0.051);
  }
  ring(body, ink, 0, 1.134, 0.348, 0.287, 0.041).rotation.x = -0.361;
  box(body, ink, 0, 1.149, 0.34, 0.577, 0.065, 0.065, 0.03);
  for (let s of [-1, 1]) {
    const arm = box(
      body,
      complexions[i],
      s * 0.365,
      1.166,
      0.183,
      0.154,
      0.153,
      0.368,
      0.074,
    );
    arm.rotation.y = -s * 0.396;
    orb(body, complexions[i], s * 0.286, 1.179, 0.331, 0.102, 0.102, 0.089);
  }
  batch(body);
  const driver = person(root, i + 1);
  driver.a.position.set(0, trail ? 0.565 : 0.524, -0.137);
  driver.a.scale.setScalar(0.88);
  cars.push({ root, driver, body, buggy: rover(root, i) });
}
for (const driver of drivers) car(driver.style);
const station = group(scene, 1.61, 0, -0.06),
  booth = group(station),
  boothBase = booth,
  boothSkins = [booth];
box(booth, milk, 0, 0.12, 0, 2.27, 0.24, 2.15, 0.07);
box(booth, blue, 0, 0.78, 0, 1.93, 1.31, 1.81, 0.055);
box(booth, 0x904531, 0, 1.42, 0.74, 2.08, 0.14, 0.69, 0.044);
box(booth, 0x27446a, 0, 2, -0.83, 1.92, 2, 0.14);
for (let s of [-1, 1]) box(booth, milk, s * 0.91, 2, 0, 0.134, 2.26, 1.84);
box(booth, red, 0, 3.19, 0, 2.34, 0.24, 2.31, 0.062);
box(booth, milk, 0, 3.06, 0, 2.26, 0.09, 2.26);
sign(booth, "TOLL BOOTH", 0, 2.823, 1.01, 1.82, 0.346, "#084196", "#ffdc39");
sign(booth, "★  PATROL  ★", 0, 0.84, 0.92, 1.61, 0.4);
for (let s of [-1, 1])
  cyl(booth, s < 0 ? red : 0x24db67, s * 0.731, 1.557, 0.85, 0.113, 0.142);
batch(booth);
for (let i = 1; i < 4; i++) {
  let b = group(station);
  boothSkins.push(b);
  let wall = [0, 0x009f9a, 0x90442a, 0x233655][i],
    trim = [0, 0xff734b, 0xe33134, cyan][i];
  box(b, wall, 0, 0.72, 0, 1.96, 1.43, 1.79, 0.071);
  box(b, i === 3 ? steel : 0x673b32, 0, 1.42, 0.74, 2.08, 0.14, 0.69, 0.044);
  box(b, ink, 0, 2, -0.83, 1.92, 2, 0.14);
  for (let s of [-1, 1]) {
    box(b, i === 3 ? steel : milk, s * 0.91, 2, 0, 0.134, 2.26, 1.84);
    cyl(b, s < 0 ? red : 0x24db67, s * 0.731, 1.557, 0.85, 0.113, 0.142);
  }
  for (let j = 0; j < 4; j++)
    box(b, j % 2 ? trim : milk, 0, 0.22 + j * 0.09, 0.907, 1.94, 0.075, 0.036);
  if (i === 1) {
    for (let j = -4; j <= 4; j++) {
      box(
        b,
        j % 2 ? milk : trim,
        j * 0.256,
        3.34,
        0,
        0.257,
        0.18,
        2.21,
      ).rotation.x = 0.124;
      orb(b, j % 2 ? milk : trim, j * 0.256, 3.18, 1.09, 0.132, 0.184, 0.088);
    }
  } else if (i === 2) {
    for (let a of [-1, 1]) {
      box(b, wall, a * 0.59, 3.38, 0, 1.43, 0.2, 2.31).rotation.z = -a * 0.44;
      box(
        b,
        snowWhite,
        a * 0.59,
        3.51,
        0,
        1.43,
        0.184,
        2.35,
        0.085,
      ).rotation.z = -a * 0.44;
    }
    for (let j = -4; j <= 4; j++)
      orb(
        b,
        j % 2 ? gold : red,
        j * 0.25,
        3.43 - 0.11 * Math.abs(j),
        1.21,
        0.074,
      );
  } else {
    box(b, steel, 0, 3.18, 0, 2.31, 0.28, 2.22, 0.09);
    box(b, cyan, 0, 3.16, 1.124, 2.14, 0.07, 0.032);
    cyl(b, steel, 0.7, 3.64, 0, 0.044, 0.96);
    orb(b, red, 0.7, 4.13, 0, 0.11);
    for (let s of [-1, 1])
      box(b, cyan, s * 0.91, 2.03, 0.93, 0.058, 0.98, 0.07);
  }
  sign(
    b,
    ["", "PIER PASS", "SKI PATROL", "LUNA • 01"][i],
    0,
    2.814,
    1.04,
    1.89,
    0.36,
    ["", "#006c76", "#9e2836", "#102649"][i],
  );
  sign(
    b,
    ["", "⚓  QUAY", "❄  PASS", "AIRLOCK"][i],
    0,
    0.892,
    0.924,
    1.66,
    0.42,
  );
  batch(b);
}
let cop = person(station, 0, true);
cop.a.position.set(0, 0.74, 0.358);
cop.a.scale.setScalar(0.9);
let pole = group(scene, 0.415, 0.545, 1.68);
const gatePost = box(scene, gold, 0.415, 0.36, 1.68, 0.26, 0.72, 0.275, 0.04);
for (let i = 0; i < 10; i++)
  box(pole, i % 2 ? milk : red, -0.136 - i * 0.271, 0, 0, 0.272, 0.144, 0.14);
batch(pole);

export const towns = ["Bellwick", "Coral Quay", "Frostpine"];
const blocks = [],
  walkers = [],
  lamps = [],
  drifts = [],
  puddles = [],
  floaters = [];

function cone(p, c, x, y, z, r, h, n = 8) {
  return mesh(p, new T.ConeGeometry(r, h, n), c, x, y, z);
}
function light(p, x, y, z, c, size) {
  let o = orb(p, c, x, y, z, size);
  o.material = new T.MeshBasicMaterial({ color: c });
  lamps.push(o);
  return o;
}
function bank(p, x, y, z, w, d, h) {
  let b = orb(p, snowWhite, x, y, z, w, h, d);
  drifts.push([b, h]);
  return b;
}
function cabin(city, x, z, n, alpine) {
  let g = group(city, x, 0, z),
    h = alpine ? 2.68 : 3.4 + (n % 3) * 0.64;
  let c = alpine ? 0x93452f : [0xff9557, 0x58c7b1, 0xffce58, 0xfa858b][n % 4],
    cap = alpine ? snowWhite : [red, 0x144f83, 0x187779][n % 3];
  g.rotation.y = x > 0 ? -0.55 : 0.55;
  box(g, c, 0, h / 2, 0, 3.8, h, 3.6);
  if (alpine)
    for (let j = 0; j < 8; j++)
      box(g, 0xb46a38, 0, 0.33 * j + 0.2, 0, 3.9, 0.23, 3.7);
  box(g, milk, 0, h - 0.13, 0, 4, 0.22, 3.83);
  for (let s of [-1, 1]) {
    let roof = box(g, cap, s * 1.11, h + 0.69, 0, 2.72, 0.29, 4.35);
    roof.rotation.z = -s * 0.61;
    let top = box(g, snowWhite, s * 1.11, h + 0.83, 0, 2.71, 0.12, 4.32);
    top.rotation.z = -s * 0.61;
    drifts.push([top, 0.12]);
    box(g, alpine ? 0x502828 : milk, s * 1.77, h / 2, 1.85, 0.17, h, 0.2);
  }
  box(g, c, 0, h + 0.43, 0, 1.55, 1.32, 3.57);
  box(g, 0x753c39, 1.24, h + 1.42, -0.61, 0.51, 1.42, 0.61);
  box(g, milk, 1.24, h + 2.14, -0.61, 0.67, 0.23, 0.76);
  for (let j = -1; j <= 1; j++) {
    let y = alpine ? 1.41 : h - 1.02;
    box(g, milk, j * 1.09, y, 1.88, 0.83, 1.18, 0.15);
    box(g, alpine ? 0xffba49 : 0x34789d, j * 1.09, y, 1.98, 0.67, 0.97, 0.09);
    for (let a = 0; a < 2; a++)
      box(g, milk, j * 1.09, y, 2.04, a ? 0.7 : 0.066, a ? 0.07 : 1, 0.048);
    if (!alpine) box(g, 0x2a506c, j * 1.1, 0.86, 1.825, 0.9, 1.66, 0.06);
  }
  if (!alpine) {
    for (let j = -4; j <= 4; j++)
      box(
        g,
        j % 2 ? milk : cap,
        j * 0.43,
        1.87,
        2.25,
        0.435,
        0.17,
        1.02,
      ).rotation.x = 0.35;
    sign(
      g,
      ["BAKERY", "BOOKS", "FLOWERS", "CAFÉ"][n % 4],
      0,
      1.58,
      2.74,
      2.14,
      0.47,
      "#7b3042",
    );
  } else
    for (let j = -6; j <= 6; j++)
      orb(
        g,
        [red, gold, cyan][(j + 6) % 3],
        j * 0.35,
        h + 1.41 - Math.abs(j) * 0.236,
        2.21,
        0.088,
      );
}
function pine(p, x, z, h) {
  cyl(p, 0x6f3f29, x, 0.73, z, 0.15, 1.46);
  for (let j = 0; j < 3; j++) {
    let w = h * (0.32 - j * 0.056);
    cone(p, 0x105c61, x, h * (0.37 + j * 0.21), z, w, h * 0.59);
    cone(p, snowWhite, x, h * (0.44 + j * 0.21), z, w * 0.97, h * 0.53);
  }
}
function blossom(p, x, z, n) {
  cyl(p, 0x703a30, x, 1.25, z, 0.155, 2.5);
  for (let j = 0; j < 7; j++) {
    let a = j * 2.4;
    orb(
      p,
      [0xff8fb0, 0xffb2bf, 0xff729a][j % 3],
      x + cos(a) * 0.71,
      2.5 + j * 0.19,
      z + sin(a) * 0.74,
      0.84,
      0.78,
      0.85,
    );
  }
  for (let k = 0; k < 9; k++)
    orb(
      p,
      k % 2 ? 0xffcd36 : 0xff6793,
      x + cos(k) * 0.72,
      0.38,
      z + sin(k) * 0.64,
      0.13,
    );
}
function palm(p, x, z) {
  let g = group(p, x, 0, z);
  g.rotation.z = x > 0 ? 0.12 : -0.12;
  for (let k = 0; k < 10; k++)
    cyl(
      g,
      k % 2 ? 0x965430 : 0xb36a36,
      0,
      0.18 + 0.355 * k,
      0,
      0.19 - k * 0.006,
      0.36,
    );
  for (let j = 0; j < 9; j++) {
    let b = group(g, 0, 3.45, 0);
    b.rotation.y = j * 0.7;
    orb(
      b,
      j % 2 ? 0x1c9c57 : 0x6bc72d,
      0.72,
      0.14,
      0,
      1,
      0.143,
      0.33,
    ).rotation.z = 0.25;
    orb(
      b,
      j % 2 ? 0x1c9c57 : 0x6bc72d,
      1.5,
      0.1,
      0,
      0.62,
      0.105,
      0.28,
    ).rotation.z = -0.55;
  }
  for (let j = 0; j < 4; j++)
    orb(g, 0x8f421f, 0.26 * cos(j * 1.6), 3.28, 0.26 * sin(j * 1.6), 0.19);
}
function balloon(city, x, y, z, c) {
  let g = group(city, x, y, z);
  floaters.push([g, y]);
  for (let j = 0; j < 12; j++)
    orb(
      g,
      j % 2 ? milk : c,
      0.87 * cos((j * PI) / 6),
      0,
      0.87 * sin((j * PI) / 6),
      0.52,
      1.48,
      0.52,
    );
  cone(g, c, 0, -1.37, 0, 0.98, 1.14).rotation.z = PI;
  box(g, 0x9d502c, 0, -2.34, 0, 0.66, 0.49, 0.62);
  for (let s of [-1, 1]) box(g, ink, 0.26 * s, -1.96, 0, 0.038, 0.49, 0.04);
}
function roadway(city, i) {
  const asphalt = [0x575b74, 0xbe8150, 0x455774, 0x878ba3][i],
    edge = [milk, 0xffde8f, 0x9ddfff, cyan][i];
  box(city, asphalt, -3.12, -0.119, -12, 9.18, 0.23, 44);
  if (i === 1)
    for (let j = 0; j < 92; j++)
      box(
        city,
        j % 3 ? 0xcd915b : 0xd79b69,
        -3.12,
        -0.026,
        8 - j * 0.45,
        9.15,
        0.05,
        0.427,
      );
  for (let s of [-1, 1]) {
    let x = -3.12 + s * 4.36;
    box(city, edge, x, 0.012, -13, 0.11, 0.016, 42);
    if (i !== 3) {
      box(
        city,
        i === 2 ? 0xf2faff : i ? 0xe5b47e : 0xf2d5ab,
        x + s * 1.24,
        0.087,
        -15,
        2.32,
        0.19,
        42,
      );
      for (let j = 0; j < 32; j++) {
        box(
          city,
          j % 2 ? edge : [red, 0x944521, 0x447ed7][i],
          x + s * 0.16,
          0.135,
          5 - j * 1.19,
          0.26,
          0.27,
          1.18,
        );
        bank(
          city,
          x - s * 0.13,
          0.09,
          5 - j * 1.19,
          0.47 + (j % 3) * 0.11,
          1,
          0.35 + (j % 5) * 0.06,
        );
      }
    }
    for (let j = 0; j < 12; j++) {
      let z = -2.6 * j - 2;
      if (i !== 3) box(city, edge, -3.12, 0.012, z, 0.12, 0.014, 1.26);
      if (i === 3) {
        box(city, steel, x, 0.26, z, 0.16, 0.56, 0.19);
        box(city, cyan, x, 0.57, z, 0.23, 0.14, 0.24);
      }
      if (i === 1) {
        cyl(city, 0x754027, x + s * 1.6, 0.69, z, 0.153, 1.38);
        cyl(city, milk, x + s * 1.6, 1.32, z, 0.19, 0.22);
      }
    }
    if (i === 1) box(city, milk, x + s * 1.6, 0.93, -15, 0.09, 0.09, 31);
  }
  for (let j = 0; j < (i === 3 ? 0 : 4); j++) {
    let z = -3.4 - j * 7.2;
    box(city, edge, -5.58, 0.021, z, 0.18, 0.02, 1.35);
    for (let s of [-1, 1])
      box(
        city,
        edge,
        -5.58 + s * 0.23,
        0.021,
        z - 0.34,
        0.173,
        0.02,
        0.83,
      ).rotation.y = s * 0.72;
  }
  if (i !== 3) {
    let snow = box(city, 0xe3f4ff, -3.12, 0.001, -12, 9.13, 0.01, 44);
    snow.material = new T.MeshStandardMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      color: 0xe3f4ff,
    });
    drifts.push([snow, 0]);
    for (let j = 0; j < 30; j++) {
      let x = -7.1 + ((j * 2.83) % 7.7),
        z = 4 - j * 1.12;
      let pool = orb(
        city,
        0x96d5ff,
        x,
        0.019,
        z,
        0.36 + (j % 3) * 0.21,
        0.006,
        0.46 + (j % 5) * 0.17,
      );
      pool.material = new T.MeshStandardMaterial({
        color: 0x77c4ef,
        roughness: 0.06,
        transparent: true,
        opacity: 0.58,
      });
      puddles.push(pool);
      bank(city, -3.12, 0.022, z, 0.28, 0.84, 0.14);
    }
  }
}
for (let i = 0; i < 4; i++) {
  let city = group(scene);
  blocks.push(city);
  roadway(city, i);
  if (i !== 3) {
    for (let j = 0; j < 10; j++) {
      let g = group(
        city,
        (j % 2 ? 1 : -1) * (10 + j * 1.26),
        4 + (j % 3) * 1.42,
        -34 - j,
      );
      for (let n = -2; n <= 2; n++)
        orb(
          g,
          snowWhite,
          n * 1.14,
          -0.19 * n * n,
          0,
          1.78,
          1.38 - 0.19 * Math.abs(n),
          1.45,
        );
    }
  }
  if (i === 0) {
    box(city, 0x83c64b, 0, -0.34, -12, 100, 0.51, 90);
    for (let s of [-1, 1])
      for (let j = 0; j < 7; j++) {
        let x = s === 1 ? 5.35 : -11.6,
          z = -3.3 - j * 4.9;
        cabin(city, x, z, j + (s === 1 ? 1 : 0), false);
        if (j % 2 === 0) blossom(city, s === 1 ? 2.66 : -8.93, z - 1.3, j);
        let l = group(city, s === 1 ? 1.74 : -8, 0, z + 1.09);
        cyl(l, ink, 0, 1.38, 0, 0.069, 2.76);
        cyl(l, gold, 0, 2.64, 0, 0.22, 0.1);
        light(l, 0, 2.9, 0, 0xffdd81, 0.246);
        cone(l, ink, 0, 3.22, 0, 0.34, 0.34);
      }
    // Bellwick station spans the avenue. The road continues through a vaulted arch.
    const stone = 0xffedc6,
      brick = 0xd75e43,
      roof = 0x106678,
      deep = 0x113756;
    const hall = group(city, -3.11, 0, -30);
    box(city, 0x575b74, -3.11, -0.125, -40, 9.18, 0.23, 17);
    for (let j = -5; j <= 5; j++) {
      orb(
        city,
        j % 2 ? 0x56a477 : 0x80b76e,
        j * 5.2,
        -1,
        -48 - 2 * cos(j),
        8,
        8 + 2 * cos(3 * j),
        7,
      );
    }
    for (let side of [-1, 1]) {
      const pier = group(hall, side * 5.38, 0, 0);
      box(pier, brick, 0, 3, 0, 3.72, 6, 4, 0.1);
      for (const y of [0.42, 2.97, 5.99])
        box(pier, stone, 0, y, 0, 3.98, 0.29, 4.25, 0.06);
      for (let j = -1; j <= 1; j++) {
        box(pier, stone, j * 1.05, 4.51, 2.06, 0.829, 1.73, 0.14, 0.069);
        box(pier, deep, j * 1.05, 4.51, 2.14, 0.621, 1.44, 0.1, 0.04);
        box(pier, gold, j * 1.05, 4.85, 2.203, 0.423, 0.501, 0.05);
        box(pier, stone, j * 1.05, 4.42, 2.213, 0.624, 0.065, 0.05);
        box(pier, stone, j * 1.05, 4.48, 2.22, 0.054, 1.432, 0.04);
      }
      for (let k = 0; k < 3; k++)
        box(
          pier,
          roof,
          0,
          6.26 + k * 0.243,
          0,
          4.18 - 0.52 * k,
          0.27,
          4.51 - 0.51 * k,
          0.079,
        );
      const spire = group(hall, side * 6.73, 0, 1.17);
      cyl(spire, 0xffba69, 0, 3.64, 0, 0.916, 7.26);
      for (let y of [1, 5.99, 7.22]) cyl(spire, stone, 0, y, 0, 1.024, 0.267);
      cone(spire, roof, 0, 8.56, 0, 1.277, 2.54, 10);
      orb(spire, gold, 0, 9.86, 0, 0.162);
      for (let y = 1.6; y < 6; y += 1.57)
        box(spire, deep, 0, y, 0.91, 0.227, 0.735, 0.059);
      for (let j = 0; j < 3; j++)
        pine(city, -3.11 + side * (4.86 + j * 0.97), -34 - j * 1.81, 5 + j);
    }
    // Radial voussoirs join the stone feet at sidewalk height.
    for (let j = 0; j < 19; j++) {
      const a = ((j + 0.5) * PI) / 19;
      const piece = box(
        hall,
        j === 9 ? gold : j % 2 ? stone : 0xffcf97,
        3.824 * cos(a),
        1.371 + 3.824 * sin(a),
        0,
        0.734,
        j === 9 ? 0.95 : 0.67,
        4.45,
        0.04,
      );
      piece.rotation.z = a - PI / 2;
    }
    for (let side of [-1, 1])
      box(hall, stone, side * 3.83, 0.697, 0, 0.686, 1.417, 4.45, 0.04);
    box(hall, brick, 0, 5.917, 0, 7.562, 1.576, 4.04);
    box(hall, stone, 0, 6.637, 0, 8.163, 0.239, 4.367, 0.08);
    sign(
      hall,
      "B E L L W I C K",
      0,
      5.974,
      2.171,
      5.571,
      0.829,
      "#0b4659",
      "#fff2bd",
    );
    for (let side of [-1, 1]) {
      for (let j = 0; j < 4; j++)
        box(
          hall,
          roof,
          side * 2.564,
          6.843 + j * 0.202,
          0,
          2.726,
          0.226,
          4.497 - j * 0.614,
          0.054,
        );
      for (let j = 0; j < 4; j++)
        orb(hall, 0xffce53, side * (3.127 + 0.967 * j), 5.917, 2.252, 0.104);
    }
    const tower = group(hall, 0, 0, 0.238);
    box(tower, brick, 0, 8.14, 0, 3.355, 3.14, 3.14, 0.089);
    for (let side of [-1, 1])
      box(tower, stone, side * 1.556, 8.14, 1.583, 0.264, 3.103, 0.321, 0.035);
    for (let j = 0; j < 3; j++)
      cyl(
        tower,
        [deep, gold, stone][j],
        0,
        8.137,
        1.774 + j * 0.105,
        1.348 - j * 0.098,
        0.135,
      ).rotation.x = PI / 2;
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6;
      box(
        tower,
        deep,
        0.981 * sin(a),
        8.137 + 0.981 * cos(a),
        2.074,
        0.074,
        j % 3 ? 0.147 : 0.24,
        0.052,
      ).rotation.z = -a;
    }
    for (const a of [-0.974, 1.041])
      box(
        tower,
        deep,
        0.428 * sin(a),
        8.137 + 0.428 * cos(a),
        2.104,
        0.097,
        0.905,
        0.055,
      ).rotation.z = -a;
    orb(tower, gold, 0, 8.137, 2.165, 0.127);
    box(tower, stone, 0, 9.747, 0, 3.883, 0.282, 3.853, 0.05);
    for (let j = 0; j < 3; j++)
      cone(
        tower,
        j === 1 ? 0x0b5169 : roof,
        0,
        10.95 + j * 0.455,
        0,
        3.036 - j * 0.715,
        2.361 - j * 0.371,
        4,
      ).rotation.y = PI / 4;
    cyl(tower, gold, 0, 13.048, 0, 0.069, 1.39);
    box(tower, red, 0.635, 13.379, 0, 1.29, 0.644, 0.096);
    orb(tower, gold, 0, 13.788, 0, 0.126);
    balloon(city, -6.69, 6.86, -17, 0xff436c);
    balloon(city, 4.72, 7.629, -24, 0x187de4);
    for (let j = -10; j <= 10; j++) {
      let y = 3.52 + 0.013 * j * j;
      box(city, ink, j * 0.57, y, -14, 0.61, 0.04, 0.04).rotation.z = j * 0.039;
      cone(
        city,
        [gold, blue, red, milk][(j + 10) % 4],
        j * 0.57,
        y - 0.28,
        -14,
        0.31,
        0.58,
        3,
      ).rotation.z = PI;
    }
  }
  if (i === 1) {
    box(city, 0x0dbfcf, 0, -0.58, -24, 150, 0.44, 122);
    for (let j = 0; j < 180; j++)
      box(
        city,
        j % 2 ? 0x7aeeed : 0x008dc6,
        ((j * 7.37) % 45) - 22,
        -0.338,
        -((j * 3.7) % 52),
        0.62 + (j % 3) * 0.53,
        0.024,
        0.094,
      );
    for (let j = 0; j < 4; j++) {
      let x = j % 2 ? 4.11 : -9.8,
        z = -6 - j * 6;
      orb(city, 0xffdb85, x, -0.55, z, 2.5, 1.1, 3.14);
      if (j !== 1) palm(city, x, z);
    }
    for (let j = 0; j < 4; j++) {
      let g = group(city, j % 2 ? -6.2 : 5.6, 0, -34 - j * 6);
      orb(g, 0x078ea1, 0, -1, 0, 6, 3.25, 5);
      orb(g, 0x39af5a, 0, 1, 0, 4.25, 1.96, 3);
    }
    palm(city, -7.88, -19.25);
    palm(city, 5.05, -12.8);
    let b = group(city, 2.27, 0, -25);
    orb(b, 0xffdb85, 0, -0.48, 0, 3.17, 1.39, 3.22);
    for (let j = 0; j < 5; j++)
      cyl(b, j % 2 ? milk : red, 0, 1.33 + j * 1.34, 0, 1.68 - j * 0.163, 1.36);
    cyl(b, ink, 0, 7.44, 0, 1.63, 0.36);
    light(b, 0, 8.31, 0, 0xffe682, 1.03);
    cone(b, red, 0, 9.64, 0, 1.58, 1.16, 12);
    for (let s of [-1, 1]) box(b, ink, s * 0.82, 8.34, 0.52, 0.1, 1.53, 0.12);
    for (let j = 0; j < 2; j++) {
      let a = group(city, -4.78 - j * 2, 0.19, -36 - j * 5);
      floaters.push([a, -0.16]);
      box(a, red, 0, 0.34, 0, 5, 0.72, 1.5, 0.32);
      cyl(a, ink, 0, 3.8, 0, 0.064, 7.4);
      for (let s of [-1, 1]) {
        let g = new T.BufferGeometry();
        g.setAttribute(
          "position",
          new T.Float32BufferAttribute(
            [0.13 * s, 1, 0, 2.38 * s, 1, 0, 0.13 * s, s > 0 ? 5 : 7.4, 0],
            3,
          ),
        );
        g.computeVertexNormals();
        let sail = mesh(a, g, s > 0 ? gold : milk, 0, 0, 0);
        sail.material = sail.material.clone();
        sail.material.side = T.DoubleSide;
      }
    }
    for (let j = 0; j < 5; j++) {
      let g = group(city, -3 + j * 1.2, 5.7 + sin(j), -23);
      for (let s of [-1, 1])
        orb(g, 0xffffff, s * 0.26, 0, 0, 0.36, 0.064, 0.14).rotation.z =
          s * 0.32;
    }
  }
  if (i === 2) {
    box(city, 0xcfe7ff, 0, -0.22, -12, 120, 0.41, 100);
    for (let j = -5; j <= 5; j++) {
      let h = 10 + 6 * Math.abs(cos(j * 1.32));
      cone(city, 0x5770a9, j * 7, h / 2, -44, 10, h, 7);
      cone(city, 0xf7faff, j * 7, h * 0.794, -44, 4.46, h * 0.45, 7);
    }
    for (let j = 0; j < 11; j++) {
      let x = j % 2 ? 3.26 : -9.2,
        z = -3.1 - j * 2.68;
      pine(city, x, z, 3.7 + (j % 4) * 0.58);
      cabin(city, x + (j % 2 ? 2.6 : -2.6), z - 2, j, true);
    }
    for (let j = 0; j < 8; j++) pine(city, -13 + j * 4.15, -33, 4 + (j % 3));
    for (let j = 0; j < 2; j++) {
      let sn = group(city, j ? 1.95 : -8, 0.22, j ? -8 : -5);
      orb(sn, snowWhite, 0, 0.52, 0, 0.58);
      orb(sn, snowWhite, 0, 1.29, 0, 0.44);
      cyl(sn, red, 0, 0.987, 0, 0.453, 0.18);
      cyl(sn, ink, 0, 1.79, 0, 0.38, 0.37);
      cyl(sn, ink, 0, 1.63, 0, 0.54, 0.079);
      for (let d of [-1, 1]) orb(sn, ink, d * 0.14, 1.36, 0.41, 0.055);
      cone(sn, 0xff651f, 0, 1.25, 0.54, 0.095, 0.38).rotation.x = PI / 2;
    }
    box(city, ink, 0, 6.71, -18, 30, 0.079, 0.084).rotation.z = 0.135;
  }
}

const lunar = blocks[3];
box(lunar, 0x9ca0b4, 0, -0.34, -12, 110, 0.62, 96);
for (let j = 0; j < 95; j++) {
  let x = (j % 2 ? 1 : -1) * (3.55 + ((j * 7.6) % 27)) - (j % 2 ? 0 : 5),
    z = 4 - ((j * 3.7) % 50),
    r = 0.25 + (j % 7) * 0.19;
  if (j % 3 === 0) {
    let rim = mesh(
      lunar,
      new T.TorusGeometry(r, r * 0.18, 6, 18),
      0xbec1ce,
      x,
      -0.03,
      z,
    );
    rim.rotation.x = PI / 2;
    cyl(lunar, 0x585d73, x, -0.02, z, r * 0.9, 0.05);
  } else
    mesh(
      lunar,
      new T.DodecahedronGeometry(r * 0.52),
      j % 2 ? 0x858aa2 : 0xc3c6ce,
      x,
      0,
      z,
    );
}
for (let j = 0; j < 16; j++)
  cone(lunar, 0x646584, -32 + j * 4, 0, -40, 7, 3 + (j % 5), 7);
let rocket = group(lunar, 3.86, 0, -16);
cyl(rocket, snowWhite, 0, 3.1, 0, 1.02, 4.8);
cone(rocket, 0xff5b26, 0, 6.76, 0, 1.02, 2.54, 18);
for (let y of [1.15, 4.96]) cyl(rocket, ink, 0, y, 0, 1.04, 0.35);
for (let s of [-1, 1]) {
  cyl(rocket, 0xff7126, s * 1.29, 1.8, 0, 0.39, 3.1);
  cone(rocket, milk, s * 1.29, 3.86, 0, 0.39, 1.1);
  cyl(rocket, ink, s * 1.29, 0.27, 0, 0.5, 0.54);
}
for (let j = 0; j < 2; j++)
  cyl(
    rocket,
    j ? cyan : ink,
    0,
    3.91,
    1 + j * 0.072,
    0.54 - j * 0.15,
    0.095,
  ).rotation.x = PI / 2;
sign(rocket, "07", 0, 2.62, 1.04, 1, 0.67, "#f2f6ff", "#253666");
for (let j = 0; j < 3; j++) {
  let d = group(lunar, -7.35 + j * 4, 0.1, -30 - (j % 2) * 4);
  orb(d, 0xcce5ff, 0, 0, 0, 2.84, 2.61, 2.84);
  cyl(d, ink, 0, 0.51, 0, 2.93, 0.92);
  for (let k = -2; k <= 2; k++)
    box(
      d,
      cyan,
      k * 0.9,
      0.54,
      Math.sqrt(8.66 - (k * 0.9) ** 2),
      0.61,
      0.4,
      0.19,
    );
}
for (let j = 0; j < 3; j++) {
  let g = group(lunar, 2.62, 0, -4 - j * 4.1);
  cyl(g, steel, 0, 1.47, 0, 0.061, 2.94);
  box(g, 0xf44321, -0.63, 2.43, 0, 1.21, 0.8, 0.048);
  sign(g, "✦", -0.61, 2.45, 0.029, 0.72, 0.65, "#f44321");
}
const earth = group(lunar, -3.28, 6.38, -20);
const disk = document.createElement("canvas");
disk.width = disk.height = 640;
const ctx = disk.getContext("2d");
ctx.translate(320, 320);
ctx.scale(3, 3);
ctx.beginPath();
ctx.arc(0, 0, 100, 0, PI * 2);
ctx.clip();
let ocean = ctx.createLinearGradient(-30, -90, 36, 90);
ocean.addColorStop(0, "#00dbff");
ocean.addColorStop(0.64, "#1261d3");
ocean.addColorStop(1, "#10266b");
ctx.fillStyle = ocean;
ctx.fillRect(-100, -100, 200, 200);
function land(c, pts) {
  ctx.fillStyle = c;
  ctx.beginPath();
  for (let j = 0; j < pts.length; j += 2) ctx.lineTo(pts[j], pts[j + 1]);
  ctx.closePath();
  ctx.fill();
}
land(
  "#36c882",
  [
    -97, -50, -51, -82, -37, -69, -18, -76, -24, -62, -42, -52, -24, -49, -13,
    -57, -7, -42, -20, -36, -17, -30, -31, -21, -37, -8, -45, -14, -54, -10,
    -42, 1, -28, 7, -32, 12, -48, 3, -62, -2, -75, -19, -89, -25,
  ],
);
land(
  "#58d980",
  [
    -37, 4, -24, 3, -10, 12, 1, 16, 7, 27, -4, 35, -7, 49, -18, 58, -23, 74,
    -32, 83, -33, 64, -30, 46, -39, 35, -46, 21,
  ],
);
land(
  "#7be3a6",
  [
    24, -81, 50, -91, 88, -67, 95, -25, 73, -22, 61, -35, 45, -31, 38, -41, 22,
    -32, 16, -41, 24, -49, 15, -57,
  ],
);
land(
  "#66d687",
  [
    33, -27, 48, -31, 67, -21, 78, -14, 101, -6, 84, 21, 72, 24, 60, 45, 51, 48,
    47, 29, 37, 17, 20, 17, 13, 7, 17, -12,
  ],
);
land(
  "#cfebff",
  [
    -106, -60, -64, -85, 1, -105, 64, -97, 27, -78, 13, -81, 7, -62, -5, -57,
    -4, -78, -51, -88,
  ],
);
land("#b4eaff", [-72, 77, -27, 91, 5, 83, 51, 89, 60, 104, -74, 114]);
ctx.rotate(-0.23);
for (let j = 0; j < 28; j++) {
  ctx.beginPath();
  ctx.lineCap = "round";
  ctx.lineWidth = (j % 3) + 1.6;
  ctx.strokeStyle = "#e8ffffcb";
  let x = ((j * 37) % 171) - 99,
    y = -82 + j * 6;
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 13, y - 3, x + 22 + (j % 5) * 3, y + 1);
  ctx.stroke();
}
let shadeEarth = ctx.createRadialGradient(-37, -55, 15, 0, 0, 101);
shadeEarth.addColorStop(0, "#c2ffff34");
shadeEarth.addColorStop(0.65, "#11196008");
shadeEarth.addColorStop(0.95, "#030b4b88");
shadeEarth.addColorStop(1, "#94fdff");
ctx.fillStyle = shadeEarth;
ctx.fillRect(-110, -110, 220, 220);
let earthMap = new T.CanvasTexture(disk);
earthMap.colorSpace = T.SRGBColorSpace;
let globe = new T.Mesh(
  new T.PlaneGeometry(6.62, 6.62),
  new T.MeshBasicMaterial({
    map: earthMap,
    transparent: true,
    depthWrite: false,
  }),
);
earth.add(globe);
for (let j = 0; j < 23; j++) {
  let x = j % 2 ? -3.08 : -7.14,
    z = 4 - j * 1.43,
    r = 0.29 + 0.12 * (j % 3);
  let rim = mesh(
    lunar,
    new T.TorusGeometry(r, 0.086, 6, 16),
    0xb1b3c3,
    x,
    0.038,
    z,
  );
  rim.rotation.x = PI / 2;
  cyl(lunar, 0x4b4f69, x, 0.012, z, r, 0.025);
  for (let k = 0; k < 4; k++)
    mesh(
      lunar,
      new T.DodecahedronGeometry(0.063 + (k % 2) * 0.067),
      k % 2 ? 0x9696ac : 0x525677,
      x + cos(k) * r * 1.45,
      0.078,
      z + sin(k) * r * 1.53,
    );
}
for (let j = 0; j < 115; j++)
  for (let x of [-6.59, -4.59, -1.83, 0.17])
    box(
      lunar,
      0x656882,
      x,
      0.008,
      4 - j * 0.29,
      0.354,
      0.012,
      0.112,
    ).rotation.y = j % 2 ? 0.21 : -0.21;
for (let j = 0; j < 410; j++)
  orb(
    lunar,
    j % 2 ? 0x60657f : 0xc7c8de,
    ((j * 2.8457) % 9) - 7.66,
    0.006,
    6 - ((j * 0.713) % 28),
    0.026 + (j % 5) * 0.013,
    0.01,
    0.039,
  );

const lift = group(blocks[2]);
for (let j = 0; j < 3; j++) {
  let a = group(lift, (j - 1) * 6, 0, 0);
  box(a, ink, 0, -0.44, 0, 0.086, 1, 0.13);
  box(a, red, 0, -1.54, 0, 2.03, 1.57, 1.49, 0.24);
  box(a, 0x163453, 0, -1.37, 0, 2.09, 0.76, 1.53, 0.15);
  for (let s of [-1, 1])
    box(a, 0x73d9f7, s * 0.433, -1.35, 0.782, 0.76, 0.58, 0.05, 0.06);
  box(a, milk, 0, -0.76, 0, 2.12, 0.17, 1.57, 0.08);
}
const starGeo = new T.BufferGeometry(),
  pts = [];
for (let i = 0; i < 1900; i++)
  pts.push(Math.random() * 80 - 40, Math.random() * 26, -48);
starGeo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
const stars = new T.Points(
  starGeo,
  new T.PointsMaterial({ color: 0xeafaff, size: 0.102, fog: false }),
);
scene.add(stars);
// Continuous ground and distant neighborhoods behind the return lane.
for (let i = 0; i < 4; i++) {
  const city = blocks[i];
  const green =
    i === 2 ? 0xe4f0ff : i === 1 ? 0x19977e : i === 3 ? 0x656687 : 0x6cb34e;
  for (let j = -9; j <= 9; j++) {
    const x = j * 3.7,
      z = -43 - Math.abs(j % 3) * 2.7,
      h = 3.2 + 1.88 * cos(j * 1.95) + 0.42 * (j % 3);
    orb(city, green, x, -0.8, z, 6.4, h + 1.95, 6.5);
    if (i === 0 || i === 2) {
      const color =
        i === 2
          ? 0x75503b
          : [0xe8a65f, 0xdd7165, 0xffd9a1, 0x49aea1][(j + 12) % 4];
      const height = 2.6 + 1.68 * (1 + sin(j * 1.7));
      box(city, color, x, height / 2, -38, 3.57, height, 4);
      cone(
        city,
        i === 2 ? snowWhite : 0x84412e,
        x,
        height + 0.65,
        -38,
        2.72,
        1.65,
        4,
      ).rotation.y = PI / 4;
      for (let k = -1; k <= 1; k++)
        box(
          city,
          0xffdf8d,
          x + k * 0.89,
          height - 0.92,
          -35.96,
          0.51,
          0.68,
          0.08,
        );
    }
  }
  if (i === 1) {
    orb(city, 0xebc684, -3.1, -0.96, -33.9, 12, 1.1, 6);
    for (let j = -3; j <= 3; j++) {
      const x = -3.25 + 3.07 * j;
      const hut = group(city, x, 0, -34.8 + sin(j) * 0.44);
      box(
        hut,
        [0xed7466, 0xf7b329, 0x04baa7][(j + 3) % 3],
        0,
        1.43,
        0,
        2.82,
        2.85,
        3.4,
      );
      cone(hut, 0xac5e2e, 0, 3.62, 0, 2.6, 1.68, 4).rotation.y = PI / 4;
      box(hut, 0x365778, 0, 1, 1.73, 0.89, 2, 0.09);
      for (let side of [-1, 1])
        box(hut, milk, side * 0.94, 1.71, 1.74, 0.51, 0.8, 0.099);
    }
    for (let j = 0; j < 8; j++) {
      const z = -4 - j * 3.62;
      cyl(city, 0x925137, -7.99, 0.61, z, 0.148, 1.31);
      cyl(city, milk, -7.99, 1.31, z, 0.179, 0.148);
      if (j % 2 === 0) orb(city, 0xffdc75, -7.99, 1.53, z, 0.164);
    }
    box(city, milk, -7.99, 0.91, -16.7, 0.085, 0.083, 25.52);
  }
  if (i === 3) {
    for (let j = 0; j < 4; j++) {
      let mast = group(city, -7.9, 0, -8 - j * 5);
      cyl(mast, steel, 0, 0.98, 0, 0.064, 1.96);
      let array = group(mast, 0, 1.95, 0);
      array.rotation.set(-0.53, 0.49, 0);
      box(array, steel, 0, 0, 0, 1.98, 1.07, 0.13);
      for (let k = 0; k < 6; k++)
        box(
          array,
          0x1857be,
          ((k % 3) - 1) * 0.63,
          k < 3 ? 0.251 : -0.251,
          0.086,
          0.576,
          0.431,
          0.06,
        );
    }
  }
  if (i === 0 || i === 2) {
    for (let j = 0; j < 6; j++) {
      let x = -7.99,
        z = -3.44 - j * 4.27;
      box(city, 0x754025, x, 0.41, z, 0.51, 0.45, 1.49);
      for (let k = 0; k < 4; k++)
        orb(
          city,
          i === 2 ? 0xdbeafe : 0x388f39,
          x,
          0.69,
          z - 0.52 + k * 0.33,
          0.31,
        );
      if (i === 0)
        for (let k = 0; k < 6; k++)
          orb(
            city,
            k % 2 ? red : gold,
            x + 0.06,
            0.97,
            z - 0.56 + 0.21 * k,
            0.105,
          );
    }
  }
}
// An arch frames the road at ground level and masks the distant spawn point.
for (let i = 1; i < 3; i++) {
  const city = blocks[i],
    c = [0xb97349, 0x157c89, 0x673b27, steel][i],
    accent = [milk, 0xffcf51, snowWhite, cyan][i];
  for (let x of [-7.55, 1.32]) {
    box(city, c, x, 2.09, -26, 0.4, 4.18, 0.54);
    box(city, accent, x, 4.26, -26, 0.58, 0.21, 0.7);
    for (let y of [0.48, 0.86, 3.24])
      box(city, accent, x, y, -26, 0.44, 0.168, 0.56);
  }
  box(city, c, -3.11, 3.89, -26, 9.23, 0.87, 0.53);
  box(city, accent, -3.11, 4.41, -26, 9.53, 0.17, 0.64);
  sign(
    city,
    [
      "B E L L W I C K",
      "C O R A L   Q U A Y",
      "F R O S T P I N E",
      "L U N A   B A S E",
    ][i],
    -3.11,
    3.926,
    -25.714,
    7.51,
    0.729,
    ["#883b3d", "#006975", "#284e60", "#173460"][i],
  );
}

for (let i = 0; i < 20; i++) {
  let w = person(scene, i + 13);
  walkers.push(w);
  w.a.scale.setScalar(0.705);
  shade(w.a, 0, 0, 0.58, 0.38);
}
for (let o of [
  ...drifts.map((a) => a[0]),
  ...floaters.map((a) => a[0]),
  lift,
  earth,
])
  o.traverse((a) => (a.userData.keep = true));
for (let b of blocks) batch(b);

const rain = new T.InstancedMesh(
  cube,
  new T.MeshBasicMaterial({
    color: 0xeaf7ff,
    transparent: true,
    opacity: 0.79,
  }),
  720,
);
rain.frustumCulled = false;
scene.add(rain);
let drops = Array.from({ length: 720 }, () => [
  Math.random() * 16 - 8,
  Math.random() * 13,
  Math.random() * 23 - 17,
]);

const fog = new T.Fog(0x6ccafa, 12, 48);
scene.fog = fog;
scene.background = fog.color;
let clock = 0,
  pan = 0,
  shadowTick = 0;
scene.traverse((o) => {
  if (o.isMesh && !o.material.transparent && !o.material.map && o !== rain) {
    o.castShadow = true;
    o.receiveShadow = true;
  }
});
const windowLight = new T.PointLight(0xffd093, 0, 9, 1.4);
windowLight.position.set(0.28, 3.4, 3.32);
scene.add(windowLight);
const skyCanvas = document.createElement("canvas");
skyCanvas.width = 4;
skyCanvas.height = 512;
const skyContext = skyCanvas.getContext("2d"),
  sky = new T.CanvasTexture(skyCanvas);
sky.colorSpace = T.SRGBColorSpace;
scene.background = sky;
const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
const clamp = (n) => Math.max(0, Math.min(1, n));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const celestial = orb(scene, 0xffffff, -7, 6, -27, 1.38);
celestial.material = new T.MeshBasicMaterial({ color: 0xffed93, fog: false });
let lastSky = "";
const effects = createEffects({
  T,
  scene,
  cam,
  render,
  group,
  box,
  orb,
  mesh,
  cyl,
  cone,
  ring,
  sign,
  batch,
});

function blink(t, seed) {
  const phase = (t + seed * 0.537) % (3.81 + seed * 0.13);
  return 0.09 + 0.91 * smooth(Math.abs(phase - 0.088) / 0.083);
}
export function draw(s, dt) {
  if (s.launch) {
    effects.launch(s.launch);
    return;
  }
  clock += dt;
  let t = s.elapsed ?? clock,
    idx = s.space ? 3 : s.town;
  blocks.forEach((b, i) => {
    b.visible = i === idx && !(s.blast >= 1.12 && s.blast < 5.76);
  });
  floaters.forEach(
    ([o, y], i) => (o.position.y = y + 0.16 * sin(t * 0.84 + i)),
  );
  lift.position.set(6 * sin(0.19 * t), 6.71 + 0.81 * sin(0.19 * t), -18);
  lift.rotation.z = 0.135;
  let phase = s.finaleAge ? 0.5 : (s.phase ?? 0),
    day = cos(phase * 2 * PI),
    night = s.space ? 1 : smooth(0.45 - day * 1.46),
    warm = s.space ? 0 : 1 - smooth(Math.abs(day) * 2.6);
  let snow = !s.space && s.type === "snow",
    rainy = !s.space && ["storm", "rain"].includes(s.type),
    storm = rainy && s.type === "storm";
  let flash = storm && t % 6.35 < 0.14 ? 2.8 : 0;
  let top = mix(
    [0x167bfa, 0x008ada, 0x337ae1, 0x020416][idx],
    0x130c3e,
    night,
  ).lerp(new T.Color(0x8f4fc1), warm);
  let bottom = mix(
    [0x9deaff, 0x83f4fa, 0xd1f0ff, 0x14143a][idx],
    0x313d89,
    night,
  ).lerp(new T.Color(0xff953c), warm);
  if (s.space) {
    top.set(0x010315);
    bottom.set(0x11113b);
  }
  if (snow || rainy) {
    let gray = new T.Color(snow ? 0xb1bfd7 : 0x525e78).multiplyScalar(
      1 - 0.76 * night,
    );
    top.lerp(gray, 0.74);
    bottom.lerp(gray, 0.74);
  }
  const burn = s.blast
    ? smooth((s.blast - 0.6) / 0.82) * (1 - smooth((s.blast - 5.51) / 0.49))
    : 0;
  if (burn) {
    top.lerp(new T.Color(0x241936), burn);
    bottom.lerp(new T.Color(0xff7331), burn);
  }
  let key = top.getHexString() + bottom.getHexString();
  if (key !== lastSky) {
    let g = skyContext.createLinearGradient(0, 0, 0, 197);
    g.addColorStop(0, top.getStyle());
    g.addColorStop(1, bottom.getStyle());
    skyContext.fillStyle = g;
    skyContext.fillRect(0, 0, 4, 512);
    sky.needsUpdate = true;
    lastSky = key;
  }
  fog.color.copy(bottom);
  fog.near = s.space ? 33 : idx === 0 ? 27 : 15;
  fog.far = s.space ? 88 : idx === 0 ? 88 : 68;
  celestial.visible = !s.blast && !s.space && !snow && !rainy && idx !== 0;
  celestial.material.color.set(night > 0.5 ? 0xf6fbff : 0xffed93);
  celestial.position.set(-5.39, 5.55 + Math.abs(day) * 2.28, -26);
  stars.visible = night > 0.6 && !snow && !rainy;
  stars.material.size = s.space ? 0.137 : 0.099;
  windowLight.intensity = s.space ? 3.5 : night * 8 + warm * 2;
  sun.intensity =
    flash + (s.space ? 2.28 : (rainy || snow ? 1 : 2.28) * (1 - 0.69 * night));
  ambient.intensity = s.space ? 1.48 : 1.52 - 0.36 * night;
  sun.color.copy(
    mix(0xfff3de, 0x8fbaff, night).lerp(new T.Color(0xff9d44), warm),
  );
  ambient.color.copy(mix(0xffffff, s.space ? 0xc2d4ff : 0x8496f2, night));
  ambient.groundColor.set(night > 0.65 ? 0xc7c2ff : 0xffdecf);
  render.shadowMap.needsUpdate = shadowTick++ % 3 === 0;
  let depth = s.depth || 0;
  drifts.forEach(([b, h]) => {
    b.visible = depth > 0.001;
    if (h) b.scale.y = depth * h;
    else b.material.opacity = depth * 0.69;
  });
  puddles.forEach((b) => {
    b.visible = s.wet > 0.01;
    b.scale.x = (s.wet || 0) * 0.79;
    b.scale.z = (s.wet || 0) * 1.33;
  });
  suits.forEach((o) => (o.visible = s.space));
  helmets.forEach((o) => (o.visible = s.space));
  hats.forEach((o) => (o.visible = !s.space));
  donuts.forEach((o) => (o.visible = s.donut));
  boothSkins.forEach((b, i) => (b.visible = i === idx));
  boothBase.visible = idx === 0;
  rain.visible = (snow || rainy) && !s.blast;
  if (rain.visible) {
    let mat = new T.Matrix4();
    drops.forEach(([x, y, z], i) =>
      rain.setMatrixAt(
        i,
        mat
          .makeScale(snow ? 0.048 : 0.015, snow ? 0.053 : 0.32, 0.019)
          .setPosition(
            x + (snow ? 0.46 * sin(t + y) : 0),
            13 - ((y + t * (snow ? 2 : 12)) % 13),
            z,
          ),
      ),
    );
    rain.instanceMatrix.needsUpdate = true;
  }
  walkers.forEach(({ a, head, legs }, i) => {
    a.visible =
      !s.blast && i < (s.evacuated ? s.population : s.population + 15);
    const side = i % 2,
      coming = Math.floor(i / 2) % 2 === 0;
    const speed = s.space ? 0.57 : 0.88,
      dist = (Math.floor(i / 2) * 2.73 + t * speed) % 27.3;
    const z = coming ? -31.1 + dist : -3.8 - dist;
    const stride = sin(t * speed * 6.4 + i);
    legs.forEach((leg, j) => {
      let phase = (j % 2 ? 1 : -1) * stride;
      leg.position.z = 0.129 * phase;
      leg.rotation.x = -0.41 * phase;
      leg.position.y = 0.26 + 0.044 * Math.max(0, phase);
    });
    head.rotation.y = 0.17 * sin(t * 1.4 + i);
    let x = side ? (coming ? -8.52 : -9.19) : coming ? 1.81 : 2.34;
    if (s.space) x = side ? (coming ? -8.52 : -9.3) : coming ? 1.78 : 2.97;
    a.position.set(x, (s.space ? 0 : 0.175) + 0.012 * Math.abs(stride), z);
    a.rotation.y = coming ? 0 : PI;
  });
  let f = s.leave || 0,
    exit = !s.ok && f > 0,
    angle = PI * smooth(f / 0.54),
    run = clamp((f - 0.54) / 0.46),
    gone = 20 * run ** 1.32;
  let leader;
  cars.forEach(({ root, driver, body, buggy }, carIndex) => {
    const i = s.order ? s.order.indexOf(carIndex) : carIndex;
    root.visible = i < s.count && !(s.blast >= 1.12 && s.blast < 5.76);
    body.visible = !s.space;
    buggy.visible = s.space;
    let z = -i * 3.32 + (i > 0 ? 3.32 * smooth((f - 0.38) / 0.62) : 0),
      x = -0.83,
      turn = 0;
    if (!i) {
      if (s.ok) z += f * 10;
      else {
        x -= 2.38 * (1 - cos(angle));
        z += 2.38 * sin(angle) - gone;
        turn = -angle;
      }
    }
    if (s.pass) {
      const pose = passPose(i, s.pass);
      x += pose.x;
      z = -3.32 * pose.slot;
      turn = pose.yaw;
      if (i === s.pass.to) leader = { x, z };
    }
    root.position.set(x, 0.015 + sin(t * 3 + i) * 0.012, z);
    root.rotation.y = turn;
    driver.head.rotation.y = i
      ? 0.15 * sin(t + i)
      : (s.space ? 0.19 : 0.42) * (1 - f);
    driver.eyes.scale.y = blink(t, i);
    driver.head.rotation.x = 0.065 * sin(t * 5 + i);
  });
  pole.rotation.z = -1.53 * Math.min(1, f * 9, (1 - f) * 6);
  cop.head.rotation.y = (s.space ? -0.22 : -0.54) + 0.15 * sin(t * 2);
  cop.eyes.scale.y = blink(t, 8);
  cop.head.rotation.x = 0.09 * sin(t * (s.talk ? 12 : 2));
  pan += (Number(s.queueView) - pan) * Math.min(1, dt * 3);
  let follow = exit ? smooth(f / 0.28) * (1 - smooth((f - 0.77) / 0.23)) : 0;
  let shift = follow * (3.06 + 1.72 * smooth((f - 0.3) / 0.32));
  cam.position.set(
    -0.04 - shift,
    3.97 + pan * 1.52 + follow * 3.06,
    10.97 + follow * 2.46 - follow * gone * 0.51,
  );
  cam.lookAt(-0.04 - shift, 1.59, -0.29 - pan * 1.4 - follow * gone * 0.82);
  gatePost.visible =
    station.visible =
    pole.visible =
      !(s.blast >= 1.12 && s.blast < 5.76);
  if (leader) {
    const p = s.pass.progress;
    const cut = smooth(p / 0.17) * smooth((1 - p) / 0.17);
    const focus = (-3.32 * (s.pass.from + s.pass.to)) / 2;
    const z = focus * 0.64 + leader.z * 0.36;
    const height = 10 + Math.max(0, s.pass.from - s.pass.to - 1) * 1.56;
    cam.position.lerp(v(-3.87, height, z + 5.83), cut);
    cam.lookAt(-0.04 - 2.21 * cut, 1.59 - 0.64 * cut, -0.29 + (z + 0.29) * cut);
  }
  effects.draw(s, t, leader);
  render.render(scene, cam);
}

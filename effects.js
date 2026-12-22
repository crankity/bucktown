const { sin, cos, PI } = Math,
  tau = PI * 2;
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const rand = (i) => Math.abs(sin(i * 37.813 + 1.7) * 758.32) % 1;

export function createEffects({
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
}) {
  const cream = 0xfff6dc,
    red = 0xf33244,
    gold = 0xffb021,
    blue = 0x215eb7,
    ink = 0x10233e;
  const colors = [red, 0xff5699, 0xffdf58, 0x36e8cd, 0x67b5ff, 0xaa7bff];
  const glow = (object, color, opacity = 1) => {
    object.material = new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      fog: false,
    });
    return object;
  };
  const pad = new T.Scene(),
    eye = new T.PerspectiveCamera(47, 9 / 16, 0.1, 220);
  const key = new T.DirectionalLight(0xfff2da, 2.6);
  key.position.set(-4, 8, 6);
  pad.add(key, new T.HemisphereLight(0xdcf5ff, 0x876d91, 1.9));
  const gradient = new T.ShaderMaterial({
    uniforms: { alt: { value: 0 } },
    vertexShader:
      "varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,1.,1.);}",
    fragmentShader: `varying vec2 p;uniform float alt;
 void main(){vec3 sky=mix(vec3(.97,.66,.39),vec3(.04,.24,.71),smoothstep(.04,.97,p.y));
 vec3 space=mix(vec3(.15,.052,.46),vec3(.002,.005,.06),p.y);
 gl_FragColor=vec4(mix(sky,space,smoothstep(.0,1.,alt+p.y*.25)),1.);
 #include <colorspace_fragment>
 }`,
    depthWrite: false,
  });
  const backdrop = new T.Mesh(new T.PlaneGeometry(2, 2), gradient);
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -100;
  pad.add(backdrop);
  const fixed = group(pad),
    rocket = group(pad);
  cyl(fixed, 0x435278, 0, -0.38, 0, 4.55, 0.74);
  cyl(fixed, 0x263355, 0, 0.025, 0, 3.485, 0.101);
  for (let j = 0; j < 24; j++) {
    const a = (tau * j) / 24;
    box(
      fixed,
      j % 2 ? gold : ink,
      sin(a) * 3.72,
      0,
      cos(a) * 3.72,
      0.948,
      0.127,
      0.401,
      0.045,
    ).rotation.y = a;
  }
  for (let s of [-1, 1]) {
    let truss = group(fixed, 3.116 * s, 0, -1.96);
    for (let x of [-0.37, 0.37])
      box(truss, ink, x, 3.54, 0, 0.117, 7.08, 0.326);
    for (let j = 0; j < 9; j++) {
      box(truss, red, 0, 0.41 + j * 0.736, 0, 1.036, 0.123, 0.23).rotation.z =
        j % 2 ? 0.806 : -0.806;
      box(truss, cream, 0, 0.774 + j * 0.736, 0, 0.906, 0.098, 0.284);
    }
    orb(truss, red, 0, 7.188, 0, 0.162);
    for (let j = 0; j < 9; j++) {
      const x = s * (1 + j * 1.31);
      box(
        fixed,
        0x7287b3,
        x,
        0,
        -8 - j * 0.21,
        1.16,
        2 + rand(j + s) * 6,
        1.73,
      );
      orb(fixed, 0x528a70, x, 0, -14, 3.54, 3 + rand(j) * 4, 2.83);
    }
  }
  box(fixed, 0x657985, 0, -0.91, 0, 94, 1, 94);
  batch(fixed);
  // Ceramic fuselage, painted nose cone, riveted observation window and booster pods.
  cyl(rocket, 0xf4fbff, 0, 3.592, 0, 1.098, 4.965);
  orb(rocket, red, 0, 6.051, 0, 1.097, 1.68, 1.097);
  for (const [y, r, h, c] of [
    [1.044, 1.159, 0.438, ink],
    [1.55, 1.114, 0.515, red],
    [1.918, 1.108, 0.105, gold],
    [5.91, 1.126, 0.205, red],
    [5.676, 1.112, 0.082, blue],
  ])
    cyl(rocket, c, 0, y, 0, r, h);
  for (let j = 0; j < 3; j++)
    cyl(
      rocket,
      [ink, gold, 0x183973][j],
      0,
      4.466,
      1.058 + 0.073 * j,
      0.669 - 0.085 * j,
      0.121,
    ).rotation.x = PI / 2;
  orb(rocket, 0x4fcffe, 0, 4.47, 1.24, 0.459, 0.46, 0.13);
  orb(rocket, 0xeaffff, -0.129, 4.61, 1.357, 0.147, 0.091, 0.03).rotation.z =
    0.626;
  for (let j = 0; j < 8; j++)
    orb(
      rocket,
      cream,
      sin((j * PI) / 4) * 0.594,
      4.466 + cos((j * PI) / 4) * 0.594,
      1.197,
      0.038,
    );
  sign(
    rocket,
    "B T   •   0 1",
    0,
    3.203,
    1.128,
    1.568,
    0.388,
    "#153267",
    "#ffedbe",
  );
  for (let s of [-1, 1]) {
    cyl(rocket, 0xe8f1ff, s * 1.314, 2.232, 0, 0.427, 2.907);
    orb(rocket, red, s * 1.314, 3.691, 0, 0.428, 0.771, 0.428);
    cyl(rocket, blue, s * 1.314, 1.637, 0, 0.437, 0.637);
    box(
      rocket,
      red,
      s * 1.762,
      1.589,
      0,
      0.627,
      2.153,
      0.426,
      0.16,
    ).rotation.z = -s * 0.302;
  }
  for (let x of [-1.314, 0, 1.314]) {
    const r = x ? 0.429 : 0.8;
    mesh(
      rocket,
      new T.CylinderGeometry(r * 0.67, r, 0.687, 24),
      ink,
      x,
      0.543,
      0,
    );
    cyl(rocket, 0x536787, x, 0.252, 0, r * 1.041, 0.19);
  }
  batch(rocket);
  const jets = [];
  for (let x of [-1.314, 0, 1.314]) {
    const jet = group(rocket, x, 0.18, 0);
    for (let i = 0; i < 3; i++) {
      const flame = glow(
        cone(
          jet,
          cream,
          0,
          -1.5 + i * 0.347,
          0,
          0.793 - i * 0.189,
          3.21 - i * 0.711,
          19,
        ),
        [0xff6019, 0xffc13d, 0xfffbc4][i],
        [0.53, 0.84, 1][i],
      );
      flame.rotation.x = PI;
      flame.renderOrder = i + 2;
    }
    jets.push(jet);
  }
  const smoke = Array.from({ length: 39 }, (_, i) =>
    orb(pad, [0xffe7c2, 0xd6dcf5, 0xfff5ea][i % 3], 0, 0, 0, 1),
  );
  const clouds = group(pad);
  for (let j = 0; j < 16; j++) {
    let c = group(
      clouds,
      (j % 2 ? 1 : -1) * (4 + rand(j) * 5),
      6 + j * 1.94,
      -7 - rand(j) * 7,
    );
    for (let k = -2; k <= 2; k++)
      orb(c, 0xfff4e8, k * 1.047, -k * k * 0.24, 0, 1.68, 1.259, 1.7);
  }
  batch(clouds);
  const streaks = Array.from({ length: 90 }, () =>
    glow(orb(pad, cream, 0, 0, 0, 1), 0xe6f5ff),
  );
  function launch(t) {
    const flight = Math.max(0, t - 0.82),
      h = flight * flight * 4.28;
    const high = ease((t - 1.17) / 2.2);
    gradient.uniforms.alt.value = high;
    rocket.position.set(0.09 * sin(t * 8) * high, h, 0.023 * cos(t * 12));
    rocket.rotation.y = 0.16 * sin(t * 1.76);
    rocket.rotation.z = -0.148 * ease((t - 2.39) / 1.4);
    const zoom = ease(t / 1.76),
      bank = ease((t - 2) / 1.75);
    eye.position.set(
      4.56 * (1 - zoom) - 2.47 * bank,
      4.38 + h + 2.1 * (1 - zoom) - 3.25 * bank,
      14.421 + zoom * 1.49 + bank * 1.41,
    );
    eye.lookAt(0, h + 4.37 - 1.063 * zoom, 0);
    jets.forEach((o, j) => {
      const size = (j === 1 ? 1 : 0.512) * ease(t / 0.78);
      o.scale.set(
        size,
        size * (1.1 + 0.12 * sin(48 * t + j) + 0.91 * zoom),
        size,
      );
    });
    smoke.forEach((o, i) => {
      const age = (t * 0.741 + rand(i)) % 1;
      const a = i * 2.4,
        r = age * 4.3;
      o.position.set(cos(a) * r, 0.27 + age * age * 1.342, sin(a) * r);
      o.scale.setScalar(
        (0.54 + rand(i * 2) * 0.88) * Math.sin(age * PI) * ease(t / 0.74),
      );
    });
    streaks.forEach((o, j) => {
      const a = rand(j),
        y = (((rand(j * 3) + 1 - t * 0.095 - h * 0.009) % 1) + 1) % 1;
      o.position.set(
        (j % 2 ? 1 : -1) * (1.6 + a * 8),
        h + 31 * y - 13,
        -10 + rand(j + 7) * 12,
      );
      o.scale.set(
        0.027 + rand(3 * j) * 0.015,
        0.031 + bank * bank * rand(j + 7) * 1.34,
        0.022,
      );
      o.material.opacity = high;
    });
    render.render(pad, eye);
  }
  // A rolling cloud with hot undersides and a cooler ash cap.
  const ruins = group(scene);
  box(ruins, 0x503947, 0, -0.29, -12, 110, 0.53, 130);
  box(ruins, 0x453945, -3.11, -0.116, -13, 9.16, 0.226, 48);
  const crater = group(ruins, -1.42, 0.04, -8.15);
  for (let j = 0; j < 6; j++) {
    const band = cyl(
      crater,
      [0x351f2d, 0x733534, 0xc74223, 0xff7a1a, 0x722c2b, 0x2e1d2d][j],
      0,
      j * 0.029,
      0,
      5.7 - j * 0.78,
      0.057,
    );
    band.scale.z *= 0.863;
  }
  for (let j = 0; j < 120; j++) {
    const a = j * 2.4,
      r = 5.2 + rand(j) * 5.3;
    const scale = 0.22 + rand(j + 91) * 1.41;
    const rubble = box(
      ruins,
      [0x49333b, 0x7b5353, 0x4e414a, 0xa76e4b][j % 4],
      r * cos(a) - 1.42,
      0.106,
      -8.15 + sin(a) * r,
      scale,
      scale * 0.874,
      scale * 1.53,
    );
    rubble.rotation.set(a, 0.17 * j, j * 0.773);
    if (j % 4 === 1)
      box(
        ruins,
        0xff742a,
        rubble.position.x,
        0.321,
        rubble.position.z,
        0.159,
        0.69,
        0.149,
      ).rotation.z = sin(j);
  }
  for (let j = 0; j < 31; j++) {
    const x = -27 + j * 1.8;
    const y = 1.2 + rand(j + 513) * 6;
    const wall = group(ruins, x, 0, -23 - 5 * rand(j));
    wall.rotation.z = 0.137 * sin(j * 3.42);
    box(wall, 0x392f40, 0, y * 0.5, 0, 1.865, y, 2.95);
    for (let k = 0; k < 5; k++) {
      box(
        wall,
        ink,
        k * 0.372 - 0.76,
        y,
        0.942,
        0.069,
        0.518 + 0.848 * rand(j * k),
        0.091,
      );
      if (k < y - 1)
        box(
          wall,
          rand(j * k) > 0.76 ? 0xff8527 : ink,
          0.21 * cos(k),
          0.832 + k,
          1.49,
          0.525,
          0.482,
          0.06,
        );
    }
  }
  batch(ruins);
  const fire = group(scene, -1.42, 0, -8.15);
  const heat = { value: 1 },
    clock = { value: 0 };
  const plume = new T.ShaderMaterial({
    uniforms: { heat, clock },
    vertexShader: `varying vec3 n; varying vec3 p;uniform float clock;
 void main(){
 vec3 q=position;
 float fold=sin(q.x*7.+clock)*sin(q.y*6.+clock)*sin(q.z*7.);
 q*=1.+fold*.098;
 n=normalMatrix*normal;p=(modelMatrix*vec4(q,1.)).xyz;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
 }`,
    fragmentShader: `varying vec3 p;varying vec3 n;uniform float heat;uniform float clock;
 void main(){
 vec3 N=normalize(n);
 float cloud=sin(3.7*p.x+clock)*sin(3.1*p.y-2.*clock)*sin(3.*p.z)+.36*sin(7.*p.y+clock+p.x);
 float h=heat-.31*N.y+.11*cloud-.068*max(0.,p.y-5.)+.045*N.x;
 vec3 a=mix(vec3(.042,.024,.068),vec3(.24,.153,.194),smoothstep(-.6,.2,h));
 a=mix(a,vec3(.81,.082,.016),smoothstep(.14,.44,h));
 a=mix(a,vec3(1.,.323,.008),smoothstep(.43,.67,h));
 a=mix(a,vec3(1.,.879,.132),smoothstep(.66,.93,h));
 a=mix(a,vec3(1.,.994,.842),smoothstep(.96,1.27,h));
 a+=vec3(1.,.362,.082)*pow(1.-max(0.,N.z),3.)*.51*max(heat,.13);
 gl_FragColor=vec4(a,1.);
 #include <colorspace_fragment>
 }`,
  });
  const ashGeo = new T.IcosahedronGeometry(1, 5);
  function billow() {
    const m = new T.Mesh(ashGeo, plume);
    fire.add(m);
    return m;
  }
  const crown = Array.from({ length: 42 }, billow),
    column = Array.from({ length: 28 }, billow),
    dust = Array.from({ length: 38 }, billow);
  const waves = [0, 1, 2].map(() => {
    const o = glow(ring(fire, cream, 0, 0, 0, 1, 0.021), 0xffd477, 0.85);
    o.rotation.x = PI / 2;
    return o;
  });
  const sparks = Array.from({ length: 86 }, (_, j) =>
    glow(orb(fire, gold, 0, 0, 0, 1), j % 3 ? 0xffb71a : 0xfff6b3),
  );
  const core = glow(orb(fire, cream, 0, 1, 0, 1), 0xffed83);
  const lamp = new T.PointLight(0xff762b, 0, 36, 1.2);
  fire.add(lamp);
  const meteor = group(fire);
  orb(meteor, ink, 0, 0, 0, 0.505, 1.096, 0.505);
  cyl(meteor, red, 0, -0.24, 0, 0.501, 0.28);
  for (let j = 0; j < 4; j++) {
    const a = (j * PI) / 2;
    box(
      meteor,
      red,
      cos(a) * 0.399,
      0.891,
      sin(a) * 0.399,
      0.63,
      0.661,
      0.106,
      0.037,
    ).rotation.y = -a;
  }
  const trail = glow(cone(meteor, gold, 0, 2.8, 0, 0.367, 3.859, 14), 0xffce46);
  const shadow = glow(ring(fire, red, 0, 0.055, 0, 1, 0.064), red);
  shadow.rotation.x = -PI / 2;
  function detonate(time) {
    ruins.visible = time >= 1.12 && time < 5.76;
    fire.visible = time > 0;
    if (!time) return;
    const u = Math.max(0, time - 0.58),
      expand = ease(u / 0.84),
      dissipate = 1 - ease((time - 4.23) / 1.72);
    const framing = ease(time / 0.6) * (1 - ease((time - 5.18) / 0.82));
    const shake = 0.15 * Math.exp(-u * 2.5) * expand;
    cam.position.lerp(
      new T.Vector3(
        -1.4 + shake * sin(u * 83),
        7.55 + shake * cos(u * 51),
        16.7,
      ),
      framing,
    );
    const target = new T.Vector3(-0.04, 1.59, -0.29);
    target.lerp(
      new T.Vector3(-1.4, 3.71 + 1.9 * ease(u / 1.8), -8.15),
      framing,
    );
    cam.lookAt(target);
    meteor.visible = shadow.visible = !u;
    meteor.position.set(
      2.5 * (1 - time / 0.58),
      1 + 15 * (1 - (time / 0.58) ** 1.65),
      0,
    );
    meteor.rotation.z = -0.19;
    shadow.scale.setScalar(0.65 + 1.27 * clamp(time / 0.58));
    const size = (0.25 + 0.75 * expand) * Math.sqrt(dissipate);
    const top =
      1.05 +
      6.42 * (1 - Math.exp(-u * 1.52)) +
      u * 0.477 +
      3 * ease((time - 4.36) / 1.48);
    const rise = ease(u / 0.284);
    clock.value = u * 1.89;
    heat.value = 1.345 * Math.exp(-u * 0.49) - 0.036 * u;
    lamp.position.y = top * 0.63;
    lamp.intensity = u ? 628 * Math.exp(-u * 1.5) : 0;
    core.scale.setScalar(u ? Math.min(5.3, u * 19) * Math.exp(-u * 0.89) : 0);
    core.material.opacity = 1 - ease(u / 1.41);
    crown.forEach((o, j) => {
      const a = j * 2.4 + 0.182 * u;
      const outer = j < 23;
      let radius = (outer ? 3.59 : 1.93) * expand * (1 + 0.058 * u);
      const r = rise * size * (outer ? 1.42 : 2.11) * (0.76 + 0.51 * rand(j));
      o.position.set(
        radius * cos(a),
        top +
          (outer ? -0.65 : 0.14) +
          0.52 * sin(j * 22 + u) +
          1.28 * rand(j * 3),
        radius * sin(a),
      );
      o.rotation.z = a + 0.17 * u;
      o.scale.set(r * 1.15, r, 1.15 * r);
    });
    column.forEach((o, j) => {
      const f = (j + 0.5) / column.length,
        a = j * 2.4 - u * 0.43;
      const r = rise * size * (1.39 + 0.35 * sin(a) + 1.52 * Math.pow(f, 5));
      o.position.set(0.56 * cos(a), top * f, 0.56 * sin(a));
      o.scale.set(r, r * 1.35, r);
    });
    dust.forEach((o, j) => {
      const a = j * 2.4,
        r = (1 - Math.exp(-u * 1.36)) * (5.7 + 1.53 * rand(j));
      o.position.set(
        cos(a) * r,
        0.34 + u * 0.287 + rand(j) * 0.357,
        sin(a) * r,
      );
      o.scale.setScalar(
        rise * size * (0.81 + rand(j) * 0.84) * (1 - ease((u - 1.52) / 2.91)),
      );
    });
    waves.forEach((o, j) => {
      const f = clamp((u - j * 0.19) / 1.41);
      const r = j === 2 ? 5.43 * f : 17.72 * f;
      o.position.y = j === 2 ? top * 0.782 : 0.116 + 0.68 * f;
      o.scale.setScalar(r);
      o.material.opacity = 1 - f;
    });
    sparks.forEach((o, j) => {
      const a = j * 2.4,
        age = u * (0.74 + 0.58 * rand(j)),
        r = age * (1.14 + rand(j + 3) * 4.39);
      o.position.set(
        cos(a) * r,
        age * (7 + 7 * rand(j * 8)) - 4.9 * age * age,
        sin(a) * r,
      );
      o.scale.set(0.054, 0.24 * (1 - age * 0.28), 0.053);
      o.rotation.z = -cos(a) * (age * 1.22);
      o.visible = age > 0 && o.position.y > 0;
    });
  }
  const sweets = group(scene),
    roses = group(scene),
    storm = group(scene),
    festival = group(scene);
  const pastries = Array.from({ length: 15 }, (_, i) => {
    const d = group(sweets);
    ring(d, 0xd4772c, 0, 0, 0, 0.246, 0.124);
    ring(
      d,
      [0xff68a8, 0x704023, 0x7ee9ff, 0xfdf0bb][i % 4],
      0,
      0,
      0.059,
      0.246,
      0.113,
    );
    for (let j = 0; j < 9; j++)
      box(
        d,
        colors[(i + j) % 6],
        0.241 * cos(j * 0.698),
        0.241 * sin(j * 0.698),
        0.174,
        0.078,
        0.025,
        0.021,
      ).rotation.z = j * 1.26;
    batch(d);
    return d;
  });
  const petals = Array.from({ length: 53 }, (_, i) =>
    orb(roses, i % 3 ? 0xff2859 : 0xff8ea5, 0, 0, 0, 0.07, 0.124, 0.036),
  );
  const bloom = group(roses);
  cyl(bloom, 0x008b55, 0, -0.41, 0, 0.035, 0.827);
  for (let s of [-1, 1])
    orb(
      bloom,
      0x23bf64,
      s * 0.147,
      -0.409 + s * 0.068,
      0,
      0.207,
      0.083,
      0.072,
    ).rotation.z = s * 0.522;
  for (let j = 0; j < 13; j++) {
    let a = j * 2.4,
      r = 0.034 * j;
    orb(
      bloom,
      j % 2 ? 0xf4214c : 0xcc1232,
      r * cos(a),
      0.264 - 0.024 * j,
      r * sin(a),
      0.208,
      0.287,
      0.128,
    ).rotation.set(0.42, a, -0.39);
  }
  batch(bloom);
  const umbrellas = Array.from({ length: 5 }, (_, i) => {
    const parent = group(storm);
    cyl(parent, ink, 0, -0.128, 0, 0.024, 1.114);
    mesh(
      parent,
      new T.TorusGeometry(0.103, 0.025, 6, 12, PI),
      gold,
      0.103,
      -0.683,
      0,
    ).rotation.z = PI;
    for (let j = 0; j < 10; j++) {
      const a = (j * tau) / 10;
      const panel = mesh(
        parent,
        new T.SphereGeometry(0.751, 5, 7, a, tau / 10, 0, PI / 2),
        j % 2 ? cream : colors[i],
        0,
        0,
        0,
      );
      panel.scale.y = 0.68;
    }
    orb(parent, gold, 0, 0.516, 0, 0.06);
    return parent;
  });
  const ripples = Array.from({ length: 28 }, () => {
    const r = glow(ring(storm, cream, 0, 0, 0, 1, 0.052), 0xc1eaff);
    r.rotation.x = PI / 2;
    return r;
  });
  const fireworks = Array.from({ length: 78 }, (_, i) =>
    glow(orb(festival, gold, 0, 0, 0, 0.07), colors[i % 6]),
  );
  const love = group(scene),
    bank = group(scene),
    markers = group(scene);
  const shape = new T.Shape();
  shape.moveTo(0, -0.43);
  shape.bezierCurveTo(-0.98, 0.31, -0.26, 0.69, 0, 0.26);
  shape.bezierCurveTo(0.26, 0.69, 0.98, 0.31, 0, -0.43);
  const heartGeo = new T.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelSize: 0.049,
    bevelThickness: 0.055,
    bevelSegments: 2,
    curveSegments: 9,
  });
  const hearts = Array.from({ length: 28 }, (_, i) => {
    const o = group(love);
    mesh(o, heartGeo, [0xff2358, 0xff70a4, 0xff4a83][i % 3], 0, 0, 0);
    orb(o, cream, -0.223, 0.249, 0.141, 0.074, 0.035, 0.018).rotation.z = 0.45;
    return o;
  });
  const bills = Array.from({ length: 38 }, () => {
    const o = group(bank);
    box(o, 0x267151, 0, 0, 0, 0.822, 0.379, 0.022);
    box(o, 0x99ed85, 0, 0, 0, 0.762, 0.313, 0.026);
    orb(o, 0x248351, 0, 0, 0, 0.14, 0.14, 0.022);
    for (const side of [-1, 1])
      orb(o, 0xffd94d, 0.289 * side, 0, 0, 0.057, 0.057, 0.024);
    batch(o);
    return o;
  });
  const aura = glow(ring(markers, cream, 0, 0.092, 0, 1.57, 0.05), 0xff2360);
  aura.rotation.x = PI / 2;
  for (let j = 0; j < 2; j++)
    for (let side of [-1, 1]) {
      const tick = glow(
        box(
          markers,
          cream,
          side * 0.338,
          0.102,
          1.9 + j * 0.45,
          0.843,
          0.067,
          0.176,
        ),
        j ? 0xffdf63 : 0xff5586,
      );
      tick.rotation.y = side * 0.53;
    }
  function draw(s, t, leader) {
    love.visible = !!s.heartsAge && !s.blast;
    if (love.visible)
      hearts.forEach((o, j) => {
        const age = s.heartsAge * 0.361 - j / 28,
          f = age % 1;
        o.visible = age > 0;
        o.position.set(
          (j % 2 ? -1 : 1) * (1.78 + 0.82 * rand(j) + 0.564 * sin(j + t * 2.1)),
          0.51 + f * 7.95,
          -8 * rand(j + 91) + 1.58,
        );
        o.scale.setScalar((0.48 + 0.61 * rand(j)) * Math.abs(sin(PI * f)));
        o.rotation.set(0, 0.5 * sin(t * 2 + j), 0.35 * sin(j + t * 3));
      });
    bank.visible = !!s.cashAge && !s.blast;
    if (bank.visible)
      bills.forEach((o, j) => {
        const age = s.cashAge * 0.391 - j / 38,
          f = age % 1;
        o.visible = age > 0;
        o.position.set(
          (j % 2 ? 1 : -1) * (3.66 - 3.19 * f + 1.17 * sin(j + f * 5)),
          1.32 + 4 * f * (1 - f) * (3.85 + rand(j) * 2.18) - 1.32 * f,
          -6 * rand(j + 3) + 1.83,
        );
        o.rotation.set(t * 3.264 + j, j + t * 1.876, t * 2.331 + j);
      });
    markers.visible = !!leader;
    if (leader) {
      markers.position.set(leader.x, 0, leader.z);
      aura.material.opacity = 0.7 + 0.29 * sin(10 * t);
    }
    detonate(s.blast);
    sweets.visible = !!s.donutAge && !s.blast;
    roses.visible = !!s.roseAge && !s.blast;
    storm.visible = !!s.rainAge && !s.blast;
    festival.visible = !!(s.partyAge || s.finaleAge) && !s.blast;
    if (sweets.visible)
      pastries.forEach((o, j) => {
        const u = s.donutAge,
          age = u * 0.38 - j / 15;
        const f = age % 1;
        o.visible = age >= 0 && age < 1.96;
        o.position.set(
          (j % 2 ? 1 : -1) * (1.54 + 0.941 * rand(j)) + 0.34 * sin(j + t * 4),
          6.86 - 7.47 * f * f,
          2 - rand(j) * 4,
        );
        o.rotation.set(t * 0.948 + j, sin(j + t * 1.6), j + t * 2.21);
        o.scale.setScalar(0.87 + 0.216 * rand(j));
      });
    roses.position.set(0, 0, 0);
    if (roses.visible) {
      const f = leader ? s.pass.progress : clamp(s.roseAge / 2.6);
      bloom.position.set(-2.19 + 0.15 * sin(f * 8), 1.75 + 2.56 * f, 1.62);
      bloom.rotation.set(0.416, t * 1.37, 0.32 * sin(f * 4));
      bloom.scale.setScalar(1.017 * sin(PI * f) ** 0.5);
      if (leader) {
        roses.position.set(leader.x, 0, leader.z);
        bloom.position.set(0, 3.34 + 0.13 * sin(t * 7), -0.63);
        bloom.rotation.x = 0.95;
      }
      petals.forEach((o, j) => {
        const a = j * 2.4 + f * 6,
          r = 1.15 + rand(j) * 1.94;
        o.position.set(
          cos(a) * r,
          -0.36 + f * 7.62 - rand(j) * 2.31,
          1 + sin(a) * 1.057,
        );
        if (leader)
          o.position.set(
            1.52 * cos(a),
            0.67 + 0.585 * sin(j + t * 4),
            1.74 * sin(a) - 1.21,
          );
        o.rotation.set(t * 5 + j, t * 4, j + 3 * t);
      });
    }
    if (storm.visible) {
      umbrellas.forEach((o, j) => {
        const age = s.rainAge * 0.22 - j * 0.197;
        o.visible = age >= 0 && age < 1;
        o.position.set(
          (j % 2 ? -1 : 1) * (3.71 + sin(t + j) * 0.43),
          8.79 - age * 8.27,
          -6 - j * 0.61,
        );
        o.rotation.z = 0.324 * sin(t * 2 + j);
      });
      ripples.forEach((o, j) => {
        const f = (t * 1.48 + rand(j)) % 1;
        o.position.set(
          -6.53 + 7.63 * rand(j + 8),
          0.049,
          4.9 - 13 * rand(j * 7),
        );
        o.scale.setScalar(0.414 * f);
        o.material.opacity = 0.71 * (1 - f);
        o.visible = !s.space && s.type !== "snow";
      });
    }
    if (festival.visible)
      fireworks.forEach((o, j) => {
        const k = Math.floor(j / 26),
          age =
            (s.finaleAge || s.partyAge) * (s.finaleAge ? 0.81 : 0.54) -
            k * 0.31,
          f = age % 1,
          a = j * 2.4,
          r =
            (1 - (1 - f) ** 3) *
            (1.34 + rand(j) * 1.63) *
            (s.finaleAge ? 1.52 : 1);
        o.visible = age > 0;
        o.position.set(
          [-4.52, 4.31, -0.64][k] + r * cos(a),
          [5.88, 5.27, 7.69][k] + r * sin(a) - f * f * 1.981,
          -12 + rand(j) * 1.7,
        );
        o.rotation.z = a;
        o.scale.set(0.204 * (1 - f), 0.064, 0.068);
        if (s.finaleAge) o.scale.multiplyScalar(1.72);
        o.material.opacity = 1 - f * f;
      });
  }
  return { launch, draw };
}

/*
|-----------------------------------------
| setting up book.js for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 16 December, 2026
|-----------------------------------------
*/

// A scroll-scrubbed, procedural pop-up book. No external textures or model files.
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function renderBook(holder, signal) {
  const canvas = holder.querySelector("canvas");
  const ctx = canvas.getContext("webgl2", { antialias: true, alpha: true, powerPreference: "low-power" });
  const renderer = ctx
    ? new T.WebGLRenderer({ canvas, alpha: true, antialias: true, context: ctx })
    : cpuRenderer(canvas);
  renderer.setPixelRatio(Math.min(1.7, devicePixelRatio || 1));
  renderer.setClearColor(0, 0);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-3.72, 3.72, 3.15, -3.15, 0.1, 100);
  camera.position.set(0, 4.15, 11);
  camera.lookAt(0, 0.1, 0);
  const rig = new T.Group();
  scene.add(rig);
  const sun = new T.DirectionalLight(0xfff1df, 2.05);
  sun.position.set(-3, 6, 4);
  scene.add(sun);
  const rim = new T.DirectionalLight(0xffe4b3, 2.1);
  rim.position.set(2, 4, -3);
  scene.add(rim);
  const bounce = new T.DirectionalLight(0xffe3eb, 0.6);
  bounce.position.set(2, -1, 3);
  scene.add(bounce);
  scene.add(new T.HemisphereLight(0xfff9f4, 0xffccb9, 1.6));
  const red = 0xe6142e,
    scarlet = 0xb40d24,
    cream = 0xffecce,
    gold = 0xffac32,
    navy = 0x392743,
    teal = 0x178b98;
  const materials = new Map();
  function mat(c) {
    if (c.isMaterial) return c;
    if (!materials.has(c))
      materials.set(
        c,
        new T.MeshPhongMaterial({
          color: c,
          specular: c === gold ? 0xffce78 : 0x503939,
          shininess: c === gold ? 38 : 48,
        }),
      );
    return materials.get(c);
  }
  const group = (parent, x = 0, y = 0, z = 0) => {
    let g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  const mesh = (p, geo, color, x, y, z) => {
    let m = new T.Mesh(geo, mat(color));
    m.position.set(x, y, z);
    p.add(m);
    return m;
  };
  const box = (p, w, h, d, c, x, y, z, r = 0.07) => mesh(p, new RoundedBoxGeometry(w, h, d, 3, r), c, x, y, z);
  const ball = (p, r, c, x, y, z) => mesh(p, new T.SphereGeometry(r, 20, 16), c, x, y, z);
  const tube = (p, r, rb, h, c, x, y, z) => mesh(p, new T.CylinderGeometry(r, rb, h, 36), c, x, y, z);
  function canvasTex(draw) {
    let a = document.createElement("canvas");
    a.width = a.height = 256;
    draw(a.getContext("2d"));
    let m = new T.CanvasTexture(a);
    m.colorSpace = T.SRGBColorSpace;
    return m;
  }
  function letter(p, ch, size, x, y, z, color = "#fff9e9") {
    const map = canvasTex((c) => {
      c.font = "bold " + (ch.length > 1 ? 71 : 210) + "px Arial,sans-serif";
      c.fillStyle = color;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(ch, 128, 141);
    });
    const m = new T.MeshBasicMaterial({ transparent: true, map, depthWrite: false });
    const o = mesh(p, new T.PlaneGeometry(size, size), m, x, y, z);
    o.renderOrder = 3;
    return o;
  }
  const fade = canvasTex((c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 125);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.54, "#ffffff85");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  function shadow(p, x, y, z, w, h, opacity) {
    let m = new T.MeshBasicMaterial({ color: 0x7c1822, opacity, map: fade, transparent: true, depthWrite: false });
    let o = mesh(p, new T.PlaneGeometry(w, h), m, x, y, z);
    o.rotation.x = -Math.PI / 2;
    return o;
  }
  shadow(rig, 0, -1.59, 0, 7.5, 5.2, 0.24);
  shadow(rig, 0, -1.55, 0, 6.8, 4.6, 0.29);
  const book = group(rig, 0, -1.36, 0);
  box(book, 5.38, 0.19, 3.37, scarlet, 0, -0.025, 0, 0.09);
  box(book, 5.34, 0.07, 3.34, red, 0, 0.071, 0, 0.035);
  const spine = tube(book, 0.21, 0.21, 3.36, scarlet, 0, 0.005, 0);
  spine.rotation.x = Math.PI / 2;
  function leaf(side, level, thick, color) {
    const points = [],
      N = 27;
    for (let i = 0; i <= N; i++) {
      let u = i / N;
      const height = level + (0.205 * Math.sin(Math.PI * u ** 0.77) + 0.025 * u) * (level + 0.02) * 1.96;
      points.push(new T.Vector2(u * 2.51 * side, height));
    }
    const p = new T.Shape([
      ...points,
      ...points
        .slice()
        .reverse()
        .map((v) => new T.Vector2(v.x, v.y - thick)),
    ]);
    p.closePath();
    mesh(
      book,
      new T.ExtrudeGeometry(p, { depth: 3.09, bevelSize: 0.011, bevelThickness: 0.016, bevelSegments: 2 }),
      color,
      0,
      0,
      -1.545,
    );
  }
  for (let side of [-1, 1]) {
    for (let i = 0; i < 6; i++) leaf(side, 0.15 + i * 0.067, 0.048, i === 5 ? 0xfff4df : i % 2 ? 0xf3ce92 : 0xffe1ae);
  }
  box(book, 0.29, 0.043, 1.11, red, 1.72, 0.68, 1.18, 0.014).rotation.x = 0.05;
  box(book, 0.29, 0.58, 0.043, red, 1.72, 0.38, 1.61, 0.014).rotation.x = -0.17;
  const pageGeo = new T.PlaneGeometry(2.52, 3.1, 28, 10);
  const sheet = mesh(book, pageGeo, new T.MeshPhongMaterial({ color: 0xffeed1, side: T.DoubleSide }), 0, 0.51, 0);
  sheet.frustumCulled = false;
  function turn(t) {
    sheet.visible = t > 0 && t < 1;
    if (!sheet.visible) return;
    const v = pageGeo.attributes.position;
    for (let j = 0; j < v.count; j++) {
      const x = (j % 29) / 28,
        z = (Math.floor(j / 29) / 10 - 0.5) * 3.08;
      const ang = Math.PI * t + 0.26 * Math.sin(t * Math.PI) * (1 - 1.4 * x + z * 0.1);
      v.setXYZ(j, 2.5 * x * Math.cos(ang), 2.5 * x * Math.sin(ang) + 0.26 * Math.sin(Math.PI * x ** 0.77), z);
    }
    v.needsUpdate = true;
    pageGeo.computeVertexNormals();
  }
  const figures = [0, 1, 2, 3].map(() => group(rig, 0, -0.64, 0));
  const ground = shadow(rig, 0, -0.61, 0, 4.25, 2.9, 0.27);
  const alphabet = figures[0];
  function cube(ch, c, x, y, z, ry, rz) {
    const g = group(alphabet, x, y, z);
    g.rotation.set(0.02, ry, rz);
    box(g, 1.22, 1.22, 1.22, c, 0, 0, 0, 0.155);
    box(g, 1.02, 1.02, 0.047, c, 0, 0, 0.608, 0.02);
    letter(g, ch, 1.06, 0, 0, 0.635);
    const side = letter(g, ch, 0.87, -Math.sign(ry) * 0.616, 0, 0, "#ffffffb8");
    side.rotation.y = (-Math.sign(ry) * Math.PI) / 2;
  }
  cube("B", 0xff9924, -0.71, 0.66, 0.06, 0.18, -0.04);
  cube("C", teal, 0.72, 0.66, 0.03, -0.19, 0.04);
  cube("A", red, 0, 1.94, -0.03, -0.06, -0.075);
  const calc = group(figures[1], 0, 1.29, 0);
  calc.rotation.set(-0.18, -0.2, 0.17);
  box(calc, 1.97, 2.55, 0.46, 0xf0453b, 0, 0, 0, 0.18);
  box(calc, 1.68, 0.62, 0.13, scarlet, 0, 0.72, 0.21, 0.06);
  box(calc, 1.57, 0.52, 0.15, cream, 0, 0.72, 0.23, 0.075);
  letter(calc, "2+3", 1.26, 0, 0.735, 0.31, "#552937");
  ["+", "−", "×", "÷"].forEach((sign, i) => {
    let x = i % 2 ? 0.416 : -0.416,
      y = i > 1 ? -0.79 : -0.08;
    box(calc, 0.71, 0.59, 0.21, i === 3 ? gold : cream, x, y, 0.28, 0.1);
    letter(calc, sign, 0.63, x, y + 0.02, 0.394, "#cc1824");
  });
  const trophy = figures[2];
  box(trophy, 1.48, 0.29, 1.03, navy, 0, 0.18, 0, 0.095);
  box(trophy, 0.78, 0.16, 0.04, gold, 0, 0.18, 0.52, 0.01);
  tube(trophy, 0.26, 0.57, 0.26, gold, 0, 0.45, 0);
  tube(trophy, 0.23, 0.18, 0.46, gold, 0, 0.75, 0);
  const profile = [
    [0.01, 0.83],
    [0.28, 0.9],
    [0.58, 1.02],
    [0.82, 1.29],
    [0.95, 1.69],
    [1.0, 2.17],
    [1.01, 2.27],
    [0.94, 2.27],
    [0.88, 1.71],
    [0.72, 1.37],
    [0.38, 1.15],
    [0, 1.09],
  ];
  mesh(
    trophy,
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      56,
    ),
    gold,
    0,
    0,
    0,
  );
  mesh(trophy, new T.TorusGeometry(1, 0.072, 16, 64), gold, 0, 2.26, 0).rotation.x = Math.PI / 2;
  for (let s of [-1, 1]) {
    let curve = new T.CatmullRomCurve3(
      [
        [0.91, 2.01],
        [1.36, 2.06],
        [1.45, 1.89],
        [1.27, 1.47],
        [0.77, 1.3],
      ].map(([x, y]) => new T.Vector3(s * x, y, 0)),
    );
    mesh(trophy, new T.TubeGeometry(curve, 25, 0.085, 10, false), gold, 0, 0, 0);
  }
  function star(p, r, x, y, z, c) {
    const sh = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5,
        R = i % 2 ? r * 0.51 : r;
      sh[i ? "lineTo" : "moveTo"](R * Math.cos(a), R * Math.sin(a));
    }
    sh.closePath();
    return mesh(
      p,
      new T.ExtrudeGeometry(sh, { depth: r * 0.24, bevelSize: r * 0.08, bevelThickness: r * 0.09, bevelSegments: 3 }),
      c,
      x,
      y,
      z,
    );
  }
  const badge = star(trophy, 0.42, 0, 1.8, 0.946, red);
  badge.rotation.x = -0.14;
  const mic = figures[3];
  tube(mic, 0.67, 0.76, 0.14, red, 0, 0.09, 0);
  tube(mic, 0.62, 0.67, 0.085, gold, 0, 0.206, 0);
  tube(mic, 0.098, 0.125, 0.68, gold, 0, 0.53, 0);
  const arch = new T.CatmullRomCurve3(
    [
      [-0.84, 1.82],
      [-0.84, 1.34],
      [-0.55, 0.9],
      [0, 0.76],
      [0.55, 0.9],
      [0.84, 1.34],
      [0.84, 1.82],
    ].map(([x, y]) => new T.Vector3(x, y, 0)),
  );
  mesh(mic, new T.TubeGeometry(arch, 44, 0.077, 14, false), gold, 0, 0, 0);
  const capsule = group(mic, 0, 1.87, 0);
  capsule.rotation.x = -0.18;
  mesh(capsule, new T.CapsuleGeometry(0.6, 0.77, 10, 32), red, 0, 0, 0);
  for (let i = -2; i <= 2; i++)
    mesh(capsule, new T.TorusGeometry(0.605, 0.036, 8, 40), gold, 0, 0.18 * i + 0.05, 0).rotation.x = Math.PI / 2;
  box(capsule, 0.12, 1.08, 0.067, gold, 0, 0, 0.598, 0.03);
  for (let s of [-1, 1]) tube(mic, 0.136, 0.136, 0.37, gold, 0.763 * s, 1.71, 0).rotation.z = Math.PI / 2;
  const dots = [];
  [
    [-1.86, 1.32, 0.08, 0.24],
    [1.85, 1.91, 0.2, 0.18],
    [2.19, 0.13, 0.28, 0.14],
    [-2.31, 0.55, -0.56, 0.08],
    [1.9, 0.72, -0.61, 0.09],
    [-1.42, 2.08, -0.7, 0.07],
  ].forEach(([x, y, z, r], j) => {
    const g = group(rig, x, y, z);
    if (j < 3) star(g, r, 0, 0, 0, gold);
    else ball(g, r, j === 4 ? teal : red, 0, 0, 0);
    dots.push([g, x, y, z]);
  });
  const ease = (a, b, t) => {
    let x = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  let last = -100;
  function draw() {
    const time = holder.bookTime || 0;
    if (Math.abs(time - last) < 0.0003) return;
    last = time;
    let t = Math.max(0, Math.min(3, time)),
      frac = t % 1;
    rig.rotation.y = -0.17 + 0.29 * Math.sin(time * 2.75);
    rig.rotation.x = 0.02 + 0.04 * Math.cos(time * 3);
    ground.material.opacity = 0.27 * (1 - Math.sin(Math.PI * ease(0.19, 0.81, frac)));
    figures.forEach((obj, i) => {
      let diff = time - i;
      let scale = 1 - ease(0.19, 0.48, Math.abs(t - i));
      obj.visible = scale > 0.002;
      if (!obj.visible) return;
      obj.scale.setScalar(scale);
      obj.position.x = -diff * 0.65;
      obj.rotation.y = -diff * 2.05 + 0.15;
      obj.position.y = -0.63 + 0.17 * (1 - scale);
    });
    turn(ease(0.25, 0.75, frac));
    dots.forEach(([g, x, y, z], i) => {
      let f = time * 1.7 + i;
      g.position.set(x + 0.19 * Math.sin(f), y + 0.24 * Math.cos(f), z + 0.55 * Math.cos(f));
      g.rotation.set(0.14, f * 0.75, f * 0.48);
    });
    renderer.render(scene, camera);
  }
  const resize = () => {
    const w = holder.clientWidth,
      h = holder.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const width = Math.max(7.2, (5.72 * w) / h);
    camera.left = -width * 0.5;
    camera.right = width * 0.5;
    camera.top = (width * 0.5 * h) / w;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    last = -99;
    draw();
    holder.classList.add("loaded");
  };
  const observer = new ResizeObserver(resize);
  observer.observe(holder);
  holder.addEventListener("drawpage", draw, { signal });
  canvas.addEventListener("webglcontextlost", () => holder.classList.remove("loaded"), { signal });
  canvas.addEventListener("webglcontextrestored", resize, { signal });
  signal.addEventListener(
    "abort",
    () => {
      observer.disconnect();
      scene.traverse((node) => {
        if (!node.isMesh) return;
        node.geometry.dispose();
        node.material.map?.dispose();
        node.material.dispose();
      });
      renderer.dispose?.();
    },
    { once: true },
  );
  resize();
}
// Fallback for browsers without WebGL2. Projects the *same* meshes and their
// vertex normals onto a small depth buffer. This scene uses an orthographic
// camera, so depth, light and texture coordinates interpolate linearly.
function cpuRenderer(canvas) {
  const ctx = canvas.getContext("2d", { alpha: true }),
    positions = new WeakMap(),
    textures = new WeakMap();
  const vp = new T.Matrix4(),
    mvp = new T.Matrix4(),
    normal = new T.Matrix3(),
    v = new T.Vector3(),
    n = new T.Vector3();
  const transparent = [];
  let w, h, depth, image, pix;
  function paint(o) {
    const g = o.geometry,
      m = o.material,
      geo = g.attributes,
      idx = g.index?.array,
      xyz = geo.position;
    const hex = m.color.getHex(T.SRGBColorSpace),
      red = hex >> 16,
      green = (hex >> 8) & 255,
      blue = hex & 255;
    let tex = null;
    if (m.map) {
      const c = m.map.image;
      if (!textures.has(c)) textures.set(c, c.getContext("2d").getImageData(0, 0, 256, 256).data);
      tex = textures.get(c);
    }
    const gold = hex === 0xffac32;
    const both = m.side === T.DoubleSide;
    mvp.multiplyMatrices(vp, o.matrixWorld);
    normal.getNormalMatrix(o.matrixWorld);
    let data = positions.get(g);
    if (!data) {
      data = new Float32Array(xyz.count * 5);
      positions.set(g, data);
    }
    for (let i = 0, k = 0; i < xyz.count; i++, k += 5) {
      v.fromBufferAttribute(xyz, i).applyMatrix4(mvp);
      data[k] = (v.x + 1) * w * 0.5;
      data[k + 1] = (1 - v.y) * h * 0.5;
      data[k + 2] = v.z;
      if (tex) {
        data[k + 3] = geo.uv.getX(i) * 255;
        data[k + 4] = (1 - geo.uv.getY(i)) * 255;
      } else {
        n.fromBufferAttribute(geo.normal, i).applyNormalMatrix(normal);
        if (both && n.y * 0.345 + n.z * 0.938 < 0) n.negate();
        const key = Math.max(0, -0.39 * n.x + 0.755 * n.y + 0.528 * n.z);
        const rim = Math.max(0, 0.49 * n.x + 0.58 * n.y - 0.65 * n.z);
        const spec = Math.max(0, -0.218 * n.x + 0.591 * n.y + 0.777 * n.z);
        data[k + 3] = 0.631 + 0.152 * n.y + 0.375 * key + 0.228 * rim;
        data[k + 4] = (gold ? 135 : 62) * Math.pow(spec, gold ? 32 : 48) + 30 * Math.pow(rim, 12);
      }
    }
    const count = idx ? idx.length : xyz.count;
    for (let i = 0; i < count; i += 3) {
      const a = (idx ? idx[i] : i) * 5,
        b = (idx ? idx[i + 1] : i + 1) * 5,
        c = (idx ? idx[i + 2] : i + 2) * 5;
      const ax = data[a],
        ay = data[a + 1],
        bx = data[b],
        by = data[b + 1],
        cx = data[c],
        cy = data[c + 1];
      const ux = bx - ax,
        uy = by - ay,
        vx = cx - ax,
        vy = cy - ay,
        area = ux * vy - uy * vx;
      if ((area >= 0 && !both) || Math.abs(area) < 0.0001) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
        x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx)));
      const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
        y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy)));
      if (x0 > x1 || y0 > y1) continue;
      const du = vy / area,
        dv = -uy / area;
      const z0 = data[a + 2],
        zu = data[b + 2] - z0,
        zv = data[c + 2] - z0;
      const l0 = data[a + 3],
        lu = data[b + 3] - l0,
        lv = data[c + 3] - l0;
      const s0 = data[a + 4],
        su = data[b + 4] - s0,
        sv = data[c + 4] - s0;
      for (let y = y0; y <= y1; y++) {
        let u = ((x0 - ax) * vy - (y - ay) * vx) / area,
          f = ((y - ay) * ux - (x0 - ax) * uy) / area;
        for (let x = x0, j = y * w + x0; x <= x1; x++, j++, u += du, f += dv) {
          if (u < -0.00001 || f < -0.00001 || u + f > 1.00001) continue;
          const z = z0 + u * zu + f * zv;
          if (depth[j] < z) continue;
          const k = j * 4,
            L = l0 + u * lu + f * lv,
            S = s0 + u * su + f * sv;
          if (!tex) {
            depth[j] = z;
            pix[k] = red * L + S;
            pix[k + 1] = green * L + S * 0.9;
            pix[k + 2] = blue * L + S * 0.81;
            pix[k + 3] = 255;
          } else {
            const t = (Math.round(S) * 256 + Math.round(L)) * 4,
              A = tex[t + 3] * m.opacity;
            if (A < 0.1) continue;
            const B = pix[k + 3] * (1 - A / 255),
              total = A + B;
            pix[k] = (pix[k] * B + (red * tex[t] * A) / 255) / total;
            pix[k + 1] = (pix[k + 1] * B + (green * tex[t + 1] * A) / 255) / total;
            pix[k + 2] = (pix[k + 2] * B + (blue * tex[t + 2] * A) / 255) / total;
            pix[k + 3] = total;
          }
        }
      }
    }
  }
  return {
    setPixelRatio() {},
    setClearColor() {},
    setSize(width, height) {
      const r = Math.min(1.7, 740 / width, 720 / height);
      w = canvas.width = Math.round(r * width);
      h = canvas.height = Math.round(r * height);
      image = ctx.createImageData(w, h);
      pix = image.data;
      depth = new Float32Array(w * h);
    },
    render(scene, camera) {
      if (!pix) return;
      depth.fill(2);
      pix.fill(0);
      transparent.length = 0;
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      scene.traverseVisible((o) => {
        if (o.isMesh) {
          if (o.material.transparent) transparent.push(o);
          else paint(o);
        }
      });
      transparent.sort((a, b) => a.renderOrder - b.renderOrder).forEach(paint);
      ctx.putImageData(image, 0, 0);
    },
  };
}

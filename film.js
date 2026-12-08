/* =========================================================
   Renaissance Capital Management: the hero "film"
   A ~32s looping 3D render of our own mark, live in Three.js,
   seen through a few slow camera shots with hard cuts:
   - the R and the swoosh + bars, extruded from the real logo (assets/mark.svg)
   - the R in ivory crystal (as in the reverse logo); the swoosh in polished silver
   - a night-harbor sky behind (deep navy with one soft studio horizon band low behind the mark)
   - a soft studio environment map for the reflections
   - a shot list: each shot = camera start/end + look-at start/end
   ========================================================= */

import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";

const canvas = document.querySelector(".hero__canvas");

/* ---------- Renderer ---------- */
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
// "Neutral" color correction keeps the sky's colors as we set them (ACES greyed them),
// while still taming the brightest glass highlights
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();

/* ---------- Studio light: a blurred "room" the shiny surfaces reflect ---------- */
/* Clear glass shows up through what it reflects. A bright, even room makes it look
   milky; product photographers shoot glass in a dark studio with a few long strip
   lights, which gives crisp white highlights and dark rims along the edges.
   So the "room" we reflect is a dark sphere with four big softboxes. */
function makeStudio() {
  const studio = new THREE.Scene();

  const walls = new THREE.Mesh(
    new THREE.SphereGeometry(50, 32, 16),
    new THREE.MeshBasicMaterial({ color: 0x1c2a36, side: THREE.BackSide })
  );
  studio.add(walls);

  // big, soft "softboxes" rather than thin strips: they give long glossy highlights along the R and the bars
  const strips = [
    // [x, y, z, width, height, brightness]
    [-28, 10, 22, 20, 44, 3.2],
    [30, 6, 18, 16, 36, 2.4],
    [0, 40, 6, 44, 16, 2.2],
    [0, 4, -42, 60, 10, 2.8],
  ];
  for (const [x, y, z, w, h, brightness] of strips) {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(brightness) })
    );
    strip.position.set(x, y, z);
    strip.lookAt(0, 0, 0);
    studio.add(strip);
  }
  return studio;
}

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(makeStudio(), 0.02).texture;

/* ---------- Backdrop: deep navy with a soft studio horizon ---------- */
function makeBackdrop() {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");

  // deep navy base
  g.fillStyle = "#0a2436";
  g.fillRect(0, 0, size, size);

  // a studio horizon: one soft bright band low behind the mark. Glass only looks like glass when
  // something behind it bends, and one wide soft band does that without lines through the logo.
  const horizon = g.createLinearGradient(0, 0, 0, size);
  horizon.addColorStop(0, "rgba(40, 70, 92, 0)");
  horizon.addColorStop(0.42, "rgba(110, 142, 164, 0.4)");
  horizon.addColorStop(0.62, "rgba(186, 206, 218, 0.6)");
  horizon.addColorStop(0.82, "rgba(110, 142, 164, 0.25)");
  horizon.addColorStop(1, "rgba(10, 36, 54, 0)");
  g.fillStyle = horizon;
  g.fillRect(0, 0, size, size);

  // and darker toward the edges, so the eye lands on the mark
  const edges = g.createRadialGradient(size / 2, size * 0.6, size * 0.2, size / 2, size * 0.6, size * 0.8);
  edges.addColorStop(0, "rgba(5, 18, 28, 0)");
  edges.addColorStop(1, "rgba(5, 18, 28, 0.75)");
  g.fillStyle = edges;
  g.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/* The sky is a real panel, not scene.background: glass in Three.js can only
   see (and bend) objects in the scene, never the flat background image.
   The panel is fixed to the camera, far behind the mark, and resized to fill the view. */
const backdrop = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshBasicMaterial({
    map: makeBackdrop(),
    depthWrite: false,
  })
);
const BACKDROP_DISTANCE = 300;
backdrop.position.z = -BACKDROP_DISTANCE;

/* ---------- A key light from the top left for crisp edge highlights ---------- */
const key = new THREE.DirectionalLight(0xffffff, 1.6);
key.position.set(-20, 30, 25);
scene.add(key);

/* ---------- The mark: the R and the swoosh + bars, from assets/mark.svg ----------
   The SVG is 605 × 444 units; the film works in a world where the mark is 24 tall,
   so every piece is extruded in SVG units, then scaled down by SCALE and flipped
   (SVG's y runs down, Three.js's runs up). */
const SVG_W = 605;
const SVG_H = 444;
const SVG_X = 395;
const SVG_Y = 18;
const SCALE = 24 / SVG_H;

/* Liquid glass has no flat faces: a bevel rounds the front into a soft pillow.
   The bevel's inward offset keeps each outline the same size as the logo.
   The swoosh has thin tips, so its bevel is much smaller or the tips would fold over. */
const rExtrude = {
  depth: 90,
  bevelEnabled: true,
  bevelThickness: 22,
  bevelSize: 9,
  bevelOffset: -8.5,
  bevelSegments: 12,
  curveSegments: 6,
};

const swooshExtrude = {
  depth: 60,
  bevelEnabled: true,
  bevelThickness: 8,
  bevelSize: 2.5,
  bevelOffset: -2.2,
  bevelSegments: 8,
  curveSegments: 6,
};

function makeGeometry(shapes, settings) {
  const geometry = new THREE.ExtrudeGeometry(shapes, settings);
  // center the mark on the origin (and its depth on z = 0), then flip and scale to world units
  geometry.translate(-(SVG_X + SVG_W / 2), -(SVG_Y + SVG_H / 2), -settings.depth / 2);
  // flipping y and z together is a half turn, not a mirror, so the faces keep pointing outward
  geometry.scale(SCALE, -SCALE, -SCALE);
  return geometry;
}

/* Crystal for the R.
   - transmission: how much light passes through (the backdrop bends behind it)
   - roughness: frosts it, so the light inside spreads into a soft glow
   - ior + thickness: how strongly it bends (1.5 = window glass, 1.7 = heavy crystal)
   - clearcoat: a polished skin on top, for crisp edge highlights
   - dispersion: faint rainbow fringes at the edges, like a prism */
const glass = new THREE.MeshPhysicalMaterial({
  // ivory crystal, like the R in the reverse (navy background) logo: part see-through, part milky,
  // so it glows against the night sky instead of vanishing into it
  color: 0xf5f2e8,
  transmission: 0.85,
  roughness: 0.1,
  // keep this small: too much makes the glass sample from off screen, which turns it a flat grey
  thickness: 3,
  ior: 1.55,
  attenuationColor: new THREE.Color(0xf5f2e8),
  attenuationDistance: 40,
  dispersion: 3,
  specularIntensity: 1,
  envMapIntensity: 2.8,
  clearcoat: 1,
  clearcoatRoughness: 0,
});

/* Polished silver for the swoosh and bars, like the logo's grey */
const silver = new THREE.MeshPhysicalMaterial({
  color: 0xc9cbcd,
  metalness: 1,
  roughness: 0.18,
  envMapIntensity: 1.4,
  clearcoat: 0.6,
});

const mark = new THREE.Group();
scene.add(mark);

// load the two paths (#r and #swoosh) and extrude each with its own settings
new SVGLoader().load(new URL("assets/mark.svg", document.baseURI).href, (data) => {
  for (const path of data.paths) {
    const isR = path.userData.node.id === "r";
    const shapes = SVGLoader.createShapes(path);
    const geometry = makeGeometry(shapes, isR ? rExtrude : swooshExtrude);
    mark.add(new THREE.Mesh(geometry, isR ? glass : silver));
  }
});

/* ---------- Shot list ----------
   Each shot: how long it lasts, where the camera starts/ends (from/to),
   what it looks at (lookFrom/lookTo), and its lens (fov). Between shots: a hard cut.
   Landmarks in world units: the R's bowl ≈ (0, 6), the stem's top ≈ (-13, 11),
   the swoosh ≈ (-3, -3), the bars ≈ (-6, -8). */
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 500);
camera.add(backdrop);
scene.add(camera);

// stretch the sky panel so it exactly fills the camera's view at its distance
function fitBackdrop() {
  const height = 2 * BACKDROP_DISTANCE * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  backdrop.scale.set(height * camera.aspect, height, 1);
}

const shots = [
  {
    // 1. the whole mark floats in the middle, turning slightly: the site opens on the full R-
    duration: 4,
    fov: 30,
    from: [18, 4, 98],
    to: [-12, 2, 92],
    lookFrom: [0, 0, 0],
    lookTo: [0, 0, 0],
  },
  {
    // 2. close-up from below
    duration: 3.6,
    fov: 32,
    from: [9, 1, 21],
    to: [6, 2.5, 20],
    lookFrom: [-2, 9, 0],
    lookTo: [-3, 9.5, 0],
  },
  {
    // 3. low close-up against the sky
    duration: 3.5,
    fov: 34,
    from: [-2, 2, 16],
    to: [-4, 3, 15],
    lookFrom: [-7, 11, 1],
    lookTo: [-8, 12, 1],
  },
  {
    // 4. looking down from above
    duration: 3.5,
    fov: 34,
    from: [4, 26, 16],
    to: [2, 25, 13],
    lookFrom: [-4, 10, 2],
    lookTo: [-4.5, 10, 2],
  },
  {
    // 5. rise up the middle: start low among the bars, climb into the swoosh and the R's bowl
    duration: 4.5,
    fov: 40,
    from: [-5.8, -8.2, 13],
    to: [-5.2, 0.2, 13],
    lookFrom: [-5.6, -4, 0],
    lookTo: [-4.4, 2, 0],
  },
  {
    // 6. glide along the swoosh, from its low tail up to its tip by the dash
    duration: 4.5,
    fov: 38,
    from: [-14.2, -5.8, 11],
    to: [0.2, 3.8, 11],
    lookFrom: [-7, -4.2, 0],
    lookTo: [5, 1.2, 0],
  },
  {
    // 7. from beside the dash, swing round until the right side of the R comes into view
    duration: 4.5,
    fov: 34,
    from: [25.4, 2.4, 10.6],
    to: [20.6, 0.6, 15.4],
    lookFrom: [8.4, 1, 0],
    lookTo: [6.6, 1, 0],
  },
  {
    // 8. pull back from a close-up to the full logo, ending exactly where shot 1 starts,
    //    so the loop flows back to the beginning without a cut
    duration: 3.5,
    fov: 30,
    from: [3, 1, 32],
    to: [18, 4, 98],
    lookFrom: [0, 0, 0],
    lookTo: [0, 0, 0],
  },
];

const loopLength = shots.reduce((sum, shot) => sum + shot.duration, 0);

const easeInOut = (t) => 0.5 - Math.cos(Math.PI * t) / 2;
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// On tall screens, widen the lens so the same subject still fits across
function fovFor(base) {
  const aspect = camera.aspect;
  if (aspect >= 1.6) {
    return base;
  }
  const stretch = Math.pow(1.6 / aspect, 0.6);
  const half = Math.atan(Math.tan(THREE.MathUtils.degToRad(base / 2)) * stretch);
  return THREE.MathUtils.radToDeg(half * 2);
}

const stillParam = new URLSearchParams(location.search).get("still");
const still = stillParam ? stillParam.split(",").map(Number) : null;

function placeCamera(seconds) {
  let t = seconds % loopLength;
  let shot = shots[0];
  for (const s of shots) {
    if (t < s.duration) {
      shot = s;
      break;
    }
    t -= s.duration;
  }
  const p = easeInOut(t / shot.duration);

  // ?still=x,y,z,lookX,lookY,lookZ,fov places the camera by hand (used once to render the stats background)
  if (still) {
    shot = { fov: still[6], from: still.slice(0, 3), to: still.slice(0, 3), lookFrom: still.slice(3, 6), lookTo: still.slice(3, 6) };
  }

  // the mark sways slowly, so highlights and refractions slide across the rounded glass
  mark.rotation.y = Math.sin(seconds * 0.6) * 0.18;
  mark.rotation.x = Math.sin(seconds * 0.45) * 0.06;
  camera.position.set(...lerp3(shot.from, shot.to, p));
  camera.lookAt(...lerp3(shot.lookFrom, shot.lookTo, p));
  camera.fov = fovFor(shot.fov);
  camera.updateProjectionMatrix();
  fitBackdrop();
}

/* ---------- Size: match the canvas's CSS box ---------- */
function resize() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
}

window.addEventListener("resize", resize);
resize();

/* ---------- Loop: only runs while the hero is on screen and the tab is visible ---------- */
// ?t=5 freezes the film at 5 seconds (used to check each shot)
const frozen = new URLSearchParams(location.search).get("t");
let visible = true;
let elapsed = 0;
let last = performance.now();

new IntersectionObserver((entries) => {
  visible = entries[0].isIntersecting;
}).observe(canvas);

function frame(now) {
  const delta = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (visible && !document.hidden) {
    elapsed += delta;
    placeCamera(frozen !== null ? Number(frozen) : elapsed);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

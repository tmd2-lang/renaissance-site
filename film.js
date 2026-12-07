/* =========================================================
   Renaissance Capital Management: the hero "film"
   A ~12s looping 3D render of the Renaissance mark, seen through a few slow
   camera shots with hard cuts, rendered live in Three.js:
   - the mark's real outlines (logo-paths.js), extruded into glass:
     the R in see-through blue glass, the swoosh and bars in clear glass
   - a soft studio environment map for the reflections
   - a shot list: each shot = camera start/end + look-at start/end
   ========================================================= */

import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { NAVY_PATHS, SILVER_PATHS, MARK_BOX } from "./logo-paths.js?v=1";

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
   So the "room" we reflect is a dark sphere with four glowing strips. */
function makeStudio() {
  const studio = new THREE.Scene();

  const walls = new THREE.Mesh(
    new THREE.SphereGeometry(50, 32, 16),
    new THREE.MeshBasicMaterial({ color: 0x3a4652, side: THREE.BackSide })
  );
  studio.add(walls);

  const strips = [
    // [x, y, z, width, height, brightness]
    [-30, 20, 25, 6, 40, 4],
    [32, 10, 20, 4, 36, 3],
    [0, 40, 0, 50, 6, 2.5],
    [-10, -5, -40, 30, 10, 1.5],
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

/* ---------- Backdrop: pale blue-grey sky, lighter toward the top left ---------- */
function makeBackdrop() {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");

  const vertical = g.createLinearGradient(0, 0, 0, size);
  vertical.addColorStop(0, "#d6dee5");
  vertical.addColorStop(0.55, "#b4c4d0");
  vertical.addColorStop(1, "#97afc1");
  g.fillStyle = vertical;
  g.fillRect(0, 0, size, size);

  const glow = g.createRadialGradient(size * 0.32, size * 0.3, 0, size * 0.32, size * 0.3, size * 0.7);
  glow.addColorStop(0, "rgba(240, 244, 247, 0.85)");
  glow.addColorStop(1, "rgba(240, 244, 247, 0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, size, size);

  // soft diagonal light bands: glass only looks like glass when you can see
  // something behind it bend, so give the refraction something to work on
  g.filter = "blur(18px)";
  const bands = [
    { x: 0.18, width: 0.05, alpha: 0.55 },
    { x: 0.5, width: 0.09, alpha: 0.4 },
    { x: 0.78, width: 0.04, alpha: 0.5 },
  ];
  for (const band of bands) {
    g.save();
    g.translate(size * band.x, size / 2);
    g.rotate(-0.35);
    g.fillStyle = `rgba(255, 255, 255, ${band.alpha})`;
    g.fillRect(-size * band.width / 2, -size, size * band.width, size * 2);
    g.restore();
  }
  // darker blue bands: refraction shows best where light meets dark
  g.save();
  g.translate(size * 0.64, size / 2);
  g.rotate(-0.35);
  g.fillStyle = "rgba(55, 88, 128, 0.5)";
  g.fillRect(-size * 0.06, -size, size * 0.12, size * 2);
  g.restore();

  // a second, thinner dark band that crosses behind the blue bar, so you can see it through the tinted glass
  g.save();
  g.translate(size * 0.43, size / 2);
  g.rotate(-0.35);
  g.fillStyle = "rgba(40, 70, 110, 0.55)";
  g.fillRect(-size * 0.025, -size, size * 0.05, size * 2);
  g.restore();
  g.filter = "none";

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

/* ---------- The two pieces of the mark (units: the mark is 24 tall) ---------- */
// SVGLoader reads SVG path outlines and turns them into flat Three.js shapes
function shapesFrom(paths) {
  const markup = `<svg xmlns="http://www.w3.org/2000/svg">${paths.map((d) => `<path d="${d}" />`).join("")}</svg>`;
  return new SVGLoader().parse(markup).paths.flatMap((path) => SVGLoader.createShapes(path));
}

const navyShapes = shapesFrom(NAVY_PATHS);
const silverShapes = shapesFrom(SILVER_PATHS);

// SVG units → scene units: the mark's 428-unit height becomes 24
const SCALE = 24 / MARK_BOX.height;

/* Rounded glass edges. The outlines are drawn in SVG units, so the bevel sizes are too
   (÷ SCALE turns scene units into SVG units). The swoosh and bars are thin, so their
   bevel is much smaller, or the thin tips would fold over. */
const navyExtrude = {
  depth: 4 / SCALE,
  bevelEnabled: true,
  bevelThickness: 1.2 / SCALE,
  bevelSize: 0.3 / SCALE,
  bevelOffset: -0.28 / SCALE,
  bevelSegments: 12,
  curveSegments: 16,
};

const silverExtrude = {
  depth: 3 / SCALE,
  bevelEnabled: true,
  bevelThickness: 0.6 / SCALE,
  bevelSize: 0.22 / SCALE,
  bevelOffset: -0.2 / SCALE,
  bevelSegments: 10,
  curveSegments: 16,
};

function makeGeometry(shapes, settings) {
  const geometry = new THREE.ExtrudeGeometry(shapes, settings);
  // center the mark on the origin and its depth on z = 0
  geometry.translate(-(MARK_BOX.x + MARK_BOX.width / 2), -(MARK_BOX.y + MARK_BOX.height / 2), -settings.depth / 2);
  // shrink to scene units; SVG's y points down, so flip y (and z too: two flips keep the faces facing out)
  geometry.scale(SCALE, -SCALE, -SCALE);
  return geometry;
}

/* Clear liquid glass: both pieces use the same see-through material.
   - transmission: light passes straight through; the backdrop bends behind it
   - ior + thickness: how strongly it bends (1.5 = window glass, 1.7 = heavy crystal; thick = more lens-like)
   - attenuation: only the thickest parts pick up a faint cool tint, like real glass
   - dispersion: faint rainbow fringes at the edges, like a prism
   - iridescence: a very thin, angle-dependent sheen (more would turn it milky) */
const glass = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  transmission: 1,
  roughness: 0,
  // keep this small: the bend is "thickness × ior", and too much makes the glass
  // sample from off screen, which turns it a flat milky grey
  thickness: 3,
  ior: 1.6,
  attenuationColor: new THREE.Color(0xdbe9f6),
  attenuationDistance: 40,
  dispersion: 5,
  iridescence: 0.15,
  iridescenceIOR: 1.3,
  specularIntensity: 1,
  envMapIntensity: 1.6,
});

/* The R: the same clear glass, tinted blue. In transmissive glass, "color" tints
   the light that passes through, so it stays see-through (like blue bottle glass)
   instead of turning into painted plastic. */
const blueGlass = glass.clone();
// keep the tint light: a deep color, or stacking it with attenuation, makes it opaque again
blueGlass.color = new THREE.Color(0x6aa2ff);
blueGlass.attenuationColor = new THREE.Color(0x8fbcff);
blueGlass.attenuationDistance = 20;
// also let the real sky behind show through directly (plain see-through blending),
// so the bands behind the bar stay visible through the blue
blueGlass.transparent = true;
blueGlass.opacity = 0.7;

const mark = new THREE.Group();
mark.add(new THREE.Mesh(makeGeometry(navyShapes, navyExtrude), blueGlass));
mark.add(new THREE.Mesh(makeGeometry(silverShapes, silverExtrude), glass));
scene.add(mark);

/* ---------- Camera + shot list ----------
   Each shot: how long it lasts, where the camera starts/ends (from/to),
   what it looks at (lookFrom/lookTo), and its lens (fov). Between shots: a hard cut. */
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
    // 1. close-up from below: the glass swoosh in front, the blue R behind it
    duration: 3.6,
    fov: 32,
    from: [8, -7, 17],
    to: [5, -6, 16],
    lookFrom: [-3, -2, 0],
    lookTo: [-4, -1.5, 0],
  },
  {
    // 2. pull back: the whole mark floats in the middle, turning slightly
    duration: 4,
    fov: 30,
    from: [18, 4, 98],
    to: [-12, 2, 92],
    lookFrom: [0, 0, 0],
    lookTo: [0, 0, 0],
  },
  {
    // 3. low close-up of the R's top edge against the sky
    duration: 2.3,
    fov: 34,
    from: [-2, 2, 16],
    to: [-4, 3, 15],
    lookFrom: [-7, 11, 1],
    lookTo: [-8, 12, 1],
  },
  {
    // 4. looking down on the R's top corner
    duration: 2.3,
    fov: 34,
    from: [4, 26, 16],
    to: [2, 25, 13],
    lookFrom: [-4, 10, 2],
    lookTo: [-4.5, 10, 2],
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
// ?t=5 freezes the film at 5 seconds (used to check each shot).
// "Reduce motion" turned on in the visitor's settings: freeze at 5.6s, the shot with the whole R centered.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const frozen = new URLSearchParams(location.search).get("t") ?? (reduceMotion ? "5.6" : null);
// a frozen film doesn't need drawing 60 times a second: draw it for half a second (the glass
// needs a few frames to build its see-through look), then again only after a resize
let framesToDraw = 30;
window.addEventListener("resize", () => {
  framesToDraw = 30;
});
let visible = true;
let elapsed = 0;
let last = performance.now();

new IntersectionObserver((entries) => {
  visible = entries[0].isIntersecting;
}).observe(canvas);

function frame(now) {
  const delta = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (visible && !document.hidden && (frozen === null || framesToDraw > 0)) {
    framesToDraw -= 1;
    elapsed += delta;
    placeCamera(frozen !== null ? Number(frozen) : elapsed);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

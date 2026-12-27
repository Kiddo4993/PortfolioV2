// The Robots chapter: the Blender robot (robot/robot.glb) on a patch of VEX
// field, driven by robot.mjs, the same move-to-point controller the terminal
// version runs. The drive is simulated once up front, so scrolling scrubs a
// recorded run: scroll back and it reverses exactly.
import * as THREE from "three";
import { GLTFLoader } from "./vendor/GLTFLoader.js";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";
import { createRobot, DT } from "./robot.mjs";

const IN = 0.0254;
const TRACK = 14.5; // in, wheel to wheel
const WHEEL_R = 2;  // in, 4 in omni wheels
const START = { x: 46, y: 104, theta: -Math.PI / 2 };
const ROUTE = [{ x: 46, y: 64 }, { x: 90, y: 46 }, { x: 98, y: 86 }];

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => 1 - Math.pow(1 - t, 3);
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

function simulate() {
  const robot = createRobot(START);
  const trace = [];
  let left = 0, right = 0, t = 0;
  for (const stop of ROUTE) {
    robot.retarget(stop);
    for (let i = 0; i < 6 / DT; i++) {
      robot.step();
      t += DT;
      left += (robot.wheel.v - robot.wheel.w * TRACK / 2) * DT;
      right += (robot.wheel.v + robot.wheel.w * TRACK / 2) * DT;
      if (i % 4 === 0) trace.push({ t, x: robot.pose.x, y: robot.pose.y, theta: robot.pose.theta, v: robot.wheel.v, err: robot.dist, left, right });
      if (robot.settled()) break;
    }
  }
  return trace;
}

function fieldTexture() {
  // grey foam tiles with seams, fading out at the edge so the patch sits in the painting
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d");
  g.fillStyle = "#3e3f44";
  g.fillRect(0, 0, 1024, 1024);
  const n = 6, s = 1024 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    g.fillStyle = (i + j) % 2 ? "#47484d" : "#424348";
    g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
  }
  g.strokeStyle = "rgba(255,255,255,0.55)";
  g.lineWidth = 7;
  g.beginPath(); g.moveTo(512, 0); g.lineTo(512, 1024); g.stroke();
  const fade = g.createRadialGradient(512, 512, 150, 512, 512, 500);
  fade.addColorStop(0, "rgba(0,0,0,0.92)");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  g.globalCompositeOperation = "destination-in";
  g.fillStyle = fade;
  g.fillRect(0, 0, 1024, 1024);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export async function mountRobot(canvas, readout) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 40);

  const key = new THREE.DirectionalLight(0xfff1dc, 2.6);
  key.position.set(1.6, 3.2, 1.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = key.shadow.camera.bottom = -1.6;
  key.shadow.camera.right = key.shadow.camera.top = 1.6;
  key.shadow.radius = 4;
  key.shadow.bias = -0.0004;
  scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x2a2620, 0.55));

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(112 * IN, 112 * IN),
    new THREE.MeshStandardMaterial({ map: fieldTexture(), color: 0x8a8a8a, transparent: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.25 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const gltf = await new GLTFLoader().loadAsync("robot/robot.glb");
  const bot = gltf.scene;
  const wheels = [];
  let arm = null;
  bot.traverse((o) => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    if (/^SM_Wheel_/.test(o.name)) wheels.push({ node: o, left: /L$/.test(o.name), rest: o.rotation.x });
    if (o.name === "PV_Arm") arm = { node: o, rest: o.rotation.x };
  });
  const rig = new THREE.Group();
  rig.add(bot);
  scene.add(rig);

  const trace = simulate();
  const total = trace[trace.length - 1].t;
  const at = (x, y) => new THREE.Vector3((x - 72) * IN, 0, (y - 72) * IN);

  let w = 0, h = 0;
  function resize() {
    const r = canvas.getBoundingClientRect();
    if (r.width === w && r.height === h) return;
    w = r.width; h = r.height;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the robot clear of the copy: right of it on wide screens, below it on phones
    if (w > h) camera.setViewOffset(w, h, -w * 0.14, 0, w, h);
    else camera.setViewOffset(w, h, 0, -h * 0.12, w, h);
    camera.updateProjectionMatrix();
  }

  const fmt = (n, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toFixed(d);

  function update(p) {
    resize();
    // 0–6% settle in, 6–74% drive the route, 74–88% lift the arm, 88–100% rise above it
    const drive = clamp01((p - 0.06) / 0.68);
    const s = trace[Math.min(trace.length - 1, Math.round(drive * (trace.length - 1)))];
    const pos = at(s.x, s.y);
    rig.position.copy(pos);
    rig.rotation.y = -s.theta - Math.PI / 2;
    for (const wh of wheels) wh.node.rotation.x = wh.rest - (wh.left ? s.left : s.right) / WHEEL_R;
    if (arm) arm.node.rotation.x = arm.rest + smooth(clamp01((p - 0.74) / 0.14)) * THREE.MathUtils.degToRad(68);

    // the camera circles slowly, then cranes up over the robot at the end
    const rise = ease(clamp01((p - 0.86) / 0.14));
    const orbit = -0.65 + p * 1.1;
    const narrow = Math.max(1, 1.25 / camera.aspect); // phones: step back so it fits the width
    const dist = lerp(1.75, 1.05, rise) * narrow, height = lerp(0.62, 2.1, rise) * Math.sqrt(narrow);
    const target = pos.clone().add(new THREE.Vector3(0, 0.16, 0));
    camera.position.set(target.x + Math.sin(orbit) * dist, height, target.z + Math.cos(orbit) * dist);
    camera.lookAt(target);
    key.target.position.copy(pos);
    key.position.set(pos.x + 1.6, 3.2, pos.z + 1.2);

    renderer.render(scene, camera);

    if (readout) {
      readout.x.textContent = `${fmt(s.x)} in`;
      readout.y.textContent = `${fmt(s.y)} in`;
      readout.t.textContent = `${Math.round((((-s.theta * 180) / Math.PI) % 360 + 360) % 360)}°`;
      readout.e.textContent = `${fmt(drive >= 1 ? 0 : s.err)} in`;
      readout.v.textContent = `${Math.round(Math.abs(s.v))} in/s`;
    }
  }

  return { update, total };
}

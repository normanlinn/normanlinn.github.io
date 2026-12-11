// The "Flight path" globe on the home page: a dotted Three.js globe with the RGN → ZRH → LAX
// route, a plane flying it, city pins with HTML labels, drag-to-spin with inertia, and Motion
// springs that turn the globe to a city when its stop in the list is hovered or focused.
// board.ts loads this bundle only when the section comes near the screen.
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  RingGeometry,
  Scene,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { animate } from 'motion';

const wrap = document.querySelector<HTMLElement>('.globe-wrap');
const canvas = wrap?.querySelector<HTMLCanvasElement>('canvas.globe');
const labelLayer = wrap?.querySelector<HTMLElement>('.globe-labels');

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MINT = new Color('#9cb8ec');
const ROSE = new Color('#ef4b4f');
const deg = Math.PI / 180;

const cities = [
  { code: 'RGN', name: 'Yangon', lat: 16.9, lon: 96.13 },
  { code: 'ZRH', name: 'Zurich', lat: 47.46, lon: 8.55 },
  { code: 'LAX', name: 'Los Angeles', lat: 33.94, lon: -118.41 },
];

/** A point on the unit sphere; longitude 0 faces the camera before any rotation. */
const toVector = (lat: number, lon: number, r = 1) =>
  new Vector3(
    r * Math.cos(lat * deg) * Math.sin(lon * deg),
    r * Math.sin(lat * deg),
    r * Math.cos(lat * deg) * Math.cos(lon * deg),
  );

function start(canvas: HTMLCanvasElement, labelLayer: HTMLElement, wrap: HTMLElement) {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    wrap.classList.add('globe-off');
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0, 4.6);

  // Outer group tilts (x), inner group spins (y): turning to a city is just two angles.
  const tilt = new Group();
  const spin = new Group();
  tilt.add(spin);
  scene.add(tilt);

  // A dark core hides the dots on the far side so the globe reads as solid.
  spin.add(new Mesh(new SphereGeometry(0.985, 64, 64), new MeshBasicMaterial({ color: 0x081634 })));

  // Fibonacci-spaced dots across the sphere
  const count = 1800;
  const dots = new Float32Array(count * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    dots.set([Math.cos(golden * i) * r, y, Math.sin(golden * i) * r], i * 3);
  }
  const dotGeometry = new BufferGeometry();
  dotGeometry.setAttribute('position', new BufferAttribute(dots, 3));
  spin.add(
    new Points(
      dotGeometry,
      new PointsMaterial({ color: 0xd9d6cf, size: 0.014, transparent: true, opacity: 0.8 }),
    ),
  );

  // Graticule every 30°
  const grid: number[] = [];
  for (let lat = -60; lat <= 60; lat += 30)
    for (let lon = 0; lon < 360; lon += 3) {
      const a = toVector(lat, lon, 1.002);
      const b = toVector(lat, lon + 3, 1.002);
      grid.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  for (let lon = 0; lon < 360; lon += 30)
    for (let lat = -90; lat < 90; lat += 3) {
      const a = toVector(lat, lon, 1.002);
      const b = toVector(lat + 3, lon, 1.002);
      grid.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  const gridGeometry = new BufferGeometry();
  gridGeometry.setAttribute('position', new Float32BufferAttribute(grid, 3));
  spin.add(
    new LineSegments(gridGeometry, new LineBasicMaterial({ color: MINT, transparent: true, opacity: 0.07 })),
  );

  // Atmosphere: a fresnel rim on a slightly larger back-facing sphere
  scene.add(
    new Mesh(
      new SphereGeometry(1.16, 64, 64),
      new ShaderMaterial({
        side: BackSide,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { color: { value: MINT } },
        vertexShader: `varying vec3 vNormal;
          void main() { vNormal = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform vec3 color; varying vec3 vNormal;
          void main() { float rim = pow(clamp(-dot(vNormal, vec3(0.0, 0.0, 1.0)) * 2.0, 0.0, 1.0), 2.5); gl_FragColor = vec4(color, rim * 0.32); }`,
      }),
    ),
  );

  // Route arcs: great-circle paths lifted off the surface
  const arcPoints = (from: Vector3, to: Vector3, steps = 96) => {
    const angle = from.angleTo(to);
    return Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      const p = new Vector3()
        .copy(from)
        .multiplyScalar(Math.sin((1 - t) * angle))
        .add(to.clone().multiplyScalar(Math.sin(t * angle)))
        .divideScalar(Math.sin(angle));
      return p.multiplyScalar(1 + Math.sin(Math.PI * t) * angle * 0.16);
    });
  };
  const legs = cities.slice(0, -1).map((c, i) => {
    const points = arcPoints(toVector(c.lat, c.lon), toVector(cities[i + 1].lat, cities[i + 1].lon));
    const geometry = new BufferGeometry().setFromPoints(points);
    const line = new Line(geometry, new LineBasicMaterial({ color: MINT, transparent: true, opacity: 0.35 }));
    const glow = new Line(
      geometry.clone(),
      new LineBasicMaterial({ color: ROSE, transparent: true, opacity: 1 }),
    );
    spin.add(line, glow);
    return { points, glow };
  });
  const route = legs.flatMap((leg, i) => (i ? leg.points.slice(1) : leg.points));

  // The plane: a small flat arrowhead that follows the route and faces along it
  const planeShape = new Shape();
  planeShape.moveTo(0, 0.05);
  planeShape.lineTo(0.03, -0.03);
  planeShape.lineTo(0, -0.015);
  planeShape.lineTo(-0.03, -0.03);
  planeShape.closePath();
  const plane = new Mesh(
    new ShapeGeometry(planeShape),
    new MeshBasicMaterial({ color: 0xffffff, side: DoubleSide }),
  );
  spin.add(plane);

  // City pins: a bright dot and a pulsing ring, with an HTML label kept beside each
  const pins = cities.map(c => {
    const position = toVector(c.lat, c.lon, 1.004);
    const dot = new Mesh(new CircleGeometry(0.018, 24), new MeshBasicMaterial({ color: MINT }));
    const ring = new Mesh(
      new RingGeometry(0.03, 0.036, 32),
      new MeshBasicMaterial({ color: MINT, transparent: true, side: DoubleSide }),
    );
    for (const mesh of [dot, ring]) {
      mesh.position.copy(position);
      mesh.lookAt(position.clone().multiplyScalar(2));
      spin.add(mesh);
    }
    const label = document.createElement('span');
    label.className = 'globe-label';
    label.innerHTML = `<b>${c.code}</b> ${c.name}`;
    labelLayer.append(label);
    return { ...c, position, ring, label };
  });

  // Orientation, with inertia while dragging and Motion springs when a city is chosen
  const view = { lon: 40, lat: 18 };
  let velocity = reduced ? 0 : 0.06;
  let dragging = false;
  let focused = false;
  let last = { x: 0, y: 0 };

  canvas.addEventListener('pointerdown', event => {
    dragging = true;
    focused = false;
    last = { x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    wrap.classList.add('grabbing');
  });
  canvas.addEventListener('pointermove', event => {
    if (!dragging) return;
    const dx = event.clientX - last.x;
    const dy = event.clientY - last.y;
    last = { x: event.clientX, y: event.clientY };
    view.lon -= dx * 0.35;
    view.lat = Math.max(-50, Math.min(60, view.lat + dy * 0.25));
    velocity = -dx * 0.35;
  });
  const release = () => {
    dragging = false;
    wrap.classList.remove('grabbing');
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  const focusCity = (code: string) => {
    const city = cities.find(c => c.code === code);
    if (!city) return;
    focused = true;
    velocity = 0;
    // Take the short way round
    let lon = city.lon;
    while (lon - view.lon > 180) lon -= 360;
    while (lon - view.lon < -180) lon += 360;
    const options = reduced ? { duration: 0 } : { type: 'spring' as const, stiffness: 70, damping: 16 };
    animate(view, { lon, lat: city.lat * 0.8 }, options);
    pins.forEach(p => p.label.classList.toggle('on', p.code === code));
  };
  const clearFocus = () => {
    focused = false;
    pins.forEach(p => p.label.classList.remove('on'));
  };
  document.querySelectorAll<HTMLElement>('[data-city]').forEach(button => {
    const go = () => focusCity(button.dataset.city!);
    button.addEventListener('pointerenter', go);
    button.addEventListener('focus', go);
    button.addEventListener('click', go);
    button.addEventListener('pointerleave', clearFocus);
    button.addEventListener('blur', clearFocus);
  });

  const resize = () => {
    const { width, height } = wrap.getBoundingClientRect();
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(wrap);
  resize();

  const normal = new Vector3();
  const screen = new Vector3();
  let progress = 0;
  let previous = performance.now();

  const render = (now: number) => {
    const dt = Math.min(0.05, (now - previous) / 1000);
    previous = now;
    if (!dragging && !focused && !reduced) {
      velocity += (6 - velocity) * 0.02; // settle back to a slow cruise
      view.lon += velocity * dt;
    } else if (!dragging) velocity *= 0.9;

    spin.rotation.y = -view.lon * deg;
    tilt.rotation.x = view.lat * deg;

    // Plane along the whole route, then a short pause at LAX before the next departure
    if (!reduced) progress = (progress + dt * 0.09) % 1.25;
    const t = Math.min(1, reduced ? 0.62 : progress);
    const index = Math.min(route.length - 2, Math.floor(t * (route.length - 1)));
    const here = route[index];
    const next = route[index + 1];
    plane.position.copy(here);
    plane.up.copy(next.clone().sub(here).normalize());
    plane.lookAt(here.clone().multiplyScalar(2));
    plane.visible = t < 1;

    // A bright trail that grows along each leg as the plane flies it
    let offset = 0;
    for (const leg of legs) {
      const n = leg.points.length - 1;
      const reach = Math.max(0, Math.min(n, index - offset));
      leg.glow.geometry.setDrawRange(Math.max(0, reach - 26), Math.max(0, Math.min(26, reach)) + 1);
      offset += n;
    }

    for (const pin of pins) {
      const pulse = reduced ? 0.4 : (now / 1400 + pin.lat) % 1;
      pin.ring.scale.setScalar(1 + pulse * 1.6);
      (pin.ring.material as MeshBasicMaterial).opacity = 1 - pulse;
      normal.copy(pin.position).applyMatrix4(spin.matrixWorld).normalize();
      const facing = normal.dot(camera.position.clone().normalize());
      screen.copy(pin.position).applyMatrix4(spin.matrixWorld).project(camera);
      pin.label.style.translate = `${((screen.x + 1) / 2) * wrap.clientWidth}px ${((1 - screen.y) / 2) * wrap.clientHeight}px`;
      pin.label.classList.toggle('flip', screen.x > 0.35); // keep labels inside the frame near the right edge
      pin.label.style.opacity = String(Math.max(0, Math.min(1, (facing - 0.15) * 4)));
    }

    renderer.render(scene, camera);
  };

  // Draw only while the globe is on screen and the tab is visible
  let visible = false;
  let frame = 0;
  const loop = (now: number) => {
    render(now);
    frame = requestAnimationFrame(loop);
  };
  const update = () => {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden) {
      previous = performance.now();
      frame = requestAnimationFrame(loop);
    }
  };
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    update();
  }).observe(wrap);
  document.addEventListener('visibilitychange', update);
  wrap.classList.add('globe-on');
  render(performance.now());
}

if (canvas && labelLayer && wrap) start(canvas, labelLayer, wrap);

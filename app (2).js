// Ahmed Mahmoud — portfolio. Hero scene + small UI touches.
// Three.js loads from a CDN as an ES module; if it fails or WebGL is missing,
// the hero falls back to a CSS orb and the page stays fully usable.

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';
const hero = document.querySelector('.hero');
const canvas = document.getElementById('scene');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* nav gets a solid background once the page scrolls */
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 12);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

function fallback() {
  hero.classList.add('no-webgl');
}

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) {
    return false;
  }
}

async function start() {
  if (!canvas || !webglAvailable()) return fallback();

  let THREE;
  try {
    THREE = await import(THREE_URL);
  } catch (e) {
    return fallback();
  }

  const small = window.matchMedia('(max-width: 860px)').matches;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.setClearAlpha(0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 6.4);

  const group = new THREE.Group();
  scene.add(group);

  // dark faceted core, bright edges, and a wider wireframe shell for depth
  const geo = new THREE.IcosahedronGeometry(1.42, 1);
  const core = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      color: 0x0c0e17,
      metalness: 0.95,
      roughness: 0.22,
      flatShading: true
    })
  );
  group.add(core);

  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo),
    new THREE.LineBasicMaterial({
      color: 0xb3a6ff,
      transparent: true,
      opacity: 0.95
    })
  );
  edges.scale.setScalar(1.004);
  group.add(edges);

  const shell = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(2.12, 0)),
    new THREE.LineBasicMaterial({
      color: 0x5f7bff,
      transparent: true,
      opacity: 0.16
    })
  );
  group.add(shell);

  const ring = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.TorusGeometry(2.32, 0.004, 6, 96)),
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.26 })
  );
  ring.rotation.set(Math.PI / 2.6, 0.3, 0);
  group.add(ring);

  // particles
  const count = small ? 320 : 620;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 3.1 + Math.random() * 3.4;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({
      color: 0x9aa6ff,
      size: small ? 0.035 : 0.028,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  scene.add(points);

  scene.add(new THREE.AmbientLight(0x404060, 1.1));
  const key = new THREE.DirectionalLight(0xb3a4ff, 3.2);
  key.position.set(3.2, 4.2, 5);
  scene.add(key);
  const rim = new THREE.PointLight(0x38bdf8, 22, 24);
  rim.position.set(-4.2, -2.4, 3.2);
  scene.add(rim);

  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 520 ? 48 : 40;
    camera.updateProjectionMatrix();
  }
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);

  // pointer parallax (skipped for reduced motion and touch-only devices)
  const pointer = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  const fine = window.matchMedia('(pointer: fine)').matches;
  if (fine && !reduceMotion) {
    window.addEventListener('pointermove', (e) => {
      target.x = (e.clientX / window.innerWidth - 0.5) * 2;
      target.y = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  const clock = new THREE.Clock();
  let raf = 0;
  let visible = true;

  function frame() {
    raf = 0;
    const dt = Math.min(clock.getDelta(), 0.05);

    if (!reduceMotion) {
      pointer.x += (target.x - pointer.x) * Math.min(1, dt * 3.2);
      pointer.y += (target.y - pointer.y) * Math.min(1, dt * 3.2);

      group.rotation.y += dt * 0.16;
      group.rotation.x = -pointer.y * 0.28 + Math.sin(clock.elapsedTime * 0.25) * 0.05;
      group.position.x = pointer.x * 0.18;
      group.position.y = -pointer.y * 0.12;
      ring.rotation.z += dt * 0.05;
      shell.rotation.y -= dt * 0.09;
      shell.rotation.x += dt * 0.03;
      points.rotation.y -= dt * 0.012;
    }

    renderer.render(scene, camera);
    if (visible) raf = requestAnimationFrame(frame);
  }

  function play() {
    if (!raf) {
      clock.getDelta();
      raf = requestAnimationFrame(frame);
    }
  }
  function pause() {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  // stop the loop when the hero is off screen or the tab is hidden
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      visible ? play() : pause();
    }, { threshold: 0.01 }).observe(hero);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else if (visible) play();
  });

  // first paint
  if (reduceMotion) {
    group.rotation.set(0.22, -0.5, 0);
    renderer.render(scene, camera);
  } else {
    play();
  }
}

start();

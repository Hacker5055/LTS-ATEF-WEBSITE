// One lightweight, local WebGL scene behind the portrait. The site is usable without it.
async function mountScene() {
  const portrait = document.getElementById('portrait');
  const canvas = document.getElementById('portrait-scene');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return;

  const T = await import('./assets/vendor/three.js');
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(36, 1, 0.1, 30);
  camera.position.z = 8.3;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);

  scene.add(new T.AmbientLight(0xceb5ff, 1.35));
  const key = new T.DirectionalLight(0xeae0ff, 3.1);
  key.position.set(-3, 4, 5);
  const edge = new T.DirectionalLight(0xa979fe, 2);
  edge.position.set(3, -2, -1);
  scene.add(key, edge);

  const orbit = new T.Group();
  const alloy = new T.MeshStandardMaterial({ color: 0x9d7bc5, metalness: 0.38, roughness: 0.28 });
  const hairline = new T.MeshBasicMaterial({ color: 0xd7b9ef, transparent: true, opacity: 0.54 });
  const rim = new T.Mesh(new T.TorusGeometry(1.97, 0.048, 12, 112), alloy);
  const trace = new T.Mesh(new T.TorusGeometry(2.14, 0.010, 5, 104, Math.PI * 1.57), hairline);
  trace.rotation.z = -0.56;
  orbit.add(rim, trace);
  scene.add(orbit);

  const amethyst = new T.MeshStandardMaterial({ color: 0x74549f, metalness: 0.25, roughness: 0.28, flatShading: true });
  const facetEdge = new T.LineBasicMaterial({ color: 0xc2a2eb, transparent: true, opacity: 0.52 });
  function crystal(radius, x, y, z) {
    const geometry = new T.OctahedronGeometry(radius);
    const mesh = new T.Mesh(geometry, amethyst);
    mesh.add(new T.LineSegments(new T.EdgesGeometry(geometry), facetEdge));
    mesh.position.set(x, y, z);
    mesh.scale.y = 1.48;
    scene.add(mesh);
    return mesh;
  }
  const crystalNear = crystal(0.34, -1.95, 0.66, 0.5);
  const crystalFar = crystal(0.19, 1.92, -0.72, 0.3);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pointerX = 0;
  let pointerY = 0;
  let displayedX = 0;
  let displayedY = 0;
  let visible = true;
  let contextLost = false;
  let frameId = 0;

  function paint(now) {
    if (contextLost) return;
    const moving = !reduceMotion.matches;
    const time = moving ? now * 0.001 : 0;
    displayedX = moving ? displayedX + (pointerX - displayedX) * .055 : 0;
    displayedY = moving ? displayedY + (pointerY - displayedY) * .055 : 0;
    orbit.rotation.set(0.34 + displayedY * .21, -.38 + Math.sin(time * .45) * .10 + displayedX * .3, -.43);
    crystalNear.position.y = .66 + Math.sin(time * .93) * .12;
    crystalNear.rotation.set(.35 + time * .14, .60 + time * .44, -.22);
    crystalFar.position.y = -.72 + Math.sin(time * 1.14 + 1.8) * .10;
    crystalFar.rotation.set(.59, -.4 + time * .39, .38 + time * .19);
    renderer.render(scene, camera);
  }

  function frame(now) {
    frameId = 0;
    if (!visible || document.hidden || contextLost || reduceMotion.matches) return;
    paint(now);
    frameId = requestAnimationFrame(frame);
  }

  function syncAnimation() {
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
    if (!visible || document.hidden || contextLost) return;
    if (reduceMotion.matches) paint(0);
    else frameId = requestAnimationFrame(frame);
  }

  const resize = () => {
    const width = portrait.clientWidth;
    const height = portrait.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (visible) paint(performance.now());
  };

  new ResizeObserver(resize).observe(portrait);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncAnimation();
  }).observe(portrait);
  portrait.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reduceMotion.matches) return;
    const rect = portrait.getBoundingClientRect();
    pointerX = (event.clientX - rect.left) / rect.width - .5;
    pointerY = (event.clientY - rect.top) / rect.height - .5;
  });
  portrait.addEventListener('pointerleave', () => { pointerX = pointerY = 0; });
  reduceMotion.addEventListener('change', () => { pointerX = pointerY = 0; syncAnimation(); });
  document.addEventListener('visibilitychange', syncAnimation);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    portrait.classList.remove('has-scene');
    syncAnimation();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    portrait.classList.add('has-scene');
    resize();
    syncAnimation();
  });
  resize();
  portrait.classList.add('has-scene');
  syncAnimation();
}

mountScene().catch(() => {
  // The CSS orbit remains in place if WebGL or the scene module is unavailable.
});

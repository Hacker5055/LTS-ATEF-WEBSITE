// One WebGL pass wraps the sculpted orbit around the original cutout.
async function mountScene() {
  const portrait = document.getElementById('portrait');
  const greeting = document.getElementById('portrait-greeting');
  const canvas = document.getElementById('portrait-scene');
  const picture = portrait.querySelector('.character-picture');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return;

  const [T] = await Promise.all([import('./assets/vendor/three.js?v=depth-1'), picture.decode()]);
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.setClearColor(0x000000, 0);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(38, 1, 0.1, 30);
  camera.position.z = 8.55;

  // Depth only: the page image remains visible and clickable. Its alpha silhouette
  // stops the far ribbons, while near ribbons naturally pass in front of it.
  const silhouette = new T.Texture(picture);
  silhouette.needsUpdate = true;
  const depthMaterial = new T.MeshBasicMaterial({ map: silhouette, alphaTest: .4, colorWrite: false });
  depthMaterial.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <alphatest_fragment>', `
      diffuseColor.a *= smoothstep(.006, .17, vMapUv.y);
      #include <alphatest_fragment>`);
  };
  const depthCutout = new T.Mesh(new T.PlaneGeometry(1, 1), depthMaterial);
  depthCutout.position.z = .12;
  depthCutout.renderOrder = -10;
  scene.add(depthCutout);

  function fitSilhouette() {
    const stage = portrait.getBoundingClientRect();
    const element = picture.getBoundingClientRect();
    const aspect = picture.naturalWidth / picture.naturalHeight;
    const fitWidth = Math.min(element.width, element.height * aspect);
    const fitHeight = fitWidth / aspect;
    const worldHeight = 2 * (camera.position.z - depthCutout.position.z) * Math.tan(camera.fov * Math.PI / 360);
    const unitsPerPixel = worldHeight / stage.height;
    depthCutout.scale.set(fitWidth * unitsPerPixel, fitHeight * unitsPerPixel, 1);
    depthCutout.position.x = (element.left + element.width / 2 - stage.left - stage.width / 2) * unitsPerPixel;
    depthCutout.position.y = (stage.top + stage.height / 2 - element.bottom + fitHeight / 2) * unitsPerPixel;
  }

  scene.add(new T.AmbientLight(0xc7a9ff, 1.1));
  const key = new T.DirectionalLight(0xffe6f1, 3.24);
  key.position.set(-4, 4, 5);
  const edge = new T.DirectionalLight(0xb753fa, 2.52);
  edge.position.set(3, -1, -2);
  const fill = new T.DirectionalLight(0x9295ff, 1.62);
  fill.position.set(5, 0, 3);
  scene.add(key, edge, fill);

  const orbit = new T.Group();
  const flare = {
    riftTime: { value: 0 },
    riftSweep: { value: -1 },
    riftHeat: { value: 0 },
  };

  function silk(color) {
    const material = new T.MeshStandardMaterial({
      color, roughness: 0.24, metalness: 0.34, emissive: 0x280f5b, emissiveIntensity: 0.32,
    });
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, flare);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 ribbonUv;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nribbonUv = uv;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec2 ribbonUv;
          uniform float riftTime;
          uniform float riftSweep;
          uniform float riftHeat;`)
        .replace('#include <opaque_fragment>', `
          float rimLight = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.25);
          float spectrum = .5 + .5 * sin(ribbonUv.x * 14.0 + normal.x * 3.3 + riftTime * .55);
          vec3 iridescence = mix(vec3(.20, .045, .62), vec3(.88, .43, .76), spectrum);
          float glint = pow(.5 + .5 * sin(normal.y * 7.0 + normal.z * 4.0 + ribbonUv.x * 17.0), 9.0);
          float sweep = exp(-pow(abs(ribbonUv.x - riftSweep) * 6.0, 2.0)) * riftHeat;
          outgoingLight += iridescence * (.075 + .38 * rimLight) + vec3(.62, .36, .93) * (.24 * glint + .51 * sweep);
          #include <opaque_fragment>`);
    };
    return material;
  }

  function ribbon({ radius, angle, sweep, width, depth, color, phase = 0 }) {
    const radial = 18;
    const along = 132;
    const geometry = new T.TorusGeometry(1, .1, radial, along, sweep);
    const positions = geometry.attributes.position;
    for (let j = 0; j <= radial; j += 1) {
      const cross = j / radial * 2 * Math.PI;
      for (let i = 0; i <= along; i += 1) {
        const progress = i / along;
        const a = angle + progress * sweep;
        const roll = a * .69 + Math.sin(a * 2.2) * .3 + phase;
        const taper = .05 + .95 * Math.pow(Math.sin(Math.PI * progress), .51);
        const u = Math.cos(cross) * width * taper;
        const v = Math.sin(cross) * depth * taper;
        const r = radius + Math.sin(a * 2.0 + phase) * .115 + u * Math.cos(roll) - v * Math.sin(roll);
        const z = Math.sin(a * 1.7 + phase) * .24 + u * Math.sin(roll) + v * Math.cos(roll);
        positions.setXYZ(j * (along + 1) + i, r * Math.cos(a), r * Math.sin(a), z);
      }
    }
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return new T.Mesh(geometry, silk(color));
  }

  orbit.add(
    ribbon({ radius: 2.28, angle: .37, sweep: 5.45, width: .30, depth: .068, color: 0xc38af8 }),
    ribbon({ radius: 2.52, angle: 1.07, sweep: 3.85, width: .115, depth: .028, color: 0x884ec3, phase: 1.65 }),
    ribbon({ radius: 2.05, angle: 3.82, sweep: 1.92, width: .058, depth: .019, color: 0xad77db, phase: .24 }),
  );
  const tracer = new T.Mesh(
    new T.TorusGeometry(2.69, .009, 5, 116, 4.73),
    new T.MeshBasicMaterial({ color: 0xe1bbfb, transparent: true, opacity: .58 }),
  );
  tracer.rotation.z = .67;
  orbit.add(tracer);
  scene.add(orbit);

  const stone = new T.MeshStandardMaterial({ color: 0x7c4bc4, metalness: .28, roughness: .29, flatShading: true });
  const edges = new T.LineBasicMaterial({ color: 0xd6b5ff, transparent: true, opacity: .5 });
  const stones = [
    { radius: .25, x: -2.59, y: .69, z: .38, scale: 1.59, phase: .2 },
    { radius: .16, x: 2.48, y: .57, z: .14, scale: 1.38, phase: 2.1 },
    { radius: .1, x: -1.65, y: -1.72, z: .2, scale: 1.74, phase: 3.3 },
  ].map(spec => {
    const geometry = new T.OctahedronGeometry(spec.radius);
    const mesh = new T.Mesh(geometry, stone);
    mesh.add(new T.LineSegments(new T.EdgesGeometry(geometry), edges));
    mesh.position.set(spec.x, spec.y, spec.z);
    mesh.scale.y = spec.scale;
    scene.add(mesh);
    return { ...spec, mesh };
  });

  const sparks = new T.Group();
  const sparkGeometry = new T.OctahedronGeometry(.075);
  const sparkMaterial = new T.MeshBasicMaterial({ color: 0xe4b8ff });
  const shards = Array.from({ length: 12 }, (_, i) => {
    const spark = new T.Mesh(sparkGeometry, sparkMaterial);
    sparks.add(spark);
    return { spark, angle: i * Math.PI * 2 / 12 + Math.sin(i * 6) * .24, size: .54 + (i % 4) * .15 };
  });
  sparks.visible = false;
  scene.add(sparks);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pointerX = 0;
  let pointerY = 0;
  let displayedX = 0;
  let displayedY = 0;
  let visible = true;
  let contextLost = false;
  let frameId = 0;
  let pulseStart = -Infinity;

  function paint(now) {
    if (contextLost) return;
    const moving = !reduceMotion.matches;
    const time = moving ? now * .001 : 0;
    const rawPulse = moving ? (now - pulseStart) / 1150 : Infinity;
    const pulse = Math.min(1, Math.max(0, rawPulse));
    const active = rawPulse >= 0 && rawPulse < 1;
    const heat = active ? Math.sin(Math.PI * pulse) * (1 - .25 * pulse) : 0;
    displayedX = moving ? displayedX + (pointerX - displayedX) * .055 : 0;
    displayedY = moving ? displayedY + (pointerY - displayedY) * .055 : 0;
    flare.riftTime.value = time;
    flare.riftSweep.value = -.12 + pulse * 1.24;
    flare.riftHeat.value = heat;
    orbit.rotation.set(-.57 + displayedY * .24, -.29 + Math.sin(time * .48) * .085 + displayedX * .34, -.24 + heat * .085);
    orbit.scale.setScalar(1 + heat * .052);

    for (const { mesh, y, phase } of stones) {
      mesh.position.y = y + Math.sin(time * .87 + phase) * .13;
      mesh.rotation.set(.45 + time * .23 + phase, .68 + time * .39, -.22 + time * .11);
    }
    sparks.visible = active;
    if (active) {
      const distance = .84 + 1.84 * (1 - (1 - pulse) ** 2);
      for (const { spark, angle, size } of shards) {
        spark.position.set(Math.cos(angle) * distance * size, Math.sin(angle) * distance * size, Math.sin(angle * 3) * .5);
        spark.scale.setScalar((1 - pulse) * size);
        spark.rotation.set(angle + pulse, angle * 2, pulse * 4);
      }
    }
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

  function resize() {
    const width = portrait.clientWidth;
    const height = portrait.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    fitSilhouette();
    if (visible) paint(performance.now());
  }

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
  greeting.addEventListener('toggle', () => {
    if (greeting.open && !reduceMotion.matches) pulseStart = performance.now();
  });
  reduceMotion.addEventListener?.('change', () => { pointerX = pointerY = 0; syncAnimation(); });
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
  // The illustrated orbit and native greeting remain available without WebGL.
});

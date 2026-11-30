'use strict';
/* ───────────── the 3D bookshelf (three.js, vendored, loaded on demand) ─────────────
   The bookcase is the CC0 "Wooden Bookshelf Worn" model from Poly Haven, stored as
   vendor/bookshelf.glb. Books are thin boxes textured with the existing SVG covers.
   Everything here is lazy: three.js and the model are only fetched when a phone or
   computer can actually draw them, and the service worker caches them for offline use. */
const Shelf3D = (() => {
  let lib = null;      // { THREE, GLTFLoader }
  let current = null;  // live instance
  let seq = 0;         // bumps on every mount/release so late async work is dropped

  const isWeakPhone = () => {
    const dm = navigator.deviceMemory, hc = navigator.hardwareConcurrency;
    return (typeof dm === 'number' && dm > 0 && dm < 4) || (typeof hc === 'number' && hc > 0 && hc < 4);
  };
  function hasWebGL() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) { return false; }
  }
  function available() {
    return S.shelf3d !== false && location.protocol !== 'file:' && hasWebGL() && !isWeakPhone();
  }
  function load() {
    if (!lib) {
      /* these resolve against this script's own URL (js/), hence ../vendor */
      lib = Promise.all([import('../vendor/three.module.min.js'), import('../vendor/GLTFLoader.js')])
        .then(([THREE, mod]) => ({ THREE, GLTFLoader: mod.GLTFLoader }));
    }
    return lib;
  }

  /* deterministic little variations so every book has its own height, width and angle */
  function vibe(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return [
      ((h >>> 8) & 255) / 255, ((h >>> 16) & 255) / 255, ((h >>> 24) & 255) / 255
    ];
  }

  /* the SVG cover -> canvas -> texture */
  function coverTexture(THREE, svg) {
    return new Promise(resolve => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        try {
          const cv = document.createElement('canvas');
          cv.width = 300; cv.height = 420;
          cv.getContext('2d').drawImage(img, 0, 0, 300, 420);
          const t = new THREE.CanvasTexture(cv);
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 4;
          t.needsUpdate = true;
          resolve(t);
        } catch (e) { resolve(null); }
      };
      img.onerror = () => resolve(null);
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg width="300" height="420" '));
    });
  }

  /* soft oval shadow so the bookcase sits on something */
  function shadowTexture(THREE) {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const g = cv.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, 'rgba(40,16,24,.55)');
    grad.addColorStop(0.55, 'rgba(40,16,24,.22)');
    grad.addColorStop(1, 'rgba(40,16,24,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function disposeInstance(inst) {
    if (!inst) return;
    try { inst.ro && inst.ro.disconnect(); } catch (e) { /* ignore */ }
    try {
      inst.scene && inst.scene.traverse(o => {
        if (o.isMesh) {
          o.geometry && o.geometry.dispose();
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(m => {
            if (!m) return;
            ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap'].forEach(k => { if (m[k]) m[k].dispose(); });
            m.dispose();
          });
        }
      });
    } catch (e) { /* ignore */ }
    try {
      inst.env && inst.env.dispose && inst.env.dispose();
      inst.renderer && inst.renderer.dispose();
      if (inst.renderer && inst.renderer.forceContextLoss) inst.renderer.forceContextLoss();
      inst.renderer && inst.renderer.domElement && inst.renderer.domElement.remove();
    } catch (e) { /* ignore */ }
  }

  function release() {
    seq++;
    disposeInstance(current);
    current = null;
  }

  async function mount(host, books, open) {
    release();
    const token = seq;
    const stage = host && host.querySelector('[data-s3d-stage]');
    if (!stage) return;
    const dead = () => token !== seq || !document.body.contains(stage);
    const { THREE, GLTFLoader } = await load();
    if (dead()) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 's3d-gl';
    stage.innerHTML = '';
    stage.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
    const target = new THREE.Vector3(0, 1.03, 0);

    /* soft wash of warm light reflecting in the wood */
    const ec = document.createElement('canvas'); ec.width = 64; ec.height = 32;
    const eg = ec.getContext('2d');
    const egrad = eg.createLinearGradient(0, 0, 0, 32);
    egrad.addColorStop(0, '#fff5e2'); egrad.addColorStop(0.55, '#e6d2dc'); egrad.addColorStop(1, '#3a2016');
    eg.fillStyle = egrad; eg.fillRect(0, 0, 64, 32);
    const envSrc = new THREE.CanvasTexture(ec);
    envSrc.mapping = THREE.EquirectangularReflectionMapping;
    envSrc.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    let env = null;
    try { env = pmrem.fromEquirectangular(envSrc).texture; scene.environment = env; } catch (e) { /* no env, lights still work */ }
    pmrem.dispose(); envSrc.dispose();

    scene.add(new THREE.HemisphereLight(0xfff1de, 0x2a1410, 0.7));
    const key = new THREE.DirectionalLight(0xfff0d4, 2.3); key.position.set(2.4, 3.4, 3.6); scene.add(key);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.6; key.shadow.camera.far = 12;
    key.shadow.camera.left = -2; key.shadow.camera.right = 2;
    key.shadow.camera.top = 3; key.shadow.camera.bottom = -0.4;
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
    const fill = new THREE.DirectionalLight(0xd8c6ff, 0.8); fill.position.set(-3, 1.4, 1.8); scene.add(fill);
    const glow = new THREE.PointLight(0xffb894, 4, 9, 2); glow.position.set(0.1, 2.5, -1.1); scene.add(glow);

    /* ground shadow */
    const shTex = shadowTexture(THREE);
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.15, 1.05),
      new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false })
    );
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.002; scene.add(sh);

    let gltf;
    try { gltf = await new GLTFLoader().loadAsync('./vendor/bookshelf.glb'); }
    catch (e) { release(); throw new Error('The bookcase model could not be loaded.'); }
    if (dead()) { disposeInstance({ scene, renderer, env }); return; }

    const case3d = gltf.scene;
    const bb = new THREE.Box3().setFromObject(case3d);
    case3d.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
    case3d.traverse(o => {
      if (!o.isMesh) return;
      o.receiveShadow = true;
      if (o.material) { o.material.envMapIntensity = 0.7; o.material.needsUpdate = true; }
    });
    scene.add(case3d);

    /* shelf tops measured from the model (metres, origin at the floor) */
    const SHELVES = [0.108, 0.392, 0.672, 0.960, 1.277, 1.663];
    const SPINES = [0x6e1f3a, 0x8a3550, 0x4a3d66, 0x8f6f22, 0x23506e, 0x3f5c45];

    const pageMat = new THREE.MeshStandardMaterial({ color: 0xf6ead2, roughness: 0.9, metalness: 0 });
    const booksGroup = new THREE.Group();
    const meshes = [];
    const textures = await Promise.all(books.map(b => coverTexture(THREE, COVERS[b.cover] || COVERS.castle)));
    if (dead()) { textures.forEach(t => t && t.dispose()); disposeInstance({ scene, renderer, env }); return; }

    /* books spread over the shelves from the bottom up: 3, 3, 2, 2, 2 — the top shelf is left
       clear, the way a real bookcase looks when it is still being filled. */
    const PLAN = [3, 3, 2, 2, 2], GAP = 0.024;
    const shape = books.map(b => {
      const [r1, r2, r3] = vibe(b.id);
      return { h: 0.238 + r1 * 0.014, w: 0, yaw: (r3 - 0.5) * 0.035, r2 };
    });
    let next = 0;
    PLAN.forEach((count, shelf) => {
      const idx = [];
      for (let k = 0; k < count && next < books.length; k++) idx.push(next++);
      if (!idx.length) return;
      const clear = (SHELVES[shelf + 1] || 2.063) - SHELVES[shelf];
      idx.forEach(i => { shape[i].h = Math.min(shape[i].h, clear - 0.028); shape[i].w = shape[i].h * 0.715 * (0.98 + shape[i].r2 * 0.04); });
      const total = idx.reduce((n, i) => n + shape[i].w, 0) + GAP * (idx.length - 1);
      /* a soft contact shadow so the books sit on the board instead of floating above it */
      const pad = new THREE.Mesh(
        new THREE.PlaneGeometry(total + 0.12, 0.17),
        new THREE.MeshBasicMaterial({ map: shTex, transparent: true, opacity: 0.6, depthWrite: false })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(0, SHELVES[shelf] + 0.0016, 0.19);
      booksGroup.add(pad);
      let cursor = -total / 2;
      idx.forEach(i => {
        const { h, w, yaw } = shape[i];
        const b = books[i];
        const spine = new THREE.MeshStandardMaterial({ color: SPINES[i % SPINES.length], roughness: 0.72, metalness: 0.02 });
        const face = new THREE.MeshStandardMaterial({ map: textures[i], roughness: 0.5, metalness: 0.03 });
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.034), [spine, spine, spine, spine, face, spine]);
        mesh.position.set(cursor + w / 2, SHELVES[shelf] + h / 2, 0.19);
        mesh.rotation.y = yaw;
        mesh.castShadow = true; mesh.receiveShadow = true;
        mesh.userData.bookId = b.id;
        booksGroup.add(mesh);
        meshes.push(mesh);
        cursor += w + GAP;
      });
    });
    scene.add(booksGroup);

    /* camera that fits the bookcase whatever the screen shape */
    const view = { theta: 0.14, phi: 1.32, radius: 3.4 };
    function fit() {
      const w = stage.clientWidth || 600, h = stage.clientHeight || 480;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const t = Math.tan(camera.fov * Math.PI / 360);
      const rh = 2.16 / (2 * t);
      const rw = 1.9 / (2 * t * Math.max(camera.aspect, 0.4));
      view.radius = Math.max(rh, rw) * 1.03;
      camera.updateProjectionMatrix();
      place();
    }
    function place() {
      const r = view.radius, sp = Math.sin(view.phi);
      camera.position.set(target.x + sp * Math.sin(view.theta) * r, target.y + Math.cos(view.phi) * r, target.z + sp * Math.cos(view.theta) * r);
      camera.lookAt(target);
    }
    const draw = () => renderer.render(scene, camera);

    /* drag to look around; a tap (almost no movement) opens the book under the finger */
    let down = null, dragging = false, moved = 0, hoverId = null;
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    function pick(e) {
      const r = renderer.domElement.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, camera);
      const hit = ray.intersectObjects(meshes, false)[0];
      return hit ? hit.object.userData.bookId : null;
    }
    const el = renderer.domElement;
    el.addEventListener('pointerdown', e => {
      down = { x: e.clientX, y: e.clientY, id: e.pointerId };
      dragging = true; moved = 0;
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      el.classList.add('grabbing');
    });
    el.addEventListener('pointermove', e => {
      if (!dragging) {
        const id = pick(e);
        if (id !== hoverId) { hoverId = id; el.classList.toggle('over-book', !!id); }
        return;
      }
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      down.x = e.clientX; down.y = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      view.theta = clamp(view.theta - dx * 0.006, -0.85, 0.85);
      view.phi = clamp(view.phi - dy * 0.004, 1.02, 1.56);
      place(); draw();
    });
    function end(e) {
      if (!dragging) return;
      dragging = false;
      el.classList.remove('grabbing');
      try { el.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (moved < 8) {
        const id = pick(e);
        if (id && typeof open === 'function') open(id);
      }
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', () => { dragging = false; el.classList.remove('grabbing'); });
    el.addEventListener('pointerleave', () => { if (!dragging) { hoverId = null; el.classList.remove('over-book'); } });

    const ro = new ResizeObserver(() => { if (document.body.contains(stage)) { fit(); draw(); } });
    ro.observe(stage);

    current = { renderer, scene, ro, env };
    fit(); draw();
    stage.classList.remove('loading');
    /* reveal when the model is actually on screen, not before */
    requestAnimationFrame(() => { if (document.body.contains(stage)) draw(); });
  }

  return { available, mount, release, _load: load };
})();

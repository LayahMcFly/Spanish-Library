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

  const SERIF = '"Cormorant Garamond", Georgia, "Times New Roman", serif';

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  /* the spine of a book: its title printed down a coloured strip, gold rules and a level badge */
  function spineTexture(THREE, book, color) {
    const W = 256, H = 548;                 // ~ the thickness/height of a book, so letters are not stretched
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.fillStyle = '#' + new THREE.Color(color).getHexString();
    g.fillRect(0, 0, W, H);
    /* a rounded spine catches the light down its middle and darkens at both edges */
    const shade = g.createLinearGradient(0, 0, W, 0);
    shade.addColorStop(0, 'rgba(0,0,0,.5)');
    shade.addColorStop(.15, 'rgba(255,255,255,.12)');
    shade.addColorStop(.5, 'rgba(255,255,255,.04)');
    shade.addColorStop(.85, 'rgba(0,0,0,.18)');
    shade.addColorStop(1, 'rgba(0,0,0,.55)');
    g.fillStyle = shade; g.fillRect(0, 0, W, H);
    /* gold rules above and below the lettering */
    g.fillStyle = 'rgba(236,205,132,.9)';
    g.fillRect(30, 26, W - 60, 3); g.fillRect(30, 34, W - 60, 1.5);
    g.fillRect(30, H - 36, W - 60, 1.5); g.fillRect(30, H - 30, W - 60, 3);

    /* The title gets as much of the spine as it can: big type running down the book, letters
       narrowed a little so long titles stay large instead of shrinking to a whisper. The English
       line is only added when the Spanish title can still be big with it there. */
    let title = book.title || '', sub = book.titleEn || '';
    const COND = 0.86, START = 44, END = H - 112, avail = END - START;
    const font = (size, weight) => `${weight} ${size}px ${SERIF}`;
    const measure = (txt, size, weight) => { g.font = font(size, weight); return g.measureText(txt).width; };
    const fitSize = (txt, base, weight) => {
      const w = measure(txt, base, weight) * COND;
      return w <= avail ? base : Math.max(15, base * avail / w);
    };
    let s1 = fitSize(title, 76, '700'), s2 = 0;
    if (sub) {
      const room = avail - measure(title, s1, '700') * COND - 36;
      if (room >= measure(sub, 34, 'italic 400') * COND) s2 = 34;
      else if (room >= measure(sub, 24, 'italic 400') * COND) s2 = 24;
      else sub = '';                       // the title wins the space
    }
    if (measure(title, s1, '700') * COND > avail) {
      while (title.length > 4 && measure(title + '…', s1, '700') * COND > avail) title = title.slice(0, -1);
      title += '…';
    }
    g.save();
    g.translate(W / 2, START);
    g.rotate(Math.PI / 2);                  // spine lettering runs down the book, as on a real shelf
    g.scale(COND, 1);
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(30,8,14,.5)'; g.shadowBlur = 4;   // keeps the type readable on pale spines
    g.font = font(s1, '700'); g.fillStyle = '#fbf1dc';
    g.fillText(title, 0, 0);
    if (sub) {
      g.font = font(s2, 'italic 400'); g.fillStyle = 'rgba(248,233,201,.85)';
      g.fillText(sub, measure(title, s1, '700') + 36 / COND, 0);
    }
    g.restore();

    /* the level, in a little printed badge at the foot of the spine */
    const by = H - 100;                                  // clear of the shelf lip, so the level shows
    g.fillStyle = 'rgba(248,232,198,.12)'; roundRect(g, 54, by, W - 108, 36, 9); g.fill();
    g.strokeStyle = 'rgba(236,205,132,.55)'; g.lineWidth = 1.5; roundRect(g, 54, by, W - 108, 36, 9); g.stroke();
    g.fillStyle = '#f3e2bd'; g.font = font(24, '700'); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(book.level || '', W / 2, by + 18);

    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  /* the cream page block seen on the top and fore-edges of a book */
  function pagesTexture(THREE) {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
    const g = cv.getContext('2d');
    g.fillStyle = '#f2e4c9'; g.fillRect(0, 0, 64, 64);
    g.strokeStyle = 'rgba(150,120,82,.32)'; g.lineWidth = 1;
    for (let y = 1.5; y < 64; y += 3) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y); g.stroke(); }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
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

  /* ── a cosy bedroom drawn around the bookcase: wallpaper, a window with curtains, a rug,
        a plant, a lamp, two prints, a string of fairy lights and a cat asleep on top. All of it
        is simple geometry and small canvas textures, so it costs nothing to download. ── */
  function painted(THREE, w, h, paint, rx, ry) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    paint(cv.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (rx || ry) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); }
    return t;
  }
  function wallpaperTexture(THREE) {
    return painted(THREE, 256, 256, g => {
      g.fillStyle = '#f3dfcd'; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = 'rgba(200,156,146,.10)'; g.lineWidth = 2;
      for (let x = 10; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
      for (let y = 26; y < 256; y += 64) for (let x = 20; x < 256; x += 64) {
        const ox = ((y / 64) | 0) % 2 ? 22 : 0;
        g.strokeStyle = 'rgba(186,130,126,.22)'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(x + ox, y + 12); g.quadraticCurveTo(x + ox + 5, y, x + ox + 1, y - 10); g.stroke();
        g.fillStyle = 'rgba(194,142,142,.20)';
        g.beginPath(); g.ellipse(x + ox + 7, y + 2, 6, 2.8, -0.6, 0, 7); g.fill();
        g.beginPath(); g.ellipse(x + ox - 4, y + 6, 5.5, 2.6, 0.5, 0, 7); g.fill();
      }
    }, 14, 5);
  }
  function floorTexture(THREE) {
    return painted(THREE, 512, 512, g => {
      const tones = ['#b5835c', '#ad7b54', '#bd8b63', '#a9764f'];
      for (let y = 0, i = 0; y < 512; y += 64, i++) {
        g.fillStyle = tones[i % tones.length]; g.fillRect(0, y, 512, 64);
        g.strokeStyle = 'rgba(88,50,30,.32)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(512, y + 0.5); g.stroke();
        g.strokeStyle = 'rgba(94,54,32,.13)'; g.lineWidth = 1.4;
        for (let k = 0; k < 3; k++) {
          const gy = y + 16 + k * 16;
          g.beginPath(); g.moveTo(0, gy);
          for (let x = 0; x <= 512; x += 32) g.lineTo(x, gy + Math.sin((x + i * 37) / 42) * 3.5);
          g.stroke();
        }
        if (i % 3 === 0) {
          g.strokeStyle = 'rgba(84,46,26,.18)'; g.lineWidth = 2;
          g.beginPath(); g.ellipse(90 + (i * 120) % 380, y + 34, 14, 6, 0.2, 0, 7); g.stroke();
        }
      }
    }, 5, 2);
  }
  function panelTexture(THREE) {
    return painted(THREE, 256, 128, g => {
      g.fillStyle = '#f4e6d5'; g.fillRect(0, 0, 256, 128);
      g.strokeStyle = 'rgba(196,168,142,.45)'; g.lineWidth = 2;
      for (let x = 0; x <= 256; x += 26) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
      g.strokeStyle = 'rgba(255,252,245,.55)'; g.lineWidth = 1;
      for (let x = 3; x <= 256; x += 26) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
    }, 8, 1);
  }
  function rugTexture(THREE) {
    return painted(THREE, 512, 512, g => {
      const rings = ['#c78b91', '#f2e4cf', '#a3b39d', '#ecd6b4', '#bb8590', '#f5ead8'];
      rings.forEach((c, i) => { g.beginPath(); g.arc(256, 256, 252 - i * 26, 0, 7); g.fillStyle = c; g.fill(); });
      g.strokeStyle = 'rgba(120,62,66,.28)'; g.lineWidth = 3; g.setLineDash([6, 7]);
      [120, 168].forEach(r => { g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); });
      g.setLineDash([]);
      for (let k = 0; k < 24; k++) {
        const a = k / 24 * Math.PI * 2, x = 256 + Math.cos(a) * 62, y = 256 + Math.sin(a) * 62;
        g.fillStyle = 'rgba(150,82,86,.45)';
        g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
        g.strokeStyle = 'rgba(150,82,86,.32)'; g.lineWidth = 2;
        for (let p = 0; p < 5; p++) {
          const b = a + p / 5 * Math.PI * 2;
          g.beginPath(); g.ellipse(x + Math.cos(b) * 9, y + Math.sin(b) * 9, 5, 2.4, b, 0, 7); g.stroke();
        }
      }
    });
  }
  function skyTexture(THREE) {
    return painted(THREE, 256, 320, (g, W, H) => {
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#cfe6f4'); sky.addColorStop(.55, '#f6dfd2'); sky.addColorStop(1, '#f3c9b0');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      const sun = g.createRadialGradient(180, 80, 4, 180, 80, 95);
      sun.addColorStop(0, 'rgba(255,247,214,.95)'); sun.addColorStop(1, 'rgba(255,247,214,0)');
      g.fillStyle = sun; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,.7)';
      [[58, 168, 54, 18], [188, 206, 44, 15], [120, 128, 38, 12]].forEach(([x, y, rx, ry]) => {
        g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill();
        g.beginPath(); g.ellipse(x + rx * .3, y - ry * .6, rx * .55, ry * .7, 0, 0, 7); g.fill();
      });
      g.fillStyle = 'rgba(150,170,140,.5)';
      for (let x = -10; x < W + 20; x += 34) { g.beginPath(); g.arc(x, H - 6, 22, Math.PI, 0); g.fill(); }
    });
  }
  function printTexture(THREE, tone) {
    return painted(THREE, 128, 160, g => {
      g.fillStyle = tone ? '#f3e3cc' : '#f6e8d6'; g.fillRect(0, 0, 128, 160);
      g.strokeStyle = tone ? '#8c9a7d' : '#b98a86'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(48, 140); g.quadraticCurveTo(56, 92, 52, 46); g.stroke();
      g.beginPath(); g.moveTo(48, 112); g.quadraticCurveTo(28, 94, 24, 74); g.stroke();
      g.fillStyle = tone ? 'rgba(140,154,125,.7)' : 'rgba(185,138,134,.7)';
      [[24, 74, -0.7], [60, 84, 0.6], [44, 102, -0.5], [70, 60, 0.5], [34, 122, 0.4]].forEach(([x, y, r]) => {
        g.beginPath(); g.ellipse(x, y, 9, 4, r, 0, 7); g.fill();
      });
      g.fillStyle = tone ? '#c98f8a' : '#d7a9a4';
      g.beginPath(); g.arc(52, 42, 7, 0, 7); g.fill();
    });
  }

  /* the room itself, in metres around the case (case is 1.37 wide, 2.06 tall, 0.58 deep) */
  function bedroom(THREE, scene) {
    const room = new THREE.Group();
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(15, 4.1),
      new THREE.MeshStandardMaterial({ map: wallpaperTexture(THREE), roughness: 0.96 })
    );
    wall.position.set(0, 2.05, -0.44);
    wall.receiveShadow = true;
    room.add(wall);

    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(15, 0.95),
      new THREE.MeshStandardMaterial({ map: panelTexture(THREE), roughness: 0.92 })
    );
    panel.position.set(0, 0.475, -0.432);
    panel.receiveShadow = true;
    room.add(panel);

    const trim = new THREE.MeshStandardMaterial({ color: 0xf6ecdd, roughness: 0.75 });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(15, 0.05, 0.05), trim);
    rail.position.set(0, 0.955, -0.415); room.add(rail);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(15, 0.11, 0.05), trim);
    skirt.position.set(0, 0.055, -0.412); room.add(skirt);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(15, 5.4),
      new THREE.MeshStandardMaterial({ map: floorTexture(THREE), roughness: 0.86 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 1.8);
    floor.receiveShadow = true;
    room.add(floor);

    /* a window with a soft sky, cream frame and rose curtains */
    const win = new THREE.Group();
    win.position.set(-1.22, 0, -0.43);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.06),
      new THREE.MeshBasicMaterial({ map: skyTexture(THREE), toneMapped: false }));
    sky.position.set(0, 1.52, 0.016); win.add(sky);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xf7eddd, roughness: 0.7 });
    const bar = (w, h, x, y) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), frameMat);
      m.position.set(x, y, 0.045); m.castShadow = true; m.receiveShadow = true; win.add(m);
    };
    bar(0.06, 1.18, -0.39, 1.52); bar(0.06, 1.18, 0.39, 1.52);
    bar(0.84, 0.06, 0, 2.09); bar(0.84, 0.06, 0, 0.95);
    bar(0.03, 1.08, 0, 1.52); bar(0.72, 0.03, 0, 1.52);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.06, 0.16), frameMat);
    sill.position.set(0, 0.92, 0.1); sill.castShadow = true; sill.receiveShadow = true; win.add(sill);
    /* a little plant on the sill */
    const sillPot = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.06, 10),
      new THREE.MeshStandardMaterial({ color: 0xb96a50, roughness: 0.85 }));
    sillPot.position.set(-0.28, 0.98, 0.12); sillPot.castShadow = true; win.add(sillPot);
    for (let i = 0; i < 4; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0x5c855c, roughness: 0.85 }));
      leaf.scale.set(0.016, 0.006, 0.032);
      leaf.position.set(-0.28 + Math.cos(i * 1.7) * 0.025, 1.035 + (i % 2) * 0.012, 0.12 + Math.sin(i * 1.7) * 0.025);
      leaf.rotation.y = -i * 1.7;
      win.add(leaf);
    }
    room.add(win);

    const rodMat = new THREE.MeshStandardMaterial({ color: 0xb28a4e, roughness: 0.4, metalness: 0.75 });
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.42, 10), rodMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(-1.22, 2.2, -0.36); room.add(rod);
    [-1.95, -0.49].forEach(x => {
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 8), rodMat);
      fin.position.set(x, 2.2, -0.36); room.add(fin);
    });
    const curtainMat = new THREE.MeshStandardMaterial({ color: 0xc98f99, roughness: 0.95, side: THREE.DoubleSide });
    function curtain(x) {
      const geo = new THREE.PlaneGeometry(0.34, 1.3, 16, 1);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const u = (pos.getX(i) / 0.34 + 0.5) * Math.PI * 6;
        pos.setZ(i, Math.sin(u) * 0.045);
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, curtainMat);
      m.position.set(x, 1.56, -0.34); m.castShadow = true; room.add(m);
    }
    curtain(-1.72); curtain(-0.79);

    /* fairy lights drooping above the bookcase */
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x5a463c });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffeab6, toneMapped: false });
    const bulbGeo = new THREE.SphereGeometry(0.024, 8, 6);
    const capGeo = new THREE.ConeGeometry(0.014, 0.03, 6);
    const capMat = new THREE.MeshStandardMaterial({ color: 0x6b5648, roughness: 0.6 });
    [[-2.45, 0], [0, 2.45]].forEach(([x0, x1]) => {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x0, 2.28, -0.40),
        new THREE.Vector3((x0 + x1) / 2, 2.10, -0.395),
        new THREE.Vector3(x1, 2.28, -0.40));
      room.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.006, 4, false), wireMat));
      for (let i = 1; i <= 5; i++) {
        const p = curve.getPoint(i / 6);
        const b = new THREE.Mesh(bulbGeo, bulbMat);
        b.position.copy(p); b.position.y -= 0.03; room.add(b);
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.copy(p); cap.position.y -= 0.006; room.add(cap);
      }
    });

    /* a round braided rug on the floorboards */
    const rug = new THREE.Mesh(new THREE.CircleGeometry(0.92, 48),
      new THREE.MeshStandardMaterial({ map: rugTexture(THREE), roughness: 0.98 }));
    rug.scale.set(1.25, 0.85, 1);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.004, 0.62);
    rug.receiveShadow = true;
    room.add(rug);

    /* a leafy plant in a terracotta pot */
    const plant = new THREE.Group();
    plant.position.set(-1.05, 0, 0.1);
    const terra = new THREE.MeshStandardMaterial({ color: 0xb96a50, roughness: 0.85 });
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.115, 0.26, 16), terra);
    pot.position.y = 0.13; pot.castShadow = true; pot.receiveShadow = true; plant.add(pot);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.163, 0.155, 0.035, 16), terra);
    rim.position.y = 0.255; plant.add(rim);
    const soil = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16),
      new THREE.MeshStandardMaterial({ color: 0x4b3526, roughness: 1 }));
    soil.rotation.x = -Math.PI / 2; soil.position.y = 0.256; plant.add(soil);
    const leafMatA = new THREE.MeshStandardMaterial({ color: 0x4f7a54, roughness: 0.85 });
    const leafMatB = new THREE.MeshStandardMaterial({ color: 0x6c9268, roughness: 0.85 });
    const leafGeo = new THREE.SphereGeometry(1, 8, 6);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x4a6b45, roughness: 0.9 });
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2 + 0.4, h = 0.26 + (i % 3) * 0.15;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, h, 5), stemMat);
      stem.position.set(Math.cos(a) * 0.04, 0.26 + h / 2, Math.sin(a) * 0.04);
      stem.rotation.z = Math.cos(a) * 0.2; stem.rotation.x = -Math.sin(a) * 0.2;
      plant.add(stem);
      const leaf = new THREE.Mesh(leafGeo, i % 2 ? leafMatB : leafMatA);
      leaf.scale.set(0.075, 0.012, 0.16);
      leaf.position.set(Math.cos(a) * 0.17, 0.26 + h - 0.03, Math.sin(a) * 0.17);
      leaf.rotation.y = Math.PI / 2 - a;
      leaf.rotation.z = -0.35;
      leaf.castShadow = true;
      plant.add(leaf);
    }
    room.add(plant);

    /* a warm floor lamp beside it */
    const lamp = new THREE.Group();
    lamp.position.set(1.25, 0, 0.08);
    const brass = new THREE.MeshStandardMaterial({ color: 0xb08a52, roughness: 0.35, metalness: 0.8 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 20), brass);
    base.position.y = 0.015; base.castShadow = true; lamp.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.35, 8), brass);
    pole.position.y = 0.69; pole.castShadow = true; lamp.add(pole);
    const shadeMat = new THREE.MeshStandardMaterial({ color: 0xf5dfc0, roughness: 0.9, emissive: 0xffb877, emissiveIntensity: 0.22, side: THREE.DoubleSide });
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.21, 0.24, 20, 1, true), shadeMat);
    shade.position.y = 1.44; shade.castShadow = true; lamp.add(shade);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe3ad, toneMapped: false }));
    lampBulb.position.y = 1.42; lamp.add(lampBulb);
    const lampLight = new THREE.PointLight(0xffc58a, 1.5, 4.5, 2);
    lampLight.position.set(0, 1.4, 0.05); lamp.add(lampLight);
    room.add(lamp);

    /* two small botanical prints on the wall */
    function print(x, y, w, h, tone) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, h + 0.05, 0.028),
        new THREE.MeshStandardMaterial({ color: 0xa5764e, roughness: 0.55, metalness: 0.15 }));
      frame.position.set(x, y, -0.42); room.add(frame);
      const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
        new THREE.MeshStandardMaterial({ map: printTexture(THREE, tone), roughness: 0.9 }));
      art.position.set(x, y, -0.404); room.add(art);
    }
    print(1.18, 1.92, 0.26, 0.34, 0);
    print(1.5, 1.8, 0.2, 0.26, 1);

    scene.add(room);
  }

  /* a ginger cat sitting on the top shelf (always left free: the books pack from the shelf below),
     facing the room, on a little rose cushion */
  function shelfCat(THREE) {
    const cat = new THREE.Group();
    const ginger = new THREE.MeshStandardMaterial({ color: 0xd2935c, roughness: 0.95 });
    const gingerD = new THREE.MeshStandardMaterial({ color: 0xb5773f, roughness: 0.95 });
    const cream = new THREE.MeshStandardMaterial({ color: 0xf7ead8, roughness: 0.95 });
    const pink = new THREE.MeshStandardMaterial({ color: 0xd98d84, roughness: 0.9 });
    const dark = new THREE.MeshBasicMaterial({ color: 0x3c2a24 });

    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.215, 0.035, 24),
      new THREE.MeshStandardMaterial({ color: 0xc98a94, roughness: 0.95 }));
    cushion.position.y = 0.0175; cushion.castShadow = true; cushion.receiveShadow = true; cat.add(cushion);
    const button = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8),
      new THREE.MeshStandardMaterial({ color: 0xe9cdb0, roughness: 0.9 }));
    button.scale.set(1, 0.45, 1); button.position.y = 0.036; cat.add(button);

    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), ginger);
    body.scale.set(0.095, 0.135, 0.085); body.position.set(0, 0.165, 0);
    body.castShadow = true; cat.add(body);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), cream);
    chest.scale.set(0.052, 0.088, 0.028); chest.position.set(0, 0.155, 0.072); cat.add(chest);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.077, 18, 14), ginger);
    head.scale.set(1, 0.94, 0.96); head.position.set(0, 0.29, 0.008);
    head.castShadow = true; cat.add(head);
    [-1, 1].forEach(s => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.065, 6), ginger);
      ear.position.set(s * 0.043, 0.35, 0.006); ear.rotation.z = -s * 0.16; cat.add(ear);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.04, 6), pink);
      inner.position.set(s * 0.043, 0.348, 0.026); inner.rotation.z = -s * 0.16; cat.add(inner);
    });

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 10), cream);
    muzzle.scale.set(1.15, 0.7, 0.72); muzzle.position.set(0, 0.272, 0.06); cat.add(muzzle);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), pink);
    nose.scale.set(1.2, 0.9, 0.8); nose.position.set(0, 0.282, 0.086); cat.add(nose);
    [-1, 1].forEach(s => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), dark);
      eye.scale.set(1.2, 0.55, 0.5); eye.position.set(s * 0.032, 0.307, 0.066); cat.add(eye);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.04, 0.008), gingerD);
      brow.position.set(s * 0.032, 0.332, 0.058); brow.rotation.x = 0.3; cat.add(brow);
    });
    [-1, 1].forEach(s => {
      const paw = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), cream);
      paw.scale.set(0.033, 0.028, 0.05); paw.position.set(s * 0.05, 0.062, 0.05); cat.add(paw);
    });

    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.019, 8, 22, Math.PI * 1.35), gingerD);
    tail.rotation.x = -Math.PI / 2; tail.rotation.z = -0.35;
    tail.position.set(-0.03, 0.05, 0); tail.castShadow = true; cat.add(tail);
    return cat;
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
    if (current && current.stop) { try { current.stop(); } catch (e) { /* ignore */ } }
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
    renderer.toneMappingExposure = 0.86;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 's3d-gl';
    stage.innerHTML = '';
    stage.appendChild(renderer.domElement);
    const zbtn = document.createElement('button');
    zbtn.type = 'button';
    zbtn.className = 's3d-zoomout';
    zbtn.tabIndex = -1;                       // the stage is decorative; the book links below carry the titles

    zbtn.textContent = 'Full shelf';
    zbtn.addEventListener('click', () => animateView(view.fitR, HOME.x, HOME.y));
    stage.appendChild(zbtn);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe8d3c0);   // a warm wall, should the camera ever see past the room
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

    scene.add(new THREE.HemisphereLight(0xfff1de, 0x3a2420, 0.48));
    const key = new THREE.DirectionalLight(0xfff0d4, 1.9); key.position.set(2.4, 3.4, 3.6); scene.add(key);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.6; key.shadow.camera.far = 12;
    key.shadow.camera.left = -2; key.shadow.camera.right = 2;
    key.shadow.camera.top = 3; key.shadow.camera.bottom = -0.4;
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
    const fill = new THREE.DirectionalLight(0xd8c6ff, 0.45); fill.position.set(-3, 1.4, 1.8); scene.add(fill);
    const day = new THREE.DirectionalLight(0xd9e8ff, 0.38); day.position.set(-3, 2.4, 1.6); scene.add(day);
    const glow = new THREE.PointLight(0xffb894, 1.5, 8, 2); glow.position.set(0.1, 2.55, 0.2); scene.add(glow);

    /* the room around the case */
    bedroom(THREE, scene);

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

    /* the top shelf is left free, so a cat curls up there */
    const cat = shelfCat(THREE);
    cat.scale.setScalar(0.85);
    cat.position.set(0.33, SHELVES[SHELVES.length - 1] + 0.002, 0.04);
    scene.add(cat);
    const SPINES = [0x6e1f3a, 0x3f5c45, 0x4a3d66, 0x8f6f22, 0x23506e, 0x8a3550,
                    0x5c2b3c, 0x2f5548, 0x6b3f6e, 0x7a5426, 0x2c4a63, 0x87303f];

    /* one size for every book, so the rows line up: tops level, spines flush with the front of the
       board, covers turned sideways into the shelf. Turn a book round and its cover faces you. */
    const BOOK_H = 0.243, BOOK_T = 0.128, BOOK_D = 0.205, FRONT = 0.225, GAP = 0.008;
    const pageMat = new THREE.MeshStandardMaterial({ map: pagesTexture(THREE), roughness: 0.9, metalness: 0 });
    const booksGroup = new THREE.Group();
    const meshes = [];
    const covers = await Promise.all(books.map(b => coverTexture(THREE, COVERS[b.cover] || COVERS.castle)));
    if (dead()) { covers.forEach(t => t && t.dispose()); disposeInstance({ scene, renderer, env }); return; }

    /* the library stands together: each row is filled right across the case, and only when a shelf
       is full do the rest of the books carry on down onto the shelf below */
    const SHELF_W = 1.08;                                 // clear width between the sides of the case
    const PER_SHELF = Math.max(1, Math.floor((SHELF_W + GAP) / (BOOK_T + GAP)));
    for (let shelf = SHELVES.length - 2, i = 0; shelf >= 0 && i < books.length; shelf--) {
      const idx = [];
      for (let k = 0; k < PER_SHELF && i < books.length; k++) idx.push(i++);
      if (!idx.length) break;
      const rowW = idx.length * BOOK_T + (idx.length - 1) * GAP;
      /* a soft contact shadow so the books sit on the board instead of floating above it */
      const pad = new THREE.Mesh(
        new THREE.PlaneGeometry(rowW + 0.10, 0.16),
        new THREE.MeshBasicMaterial({ map: shTex, transparent: true, opacity: 0.55, depthWrite: false })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(0, SHELVES[shelf] + 0.0016, FRONT - BOOK_D / 2);
      booksGroup.add(pad);
      let cursor = -rowW / 2;
      idx.forEach(i => {
        const b = books[i];
        const colour = SPINES[i % SPINES.length];
        const back = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.8, metalness: 0.02 });
        const spineMat = new THREE.MeshStandardMaterial({ map: spineTexture(THREE, b, colour), roughness: 0.62, metalness: 0.03 });
        const coverMat = new THREE.MeshStandardMaterial({ map: covers[i], roughness: 0.5, metalness: 0.03 });
        /* +x cover · -x back · top and bottom pages · +z spine · -z fore-edge */
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(BOOK_T, BOOK_H, BOOK_D), [coverMat, back, pageMat, pageMat, spineMat, pageMat]);
        mesh.position.set(cursor + BOOK_T / 2, SHELVES[shelf] + BOOK_H / 2, FRONT - BOOK_D / 2);
        mesh.castShadow = true; mesh.receiveShadow = true;
        mesh.userData = { bookId: b.id, pull: 0, target: 0, base: mesh.position.clone() };
        booksGroup.add(mesh);
        meshes.push(mesh);
        cursor += BOOK_T + GAP;
      });
    }
    scene.add(booksGroup);

    /* camera that fits the bookcase whatever the screen shape, and can lean in on a single shelf
       so the printed spines can be read without taking every book out */
    const HOME = { x: 0, y: 1.16 }, ZOOM_R = 0.85, MIN_R = 0.5, PAN_X = 0.62, PAN_Y = [0.26, 1.95];
    const view = { theta: 0.14, phi: 1.32, radius: 4.2, fitR: 4.2, tx: HOME.x, ty: HOME.y };
    const zoomed = () => view.radius < view.fitR * 0.92;
    function markZoom() { stage.classList.toggle('zoomed', zoomed()); }
    function fit() {
      const w = stage.clientWidth || 600, h = stage.clientHeight || 480;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const t = Math.tan(camera.fov * Math.PI / 360);
      const rh = 2.48 / (2 * t);
      const rw = 1.92 / (2 * t * Math.max(camera.aspect, 0.4));
      view.fitR = Math.max(rh, rw) * 1.03;
      view.radius = Math.min(view.radius, view.fitR);
      camera.updateProjectionMatrix();
      place();
      markZoom();
    }
    function place() {
      const r = view.radius, sp = Math.sin(view.phi);
      target.set(view.tx, view.ty, 0);
      camera.position.set(target.x + sp * Math.sin(view.theta) * r, target.y + Math.cos(view.phi) * r, target.z + sp * Math.cos(view.theta) * r);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      if (out && out.userData.pull > 0) setPull(out, out.userData.pull);   // a book in hand follows the view
    }
    const draw = () => renderer.render(scene, camera);

    /* drag a book down off the shelf and it comes to the viewer: it is put in front of the lens and
       turned to face it, so it lands on screen whichever way the case has been turned */
    const OUT_DIST = 1.15, vUp = new THREE.Vector3(0, 1, 0);
    const vX = new THREE.Vector3(), vY = new THREE.Vector3(), vZ = new THREE.Vector3();
    const outPos = new THREE.Vector3(), qOut = new THREE.Quaternion(), qId = new THREE.Quaternion();
    const mOut = new THREE.Matrix4();
    function outPose(pos) {
      camera.updateMatrixWorld();
      camera.getWorldDirection(vZ);                        // where the lens is looking
      pos.copy(camera.position).addScaledVector(vZ, OUT_DIST);
      vX.copy(camera.position).sub(pos).normalize();       // from the book back towards the lens
      vZ.crossVectors(vX, vUp).normalize();
      vY.crossVectors(vZ, vX);
      mOut.makeBasis(vX, vY, vZ);                          // cover (+x) towards the eye, book upright
      qOut.setFromRotationMatrix(mOut);
    }
    function setPull(mesh, t) {
      const u = mesh.userData;
      outPose(outPos);
      mesh.position.set(
        u.base.x + (outPos.x - u.base.x) * t,
        u.base.y + (outPos.y - u.base.y) * t,
        u.base.z + (outPos.z - u.base.z) * t
      );
      if (t <= 0) mesh.quaternion.copy(qId);
      else if (t >= 1) mesh.quaternion.copy(qOut);
      else mesh.quaternion.slerpQuaternions(qId, qOut, t);
    }
    let out = null, down = null, start = null, pending = null, mode = null, moved = 0, hoverId = null, loopOn = false, stopped = false;
    let heldBook = false;                                    // a book came off the shelf in this gesture
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    function pick(e) {
      const r = renderer.domElement.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, camera);
      const hit = ray.intersectObjects(meshes, false)[0];
      return hit ? hit.object : null;
    }

    /* leaning in: every gesture ends up here, so pinch, wheel and tapping a shelf all keep the
       point under the fingers in place while the camera moves closer */
    const zPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.10), zTmp = new THREE.Vector3();
    let zam = null;
    function worldUnder(e) {
      const r = renderer.domElement.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, camera);
      return ray.ray.intersectPlane(zPlane, zTmp) ? zTmp.clone() : null;
    }
    function setView(r, x, y) {
      view.radius = clamp(r, MIN_R, view.fitR);
      view.tx = clamp(x, -PAN_X, PAN_X);
      view.ty = clamp(y, PAN_Y[0], PAN_Y[1]);
      place(); draw(); markZoom();
    }
    function animateView(r, x, y) {
      const from = { r: view.radius, x: view.tx, y: view.ty };
      const to = { r: clamp(r, MIN_R, view.fitR), x: clamp(x, -PAN_X, PAN_X), y: clamp(y, PAN_Y[0], PAN_Y[1]) };
      const t0 = performance.now();
      zam = () => {
        const k = Math.min(1, (performance.now() - t0) / 420);
        const e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
        view.radius = from.r + (to.r - from.r) * e;
        view.tx = from.x + (to.x - from.x) * e;
        view.ty = from.y + (to.y - from.y) * e;
        place(); draw(); markZoom();
        if (k >= 1) zam = null;
      };
      if (!loopOn) { loopOn = true; requestAnimationFrame(tick); }
    }
    function zoomAt(e, r) {
      /* a book in the hand would end up behind the lens, so it goes back first */
      if (out) { const b = out; const back = b.userData.pull > 0.5 ? 1 : 0; sendTo(b, back); if (!back) out = null; }
      const before = worldUnder(e);
      view.radius = clamp(r, MIN_R, view.fitR);
      place(); draw();
      const after = worldUnder(e);
      if (before && after) {
        view.tx = clamp(view.tx + before.x - after.x, -PAN_X, PAN_X);
        view.ty = clamp(view.ty + before.y - after.y, PAN_Y[0], PAN_Y[1]);
      }
      place(); draw(); markZoom();
    }
    /* tap the gap above or beside the books: lean in on that shelf, and tap again to step back */
    function zoomToShelf(e) {
      if (zoomed()) { animateView(view.fitR, HOME.x, HOME.y); return; }
      const p = worldUnder(e);
      let row = -1;
      if (p) for (let s = 0; s < SHELVES.length - 1; s++) {
        if (p.y > SHELVES[s] - 0.03 && p.y < SHELVES[s] + 0.32) row = s;
      }
      animateView(ZOOM_R, p && row >= 0 ? clamp(p.x, -0.4, 0.4) : HOME.x,
        row >= 0 ? SHELVES[row] + BOOK_H / 2 - 0.01 : HOME.y);
    }
    /* ease every book towards its target, then stop drawing until something moves again */
    function tick() {
      if (stopped) return;
      let busy = false;
      if (zam) { zam(); busy = !!zam; }
      for (const m of meshes) {
        const u = m.userData;
        if (u.pull === u.target) continue;
        u.pull += (u.target - u.pull) * 0.2;
        if (Math.abs(u.target - u.pull) < 0.004) u.pull = u.target;
        setPull(m, u.pull);
        busy = true;
      }
      draw();
      if (busy) requestAnimationFrame(tick); else loopOn = false;
    }
    function sendTo(mesh, t) {
      mesh.userData.target = t;
      if (!loopOn) { loopOn = true; requestAnimationFrame(tick); }
    }
    const el = renderer.domElement;
    const fingers = new Map();
    let pinch = null, reshelved = false, stepping = false;
    const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    const midway = () => { const [a, b] = [...fingers.values()]; return { clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 }; };
    el.addEventListener('pointerdown', e => {
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (fingers.size >= 2) {
        /* a second finger turns what was a book slide or an orbit into a pinch */
        if (out) { const b = out; const back = b.userData.pull > 0.5 ? 1 : 0; sendTo(b, back); if (!back) out = null; }
        down = null; mode = null; reshelved = false; stepping = false; pending = null;
        el.classList.remove('grabbing');
        pinch = { d: spread(), r: view.radius };
        return;
      }
      down = { x: e.clientX, y: e.clientY };
      start = { x: e.clientX, y: e.clientY };
      moved = 0; reshelved = false; stepping = false; pending = null;
      el.classList.add('grabbing');
      const hit = pick(e);
      if (hit) {
        /* a finger on a book may still be a look-around drag: the first few pixels decide which,
           so brushing past a book while turning the case never disturbs it */
        mode = 'decide';
        pending = hit;
        el.classList.add('over-book');
      } else {
        mode = 'orbit';
        if (out) { const b = out; out = null; sendTo(b, 0); reshelved = true; }
      }
    });
    el.addEventListener('pointermove', e => {
      if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && fingers.size >= 2) {
        const d = spread();
        if (pinch.d > 12 && d > 12) zoomAt(midway(), pinch.r * pinch.d / d);
        return;
      }
      if (!down) {
        const hit = pick(e);
        const id = hit ? hit.userData.bookId : null;
        if (id !== hoverId) { hoverId = id; el.classList.toggle('over-book', !!id); }
        return;
      }
      let dx = e.clientX - down.x, dy = e.clientY - down.y;
      down.x = e.clientX; down.y = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (mode === 'decide' && pending) {
        const tx = e.clientX - start.x, ty = e.clientY - start.y;
        if (Math.abs(tx) + Math.abs(ty) < 9) return;
        const held = pending.userData.target > 0.5;             // already off the shelf: any drag moves it
        if (held || (ty > 0 && ty > Math.abs(tx) * 1.2)) {
          mode = 'book';
          heldBook = true;
          if (!held) sfx('pickup');                            // only when it actually leaves the shelf
          if (out && out !== pending) sendTo(out, 0);
          out = pending;
        } else {
          mode = 'orbit';                                        // looking around, not holding the book
        }
        dx = tx; dy = ty;                                        // carry the movement that decided it
        pending = null;
      }
      if (mode === 'orbit') {
        if (zoomed()) {
          /* close in on a shelf a drag slides along it instead of swinging the case around */
          const k = (2 * view.radius * Math.tan(camera.fov * Math.PI / 360)) / (el.clientHeight || 500);
          setView(view.radius, view.tx - dx * k, view.ty + dy * k);
          return;
        }
        view.theta = clamp(view.theta - dx * 0.006, -0.85, 0.85);
        view.phi = clamp(view.phi - dy * 0.004, 1.02, 1.56);
        place(); draw();
        return;
      }
      if (mode === 'book' && out) {
        /* every move adds to the pull already shown, so a slow drag still slides the book out */
        const t = clamp(out.userData.pull + (dy + Math.abs(dx) * 0.5) / 190, 0, 1);
        /* dragged from a close-up, the case steps back only once the book is really coming out,
           so a nudge that is going nowhere never changes the zoom */
        if (zoomed() && !stepping && t > 0.45) { stepping = true; animateView(view.fitR, HOME.x, HOME.y); }
        out.userData.pull = out.userData.target = t;
        setPull(out, t);
        draw();
      }
    });
    function end(e) {
      fingers.delete(e.pointerId);
      if (fingers.size < 2) pinch = null;
      if (!down) return;
      const travelled = moved, book = out, wasOrbit = mode === 'orbit', tucked = reshelved;
      const deciding = mode === 'decide', tapped = pending;
      down = null; mode = null; reshelved = false; stepping = false; pending = null;
      el.classList.remove('grabbing');
      try { el.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (deciding) {
        /* a tap: it only opens a book that is already out; nothing comes off the shelf this way */
        if (tapped && tapped.userData.target > 0.5 && typeof open === 'function') open(tapped.userData.bookId);
        return;
      }
      if (!book) {
        if (wasOrbit && travelled < 8 && !tucked) zoomToShelf(e);
        return;
      }
      const stay = !wasOrbit && book.userData.pull > 0.42;
      if (!stay && heldBook) sfx('drop');                     // let go: it slides back in
      heldBook = false;
      sendTo(book, stay ? 1 : 0);
      if (!stay) out = null;
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', e => {
      fingers.delete(e.pointerId);
      if (fingers.size < 2) pinch = null;
      if (!down) return;
      down = null; mode = null; pending = null;
      el.classList.remove('grabbing');
      try { el.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (out) {
        const stay = out.userData.pull > 0.42;
        if (!stay && heldBook) sfx('drop');
        heldBook = false;
        sendTo(out, stay ? 1 : 0); if (!stay) out = null;
      }
    });
    el.addEventListener('pointerleave', () => { if (!down && !pinch) { hoverId = null; el.classList.remove('over-book'); } });
    el.addEventListener('wheel', e => {
      /* the wheel only zooms once the case is close up (or for a trackpad pinch), so scrolling
         the page with the pointer over the bookcase still moves the page */
      if (!zoomed() && !e.ctrlKey) return;
      e.preventDefault();
      zoomAt(e, view.radius * Math.exp(e.deltaY * 0.0016));
    }, { passive: false });

    const ro = new ResizeObserver(() => { if (document.body.contains(stage)) { fit(); draw(); } });
    ro.observe(stage);

    current = { renderer, scene, ro, env, stop: () => { stopped = true; } };
    fit(); draw();
    stage.classList.remove('loading');
    /* reveal when the model is actually on screen, not before */
    requestAnimationFrame(() => { if (document.body.contains(stage)) draw(); });
  }

  return { available, mount, release, _load: load };
})();

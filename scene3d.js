// Secretly 3D layer: lazy-loads three.js, draws a glowing tree, floating gifts and snow behind the page.
(function () {
  let T, cur;
  const load = () => T || (T = new Promise((ok, no) => {
    if (window.THREE) return ok();
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    s.onload = ok; s.onerror = no; document.head.appendChild(s);
  }));
  document.head.insertAdjacentHTML('beforeend', '<style>.three{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden}.three canvas{display:block;width:100%!important;height:100%!important}</style>');

  window.mount3D = async function (host) {
    try {
      if (!host) return;
      if (cur) { cur(); cur = null; }
      await load();
      if (!document.contains(host)) return;
      const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
      const el = document.createElement('div'); el.className = 'three'; host.prepend(el);
      const W = () => el.clientWidth || 300, H = () => el.clientHeight || 300;
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      r.setPixelRatio(Math.min(devicePixelRatio, 1.5)); r.setSize(W(), H()); el.appendChild(r.domElement);
      const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W() / H(), .1, 100); cam.position.z = 14;
      sc.add(new THREE.HemisphereLight(0xfff3dc, 0x3c5a48, .95));
      const key = new THREE.DirectionalLight(0xffffff, .8); key.position.set(3, 6, 8); sc.add(key);
      const warm = new THREE.PointLight(0xf6c85f, 1.1, 20); warm.position.set(0, 1, 5); sc.add(warm);
      const std = (c, x) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .45, metalness: .1 }, x || {}));

      const gift = (c, rb, s) => {
        const g = new THREE.Group(), m = std(rb, { roughness: .3, metalness: .35 });
        g.add(new THREE.Mesh(new THREE.BoxGeometry(s, s, s), std(c)));
        g.add(new THREE.Mesh(new THREE.BoxGeometry(s * .16, s * 1.02, s * 1.02), m));
        g.add(new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, s * 1.02, s * .16), m));
        [-1, 1].forEach(d => { const b = new THREE.Mesh(new THREE.TorusGeometry(s * .17, s * .05, 8, 18), m); b.position.set(d * s * .18, s * .56, 0); b.rotation.set(0, 1.2 * d, 0); g.add(b); });
        return g;
      };
      const gifts = [gift(0xf2a653, 0xfff8e9, 1.2), gift(0x214c3a, 0xf6c85f, .9), gift(0xfff8e9, 0x214c3a, .7)];
      gifts.forEach(g => sc.add(g));

      const tree = new THREE.Group();
      [[1.9, 2.6, 0], [1.5, 2.2, 1.5], [1.1, 1.8, 2.8]].forEach(([rad, h, y]) => {
        const c = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 22), std(0x214c3a, { roughness: .85 })); c.position.y = y; tree.add(c);
      });
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.3, .35, .8, 12), std(0x7a4b24)); trunk.position.y = -1.5; tree.add(trunk);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(.3), new THREE.MeshStandardMaterial({ color: 0xf6c85f, emissive: 0xf6c85f, emissiveIntensity: 1 })); star.position.y = 4.1; tree.add(star);
      const bulbs = [];
      for (let i = 0; i < 20; i++) {
        const t = i / 20, a = t * 15, rad = 1.7 * (1 - t) + .25;
        const m = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 10), new THREE.MeshBasicMaterial({ color: [0xf6c85f, 0xf2a653, 0xfff8e9][i % 3] }));
        m.position.set(Math.cos(a) * rad, .2 + t * 3.4, Math.sin(a) * rad); tree.add(m); bulbs.push(m);
      }
      sc.add(tree);

      const N = 150, pos = new Float32Array(N * 3), spd = [];
      for (let i = 0; i < N; i++) { pos.set([(Math.random() - .5) * 20, (Math.random() - .5) * 12, (Math.random() - .5) * 8], i * 3); spd.push(.4 + Math.random() * .6); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      sc.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: .09, transparent: true, opacity: .85 })));

      let hw = 5, hh = 5;
      const layout = () => {
        r.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix();
        hh = Math.tan(20 * Math.PI / 180) * cam.position.z; hw = hh * cam.aspect;
        const s = Math.max(.45, Math.min(1, hw / 5)); tree.scale.setScalar(s);
        tree.position.set(hw * .78, -hh * .62, -1);
        gifts.forEach((g, i) => { g.userData.b = [-hw * (.82 - i * .16), -hh * (.5 - i * .32) + (i === 2 ? .2 : 0)]; g.scale.setScalar(s); });
      };
      layout();

      let alive = true, vis = true, mx = 0, raf;
      const mv = e => { mx = e.clientX / innerWidth - .5; };
      addEventListener('pointermove', mv);
      const io = new IntersectionObserver(e => { vis = e[0].isIntersecting; }); io.observe(el);
      const ro = new ResizeObserver(layout); ro.observe(el);
      const dispose = () => { alive = false; cancelAnimationFrame(raf); removeEventListener('pointermove', mv); io.disconnect(); ro.disconnect(); r.dispose(); el.remove(); };
      cur = dispose;

      const draw = t => {
        t *= .001;
        gifts.forEach((g, i) => { g.position.set(g.userData.b[0], g.userData.b[1] + Math.sin(t * .9 + i * 2) * .25, 0); g.rotation.y = t * .4 + i; g.rotation.x = Math.sin(t * .5 + i) * .15; });
        tree.rotation.y = t * .25 + mx * .6; star.rotation.y = t * 1.5;
        bulbs.forEach((b, i) => { b.scale.setScalar(.7 + .5 * Math.abs(Math.sin(t * 1.8 + i))); });
        const p = geo.attributes.position;
        for (let i = 0; i < N; i++) { let y = p.getY(i) - spd[i] * .012; if (y < -hh) y = hh; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t + i) * .002); }
        p.needsUpdate = true; r.render(sc, cam);
      };
      const frame = t => {
        if (!alive) return;
        if (!document.contains(el)) { dispose(); return; }
        raf = requestAnimationFrame(frame);
        if (vis && !document.hidden) draw(t);
      };
      if (reduce) draw(0); else frame(0);
    } catch (e) { /* the page works without 3D */ }
  };
})();

/* Collision helpers for Weird World.
 * 1) A small spatial grid so lots of solids stay cheap to query (every ride, every physics step).
 * 2) augment(realm): finds solid-looking meshes (trees, poles, rocks, walls, props) that the original world forgot to
 *    give a collider and adds simple box colliders for them, so walking AND vehicles respect them. */
window.WWColliders = (() => {
  const CELL = 8;
  const grids = new WeakMap();
  const key = (ix, iz) => ix * 4096 + iz;

  function build(solids) {
    const map = new Map();
    for (const s of solids) {
      const x0 = Math.floor((s.x - s.hw) / CELL), x1 = Math.floor((s.x + s.hw) / CELL);
      const z0 = Math.floor((s.z - s.hd) / CELL), z1 = Math.floor((s.z + s.hd) / CELL);
      for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
        const k = key(ix, iz); let a = map.get(k); if (!a) map.set(k, a = []); a.push(s);
      }
    }
    return { map, count: solids.length };
  }
  // Solids whose grid cells touch the square [x-r, x+r] x [z-r, z+r]. The result array is reused; do not keep it.
  const out = [], seen = new Set();
  function query(realm, x, z, r) {
    const list = realm.solids || [];
    let g = grids.get(realm);
    if (!g || g.count !== list.length) { g = build(list); grids.set(realm, g); }
    out.length = 0; seen.clear();
    const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL), z0 = Math.floor((z - r) / CELL), z1 = Math.floor((z + r) / CELL);
    for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
      const a = g.map.get(key(ix, iz)); if (!a) continue;
      for (let i = 0; i < a.length; i++) { const s = a[i]; if (!seen.has(s)) { seen.add(s); out.push(s); } }
    }
    return out;
  }

  // ---- find uncovered solid-looking meshes ----
  function augment(realm, opts = {}) {
    if (realm.autoColliders) return realm.autoColliders;
    const solids = realm.solids || (realm.solids = []), cols = realm.colliders || [];
    const g = realm.group; g.updateMatrixWorld(true);
    const skip = new Set();
    for (const v of realm.vehicles || []) if (v.mesh) skip.add(v.mesh);
    for (const n of realm.npcs || []) if (n.mesh) skip.add(n.mesh);
    const box = new THREE.Box3(), m = new THREE.Matrix4(), inst = new THREE.Matrix4();
    const cand = [];
    const tooSmall = (b) => (b.max.y - b.min.y) < .8 && Math.max(b.max.x - b.min.x, b.max.z - b.min.z) < 1.5;
    g.traverse(o => {
      if (!o.isMesh || !o.geometry || !o.visible) return;
      for (let a = o; a; a = a.parent) if (skip.has(a) || (a.userData && a.userData.noCollide)) return;
      const mats = [].concat(o.material || []);
      if (!mats.length || mats.some(mt => mt.transparent || mt.opacity < 1 || mt.depthWrite === false || mt.visible === false)) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const gb = o.geometry.boundingBox;
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, inst); m.multiplyMatrices(o.matrixWorld, inst); box.copy(gb).applyMatrix4(m); if (!tooSmall(box)) cand.push(box.clone()); }
      } else { box.copy(gb).applyMatrix4(o.matrixWorld); if (!tooSmall(box)) cand.push(box.clone()); }
    });
    const overlapsExisting = (b) => {
      for (const s of solids) if (b.min.x < s.x + s.hw + .25 && b.max.x > s.x - s.hw - .25 && b.min.z < s.z + s.hd + .25 && b.max.z > s.z - s.hd - .25 && b.min.y < s.top && b.max.y > s.bottom) return true;
      for (const c of cols) if (b.min.x < c.x + c.hw + .25 && b.max.x > c.x - c.hw - .25 && b.min.z < c.z + c.hd + .25 && b.max.z > c.z - c.hd - .25 && Math.abs(b.max.y - c.topY) < 2.2) return true;
      return false;
    };
    const base = (x, z, y) => { let best = realm.groundHeight ? realm.groundHeight(x, z, y) : 0; for (const c of cols) if (c.topY <= y + .6 && Math.abs(x - c.x) <= c.hw && Math.abs(z - c.z) <= c.hd && c.topY > best) best = c.topY; return best; };
    let added = 0;
    for (const b of cand) {
      const w = b.max.x - b.min.x, d = b.max.z - b.min.z, h = b.max.y - b.min.y;
      if (w > 80 || d > 80 || h < .8 || b.max.y > 140) continue;
      const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
      const gr = base(cx, cz, b.min.y + .3); if (!(gr > -50)) continue;
      const attached = b.min.y < gr + 1.2;
      const ok = attached ? (b.max.y - gr >= 1.0 && Math.max(w, d) >= .3)
                          : (b.min.y < gr + 25 && Math.min(w, d) >= 1.5);
      if (!ok || overlapsExisting(b)) continue;
      solids.push({ x: cx, z: cz, hw: w / 2, hd: d / 2, bottom: attached ? Math.min(b.min.y, gr) : b.min.y, top: b.max.y, auto: true }); added++;
    }
    realm.autoColliders = { added, candidates: cand.length };
    return realm.autoColliders;
  }

  return { query, augment };
})();

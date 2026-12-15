// 2D footprint collision on a spatial grid. Colliders:
//   {x,z,hx,hz}  axis-aligned box (half extents)
//   {x,z,r}      circle
// resolve() pushes a circle (the player) out of anything it overlaps,
// which gives natural wall-sliding for free.
export class Collision {
  constructor(cell = 16) { this.cell = cell; this.grid = new Map(); }
  _c(v) { return Math.floor(v / this.cell); }

  add(o) {
    const hx = o.hx ?? o.r, hz = o.hz ?? o.r;
    for (let i = this._c(o.x - hx); i <= this._c(o.x + hx); i++)
      for (let j = this._c(o.z - hz); j <= this._c(o.z + hz); j++) {
        const k = i + ',' + j;
        let a = this.grid.get(k);
        if (!a) this.grid.set(k, a = []);
        a.push(o);
      }
  }

  resolve(p, r) {
    for (let pass = 0; pass < 3; pass++)
      for (let i = this._c(p.x - r); i <= this._c(p.x + r); i++)
        for (let j = this._c(p.z - r); j <= this._c(p.z + r); j++) {
          const a = this.grid.get(i + ',' + j);
          if (a) for (const o of a) this._push(p, r, o);
        }
  }

  _push(p, r, o) {
    if (o.r !== undefined) {
      const dx = p.x - o.x, dz = p.z - o.z, m = o.r + r, d2 = dx * dx + dz * dz;
      if (d2 >= m * m) return;
      const d = Math.sqrt(d2) || 1e-4, k = (m - d) / d;
      p.x += dx * k; p.z += dz * k;
      return;
    }
    const nx = Math.max(o.x - o.hx, Math.min(p.x, o.x + o.hx));
    const nz = Math.max(o.z - o.hz, Math.min(p.z, o.z + o.hz));
    const dx = p.x - nx, dz = p.z - nz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) return;
    if (d2 > 1e-8) {
      const d = Math.sqrt(d2), k = (r - d) / d;
      p.x += dx * k; p.z += dz * k;
    } else { // centre is inside the box: push out the shortest way
      const px = o.hx - Math.abs(p.x - o.x), pz = o.hz - Math.abs(p.z - o.z);
      if (px < pz) p.x += (p.x > o.x ? 1 : -1) * (px + r);
      else p.z += (p.z > o.z ? 1 : -1) * (pz + r);
    }
  }
}

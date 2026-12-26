import { addProduct, sortedPoints, type Interpolation, type Points } from "./interpolation.interface.ts";

export class LinearInterpolation implements Interpolation {
  getPoint(x: number, points: Points) {
    return this.getFunction(points)(x);
  }

  getFunction(points: Points) {
    const nodes = sortedPoints(points);
    if (nodes.length < 2) return () => nodes[0]?.y ?? 0;

    return (x: number) => {
      // Use the first or last segment outside the sampled range.
      let lo = 0;
      let hi = nodes.length - 1;
      while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        if (x < nodes[mid].x) hi = mid;
        else lo = mid;
      }
      const a = nodes[lo];
      const b = nodes[hi];
      if (x === b.x) return b.y;
      if (x === a.x || a.y === b.y) return a.y;
      const scale = Number.isFinite(b.x - a.x) && Number.isFinite(x - a.x) ? 1 : 2;
      const t = (x / scale - a.x / scale) / (b.x / scale - a.x / scale);
      return Number.isFinite(b.y - a.y) ? addProduct(a.y, t, b.y - a.y) : (1 - t) * a.y + t * b.y;
    };
  }
}

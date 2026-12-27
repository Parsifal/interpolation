import {
  type Interpolation,
  type Points,
  sortedPoints,
} from "./interpolation.interface.ts";
import { needsScaling, Scaled } from "./scaled.ts";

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
      // Anchor at the nearer endpoint so a tiny offset survives rounding.
      let a = nodes[lo];
      let b = nodes[hi];
      if (Math.abs(x - b.x) < Math.abs(x - a.x)) [a, b] = [b, a];
      if (x === a.x || a.y === b.y) return a.y;
      const t = (x - a.x) / (b.x - a.x);
      const dy = b.y - a.y;
      // A normal ratio alone does not prevent rounding a subnormal product twice.
      if (t && !needsScaling(t) && !needsScaling(dy) && !needsScaling(a.y)) {
        return a.y + t * dy;
      }

      const origin = new Scaled(a.x);
      const start = new Scaled(a.y);
      const position = new Scaled(x)
        .minus(origin)
        .dividedBy(new Scaled(b.x).minus(origin));
      return start
        .plus(position.times(new Scaled(b.y).minus(start)))
        .toNumber();
    };
  }
}

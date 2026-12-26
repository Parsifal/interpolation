import { sortedPoints, type Interpolation, type Points } from "./interpolation.interface.ts";
import { Scaled } from "./scaled.ts";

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
      const t = (x - a.x) / (b.x - a.x);
      const y = a.y + t * (b.y - a.y);
      if (Number.isFinite(y) && Math.abs(t) >= 2 ** -1022) return y;

      const left = new Scaled(a.x);
      const start = new Scaled(a.y);
      const position = new Scaled(x).minus(left).dividedBy(new Scaled(b.x).minus(left));
      return start.plus(position.times(new Scaled(b.y).minus(start))).toNumber();
    };
  }
}

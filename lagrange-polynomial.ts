import { type Interpolation, type Points, sortedPoints } from "./interpolation.interface.ts";
import { LinearInterpolation } from "./linear-interpolation.ts";
import { needsScaling, Scaled } from "./scaled.ts";

export class LagrangePolynomial implements Interpolation {
  getPoint(x: number, points: Points) { return this.getFunction(points)(x); }

  getFunction(points: Points) {
    if (points.length <= 2) return new LinearInterpolation().getFunction(points);
    const nodes = sortedPoints(points);
    const last = nodes.length - 1;
    const xs = nodes.map(({ x }) => new Scaled(x));
    const left = nodes.map(({ y }) => new Scaled(y));
    const right = [left[last]];

    // Keep both edges of the same Newton divided-difference table.
    for (let order = 1; order <= last; order++) {
      for (let i = last; i >= order; i--) {
        left[i] = left[i].minus(left[i - 1]).dividedBy(xs[i].minus(xs[i - order]));
      }
      right.push(left[last]);
    }

    const ordinary = left.every((c, i) => c.exponent === 0 && right[i].exponent === 0);
    return (x: number) => {
      // Finish at the closer endpoint to retain small offsets.
      const fromRight = Math.abs(x - nodes[last].x) < Math.abs(x - nodes[0].x);
      const terms = fromRight ? right : left;
      let value: number | Scaled = ordinary ? terms[last].fraction : terms[last];
      let query: Scaled | undefined;
      for (let i = last - 1; i >= 0; i--) {
        const j = fromRight ? last - i : i;
        if (x === nodes[j].x) return nodes[j].y;
        if (typeof value === "number") {
          const dx = x - nodes[j].x;
          if (!needsScaling(dx) && !needsScaling(value)) {
            value = terms[i].fraction + dx * value;
            continue;
          }
          value = new Scaled(value);
        }
        query ??= new Scaled(x);
        value = terms[i].plus(query.minus(xs[j]).times(value));
      }
      return typeof value === "number" ? value : value.toNumber();
    };
  }
}

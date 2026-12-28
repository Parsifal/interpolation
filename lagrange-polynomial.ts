import { type Interpolation, type Points, sortedPoints } from "./interpolation.interface.ts";
import { LinearInterpolation } from "./linear-interpolation.ts";
import { needsScaling, Scaled } from "./scaled.ts";

export class LagrangePolynomial implements Interpolation {
  getPoint(x: number, points: Points) { return this.getFunction(points)(x); }

  getFunction(points: Points) {
    // A two-point polynomial is a line. Evaluate from the nearer endpoint to avoid cancellation.
    if (points.length <= 2) return new LinearInterpolation().getFunction(points);
    const nodes = sortedPoints(points);
    const last = nodes.length - 1;

    // Compute Newton divided differences in place, from right to left.
    const xs = nodes.map(({ x }) => new Scaled(x));
    const coefficients = nodes.map(({ y }) => new Scaled(y));
    for (let order = 1; order <= last; order++) {
      for (let i = last; i >= order; i--) {
        const delta = coefficients[i].minus(coefficients[i - 1]);
        coefficients[i] = delta.dividedBy(xs[i].minus(xs[i - order]));
      }
    }

    const ordinary = coefficients.every((c) => c.exponent === 0);
    return (x: number) => {
      if (x === nodes[last].x) return nodes[last].y;
      let i = last;
      let value = coefficients[last];
      if (ordinary) {
        let y = value.fraction;
        while (i > 0) {
          const dx = x - nodes[i - 1].x;
          if (dx === 0) return nodes[i - 1].y;
          if (needsScaling(dx)) break;
          i--;
          y = coefficients[i].fraction + dx * y;
          if (needsScaling(y)) break;
        }
        if (i === 0) return y;
        value = new Scaled(y);
      }

      // Resume from the accumulated value if native arithmetic ran out of range.
      const query = new Scaled(x);
      while (i > 0) {
        i--;
        if (x === nodes[i].x) return nodes[i].y;
        value = coefficients[i].plus(query.minus(xs[i]).times(value));
      }
      return value.toNumber();
    };
  }
}

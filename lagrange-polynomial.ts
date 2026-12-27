import {
  type Interpolation,
  type Points,
  sortedPoints,
} from "./interpolation.interface.ts";
import { needsScaling, Scaled } from "./scaled.ts";

export class LagrangePolynomial implements Interpolation {
  getPoint(x: number, points: Points) {
    return this.getFunction(points)(x);
  }

  getFunction(points: Points) {
    const nodes = sortedPoints(points);
    const last = nodes.length - 1;
    if (last < 1) return () => nodes[0]?.y ?? 0;

    // Newton divided differences. Each order reuses the preceding one.
    const xs = nodes.map((point) => new Scaled(point.x));
    const coefficients = nodes.map((point) => new Scaled(point.y));
    for (let order = 1; order <= last; order++) {
      for (let i = last; i >= order; i--) {
        const delta = coefficients[i].minus(coefficients[i - 1]);
        coefficients[i] = delta.dividedBy(xs[i].minus(xs[i - order]));
      }
    }

    const ordinary = coefficients.every((c) => c.exponent === 0);
    return (x: number) => {
      if (x === nodes[last].x) return nodes[last].y;
      // Stay in native arithmetic until a step needs the extended range.
      let i = last;
      let y = coefficients[last].fraction;
      if (ordinary) {
        while (i > 0) {
          const dx = x - nodes[i - 1].x;
          if (dx === 0) return nodes[i - 1].y;
          if (needsScaling(dx)) break;
          i--;
          y = coefficients[i].fraction + dx * y;
          if (needsScaling(y)) break;
        }
        if (i === 0) return y;
      }

      const query = new Scaled(x);
      let value = ordinary ? new Scaled(y) : coefficients[last];
      while (i > 0) {
        i--;
        if (x === nodes[i].x) return nodes[i].y;
        value = coefficients[i].plus(query.minus(xs[i]).times(value));
      }
      return value.toNumber();
    };
  }
}

import { sortedPoints, type Interpolation, type Points } from "./interpolation.interface.ts";
import { Scaled } from "./scaled.ts";

export class LagrangePolynomial implements Interpolation {
  getPoint(x: number, points: Points) {
    return this.getFunction(points)(x);
  }

  getFunction(points: Points) {
    const nodes = sortedPoints(points);
    const last = nodes.length - 1;
    if (last < 1) return () => nodes[0]?.y ?? 0;

    // Newton divided differences. Each order reuses the preceding one.
    const xs = nodes.map(point => new Scaled(point.x));
    const coefficients = nodes.map(point => new Scaled(point.y));
    for (let order = 1; order <= last; order++) {
      for (let i = last; i >= order; i--) {
        const delta = coefficients[i].minus(coefficients[i - 1]);
        coefficients[i] = delta.dividedBy(xs[i].minus(xs[i - order]));
      }
    }

    return (x: number) => {
      const query = new Scaled(x);
      if (x === nodes[last].x) return nodes[last].y;
      let value = coefficients[last];
      for (let i = last - 1; i >= 0; i--) {
        if (x === nodes[i].x) return nodes[i].y;
        value = coefficients[i].plus(query.minus(xs[i]).times(value));
      }
      return value.toNumber();
    };
  }
}

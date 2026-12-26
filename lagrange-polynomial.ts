import { sortedPoints, type Interpolation, type Points } from "./interpolation.interface.ts";

export class LagrangePolynomial implements Interpolation {
  getPoint(x: number, points: Points) {
    return this.getFunction(points)(x);
  }

  getFunction(points: Points) {
    const nodes = sortedPoints(points);
    const coefficients = nodes.map(point => point.y);

    // Compute the same interpolating polynomial in Newton form once.
    for (let order = 1; order < nodes.length; order++) {
      for (let i = nodes.length - 1; i >= order; i--) {
        coefficients[i] = (coefficients[i] - coefficients[i - 1]) / (nodes[i].x - nodes[i - order].x);
      }
    }

    return (x: number) => {
      let value = 0;
      for (let i = nodes.length - 1; i >= 0; i--) {
        if (x === nodes[i].x) return nodes[i].y;
        value = coefficients[i] + (x - nodes[i].x) * value;
      }
      return value;
    };
  }
}

import { sortedPoints, type Interpolation, type Points } from "./interpolation.interface.ts";

export class LagrangePolynomial implements Interpolation {
  getPoint(x: number, points: Points) {
    return this.getFunction(points)(x);
  }

  getFunction(points: Points) {
    const nodes = sortedPoints(points);
    const last = nodes.length - 1;
    if (last < 1) return () => nodes[0]?.y ?? 0;

    // A power-of-two scale keeps tiny and huge spacings usable without rounding normal samples.
    const span = nodes[last].x - nodes[0].x;
    const scale = 2 ** Math.min(1023, Math.floor(Math.log2(span)));
    const distance = (a: number, b: number) =>
      Number.isFinite(a - b) ? (a - b) / scale : a / scale - b / scale;
    const coefficients = nodes.map(point => point.y);

    // Compute the same interpolating polynomial in Newton form once.
    for (let order = 1; order < nodes.length; order++) {
      for (let i = last; i >= order; i--) {
        coefficients[i] = (coefficients[i] - coefficients[i - 1]) / distance(nodes[i].x, nodes[i - order].x);
      }
    }

    return (x: number) => {
      if (x === nodes[last].x) return nodes[last].y;
      let value = coefficients[last];
      for (let i = last - 1; i >= 0; i--) {
        if (x === nodes[i].x) return nodes[i].y;
        value = coefficients[i] + distance(x, nodes[i].x) * value;
      }
      return value;
    };
  }
}

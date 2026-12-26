import { addProduct, sortedPoints, type Interpolation, type Points } from "./interpolation.interface.ts";

// Power-of-two scaling preserves binary precision for normal values.
function scaleFor(magnitude: number) {
  return 2 ** Math.min(1023, Math.floor(Math.log2(magnitude)));
}

export class LagrangePolynomial implements Interpolation {
  getPoint(x: number, points: Points) {
    return this.getFunction(points)(x);
  }

  getFunction(points: Points) {
    const nodes = sortedPoints(points);
    const first = nodes[0]?.y ?? 0;
    if (nodes.every(point => point.y === first)) return () => first;

    const last = nodes.length - 1;
    const scale = scaleFor(nodes[last].x - nodes[0].x);
    const distance = (a: number, b: number) =>
      Number.isFinite(a - b) ? (a - b) / scale : a / scale - b / scale;
    function differences(divisor: number) {
      const values = nodes.map(point => point.y / divisor);
      for (let order = 1; order <= last; order++) {
        for (let i = last; i >= order; i--) {
          values[i] = (values[i] - values[i - 1]) / distance(nodes[i].x, nodes[i - order].x);
        }
      }
      return values;
    }

    // Scaling every sample up front can erase small values. Retry only on overflow.
    let yScale = 1;
    let coefficients = differences(yScale);
    if (!coefficients.every(Number.isFinite)) {
      const largest = nodes.reduce((max, point) => Math.max(max, Math.abs(point.y)), 0);
      yScale = Math.max(1, scaleFor(largest));
      coefficients = differences(yScale);
    }

    return (x: number) => {
      if (x === nodes[last].x) return nodes[last].y;
      let value = coefficients[last];
      for (let i = last - 1; i >= 0; i--) {
        if (x === nodes[i].x) return nodes[i].y;
        value = addProduct(coefficients[i], distance(x, nodes[i].x), value);
      }
      return value * yScale;
    };
  }
}

# Interpolation

Estimate a value from coordinate pairs with piecewise linear or polynomial interpolation.

```ts
import { LagrangePolynomial } from "./lagrange-polynomial.ts";
import { LinearInterpolation } from "./linear-interpolation.ts";

const points = [[2, 4], [0, 0], [1, 1]];
new LinearInterpolation().getPoint(1.5, points); // 2.5
const square = new LagrangePolynomial().getFunction(points);
square(1.5); // 2.25
```

`getFunction` snapshots the input for repeated queries. Supply finite coordinates in any order with distinct x values.
An empty sample returns zero. A single point gives a constant.

- Linear queries take O(log n) and extend the outer segments beyond the sample.
- Polynomial queries take O(n) after O(n²) preparation. High degrees can amplify rounding errors.

Both methods scale extreme intermediate values. Run `node --test` on Node.js 26. Use `npm ci && npm test` to include strict type checks.

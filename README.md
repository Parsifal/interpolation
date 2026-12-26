# Interpolation

```ts
import { LinearInterpolation } from "./linear-interpolation.ts";
import { LagrangePolynomial } from "./lagrange-polynomial.ts";

const points = [[2, 4], [0, 0], [1, 1]];
new LinearInterpolation().getPoint(1.5, points); // 2.5
const square = new LagrangePolynomial().getFunction(points);
square(1.5); // 2.25
```

Use `getFunction` for repeated queries. It snapshots the data and accepts
finite coordinates in any order. Repeated x values throw a RangeError.
An empty sample returns zero and a single point gives a constant.

- Linear interpolation uses binary search and extends the end segments
  beyond the sample range. Queries cost O(log n).
- Polynomial interpolation computes divided differences once in O(n²)
  and evaluates the Newton form in O(n). High degrees can amplify rounding errors.

Both methods keep binary exponents separate during evaluation to limit overflow
and underflow. The result still has JavaScript `number` precision.

Run `node --test` on Node.js 24.2+ without installing dependencies.

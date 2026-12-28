import assert from "node:assert/strict";
import { test } from "node:test";

import { LagrangePolynomial } from "./lagrange-polynomial.ts";
import { LinearInterpolation } from "./linear-interpolation.ts";

const linear = new LinearInterpolation();
const polynomial = new LagrangePolynomial();
const sample = () => [[2, 4], [0, 0], [1, 1]];

function close(actual: number, expected: number, tolerance = 1e-14) {
  assert.ok(Math.abs(actual - expected) < tolerance, `Expected ${actual} to be within ${tolerance} of ${expected}`);
}

for (const method of [linear, polynomial]) {
  const name = method.constructor.name;

  test(`${name} snapshots, boundaries and invalid points`, () => {
    assert.equal(method.getPoint(1, []), 0);
    assert.equal(method.getPoint(-3, [[2, 7]]), 7);
    const points = sample();
    const f = method.getFunction(points);
    assert.deepEqual(points, sample());
    points[0][1] = 42;
    assert.deepEqual([0, 1, 2].map(f), [0, 1, 4]);
    assert.throws(() => method.getFunction([[1, 0], [1, 2]]), RangeError);
    assert.throws(() => method.getFunction([[0, NaN]]), TypeError);
  });

  test(`${name} preserves small changes near both endpoints of a segment`, () => {
    const far = 2 ** 60;
    assert.equal(method.getPoint(-1, [[-far, far], [0, 1]]), 2);
    assert.equal(method.getPoint(1, [[0, 1], [far, far]]), 2);
    assert.equal(method.getPoint(1 - 2 ** -53, [[0, far], [1, 1]]), 129);
  });

  test(`${name} preserves small offsets on a segment symmetric about the origin`, () => {
    for (const span of [2 ** 60, 1e308]) {
      const identity = method.getFunction([[-span, -span], [span, span]]);
      const decreasing = method.getFunction([[-span, span / 2], [span, -span / 2]]);
      for (const x of [-1, 0, 1]) {
        assert.equal(identity(x), x);
        assert.equal(decreasing(x), x === 0 ? 0 : -x / 2);
      }
    }
  });

  test(`${name} handles a segment wider than Number.MAX_VALUE`, () => {
    const f = method.getFunction([[-1e308, -1], [1e308, 1]]);
    assert.equal(f(0), 0);
    close(f(9e307), 0.9);
  });

  test(`${name} preserves finite extrapolations and tiny increments`, () => {
    assert.equal(method.getPoint(100, [[0, 42], [1e-320, 42]]), 42);
    assert.equal(method.getPoint(2, [[0, 1e308], [1, 0]]), -1e308);
    const tiny = method.getPoint(1e-200, [[0, 1e-100], [1e200, 1e300]]);
    close(tiny / 1e-100, 2);
  });

  test(`${name} rounds subnormal midpoints once to the even neighbor`, () => {
    for (const m of [Number.MIN_VALUE, -Number.MIN_VALUE])
      assert.equal(method.getPoint(0.5, [[0, m], [1, 4 * m]]), 2 * m);
  });
}

test("linear interpolation finds segments in unsorted input and extrapolates", () => {
  const f = linear.getFunction(sample());
  assert.deepEqual([-1, 0.5, 1.5, 3].map(f), [-1, 0.5, 2.5, 7]);
});

test("polynomials preserve small changes near either endpoint", () => {
  const far = 2 ** 60;
  const f = polynomial.getFunction([[-far, far], [-far / 2, far / 2], [0, 1]]);
  assert.equal(f(-1), 2);
  const peak = polynomial.getFunction([[0, 1], [far, far], [2 * far, 0]]);
  assert.equal(peak(1), 3);
});

test("polynomial evaluation scales beyond small recursive examples", () => {
  const f = polynomial.getFunction(Array.from({ length: 64 }, (_, x) => [x, x * x]));
  for (const x of [-2, 1.5, 50.5, 70]) assert.equal(f(x), x * x);
});

test("changing the coordinate scale preserves the cubic", () => {
  for (const step of [1e-110, 1, 1e110]) {
    const points = [1, 2, 4, 8].map((y, i) => [i * step, y]);
    close(polynomial.getPoint(1.5 * step, points), 2.8125, 1e-12);
  }
});

test("large ordinates do not overflow intermediate differences", () => {
  const f = polynomial.getFunction([[0, 1e308], [1, -1e308], [2, 1e308]]);
  close(f(1.5) / 1e308, -0.5);
  assert.equal(polynomial.getPoint(0, [[-1, -1e308], [1, 1e308]]), 0);
});

test("finite coefficients can overflow before the final cancellation", () => {
  const value = polynomial.getPoint(-1, [[0, 8e307], [1, 1.2e308], [2, 8e307]]);
  close(value / 1e307, -4, 1e-13);
});

test("small divided differences keep precision during extrapolation", () => {
  close(polynomial.getPoint(1e308, [[0, 0], [1, 1.1e-308]]), 1.1);
  const value = polynomial.getPoint(1e308, [[0, 0], [3, Number.MIN_VALUE]]);
  close(value / ((Number.MIN_VALUE * 1e308) / 3), 1);
});

test("switching range mid-evaluation keeps the accumulated terms", () => {
  const cube = polynomial.getFunction([[0, 0], [1, 1], [2, 8], [3, 27]]);
  close(cube(1e100) / 1e300, 1);
});

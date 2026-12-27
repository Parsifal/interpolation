import assert from "node:assert/strict";
import { test } from "node:test";

import { LagrangePolynomial } from "./lagrange-polynomial.ts";
import { LinearInterpolation } from "./linear-interpolation.ts";

const linear = new LinearInterpolation();
const polynomial = new LagrangePolynomial();

for (const method of [linear, polynomial]) {
  test(
    method.constructor.name + " snapshots, boundaries and invalid points",
    () => {
      assert.equal(method.getPoint(1, []), 0);
      assert.equal(method.getPoint(-3, [[2, 7]]), 7);
      const points = [
        [2, 4],
        [0, 0],
        [1, 1],
      ];
      const f = method.getFunction(points);
      assert.deepEqual(points, [
        [2, 4],
        [0, 0],
        [1, 1],
      ]);
      points[0][1] = 42;
      assert.deepEqual([0, 1, 2].map(f), [0, 1, 4]);
      assert.throws(
        () =>
          method.getFunction([
            [1, 0],
            [1, 2],
          ]),
        RangeError,
      );
      assert.throws(() => method.getFunction([[0, NaN]]), TypeError);
    },
  );
}

test("linear interpolation finds the right segment for unsorted input and extrapolates", () => {
  const f = linear.getFunction([
    [2, 4],
    [0, 0],
    [1, 1],
  ]);
  assert.deepEqual([-1, 0.5, 1.5, 3].map(f), [-1, 0.5, 2.5, 7]);
});

test("polynomial evaluation scales beyond small recursive examples", () => {
  const f = polynomial.getFunction(
    Array.from({ length: 64 }, (_, x) => [x, x * x]),
  );
  for (const x of [-2, 1.5, 50.5, 70]) assert.equal(f(x), x * x);
});

test("changing the coordinate scale preserves the cubic", () => {
  for (const step of [1e-110, 1, 1e110]) {
    const points = [1, 2, 4, 8].map((y, i) => [i * step, y]);
    assert.ok(
      Math.abs(polynomial.getPoint(1.5 * step, points) - 2.8125) < 1e-12,
    );
  }
});

test("a segment can span more than Number.MAX_VALUE", () => {
  for (const method of [linear, polynomial]) {
    assert.equal(
      method.getPoint(0, [
        [-1e308, -1],
        [1e308, 1],
      ]),
      0,
    );
    assert.ok(
      Math.abs(
        method.getPoint(9e307, [
          [-1e308, -1],
          [1e308, 1],
        ]) - 0.9,
      ) < 1e-14,
    );
  }
});

test("large ordinates do not overflow intermediate differences", () => {
  const f = polynomial.getFunction([
    [0, 1e308],
    [1, -1e308],
    [2, 1e308],
  ]);
  assert.ok(Math.abs(f(1.5) / 1e308 + 0.5) < 1e-14);
  assert.equal(
    polynomial.getPoint(0, [
      [-1, -1e308],
      [1, 1e308],
    ]),
    0,
  );
});

test("flat samples stay constant even far beyond a tiny segment", () => {
  for (const method of [linear, polynomial]) {
    assert.equal(
      method.getPoint(100, [
        [0, 42],
        [1e-320, 42],
      ]),
      42,
    );
  }
});

test("ordinary differences preserve tiny samples and distant finite results", () => {
  const distant = polynomial.getPoint(1e308, [
    [0, 0],
    [1, 1.1e-308],
  ]);
  assert.ok(Math.abs(distant - 1.1) < 1e-14);
  // The slope is approximately 1e100, so the increment equals the intercept.
  for (const method of [linear, polynomial]) {
    const tiny = method.getPoint(1e-200, [
      [0, 1e-100],
      [1e200, 1e300],
    ]);
    assert.ok(Math.abs(tiny / 1e-100 - 2) < 1e-14);
  }
});

test("an overflowing product can still give a finite extrapolation", () => {
  for (const method of [linear, polynomial]) {
    assert.equal(
      method.getPoint(2, [
        [0, 1e308],
        [1, 0],
      ]),
      -1e308,
    );
  }
});

test("finite coefficients can overflow before the final cancellation", () => {
  const value = polynomial.getPoint(-1, [
    [0, 8e307],
    [1, 1.2e308],
    [2, 8e307],
  ]);
  assert.ok(Math.abs(value / 1e307 + 4) < 1e-13);
});

test("a subnormal divided difference keeps its precision during extrapolation", () => {
  const value = polynomial.getPoint(1e308, [
    [0, 0],
    [3, Number.MIN_VALUE],
  ]);
  const expected = (Number.MIN_VALUE * 1e308) / 3;
  assert.ok(Math.abs(value / expected - 1) < 1e-14);
});

test("switching range mid-evaluation keeps the accumulated terms", () => {
  const cube = polynomial.getFunction([
    [0, 0],
    [1, 1],
    [2, 8],
    [3, 27],
  ]);
  assert.ok(Math.abs(cube(1e100) / 1e300 - 1) < 1e-14);
});

test("a subnormal midpoint rounds once to the even neighbor", () => {
  const m = Number.MIN_VALUE;
  for (const method of [linear, polynomial]) {
    assert.equal(
      method.getPoint(0.5, [
        [0, m],
        [1, 4 * m],
      ]),
      2 * m,
    );
    assert.equal(
      method.getPoint(0.5, [
        [0, -m],
        [1, -4 * m],
      ]),
      -2 * m,
    );
  }
});

test("linear interpolation preserves small changes near either endpoint", () => {
  const far = 2 ** 60;
  assert.equal(
    linear.getPoint(-1, [
      [-far, far],
      [0, 1],
    ]),
    2,
  );
  assert.equal(
    linear.getPoint(1, [
      [0, 1],
      [far, far],
    ]),
    2,
  );
  assert.equal(
    linear.getPoint(1 - 2 ** -53, [
      [0, far],
      [1, 1],
    ]),
    129,
  );
});

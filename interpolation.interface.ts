export type Points = readonly (readonly number[])[];

export interface Interpolation {
  getPoint(x: number, points: Points): number;
  getFunction(points: Points): (x: number) => number;
}

export function sortedPoints(points: Points) {
  const sorted = points
    .map(([x, y]) => {
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        throw new TypeError("Expected finite coordinates");
      }
      return { x, y };
    })
    .sort((a, b) => a.x - b.x);

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].x === sorted[i - 1].x)
      throw new RangeError("Duplicate x coordinate");
  }
  return sorted;
}

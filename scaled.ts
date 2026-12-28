// Leave enough headroom for one product or division in native arithmetic.
export function needsScaling(value: number) {
  const size = Math.abs(value);
  return size > 2 ** 500 || (size > 0 && size < 2 ** -500);
}

// Keep the binary exponent separate until the final result. An intermediate
// difference, product or quotient can lie outside the range of a Number.
export class Scaled {
  readonly fraction: number;
  readonly exponent: number;

  constructor(value: number, exponent = 0) {
    const shift = needsScaling(value) ? Math.min(1023, Math.floor(Math.log2(Math.abs(value)))) : 0;
    this.fraction = value / 2 ** shift;
    this.exponent = exponent + shift;
  }

  plus(other: Scaled) {
    if (this.fraction === 0) return other;
    if (other.fraction === 0) return this;
    const e = Math.max(this.exponent, other.exponent);
    const a = this.fraction * 2 ** (this.exponent - e);
    const b = other.fraction * 2 ** (other.exponent - e);
    return new Scaled(a + b, e);
  }

  minus(other: Scaled) {
    if (this.exponent === other.exponent) return new Scaled(this.fraction - other.fraction, this.exponent);
    return this.plus(new Scaled(-other.fraction, other.exponent));
  }

  times(other: Scaled) {
    return new Scaled(this.fraction * other.fraction, this.exponent + other.exponent);
  }

  dividedBy(other: Scaled) {
    return new Scaled(this.fraction / other.fraction, this.exponent - other.exponent);
  }

  toNumber() {
    // Apply the smallest representable factor last to round subnormal results once.
    if (this.fraction === 0) return 0;
    const shift = Math.max(-1022, Math.min(1023, this.exponent));
    return this.fraction * 2 ** (this.exponent - shift) * 2 ** shift;
  }
}

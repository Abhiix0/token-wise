/** Exact finite decimal. Money never passes through binary floating-point arithmetic. */
export class Decimal {
  private constructor(private readonly units: bigint, private readonly places: number) {}

  static of(value: string | number): Decimal {
    const match = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(String(value));
    if (!match) throw new Error("Invalid bounded decimal.");
    const [, sign, integer, fraction = "", exponent = "0"] = match;
    const places = fraction.length - Number(exponent);
    if (!Number.isInteger(places) || Math.abs(places) > 350) throw new Error("Decimal exponent out of bounds.");
    const units = BigInt(sign + integer + fraction);
    return places < 0 ? new Decimal(units * BigInt(10) ** BigInt(-places), 0) : new Decimal(units, places);
  }

  add(other: Decimal): Decimal {
    const places = Math.max(this.places, other.places);
    return new Decimal(
      this.units * BigInt(10) ** BigInt(places - this.places) + other.units * BigInt(10) ** BigInt(places - other.places),
      places,
    );
  }

  sub(other: Decimal): Decimal {
    return this.add(new Decimal(-other.units, other.places));
  }

  mul(other: Decimal): Decimal {
    return new Decimal(this.units * other.units, this.places + other.places);
  }

  divideByPowerOfTen(places: number): Decimal {
    return new Decimal(this.units, this.places + places);
  }

  compare(other: Decimal): number {
    const { units } = this.sub(other);
    return units < BigInt(0) ? -1 : units > BigInt(0) ? 1 : 0;
  }

  toString(): string {
    const negative = this.units < BigInt(0);
    const digits = (negative ? -this.units : this.units).toString().padStart(this.places + 1, "0");
    const split = digits.length - this.places;
    const fraction = digits.slice(split).replace(/0+$/, "");
    return (negative ? "-" : "") + digits.slice(0, split) + (fraction ? "." + fraction : "");
  }
}

export const decimal = Decimal.of;
export const zero = decimal(0);
export const sum = (values: Iterable<Decimal>) => {
  let total = zero;
  for (const value of values) total = total.add(value);
  return total;
};
export const fraction = (percentage: number) => decimal(percentage).divideByPowerOfTen(2);
export const charge = (volume: Decimal, perMillion: string) => volume.mul(decimal(perMillion)).divideByPowerOfTen(6);

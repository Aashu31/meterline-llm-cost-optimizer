import { describe, expect, it } from "vitest";
import { formatPct, formatUsd } from "@/lib/format";

describe("formatUsd", () => {
  it("formats zero, negative zero, and non-finite numbers cleanly", () => {
    expect(formatUsd(0)).toBe("$0.00");
    expect(formatUsd(-0)).toBe("$0.00");
    expect(formatUsd(Number.NaN)).toBe("$0.00");
    expect(formatUsd(Number.POSITIVE_INFINITY)).toBe("$0.00");
  });

  it("formats small decimals to 2 decimal places and large numbers as rounded whole dollars", () => {
    expect(formatUsd(18.6048)).toBe("$18.60");
    expect(formatUsd(750)).toBe("$750.00");
    expect(formatUsd(1234.56)).toBe("$1,235");
    expect(formatUsd(24_500)).toBe("$24,500");
  });
});

describe("formatPct", () => {
  it("handles divide-by-zero and non-finite values safely", () => {
    expect(formatPct(0, 0)).toBe("0%");
    expect(formatPct(100, 0)).toBe("0%");
    expect(formatPct(50, -10)).toBe("0%");
    expect(formatPct(Number.NaN, 100)).toBe("0%");
  });

  it("formats small and large percentages cleanly", () => {
    expect(formatPct(0, 100)).toBe("0%");
    expect(formatPct(4.5, 100)).toBe("4.5%");
    expect(formatPct(2, 100)).toBe("2%");
    expect(formatPct(731.4, 750)).toBe("98%");
    expect(formatPct(100, 100)).toBe("100%");
  });
});

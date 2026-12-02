const priceFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

/** 351.19 -> "$351.19" */
export function formatPrice(value: number): string {
  return priceFormat.format(value);
}

/** 1.5 -> "+1.50%", -0.7938 -> "−0.79%", 0 -> "0.00%" */
export function formatPercent(value: number): string {
  const rounded = Math.abs(value).toFixed(2);
  if (Number(rounded) === 0) return "0.00%";
  return `${value > 0 ? "+" : "−"}${rounded}%`;
}

/** A timestamp -> "14:05:09" (24-hour clock, device time zone). */
export function formatClock(timestampMs: number): string {
  const date = new Date(timestampMs);
  return [date.getHours(), date.getMinutes(), date.getSeconds()]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}

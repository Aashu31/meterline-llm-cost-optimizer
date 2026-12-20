"use client";

export function InferredBadge() {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium leading-none text-amber-900"
      title="Inferred by AI from your description — edit to clear."
    >
      <span aria-hidden="true">~</span>
      Inferred
    </span>
  );
}

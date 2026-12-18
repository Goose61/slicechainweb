"use client";

export function MerchantMark({ name, size = 35 }: { name: string; size?: number }) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => Array.from(w)[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "SP";

  return (
    <span className="merchantMark" aria-hidden="true" style={{ width: size, height: size }}>
      {initials}
    </span>
  );
}
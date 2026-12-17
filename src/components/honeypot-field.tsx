"use client";

/**
 * Hidden field for bot detection — must stay empty for legitimate users.
 */
export function HoneypotField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <input
      type="text"
      name="website"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      tabIndex={-1}
      autoComplete="off"
      aria-hidden
      className="absolute opacity-0 pointer-events-none h-0 w-0 overflow-hidden"
    />
  );
}
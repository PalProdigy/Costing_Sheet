"use client";

import { useMemo } from "react";

type Size = "xs" | "sm" | "md" | "lg" | "xl";

interface NameIconProps {
  name: string;
  size?: Size;
  src?: string;
  className?: string;
  onClick?: () => void;
}

const sizeMap: Record<Size, string> = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-16 w-16 text-xl",
};

const palette = [
  "bg-rose-500", "bg-pink-500", "bg-fuchsia-500", "bg-purple-500",
  "bg-violet-500", "bg-indigo-500", "bg-blue-500", "bg-sky-500",
  "bg-cyan-600", "bg-teal-500", "bg-emerald-500", "bg-green-600",
  "bg-amber-600", "bg-orange-500",
];

function getInitials(name: string): string {
  if (!name?.trim()) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
}

export function NameIcon({
  name,
  size = "md",
  src,
  className = "",
  onClick,
}: NameIconProps) {
  const initials = useMemo(() => getInitials(name), [name]);
  const bg = useMemo(() => getColor(name), [name]);

  const base = `inline-flex items-center justify-center rounded-full font-semibold text-white select-none shrink-0 ${sizeMap[size]}`;
  const interactive = onClick
    ? "cursor-pointer hover:opacity-90 transition-opacity"
    : "";

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        title={name}
        onClick={onClick}
        className={`${base} ${interactive} object-cover ${className}`}
      />
    );
  }

  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      title={name}
      aria-label={name}
      className={`${base} ${bg} ${interactive} ${className}`}
    >
      {initials}
    </div>
  );
}

/*
|-----------------------------------------
| setting up assessment name sorting controls
|-----------------------------------------
*/
"use client";

import { ArrowDownUp } from "lucide-react";

import type { McqNameSort } from "@/lib/dashboard/mcq-exams";

export default function McqNameSort({
  value,
  onChange,
  label,
}: {
  value: McqNameSort;
  onChange: (value: McqNameSort) => void;
  label: string;
}) {
  return (
    <label className="flex items-center gap-2 text-xs font-medium text-stone-600">
      <ArrowDownUp aria-hidden="true" className="h-4 w-4 text-amber-700" />
      <span>Sort by</span>
      <select
        aria-label={`Sort ${label}`}
        className="input w-auto min-w-36 py-2"
        value={value}
        onChange={(event) => onChange(event.target.value as McqNameSort)}
      >
        <option value="recent">Most recent</option>
        <option value="name-asc">Name: A to Z</option>
        <option value="name-desc">Name: Z to A</option>
      </select>
    </label>
  );
}

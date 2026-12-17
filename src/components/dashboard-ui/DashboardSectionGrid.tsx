/* setting up shared dashboard navigation cards */

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

const sidebarCardColors = ["#8b5cf6", "#0ea5e9", "#10b981", "#f59e0b", "#f43f5e", "#14b8a6", "#f97316"];

type Section = {
  id: string;
  name: string;
  url: string;
  icon: ReactNode;
  parentName?: string | null;
};

export default function DashboardSectionGrid({ items }: { items: Section[] }) {
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item, index) => {
        const { parentName, icon } = item;
        const color = sidebarCardColors[index % sidebarCardColors.length];

        return (
          <Link
            className="group relative isolate flex min-h-40 animate-[sidebar-editor-row-enter_420ms_cubic-bezier(.22,1,.36,1)_both] flex-col overflow-hidden rounded-sm border border-[#eadfca] bg-white p-5 shadow-sm transition duration-500 ease-out hover:-translate-y-1.5 hover:border-amber-300 hover:shadow-[0_24px_50px_-28px_rgba(120,53,15,.48)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 motion-reduce:animate-none motion-reduce:transition-none"
            href={item.url || "/dashboard"}
            key={item.id}
            style={{ animationDelay: `${Math.min(index, 12) * 45}ms` }}
            title={`Open ${item.name}`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-9 -top-10 -z-10 h-32 w-32 rounded-full blur-2xl transition duration-700 group-hover:scale-150"
              style={{ backgroundColor: `${color}2b` }}
            />
            <span className="flex items-start justify-between gap-3">
              <span
                aria-hidden="true"
                className="grid h-12 w-12 shrink-0 place-items-center rounded-sm text-white shadow-sm transition duration-500 group-hover:rotate-6 group-hover:scale-110"
                style={{ backgroundColor: color }}
              >
                {icon}
              </span>
              <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-stone-400 transition duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-amber-800" />
            </span>
            <span className="mt-4 block min-w-0">
              {parentName && (
                <span className="mb-1 block truncate text-[11px] font-medium uppercase tracking-wide text-stone-400">
                  {parentName}
                </span>
              )}
              <span className="block truncate font-semibold text-stone-900 transition-colors group-hover:text-amber-900">
                {item.name}
              </span>
              <span className="mt-1 block truncate text-xs text-stone-500">{item.url}</span>
            </span>
            <span
              aria-hidden="true"
              className="absolute inset-x-5 bottom-0 h-0.5 origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100"
              style={{ backgroundColor: color }}
            />
          </Link>
        );
      })}
    </div>
  );
}

/*
|-----------------------------------------
| setting up profile-section.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 21 December, 2026
|-----------------------------------------
*/

import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function ProfileSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="min-h-[calc(100vh-65px)] bg-[#fffaf0] px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-4xl">
        <Link
          className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-900 hover:underline"
          href="/dashboard/profile"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to Profile
        </Link>
        <h1 className="mb-5 mt-3 text-xl font-semibold text-stone-900">{title}</h1>
        <section className="rounded-sm border border-[#eadfca] bg-white p-5 shadow-sm sm:p-7">{children}</section>
      </div>
    </main>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0 text-sm font-medium text-stone-700">
      <span className="mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}

export type Notice = { message: string; error?: boolean };

export function SaveRow({ label, disabled, notice }: { label: string; disabled: boolean; notice: Notice | null }) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-stone-100 pt-5">
      <button
        className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-sm bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={disabled}
        type="submit"
      >
        <Save aria-hidden="true" className="size-4" />
        {label}
      </button>
      {notice && (
        <p
          role={notice.error ? "alert" : "status"}
          className={notice.error ? "text-sm text-red-700" : "text-sm text-emerald-700"}
        >
          {notice.message}
        </p>
      )}
    </div>
  );
}

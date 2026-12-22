/*
|-----------------------------------------
| setting up the student class dashboard
|-----------------------------------------
*/
import { GraduationCap, UserRound } from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/app/api/lib/auth";
import { authorizeDashboardRequest } from "@/app/api/lib/dashboard-authorization";
import { courseCatalog } from "@/lib/services/enrollment";
import { linkedStudentClasses } from "@/lib/services/student-classes";

import ClassCatalog from "./class-catalog";

export const dynamic = "force-dynamic";

export default async function MyClassPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const access = await authorizeDashboardRequest(session, "/api/dashboard/my-class/v1", "GET");
  if (!access.allowed) return <main className="p-6 text-sm text-stone-600">Access denied.</main>;
  const [data, courses] = await Promise.all([linkedStudentClasses(session.user.id), courseCatalog(session.user.id)]);
  return <main className="min-h-[calc(100vh-65px)] bg-[#fffaf0] px-4 py-6 sm:px-6 lg:px-10"><div className="mx-auto max-w-7xl space-y-6">
    <header className="overflow-hidden rounded-sm border border-[#eadfca] bg-white shadow-sm">
      <div className="grid gap-6 bg-[#fbf3e6] p-5 sm:p-7 lg:grid-cols-[1fr_auto] lg:items-end">
        <div><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-amber-800"><GraduationCap className="size-4" /> My Class</div><h1 className="mt-3 text-2xl font-semibold text-stone-900 sm:text-3xl">Overview</h1><p className="mt-2 max-w-xl text-sm leading-6 text-stone-600">Find your classes, assessments and learning materials in one place.</p></div>
        <div className="grid grid-cols-2 gap-3 sm:min-w-64"><div className="rounded-sm border border-[#eadfca] bg-white p-3"><p className="text-xs text-stone-500">My batches</p><p className="mt-1 text-xl font-semibold text-stone-900">{data?.batches.length ?? 0}</p></div><div className="rounded-sm border border-[#eadfca] bg-white p-3"><p className="text-xs text-stone-500">Available batches</p><p className="mt-1 text-xl font-semibold text-stone-900">{courses.length}</p></div></div>
      </div>
    </header>
    <section className="rounded-sm border border-[#eadfca] bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="flex items-center gap-2 text-lg font-semibold text-stone-900"><UserRound className="size-5 text-amber-800" /> Student information</h2><p className="mt-1 text-sm text-stone-500">Your account and student details.</p></div><Link className="text-sm font-medium text-amber-900 hover:underline" href="/dashboard/profile">View profile</Link></div><dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[{ label: "Name", value: data?.student?.name ?? session.user.name }, { label: "Email", value: session.user.email }, { label: "Student ID", value: data?.student?.id ?? "Not linked" }, { label: "Mobile", value: data?.student?.mobile ?? "Not linked" }].map((item) => <div key={item.label} className="min-w-0 rounded-sm border border-[#f0e6d6] bg-[#fffaf0] p-3"><dt className="text-xs text-stone-500">{item.label}</dt><dd className="mt-1 break-words text-sm font-semibold text-stone-800">{item.value || "—"}</dd></div>)}</dl></section>
    <section className="space-y-4" aria-labelledby="all-classes-heading"><div><h2 id="all-classes-heading" className="text-xl font-semibold text-stone-900">All classes</h2><p className="mt-1 text-sm text-stone-600">Explore batches and request enrollment.</p></div><ClassCatalog courses={courses} initialName={data?.student?.name ?? session.user.name ?? ""} initialMobile={data?.student?.mobile ?? ""} /></section>

  </div></main>;
}

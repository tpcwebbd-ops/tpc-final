/*
|-----------------------------------------
| setting up enrolled classes page
|-----------------------------------------
*/
import { BookOpen, CalendarDays, FileText, NotebookPen } from "lucide-react";
import { headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/app/api/lib/auth";
import { authorizeDashboardRequest } from "@/app/api/lib/dashboard-authorization";
import { MCQ_KINDS, MCQ_TYPES } from "@/lib/dashboard/mcq-exams";
import { courseCatalog } from "@/lib/services/enrollment";
import { linkedStudentClasses } from "@/lib/services/student-classes";

export const dynamic = "force-dynamic";

function classDateLabel(value: string | null | undefined) {
  if (!value) return "Not set";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return value;
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}

export default async function EnrolledClassesPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const access = await authorizeDashboardRequest(session, "/api/dashboard/my-class/v1", "GET");
  if (!access.allowed) return <main className="p-6 text-sm text-stone-600">Access denied.</main>;
  const [data, courses] = await Promise.all([linkedStudentClasses(session.user.id), courseCatalog(session.user.id)]);
  const icons = { practice: BookOpen, monthly: CalendarDays, workbook: NotebookPen };
  return <main className="min-h-[calc(100vh-65px)] bg-[#fffaf0] px-4 py-6 sm:px-6 lg:px-10"><div className="mx-auto max-w-7xl space-y-6">
    <header><h1 className="text-2xl font-semibold text-stone-900">My Class</h1><p className="mt-1 text-sm text-stone-600">Your enrolled batches, assessments and class materials.</p></header>
    {!data?.batches.length ? <section className="rounded-sm border border-dashed border-[#dfcfb3] bg-white p-6 text-sm text-stone-600"><p>No enrolled batches are available yet.</p><Link className="mt-3 inline-block font-medium text-amber-900 hover:underline" href="/dashboard/my-class">Explore classes</Link></section> : <section className="space-y-4"><h2 className="text-xl font-semibold text-stone-900">My batches <span className="text-sm font-normal text-stone-500">({data.batches.length})</span></h2>{data.batches.map((batch) => { const course = courses.find((item) => item.id === batch.id); return <article key={batch.id} className="@container flex min-w-0 flex-col overflow-hidden rounded-xm border border-[#eadfca] bg-white shadow-[0_12px_30px_-22px_rgba(120,53,15,.5)] transition hover:border-amber-400 hover:shadow-lg"><div className="flex min-w-0 flex-col bg-[#fffaf2] @sm:flex-row"><div className="relative h-56 w-full shrink-0 bg-[#fffaf0] @sm:h-auto @sm:min-h-56 @sm:w-2/5"><Image alt={course?.imageUrl ? `${batch.title} batch` : ""} src={course?.imageUrl || "/images/all-pages-placeholder.png"} fill sizes="(max-width: 768px) 100vw, 480px" className={course?.imageUrl ? "object-contain" : "object-cover"} unoptimized /></div><div className="min-w-0 flex-1 p-5 text-stone-900 @sm:p-6"><h3 className="break-words text-lg font-semibold leading-snug">{batch.title}</h3>{course?.courseTitle && <p className="mt-1 break-words text-sm text-stone-600">{course.courseTitle}</p>}<p className="mt-2 text-xs text-stone-600">Start: {course?.startDate || "Not set"} · Fee per student: {course?.fee == null ? "Not set" : `৳${course.fee.toLocaleString()}`}</p></div></div><div className="space-y-5 border-t border-[#d5e6d9] bg-[#f4faf5] p-4 sm:p-5"><div><h4 className="mb-3 text-sm font-semibold text-emerald-900">Assessments</h4><div className="grid gap-3 md:grid-cols-3">{MCQ_KINDS.map((kind) => { const Icon = icons[kind]; const quizzes = batch.quizzes.filter((quiz) => quiz.kind === kind); return <section key={kind} className="rounded-xm border border-[#dce9dd] bg-white p-4 shadow-sm"><h4 className="flex items-center gap-2 font-semibold text-stone-800"><Icon className="size-4 text-emerald-800" />{MCQ_TYPES[kind].title} <span className="text-xs font-normal text-stone-500">({quizzes.length})</span></h4>{quizzes.length ? <ul className="mt-3 divide-y divide-stone-100">{quizzes.map((quiz) => <li key={quiz.id} className="py-2 text-sm"><a className="break-words font-medium text-amber-900 hover:underline" href={quiz.url}>{quiz.title}</a><span className="mt-1 block text-xs text-stone-500">{quiz.status === "closed" ? "Closed" : "Open"} · {quiz.participation === "completed" ? "Completed" : quiz.participation === "in-progress" ? "In progress" : "Not started"}</span></li>)}</ul> : <p className="mt-3 text-sm text-stone-500">No assessments assigned.</p>}</section>; })}</div></div><section><h4 className="flex items-center gap-2 font-semibold text-stone-800"><FileText className="size-4 text-amber-800" /> Classes & PDFs</h4>{batch.classes.length ? <div className="mt-3 grid gap-3 sm:grid-cols-2">{batch.classes.map((item) => <div key={item.id} className="rounded-sm border border-[#eee2d1] p-4"><h5 className="font-semibold text-stone-800">{item.title}</h5><p className="mt-1 text-xs text-stone-500">Class date: {classDateLabel(item.classDate)}</p>{item.videoUrl && <a className="mt-2 inline-block text-sm font-medium text-amber-900 hover:underline" href={item.videoUrl} target="_blank" rel="noopener noreferrer">Watch video</a>}{item.pdfs.length ? <ul className="mt-2 divide-y divide-stone-100">{item.pdfs.map((pdf) => { const params = new URLSearchParams({ batchId: batch.id, classId: item.id, fileId: pdf.id }); return <li key={pdf.id} className="flex flex-wrap items-center gap-2 py-2 text-sm"><span className="min-w-0 flex-1 break-all">{pdf.name}</span><a className="font-medium text-amber-900 hover:underline" target="_blank" rel="noopener noreferrer" href={`/api/dashboard/my-class/v1/file?${params}`}>View<span className="sr-only"> {pdf.name}</span></a><a className="text-stone-600 hover:underline" href={`/api/dashboard/my-class/v1/file?${params}&download=1`}>Download<span className="sr-only"> {pdf.name}</span></a></li>; })}</ul> : <p className="mt-2 text-sm text-stone-500">No PDFs uploaded yet.</p>}</div>)}</div> : <p className="mt-2 text-sm text-stone-500">No classes available yet.</p>}</section></div></article>; })}</section>}
  </div></main>;
}

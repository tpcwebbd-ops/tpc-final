/*
|-----------------------------------------
| setting up the class catalogue
| @author: Codex
|-----------------------------------------
*/
import Image from "next/image";
import Link from "next/link";

import CourseDetails from "@/components/mcq/CourseDetails";
import type { courseCatalog } from "@/lib/services/enrollment";

import EnrollmentButton from "./all-class/enrollment-button";

type Courses = Awaited<ReturnType<typeof courseCatalog>>;

export default function ClassCatalog({ courses, initialName = "", initialMobile = "" }: { courses: Courses; initialName?: string; initialMobile?: string }) {
  if (!courses.length) return <p className="rounded-sm border border-dashed border-[#dfcfb3] bg-white p-6 text-sm text-stone-500">No batches available yet.</p>;
  return <div className="grid gap-4">{courses.map((course) => <article key={course.id} className="@container flex min-w-0 flex-col overflow-hidden rounded-xm border border-[#eadfca] bg-white shadow-[0_12px_30px_-22px_rgba(120,53,15,.5)] transition hover:border-amber-400 hover:shadow-lg">
    <div className="flex min-w-0 flex-col overflow-hidden bg-[#fffaf2] @sm:flex-row">
      <div className="relative h-56 w-full shrink-0 bg-[#fffaf0] @sm:h-auto @sm:min-h-56 @sm:w-2/5"><Image alt={course.imageUrl ? `${course.title} batch` : ""} className={course.imageUrl ? "object-contain" : "object-cover"} fill sizes="(max-width: 768px) 100vw, 480px" src={course.imageUrl || "/images/all-pages-placeholder.png"} unoptimized /></div>
      <div className="flex min-w-0 flex-1 flex-col p-5 text-stone-900 @sm:p-6"><div className="min-w-0"><h3 className="break-words text-lg font-semibold leading-snug">{course.courseTitle || course.title}</h3>{course.courseTitle && <p className="mt-1 break-words text-sm text-stone-600">{course.title}</p>}</div>
        <dl className="mt-3 space-y-1 text-sm text-stone-600">{course.duration && <div><dt className="inline">Duration: </dt><dd className="inline font-medium">{course.duration}</dd></div>}{course.batchSize && <div><dt className="inline">Batch size: </dt><dd className="inline font-medium">{course.batchSize}</dd></div>}{course.fee != null && <div><dt className="inline">Course fee: </dt><dd className="inline font-medium">৳{course.fee.toLocaleString()}</dd></div>}</dl>
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#eadfca] pt-4"><CourseDetails course={course}><EnrollmentButton batchId={course.id} status={course.status} initialName={initialName} initialMobile={initialMobile} /></CourseDetails><EnrollmentButton batchId={course.id} status={course.status} initialName={initialName} initialMobile={initialMobile} />{course.status === "approved" && <Link className="secondary-button" href="/dashboard/my-class/my-class">My Class</Link>}</div>
      </div>
    </div>
  </article>)}</div>;
}

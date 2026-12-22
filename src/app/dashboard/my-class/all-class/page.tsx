/*
|-----------------------------------------
| setting up the class catalogue
|-----------------------------------------
*/
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/app/api/lib/auth";
import { authorizeDashboardRequest } from "@/app/api/lib/dashboard-authorization";
import { courseCatalog } from "@/lib/services/enrollment";

import ClassCatalog from "../class-catalog";

export const dynamic = "force-dynamic";
export default async function AllClassPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const access = await authorizeDashboardRequest(session, "/api/dashboard/my-class/v1", "GET");
  if (!access.allowed) return <main className="p-6 text-sm">Access denied.</main>;
  const courses = await courseCatalog(session.user.id);
  return <main className="min-h-[calc(100vh-65px)] bg-[#fffaf0] px-4 py-6 sm:px-6 lg:px-10"><div className="mx-auto max-w-7xl space-y-5"><header><h1 className="text-2xl font-semibold text-stone-900">All Class</h1><p className="mt-1 text-sm text-stone-600">Explore available batches and request enrollment.</p></header><ClassCatalog courses={courses} initialName={session.user.name ?? ""} /></div></main>;
}

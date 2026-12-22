/* setting up compatibility for saved Quiz dashboard links */
import { mcqDashboardPaths } from "@/lib/dashboard/mcq-exams";

const legacyHomes = ["/dashboard/practice-quiz", "/dashboard/quiz"];

// Keep saved sidebar IDs so existing role grants follow the renamed pages.
export function normalizeQuizSidebar<T extends { url: string; name?: string }>(item: T): T {
  const legacyHome = legacyHomes.find((home) => item.url === home || item.url.startsWith(`${home}/`));
  const url = legacyHome ? `${mcqDashboardPaths.home}${item.url.slice(legacyHome.length)}` : item.url;
  if (url === `${mcqDashboardPaths.home}/summery`) {
    return { ...item, url: mcqDashboardPaths.summary, ...(item.name === "Summery" && { name: "Summary" }) };
  }
  if (legacyHome === "/dashboard/practice-quiz" && item.url === `${legacyHome}/results`)
    return { ...item, url: mcqDashboardPaths.results };
  if (legacyHome === "/dashboard/practice-quiz" && item.url === `${legacyHome}/workbook-quiz`)
    return { ...item, url: mcqDashboardPaths.workbook };
  if (legacyHome === "/dashboard/practice-quiz" && item.url === legacyHome)
    return { ...item, url, ...(item.name === "Practice Quiz" && { name: "Quiz" }) };
  return url === item.url ? item : { ...item, url };
}

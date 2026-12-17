/* setting up compatibility for saved Quiz dashboard links */
import { mcqDashboardPaths } from "@/lib/dashboard/mcq-exams";

const legacyHome = "/dashboard/practice-quiz";
const legacySections = new Map([
  [`${legacyHome}/results`, mcqDashboardPaths.results],
  [`${legacyHome}/workbook-quiz`, mcqDashboardPaths.workbook],
]);

// Keep saved sidebar IDs so existing role grants follow the renamed pages.
export function normalizeQuizSidebar<T extends { url: string; name?: string }>(item: T): T {
  if (item.url === `${legacyHome}/summery` || item.url === `${mcqDashboardPaths.home}/summery`) {
    return {
      ...item,
      url: mcqDashboardPaths.summary,
      ...(item.name === "Summery" && { name: "Summary" }),
    };
  }
  if (item.url === legacyHome) {
    return {
      ...item,
      url: mcqDashboardPaths.home,
      ...(item.name === "Practice Quiz" && { name: "Quiz" }),
    };
  }
  if (!item.url.startsWith(`${legacyHome}/`)) return item;
  const url = legacySections.get(item.url) ?? item.url.replace(legacyHome, mcqDashboardPaths.home);
  return { ...item, url };
}

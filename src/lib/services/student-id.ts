/*
|-----------------------------------------
| setting up student-id.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 21 December, 2026
|-----------------------------------------
*/

import "server-only";

import { mcqCodeCountersCollection } from "@/lib/models/mcq-exams";

// Keep the existing quiz sequence so a dashboard account never reuses a public quiz ID.
export async function nextStudentId() {
  const counter = await mcqCodeCountersCollection().findOneAndUpdate(
    { _id: "student" },
    { $inc: { value: 1 } },
    { upsert: true, returnDocument: "after" },
  );
  if (!counter || !Number.isInteger(counter.value) || counter.value < 1 || counter.value > 729999) return null;
  return String(270000 + counter.value);
}

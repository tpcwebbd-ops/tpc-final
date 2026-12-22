/*
|-----------------------------------------
| setting up student enrollment requests
|-----------------------------------------
*/
import "server-only";
import { database } from "@/lib/db";

export type EnrollmentRequest = { _id: string; batchId: string; userId: string; name: string; mobile?: string; amount?: number | null; email: string; status: "pending" | "approved" | "rejected"; requestedAt: string; reviewedAt?: string; reviewedBy?: string };
export const enrollmentRequests = () => database().collection<EnrollmentRequest>("mcq_enrollment_requests");

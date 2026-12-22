/*
|-----------------------------------------
| setting up private student account links
|-----------------------------------------
*/
import "server-only";

import { database } from "@/lib/db";

export type StudentAccountLink = { _id: string; studentId: string; batchIds: string[]; linkedBy: string; linkedAt: string };
export const studentAccountLinks = () => database().collection<StudentAccountLink>("mcq_student_account_links");

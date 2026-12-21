/*
|-----------------------------------------
| setting up billing.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 21 December, 2026
|-----------------------------------------
*/

import "server-only";

import type { BillingRecord } from "@/lib/dashboard/billing";
import { database } from "@/lib/db";

// Keep private billing data out of the quiz documents used on public pages.
export const billingCollection = () => database().collection<BillingRecord & { _id: string }>("quiz_batch_billing");

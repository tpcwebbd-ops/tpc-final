/*
|-----------------------------------------
| setting up billingSlice.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 21 December, 2026
|-----------------------------------------
*/

import type { BatchBill } from "@/lib/dashboard/billing";
import { apiSlice } from "@/redux/api/apiSlice";

const url = "billing-and-report/v1";
const billingApi = apiSlice.enhanceEndpoints({ addTagTypes: ["Billing"] }).injectEndpoints({
  endpoints: (build) => ({
    getBatchBills: build.query<{ items: BatchBill[] }, string>({
      query: () => url,
      providesTags: ["Billing"],
      keepUnusedDataFor: 0,
    }),
    saveBatchBill: build.mutation<{ item: BatchBill }, { method: "POST" | "PATCH"; body: Record<string, unknown> }>({
      query: ({ method, body }) => ({ url, method, body }),
      invalidatesTags: (result, error) => (result || error?.status === 409 ? ["Billing"] : []),
    }),
  }),
});

export const { useGetBatchBillsQuery, useSaveBatchBillMutation } = billingApi;

export function billingError(error: unknown) {
  if (error && typeof error === "object" && "data" in error) {
    const data = error.data as { error?: string } | undefined;
    if (typeof data?.error === "string") return data.error;
  }
  return "Could not confirm the request. Refresh and review the payments before retrying.";
}

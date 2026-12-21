/*
|-----------------------------------------
| setting up page.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 21 December, 2026
|-----------------------------------------
*/

import { ReceiptText } from "lucide-react";

import { ProfileSection } from "../profile-section";

const invoices = [
  { month: "December 2026", fee: "৳1,500", paid: false },
  { month: "November 2026", fee: "৳1,500", paid: true },
];

export default function BillingAndReportPage() {
  return (
    <ProfileSection title="Billing and Report">
      <div className="flex flex-wrap items-center gap-2">
        <ReceiptText aria-hidden="true" className="size-5 text-emerald-700" />
        <h2 className="font-semibold text-stone-900">Billing information</h2>
        <span className="rounded-sm bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-900">Demo</span>
      </div>
      <p className="mt-2 text-sm text-stone-600">These sample fees and payments are for preview only.</p>
      <table className="mt-5 w-full text-left text-sm text-stone-700">
        <thead className="bg-stone-50 text-xs text-stone-600">
          <tr>
            <th scope="col" className="p-2 sm:p-3">
              Month
            </th>
            <th scope="col" className="p-2 sm:p-3">
              Tuition fee
            </th>
            <th scope="col" className="p-2 text-right sm:p-3">
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {invoices.map(({ month, fee, paid }) => (
            <tr className="border-b border-stone-100" key={month}>
              <th scope="row" className="p-2 font-medium sm:p-3">
                {month}
              </th>
              <td className="p-2 tabular-nums sm:p-3">{fee}</td>
              <td className="p-2 text-right sm:p-3">
                <span
                  className={`rounded-sm px-2 py-1 text-xs font-medium ${paid ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}
                >
                  {paid ? "Paid" : "Pending"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </ProfileSection>
  );
}

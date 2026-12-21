/*
|-----------------------------------------
| setting up report.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 21 December, 2026
|-----------------------------------------
*/

import { balance, billingToday, billingTotals, type BatchBill } from "@/lib/dashboard/billing";

export async function downloadBillingReport(bills: BatchBill[]) {
  const XLSX = await import("xlsx");
  const workbook = XLSX.utils.book_new();
  const total = billingTotals(bills);
  const summary = XLSX.utils.aoa_to_sheet([
    ["Batch", "Code", "Course fee (BDT)", "Paid (BDT)", "Due (BDT)", "Installments", "Status"],
    ...bills.map((bill) => {
      const { fee, paid, due, status } = balance(bill);
      return [bill.title, bill.shortCode, fee, paid, due, bill.payments.length, status];
    }),
    ["Total", "", total.fee, total.paid, total.due, total.count],
  ]);
  summary["!cols"] = [38, 14, 20, 18, 18, 16, 14].map((wch) => ({ wch }));
  const history = XLSX.utils.aoa_to_sheet([
    [
      "Batch",
      "Code",
      "Installment",
      "Payment date",
      "Amount (BDT)",
      "Method",
      "Payer",
      "Note / reference",
      "Payment ID",
    ],
    ...bills.flatMap((bill) =>
      bill.payments.map((p, i) => [
        bill.title,
        bill.shortCode,
        i + 1,
        p.paidOn,
        p.amount,
        p.method,
        p.payer,
        p.note,
        p.id,
      ]),
    ),
  ]);
  history["!cols"] = [38, 14, 14, 18, 18, 18, 26, 40, 40].map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(workbook, summary, "Batch balances");
  XLSX.utils.book_append_sheet(workbook, history, "Payment history");
  XLSX.writeFile(workbook, `billing-${billingToday()}.xlsx`, { compression: true });
}

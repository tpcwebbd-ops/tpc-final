/*
|-----------------------------------------
| setting up student billing reports for the App
| @author: Codex
|-----------------------------------------
*/
import { billingToday, type StudentBatchBill } from "@/lib/dashboard/billing";

export async function downloadStudentBillingReport(bills: StudentBatchBill[]) {
  const XLSX = await import("xlsx");
  const workbook = XLSX.utils.book_new();
  const students = XLSX.utils.aoa_to_sheet([
    ["Batch", "Student ID", "Name", "Mobile", "Identity status", "Fee (BDT)", "Active paid (BDT)", "Due (BDT)", "Credit (BDT)"],
    ...bills.flatMap((bill) => bill.students.map((student) => [bill.title, student.id.startsWith("legacy:") ? "Identity review needed" : student.id, student.name, student.mobile, student.current ? "Current" : "Review inactive identity", student.fee, student.paid, student.due, student.credit])),
  ]);
  const payments = XLSX.utils.aoa_to_sheet([
    ["Batch", "Student ID", "Name", "Date", "Amount (BDT)", "Method", "Payer", "Note", "Status", "Source", "Payment ID"],
    ...bills.flatMap((bill) => bill.students.flatMap((student) => student.payments.map((p) => [bill.title, student.id.startsWith("legacy:") ? "Identity review needed" : student.id, student.name, p.paidOn, p.amount, p.method, p.payer, p.note, p.trashedAt ? "Trash" : "Active", p.legacy ? "Reconciled legacy" : "Student payment", p.id]))),
  ]);
  const review = XLSX.utils.aoa_to_sheet([
    ["Batch", "Original batch fee (BDT)", "Date", "Amount (BDT)", "Method", "Payer", "Note", "Status", "Payment ID"],
    ...bills.flatMap((bill) => bill.unassigned.map((p) => [bill.title, bill.legacyFee, p.paidOn, p.amount, p.method, p.payer, p.note, p.trashedAt ? "Trash - unassigned" : "Unassigned", p.id])),
  ]);
  students["!cols"] = [28, 20, 28, 18, 25, 18, 20, 18, 18].map((wch) => ({ wch }));
  payments["!cols"] = [28, 20, 28, 16, 18, 18, 24, 35, 18, 20, 40].map((wch) => ({ wch }));
  review["!cols"] = [28, 22, 16, 18, 18, 24, 35, 22, 40].map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(workbook, students, "Student balances");
  XLSX.utils.book_append_sheet(workbook, payments, "Payment history");
  XLSX.utils.book_append_sheet(workbook, review, "Legacy review");
  XLSX.writeFile(workbook, `student-billing-${billingToday()}.xlsx`, { compression: true });
}

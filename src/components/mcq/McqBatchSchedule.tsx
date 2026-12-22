/*
|-----------------------------------------
| setting up weekly batch schedule component
| @author: Codex
|-----------------------------------------
*/
"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/components/ui/global-toast";
import { CLASS_WEEKDAYS } from "@/lib/dashboard/mcq-class-schedule";
import type { McqBatchOption } from "@/lib/dashboard/mcq-exams";
import { useSaveMcqBatchClassDaysMutation } from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { mcqApiError } from "./mcq-ui";

export default function McqBatchSchedule({ batch, canUpdate, onBusyChange }: { batch: McqBatchOption; canUpdate: boolean; onBusyChange?: (busy: boolean) => void }) {
  const [save, { isLoading }] = useSaveMcqBatchClassDaysMutation();
  const selected = batch.classDays ?? [];
  async function toggle(day: number, checked: boolean) {
    const classDays = checked ? [...selected, day] : selected.filter((value) => value !== day);
    onBusyChange?.(true);
    try {
      await save({ id: batch.id, classDays }).unwrap();
    } catch (error) {
      toast.error(mcqApiError(error));
    } finally {
      onBusyChange?.(false);
    }
  }
  return (
    <fieldset className="rounded-xm border border-[#eadfca] bg-[#fffaf3] p-3" disabled={!canUpdate || isLoading}>
      <legend className="px-1 text-sm font-semibold text-stone-900">Weekly class days</legend>
      <p className="text-xs text-stone-600">Selected days repeat every week.</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {CLASS_WEEKDAYS.map((day) => <label key={day.value} className={`flex cursor-pointer items-center gap-2 rounded-xm border p-2 text-sm ${selected.includes(day.value) ? "border-amber-300 bg-amber-50" : "border-[#eadfca] bg-white"}`}>
          <Checkbox aria-label={`${day.label} class`} disabled={!canUpdate || isLoading} checked={selected.includes(day.value)} onCheckedChange={(value) => void toggle(day.value, value)} className="size-4 shrink-0 accent-amber-700" /><span>{day.label}</span>
        </label>)}
      </div>
    </fieldset>
  );
}

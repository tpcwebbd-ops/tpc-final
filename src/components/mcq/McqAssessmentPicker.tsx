/* setting up the paginated batch assessment picker */
"use client";


import { Dialog } from "@base-ui/react/dialog";
import { Tabs } from "@base-ui/react/tabs";
import { Check, LoaderCircle, Plus, Search, X } from "lucide-react";
import { useEffect, useState } from "react";

import { LoadingState } from "@/components/ui/loading-state";
import {
  MCQ_CHOICE_PAGE_SIZE,
  MCQ_KINDS,
  MCQ_TYPES,
  type McqBatchOption,
  type McqExamKind,
} from "@/lib/dashboard/mcq-exams";
import { useGetMcqAssessmentChoicesQuery } from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { McqError, McqPagination, mcqApiError } from "./mcq-ui";

type PickerProps = {
  batch: McqBatchOption;
  initialKind: McqExamKind;
  onAdd: (id: string) => Promise<void>;
  onClose: () => void;
};

export default function McqAssessmentPicker({ batch, initialKind, onAdd, onClose }: PickerProps) {
  const [pending, setPending] = useState("");
  const [added, setAdded] = useState<string[]>([]);
  const [error, setError] = useState("");

  async function add(id: string) {
    if (pending) return;
    setPending(id);
    setError("");
    try {
      await onAdd(id);
      setAdded((ids) => [...ids, id]);
    } catch (cause) {
      setError(mcqApiError(cause));
    } finally {
      setPending("");
    }
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[70] bg-stone-950/50 backdrop-blur-sm" />
        <Dialog.Popup className="mcq-dashboard fixed left-1/2 top-1/2 z-[80] flex max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xm border border-[#eadfca] bg-white shadow-2xl outline-none">
          <header className="flex items-start justify-between gap-3 bg-[#fffaf0] px-4 py-4 sm:px-6">
            <div className="min-w-0">
              <Dialog.Title className="text-lg font-semibold text-stone-900">Choose an assessment</Dialog.Title>
              <Dialog.Description className="mt-1 break-words text-sm text-stone-600">
                Add to <strong className="text-amber-900">{batch.title}</strong>
              </Dialog.Description>
            </div>
            <Dialog.Close className="icon-button shrink-0" disabled={!!pending} aria-label="Close">
              <X className="size-4" />
            </Dialog.Close>
          </header>
          <Tabs.Root defaultValue={initialKind} className="flex min-h-0 flex-col">
            <Tabs.List aria-label="Assessment type" className="grid grid-cols-3 border-b border-[#eadfca] px-2 sm:px-5">
              {MCQ_KINDS.map((kind) => (
                <Tabs.Tab
                  key={kind}
                  value={kind}
                  className="cursor-pointer border-b-2 border-transparent px-1 py-3 text-xs font-semibold text-stone-500 hover:bg-amber-50 aria-selected:border-amber-700 aria-selected:text-amber-900 sm:text-sm"
                >
                  {MCQ_TYPES[kind].title}
                </Tabs.Tab>
              ))}
            </Tabs.List>
            {MCQ_KINDS.map((kind) => (
              <Tabs.Panel key={kind} value={kind} className="min-h-0 flex-col px-4 sm:px-6 [&:not([hidden])]:flex">
                <ChoiceList
                  kind={kind}
                  pending={pending}
                  onAdd={add}
                  isAdded={(id, batchIds) => added.includes(id) || batchIds.includes(batch.id)}
                />
              </Tabs.Panel>
            ))}
          </Tabs.Root>
          <footer className="flex items-center justify-between gap-3 border-t border-[#eadfca] bg-[#fffdfa] px-4 py-3 sm:px-6">
            {error ? (
              <p role="alert" className="text-xs text-red-700">
                {error}
              </p>
            ) : (
              <p role="status" className="text-xs text-stone-600">
                {added.length ? `${added.length} added to this batch` : "Each assessment stays in its own category."}
              </p>
            )}
            <Dialog.Close disabled={!!pending} className="secondary-button">
              Done
            </Dialog.Close>
          </footer>
        </Dialog.Popup>
        {pending && <LoadingState label="Adding assessment" overlay />}
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ChoiceList({
  kind,
  pending,
  isAdded,
  onAdd,
}: {
  kind: McqExamKind;
  pending: string;
  isAdded: (id: string, batchIds: string[]) => boolean;
  onAdd: (id: string) => Promise<void>;
}) {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ page: 1, q: "" });
  const waiting = search.trim() !== filters.q;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setFilters({ page: 1, q: search.trim() }), 300);
    return () => clearTimeout(timer);
  }, [search, waiting]);
  const query = useGetMcqAssessmentChoicesQuery({ kind, ...filters }, { refetchOnMountOrArgChange: 30 });
  const data = query.currentData;
  return (
    <>
      <div className="relative my-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
        <input
          type="search"
          className="input pl-9"
          aria-label="Search assessments"
          placeholder="Search by title"
          maxLength={120}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <div key={filters.page + ":" + filters.q} className="min-h-0 max-h-[48dvh] overflow-y-auto overscroll-contain">
        {waiting || (query.isFetching && !data) ? (
          <p role="status" className="py-8 text-center text-sm text-stone-500">
            Loading assessments…
          </p>
        ) : query.error ? (
          <McqError error={query.error} retry={() => void query.refetch()} />
        ) : data?.items.length ? (
          <ul className="divide-y divide-[#f0e8db]">
            {data.items.map((item) => {
              const assigned = isAdded(item.id, item.batchIds);
              return (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-stone-800">{item.title}</p>
                    <p className="mt-1 text-xs capitalize text-stone-500">{item.status}</p>
                  </div>
                  {assigned ? (
                    <span className="inline-flex shrink-0 items-center gap-1 px-2 text-xs font-semibold text-emerald-800">
                      <Check className="size-4" /> Added
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="secondary-button shrink-0"
                      disabled={!!pending}
                      aria-label={`Add ${item.title}`}
                      onClick={() => void onAdd(item.id)}
                    >
                      {pending === item.id ? (
                        <LoaderCircle className="size-4 animate-spin" />
                      ) : (
                        <Plus className="size-4" />
                      )}
                      Add
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="py-8 text-center text-sm text-stone-500">
            {filters.q
              ? "No matching assessments. Try another title."
              : `No assessments in ${MCQ_TYPES[kind].title} yet.`}
          </p>
        )}
      </div>
      {data && !waiting && !query.error && (
        <div className="pb-3">
          <McqPagination
            page={filters.page}
            pageSize={MCQ_CHOICE_PAGE_SIZE}
            total={data.total}
            onChange={(page) => setFilters({ ...filters, page })}
          />
        </div>
      )}
    </>
  );
}

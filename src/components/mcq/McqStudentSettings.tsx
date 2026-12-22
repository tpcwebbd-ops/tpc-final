/* setting up student contact editing and mobile number history */

"use client";

import { Dialog } from "@base-ui/react/dialog";
import { ExternalLink, Eye, Pencil, Search, UsersRound, X } from "lucide-react";
import { useState, type FormEvent } from "react";

import { toast } from "@/components/ui/global-toast";
import { LoadingState } from "@/components/ui/loading-state";
import { normalizeMcqMobile, type McqStudentContact } from "@/lib/dashboard/mcq-exams";
import {
  useGetMcqStudentContactsQuery,
  useUpdateMcqStudentMutation,
} from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { McqError, McqPagination, mcqApiError } from "./mcq-ui";

export default function McqStudentSettings({ canUpdate }: { canUpdate: boolean }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<{ student: McqStudentContact; editing: boolean } | null>(null);
  const students = useGetMcqStudentContactsQuery({ page, q: query || undefined }, { refetchOnMountOrArgChange: true });
  const data = students.currentData;
  const shared = data?.items.filter((student) => student.shared) ?? [];
  const individual = data?.items.filter((student) => !student.shared) ?? [];

  function filter(value: string) {
    setSearch(value);
    setQuery(value.trim());
    setPage(1);
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-stone-900">Student settings</h2>
          <p className="mt-1 text-sm text-stone-600">
            Students and parents can look up results using the current mobile number only.
          </p>
        </div>
        <a className="secondary-button" href="/result/student" target="_blank" rel="noopener noreferrer">
          <ExternalLink className="size-4" /> Search results
        </a>
      </header>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          filter(search);
        }}
      >
        <div className="relative min-w-0 flex-1">
          <input
            aria-label="Search by name or current mobile number"
            className="input pr-10"
            placeholder="Name or current mobile number"
            maxLength={120}
            value={search}
            onChange={(event) => (event.target.value ? setSearch(event.target.value) : filter(""))}
          />
          {search && (
            <button
              type="button"
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-stone-500"
              onClick={() => filter("")}
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <button className="secondary-button" type="submit">
          <Search className="size-4" /> Search
        </button>
      </form>
      {students.error && <McqError error={students.error} retry={() => void students.refetch()} />}
      {students.isFetching && !data && <LoadingState label="Loading student settings" overlay />}
      {data && (
        <>
          {[shared, individual].map((contacts) => {
            if (!contacts.length) return null;
            const isShared = !!contacts[0].shared;
            return (
              <section
                key={isShared ? "shared" : "individual"}
                className="overflow-hidden rounded-xm border border-[#eadfca]"
              >
                {isShared ? (
                  <div className="border-b border-amber-200 bg-amber-50 px-4 py-3">
                    <h3 className="flex items-center gap-2 font-semibold text-amber-950">
                      <UsersRound className="size-5 text-amber-700" />
                      Mobile numbers with multiple names
                    </h3>
                    <p className="mt-1 text-sm text-amber-900">
                      {canUpdate
                        ? "Edit a name to correct its spelling or give that student a separate mobile number."
                        : "Each name recorded for the same mobile number is shown below."}
                    </p>
                  </div>
                ) : (
                  shared.length > 0 && (
                    <h3 className="border-b border-[#eadfca] px-4 py-3 font-semibold text-stone-900">Other students</h3>
                  )
                )}
                <table className="w-full text-left text-sm text-stone-700">
                  <thead className="bg-[#fffaf0] text-amber-900 max-sm:sr-only">
                    <tr>
                      <th className="w-1/4 p-3" scope="col">
                        Mobile number
                      </th>
                      <th className="p-3" scope="col">
                        Student name
                      </th>
                      <th className="p-3 text-right" scope="col">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eadfca]">
                    {contacts.map((student) => (
                      <tr
                        key={`${student.mobile}:${student.name}`}
                        className="hover:bg-amber-50/40 max-sm:grid max-sm:grid-cols-[1fr_auto] max-sm:items-center max-sm:gap-1 max-sm:p-3"
                      >
                        <td className="tabular-nums sm:p-3">{student.mobile}</td>
                        <td className="font-medium wrap-anywhere text-stone-900 max-sm:col-start-1 sm:p-3">
                          {student.name}
                        </td>
                        <td className="max-sm:col-start-2 max-sm:row-span-2 max-sm:row-start-1 sm:p-3">
                          <div className="flex justify-end gap-2 max-sm:flex-col">
                            {canUpdate && (
                              <button
                                className="primary-button"
                                type="button"
                                aria-label={
                                  isShared ? `Edit ${student.name} on ${student.mobile}` : `Edit ${student.name}`
                                }
                                onClick={() => setSelected({ student, editing: true })}
                              >
                                <Pencil className="size-4" /> Edit
                              </button>
                            )}
                            <button
                              className="secondary-button"
                              type="button"
                              aria-label={
                                isShared ? `View ${student.name} on ${student.mobile}` : `View ${student.name}`
                              }
                              onClick={() => setSelected({ student, editing: false })}
                            >
                              <Eye className="size-4" /> View
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            );
          })}
          {!data.items.length && <p className="p-8 text-center text-sm text-stone-500">No students found.</p>}
          <McqPagination page={page} total={data.total} pageSize={25} onChange={setPage} />
        </>
      )}
      {selected && (
        <StudentDialog
          student={selected.student}
          otherNames={shared
            .filter((row) => row.mobile === selected.student.mobile && row.name !== selected.student.name)
            .map((row) => row.name)}
          editing={selected.editing && canUpdate}
          onClose={() => setSelected(null)}
          onSaved={(student) => {
            setSelected(null);
            if (query && !selected.student.shared) filter(student.mobile);
          }}
        />
      )}
    </section>
  );
}

function StudentDialog({
  student,
  otherNames,
  editing,
  onClose,
  onSaved,
}: {
  student: McqStudentContact;
  otherNames: string[];
  editing: boolean;
  onClose: () => void;
  onSaved: (student: McqStudentContact) => void;
}) {
  const [mobile, setMobile] = useState(student.mobile);
  const [name, setName] = useState(student.name);
  const [save, { isLoading, error }] = useUpdateMcqStudentMutation();
  const normalized = normalizeMcqMobile(mobile);
  const changed = normalized !== student.mobile;
  const invalid = changed && normalized?.length !== 11;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || !normalized || invalid || !name.trim() || isLoading) return;
    const result = await save({
      currentMobile: student.mobile,
      currentName: student.name,
      mobile: normalized,
      name: name.trim(),
    });
    if (result.data) {
      onSaved(result.data);
      toast.success("Student details updated.");
    }
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !isLoading) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[70] bg-stone-950/50 backdrop-blur-sm" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-[80] max-h-[calc(100vh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-1/2 overflow-y-auto rounded-xm border border-[#eadfca] bg-white p-6 shadow-2xl outline-none">
          <Dialog.Title className="text-lg font-semibold text-stone-900">
            {editing ? "Edit student" : "Student details"}
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-stone-600">
            {editing
              ? student.shared
                ? `Only records for ${student.name} on ${student.mobile} will change.`
                : "Changes apply to all quizzes and past results."
              : "Previous numbers are kept for reference only."}
          </Dialog.Description>
          {editing ? (
            <form className="mt-5 space-y-4" onSubmit={submit}>
              <label className="block text-sm font-medium">
                Student or parent mobile number
                <input
                  className="input mt-1"
                  type="tel"
                  inputMode="numeric"
                  maxLength={40}
                  required
                  value={mobile}
                  onChange={(event) => setMobile(event.target.value)}
                  aria-invalid={invalid}
                />
              </label>
              {changed && (
                <p className="text-sm text-amber-800">
                  {invalid
                    ? "Enter an 11-digit mobile number."
                    : student.shared
                      ? `This student's results will move to ${normalized}. Other students will keep ${student.mobile}.`
                      : `${student.mobile} will be saved as a previous number and will no longer show results.`}
                </p>
              )}
              <label className="block text-sm font-medium">
                Student name
                <input
                  className="input mt-1"
                  required
                  maxLength={120}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </label>
              {!changed && otherNames.includes(name.trim()) && (
                <p role="status" className="text-sm text-amber-800">
                  This name already uses this number. Saving will group both sets of results under the same name.
                </p>
              )}
              {error && (
                <p role="alert" className="text-sm text-red-700">
                  {mcqApiError(error)}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button className="secondary-button" type="button" disabled={isLoading} onClick={onClose}>
                  Cancel
                </button>
                <button
                  className="primary-button"
                  type="submit"
                  disabled={isLoading || invalid || !name.trim() || (!changed && name.trim() === student.name)}
                >
                  {isLoading ? "Saving…" : "Save changes"}
                </button>
              </div>
            </form>
          ) : (
            <>
              <dl className="my-5 space-y-3 text-sm text-stone-600">
                <div>
                  <dt>Current mobile number</dt>
                  <dd className="font-semibold text-stone-900 tabular-nums">{student.mobile}</dd>
                </div>
                <div>
                  <dt>Student name</dt>
                  <dd className="font-semibold wrap-anywhere text-stone-900">{student.name}</dd>
                </div>
                <div>
                  <dt>Previous mobile numbers</dt>
                  <dd className="tabular-nums">{student.oldMobiles.join(", ") || "None"}</dd>
                </div>
              </dl>
              <div className="flex justify-end">
                <Dialog.Close className="secondary-button">Close</Dialog.Close>
              </div>
            </>
          )}
        </Dialog.Popup>
        {isLoading && <LoadingState label="Saving student" overlay />}
      </Dialog.Portal>
    </Dialog.Root>
  );
}

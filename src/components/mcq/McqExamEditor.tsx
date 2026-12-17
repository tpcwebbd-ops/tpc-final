/*
|-----------------------------------------
| setting up MCQ examination titles, attempt limits, and question editing
|-----------------------------------------
*/

"use client";

import { Plus, Trash2 } from "lucide-react";
import { type FormEvent, useState } from "react";

import { useConfirmDelete } from "@/components/confirm-delete-provider";
import { toast } from "@/components/ui/global-toast";
import { LoadingState } from "@/components/ui/loading-state";
import {
  DEFAULT_MCQ_ATTEMPTS,
  DEFAULT_MCQ_MARKS,
  MAX_MCQ_QUESTIONS,
  MCQ_TYPES,
  mcqExamQuestions,
  mcqTotalMarks,
  validateMcqExam,
  type McqExam,
  type McqExamInput,
  type McqExamKind,
  type McqExamStatus,
  type McqQuestion,
} from "@/lib/dashboard/mcq-exams";
import {
  useGetMcqQuizOptionsQuery,
  useGetMcqQuestionBankQuery,
  useSaveMcqExamMutation,
} from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { McqError, McqPagination, mcqApiError } from "./mcq-ui";

const blankQuestion = (): McqQuestion => ({
  id: crypto.randomUUID(),
  question: "",
  options: ["", "", "", ""],
  correctOptionIndex: 0,
  marks: DEFAULT_MCQ_MARKS,
});
export default function McqExamEditor({
  exam,
  kind = "practice",
  initialQuestions,
  initialInput,
  onSaveError,
  onClose,
}: {
  exam?: McqExam;
  kind?: McqExamKind;
  initialQuestions?: McqQuestion[];
  initialInput?: McqExamInput;
  onSaveError?: (input: McqExamInput, exam?: McqExam) => void;
  onClose: () => void;
}) {
  const label = MCQ_TYPES[exam?.kind ?? kind].action;
  const [title, setTitle] = useState(initialInput?.title ?? exam?.title ?? "");
  const [maxAttempts, setMaxAttempts] = useState(initialInput?.maxAttempts ?? exam?.maxAttempts ?? DEFAULT_MCQ_ATTEMPTS);
  const [status, setStatus] = useState<McqExamStatus>(initialInput?.status ?? exam?.status ?? "draft");
  const [questions, setQuestions] = useState<McqQuestion[]>(() =>
    initialInput ? structuredClone(initialInput.questions) : exam ? mcqExamQuestions(structuredClone(exam.questions)) : (initialQuestions ?? []),
  );
  const [showBank, setShowBank] = useState(false);
  const [save, { isLoading }] = useSaveMcqExamMutation();
  const confirm = useConfirmDelete();
  async function removeQuestion(question: McqQuestion, index: number) {
    if (!(await confirm(`Remove question ${index + 1} from this assessment?`, { confirmLabel: "Remove" }))) return;
    setQuestions((rows) => rows.filter((row) => row.id !== question.id));
  }
  async function changeOptionCount(question: McqQuestion, index: number, count: number) {
    if (count < question.options.length && !(await confirm(
      `Remove the last option from question ${index + 1}?`, { confirmLabel: "Remove" },
    ))) return;
    setQuestions((rows) => rows.map((row) => row.id === question.id ? {
      ...row,
      options: Array.from({ length: count }, (_, i) => row.options[i] ?? ""),
      correctOptionIndex: row.correctOptionIndex < count ? row.correctOptionIndex : 0,
    } : row));
  }
  function update(index: number, patch: Partial<McqQuestion>) {
    setQuestions((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    let input: McqExamInput | undefined;
    try {
      input = validateMcqExam({ title, maxAttempts, status, questions, kind: exam?.kind ?? kind });
      const pending = save({ ...input, ...(exam ? { id: exam.id } : {}) }).unwrap();
      onClose();
      await pending;
      toast.success(exam ? "Assessment updated." : "Assessment created as unassigned.");
    } catch (error) {
      if (input) onSaveError?.(input, exam);
      toast.error(error instanceof Error ? error.message : mcqApiError(error));
    }
  }
  function fillTo(count: number) {
    if (questions.length < count)
      setQuestions([...questions, ...Array.from({ length: count - questions.length }, blankQuestion)]);
  }
  return (
    <form className="space-y-5" onSubmit={(event) => void submit(event)}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">
          {exam ? "Edit" : "New"} {label}
        </h2>
        <button className="secondary-button" disabled={isLoading} onClick={onClose} type="button">
          Cancel
        </button>
      </header>
      <fieldset className="space-y-5" disabled={isLoading}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-sm font-medium">
            Quiz name
            <input
              className="input mt-1"
              maxLength={240}
              onChange={(event) => setTitle(event.target.value)}
              required
              value={title}
            />
          </label>
          <label className="block text-sm font-medium">
            Status
            <select
              className="input mt-1"
              onChange={(event) => setStatus(event.target.value as McqExamStatus)}
              value={status}
            >
              <option value="draft">Draft</option>
              <option value="running">Running</option>
              <option value="closed">Closed</option>
            </select>
          </label>
          <label className="block text-sm font-medium">
            Maximum attempts per student
            <input
              className="input mt-1"
              min={1}
              max={100}
              onChange={(event) => setMaxAttempts(Number(event.target.value))}
              required
              type="number"
              value={maxAttempts}
            />
          </label>
        </div>
        <p className="text-sm text-stone-600">
          New questions default to 2 marks. Edit the marks on each question. Students are identified by mobile number.{" "}
          {exam
            ? "Changes apply to new attempts; saved results keep their original questions."
            : "Running quizzes require at least one question."}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="mr-auto font-semibold">
            Questions ({questions.length}) · {mcqTotalMarks(questions)} total marks
          </h3>
          {[25, 30, 50].map((count) => (
            <button
              className="secondary-button"
              disabled={questions.length >= count}
              key={count}
              onClick={() => fillTo(count)}
              type="button"
            >
              Fill to {count}
            </button>
          ))}
        </div>
        {questions.map((question, index) => (
          <article className="space-y-3 rounded-xm border border-[#eadfca] bg-[#fffdfa] p-4" key={question.id}>
            <header className="flex flex-wrap items-center gap-3">
              <h4 className="mr-auto text-sm font-semibold">Question {index + 1}</h4>
              <label className="flex items-center gap-2 text-sm">
                Marks
                <input
                  aria-label={`Marks for question ${index + 1}`}
                  className="input w-24 py-1"
                  min={0.01}
                  max={100}
                  step={0.01}
                  onChange={(event) => update(index, { marks: Number(event.target.value) })}
                  required
                  type="number"
                  value={question.marks}
                />
              </label>
              <label className="flex items-center gap-2 text-sm">
                Options
                <select
                  aria-label={`Number of options for question ${index + 1}`}
                  className="input w-auto py-1"
                  onChange={(event) => void changeOptionCount(question, index, Number(event.target.value))}
                  value={question.options.length}
                >
                  <option value={3}>3</option>
                  <option value={4}>4</option>
                </select>
              </label>
              <button
                aria-label={`Remove question ${index + 1}`}
                className="icon-button text-red-700"
                onClick={() => void removeQuestion(question, index)}
                type="button"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </header>
            <label className="block text-sm">
              Question text
              <textarea
                className="input mt-1 min-h-24"
                maxLength={4000}
                onChange={(event) => update(index, { question: event.target.value })}
                required
                value={question.question}
              />
            </label>
            <fieldset className="space-y-2">
              <legend className="mb-2 text-xs text-stone-600">Enter each option and select the correct answer.</legend>
              {question.options.map((option, optionIndex) => (
                <div className="flex items-center gap-3" key={optionIndex}>
                  <input
                    aria-label={`Option ${String.fromCharCode(65 + optionIndex)} is correct for question ${index + 1}`}
                    checked={question.correctOptionIndex === optionIndex}
                    className="h-4 w-4 shrink-0 accent-emerald-700"
                    name={`correct-${question.id}`}
                    onChange={() => update(index, { correctOptionIndex: optionIndex })}
                    type="radio"
                  />
                  <label className="flex min-w-0 flex-1 items-center gap-2 text-sm">
                    <span>{String.fromCharCode(65 + optionIndex)}.</span>
                    <input
                      aria-label={`Question ${index + 1}, option ${String.fromCharCode(65 + optionIndex)}`}
                      className="input"
                      maxLength={1000}
                      onChange={(event) =>
                        update(index, {
                          options: question.options.map((text, i) => (i === optionIndex ? event.target.value : text)),
                        })
                      }
                      required
                      value={option}
                    />
                  </label>
                </div>
              ))}
            </fieldset>
          </article>
        ))}
        <div className="flex flex-wrap gap-2">
          <button
            className="secondary-button"
            disabled={questions.length >= MAX_MCQ_QUESTIONS}
            onClick={() => setQuestions([...questions, blankQuestion()])}
            type="button"
          >
            <Plus className="h-4 w-4" /> New question
          </button>
          <button
            className="secondary-button"
            disabled={questions.length >= MAX_MCQ_QUESTIONS}
            onClick={() => setShowBank((open) => !open)}
            type="button"
          >
            {showBank ? "Close question bank" : "Add existing questions"}
          </button>
        </div>
        {showBank && (
          <McqQuestionBank
            excludeId={exam?.id}
            remaining={MAX_MCQ_QUESTIONS - questions.length}
            onAdd={(selected) => {
              setQuestions((current) => [
                ...current,
                ...selected.map((question) => ({
                  ...question,
                  id: crypto.randomUUID(),
                  options: [...question.options],
                })),
              ]);
              setShowBank(false);
            }}
          />
        )}
        <div className="flex flex-wrap gap-2 border-t border-[#eadfca] pt-4">
          <button className="primary-button" type="submit">
            {isLoading ? "Saving…" : `Save ${label}`}
          </button>
          <button className="secondary-button" onClick={onClose} type="button">
            Cancel
          </button>
        </div>
      </fieldset>
      {isLoading && <LoadingState label="Saving assessment" overlay />}
    </form>
  );
}

function McqQuestionBank({
  excludeId,
  remaining,
  onAdd,
}: {
  excludeId?: string;
  remaining: number;
  onAdd: (questions: McqQuestion[]) => void;
}) {
  const [page, setPage] = useState(1);
  const [batchId, setBatchId] = useState("");
  const [status, setStatus] = useState<McqExamStatus | "">("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Record<string, McqQuestion>>({});
  const options = useGetMcqQuizOptionsQuery();
  const bank = useGetMcqQuestionBankQuery({
    page,
    excludeId,
    id: batchId || undefined,
    status: status || undefined,
    q: query || undefined,
  });
  const selectedQuestions = Object.values(selected);
  return (
    <section aria-label="Question bank" className="space-y-4 rounded-xm border border-[#eadfca] bg-[#fffdfa] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Question bank</h3>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-stone-600">{selectedQuestions.length} selected</span>
          <button
            className="primary-button"
            disabled={!selectedQuestions.length || selectedQuestions.length > remaining}
            onClick={() => onAdd(selectedQuestions)}
            type="button"
          >
            Add selected questions
          </button>
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_160px_1fr_auto]">
        <select
          aria-label="Source assessment"
          className="input"
          onChange={(event) => {
            setBatchId(event.target.value);
            setPage(1);
          }}
          value={batchId}
        >
          <option value="">All assessments</option>
          {(options.currentData ?? [])
            .filter((batch) => batch.id !== excludeId)
            .map((batch) => (
              <option key={batch.id} value={batch.id}>
                {batch.title} · {MCQ_TYPES[batch.kind ?? "practice"].label}
              </option>
            ))}
        </select>
        <select
          aria-label="Source quiz status"
          className="input"
          onChange={(event) => {
            setStatus(event.target.value as McqExamStatus | "");
            setPage(1);
          }}
          value={status}
        >
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="running">Running</option>
          <option value="closed">Closed</option>
        </select>
        <input
          aria-label="Search questions"
          className="input"
          maxLength={120}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              setQuery(search.trim());
              setPage(1);
            }
          }}
          placeholder="Search questions"
          value={search}
        />
        <button
          className="secondary-button"
          onClick={() => {
            setQuery(search.trim());
            setPage(1);
          }}
          type="button"
        >
          Search
        </button>
      </div>
      {options.error && <McqError error={options.error} retry={() => void options.refetch()} />}
      {bank.error && <McqError error={bank.error} retry={() => void bank.refetch()} />}
      {bank.isFetching && !bank.currentData && <LoadingState label="Loading questions" overlay />}
      {!bank.isFetching && !bank.error && !bank.currentData?.items.length && (
        <p className="text-sm text-stone-600">No questions found.</p>
      )}
      <div className="space-y-2">
        {bank.currentData?.items.map((item) => {
          const key = JSON.stringify([item.examId, item.question.id]);
          const checked = !!selected[key];
          return (
            <label className="flex gap-3 rounded-xm border border-[#eadfca] bg-white p-3 text-sm" key={key}>
              <input
                checked={checked}
                className="mt-1 h-4 w-4 shrink-0 accent-amber-700"
                disabled={!checked && selectedQuestions.length >= remaining}
                onChange={() =>
                  setSelected((current) => {
                    const next = { ...current };
                    if (next[key]) delete next[key];
                    else next[key] = item.question;
                    return next;
                  })
                }
                type="checkbox"
              />
              <span className="min-w-0">
                <span className="block whitespace-pre-wrap break-words font-medium">{item.question.question}</span>
                <span className="mt-1 block text-xs text-stone-600">
                  {item.examTitle} · {item.status} · {item.question.marks} marks
                </span>
              </span>
            </label>
          );
        })}
      </div>
      <McqPagination page={page} pageSize={25} total={bank.currentData?.total ?? 0} onChange={setPage} />
      <button
        className="primary-button"
        disabled={!selectedQuestions.length || selectedQuestions.length > remaining}
        onClick={() => onAdd(selectedQuestions)}
        type="button"
      >
        Add selected questions
      </button>
    </section>
  );
}

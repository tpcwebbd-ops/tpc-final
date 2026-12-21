/*
|-----------------------------------------
| setting up McqStudentExam.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 11 December, 2026
|-----------------------------------------
*/

"use client";

import { Clock3, LoaderCircle } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";

import {
  MCQ_TYPES,
  mcqDuration,
  mcqQuestionMarks,
  type McqActiveAttempt,
  type McqNamePrompt,
  type McqStudentState,
} from "@/lib/dashboard/mcq-exams";
import {
  useGetPublicMcqQuery,
  useStartPublicMcqMutation,
  useUpdatePublicMcqMutation,
} from "@/redux/features/dashboard/mcq-exams/mcqStudentApi";

import { mcqApiError } from "./mcq-ui";
import McqResultView from "./McqResultView";

type ExamKey = { slug: string; batchCode?: string };
const draftKey = (id: string) => `mcq-attempt:${id}`;
type Draft = { answers: number[]; times: number[]; questionStartedAt: number };
const subscribeToPrefill = () => () => {};
const noPrefill = () => null;
function readPrefill() {
  try {
    return sessionStorage.getItem("mcq-result-prefill");
  } catch {
    return null;
  }
}

export default function McqStudentExam({ slug, batchCode }: ExamKey) {
  const key = { slug, batchCode };
  const query = useGetPublicMcqQuery(key, { refetchOnMountOrArgChange: true });
  const [state, setState] = useState<McqStudentState | null | undefined>();
  const [registerAgain, setRegisterAgain] = useState(false);
  const [downloadPercent, setDownloadPercent] = useState<number | null>(null);
  const storedPrefill = useSyncExternalStore(subscribeToPrefill, readPrefill, noPrefill);
  let prefill: { path: string; mobile: string } | null = null;
  try {
    const value = storedPrefill ? JSON.parse(storedPrefill) : null;
    const path = `/mcq/${encodeURIComponent(slug)}?batch=${encodeURIComponent(batchCode ?? "")}`;
    if (value && value.path === path && typeof value.mobile === "string") prefill = value;
  } catch {
    /* Ignore malformed browser storage. */
  }
  useEffect(() => {
    const progress = (event: Event) => setDownloadPercent((event as CustomEvent<number>).detail);
    window.addEventListener("mcq-download-progress", progress);
    return () => window.removeEventListener("mcq-download-progress", progress);
  }, []);
  const exam = query.data;
  const category = MCQ_TYPES[exam?.kind ?? "practice"].title;
  const categoryLabel = exam?.title !== category && (
    <p className="text-xs font-semibold uppercase tracking-widest text-[#cf302b]">{category}</p>
  );
  const current = state === undefined ? exam?.state : state;
  const result = current?.status === "submitted" ? current.result : null;
  return (
    <main className="min-h-[60vh] bg-[#fffaf0] px-4 py-8 sm:px-6">
      <section className="mx-auto max-w-3xl space-y-5 rounded-sm border border-[#eadfca] bg-white p-4 shadow-[0_16px_40px_-30px_rgba(120,53,15,.35)] sm:p-6">
        {query.isLoading && (
          <div className="space-y-3 py-8 text-center" role="status">
            <LoaderCircle className="mx-auto h-8 w-8 animate-spin text-amber-600 motion-reduce:animate-none" />
            <p className="font-semibold text-stone-700">
              Loading examination… {downloadPercent === null ? "" : `${downloadPercent}%`}
            </p>
            <progress
              aria-label="Loading examination"
              className="h-2 w-full accent-amber-600"
              max={100}
              value={downloadPercent ?? undefined}
            />
            <p className="text-xs text-stone-500">Loading all questions in one request</p>
          </div>
        )}
        {query.error && (
          <div className="rounded-sm bg-red-50 p-3 text-sm text-red-700" role="alert">
            {mcqApiError(query.error)}{" "}
            <button className="underline" onClick={() => void query.refetch()} type="button">
              Retry
            </button>
          </div>
        )}
        {exam && (
          <>
            {!current || registerAgain ? (
              <>
                <header>
                  {categoryLabel}
                  <h1 className="mt-2 break-words text-2xl font-semibold">{exam.title}</h1>
                  <p className="mt-1 text-sm font-semibold text-stone-700">
                    {exam.batchTitle ? `Batch: ${exam.batchTitle}` : "No batch (standalone quiz)"}
                  </p>
                  <p className="mt-2 text-sm text-stone-600">
                    {exam.questionCount} questions · {exam.totalMarks} total marks · Up to {exam.maxAttempts} attempts
                    per student
                  </p>
                </header>
                <McqRegistration
                  key={prefill?.path ?? `${slug}:${batchCode ?? ""}`}
                  examKey={key}
                  allowStart={exam.status === "running"}
                  initialIdentifier={result?.studentId || result?.mobile || prefill?.mobile}
                  onStarted={(next) => {
                    setState(next);
                    setRegisterAgain(false);
                  }}
                />
                {registerAgain && (
                  <button className="secondary-button" onClick={() => setRegisterAgain(false)} type="button">
                    Back to result
                  </button>
                )}
              </>
            ) : current.status === "in-progress" ? (
              <>
                <header>
                  {categoryLabel}
                  <h1 className="mt-1 break-words text-xl font-semibold">{exam.title}</h1>
                  <p className="mt-1 text-sm font-semibold text-stone-700">
                    {exam.batchTitle ? `Batch: ${exam.batchTitle}` : "No batch (standalone quiz)"}
                  </p>
                </header>
                <McqQuestions attempt={current.attempt} examKey={key} key={current.attempt.id} onCompleted={setState} />
              </>
            ) : (
              <>
                <h1 className="text-lg font-semibold text-emerald-800">Examination completed</h1>
                <p className="text-sm font-semibold text-stone-700">
                  {exam.batchTitle ? `Batch: ${exam.batchTitle}` : "No batch (standalone quiz)"}
                </p>
                <McqResultView result={{ ...current.result, examTitle: exam.title }} />
                {exam.status === "running" && current.result.attemptNumber < exam.maxAttempts && (
                  <button className="secondary-button" onClick={() => setRegisterAgain(true)} type="button">
                    Take another attempt
                  </button>
                )}
              </>
            )}
          </>
        )}
      </section>
    </main>
  );
}

function McqRegistration({
  examKey,
  allowStart,
  initialIdentifier = "",
  onStarted,
}: {
  examKey: ExamKey;
  allowStart: boolean;
  initialIdentifier?: string;
  onStarted: (state: McqStudentState) => void;
}) {
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [prompt, setPrompt] = useState<McqNamePrompt["reason"] | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [start, { isLoading }] = useStartPublicMcqMutation();
  const attemptId = useRef("");
  const inFlight = useRef(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setError("");
    try {
      attemptId.current ||= crypto.randomUUID();
      const next = await start({
        ...examKey,
        body: {
          action: "start",
          identifier: identifier.trim(),
          attemptId: attemptId.current,
          ...(prompt && { name: name.trim() }),
        },
      }).unwrap();
      if (next.status === "name-required") {
        setPrompt(next.reason);
        if (next.reason === "unknown-id") setIdentifier("");
      } else {
        onStarted(next);
      }
    } catch (cause) {
      setError(mcqApiError(cause));
    } finally {
      inFlight.current = false;
    }
  }
  return (
    <form className="space-y-4" onSubmit={(event) => void submit(event)}>
      <p className="text-sm text-stone-600">
        {allowStart
          ? "Answer one question at a time. Your answers are submitted together when you finish."
          : "This examination is not currently open for new attempts."}
      </p>
      {allowStart && (
        <fieldset className="space-y-4" disabled={isLoading}>
          {prompt === "unknown-id" && (
            <p role="status" className="text-sm text-amber-800">
              Student ID not found. Enter your mobile number and name to continue.
            </p>
          )}
          <label className="block text-sm font-medium">
            {prompt === "unknown-id" ? "Mobile number" : "Mobile number or student ID"}
            <input
              autoComplete="tel"
              className="input mt-1"
              inputMode="tel"
              maxLength={40}
              onChange={(event) => {
                setIdentifier(event.target.value);
                setError("");
                if (prompt !== "unknown-id") {
                  setPrompt(null);
                  setName("");
                }
                attemptId.current = "";
              }}
              required
              type="tel"
              value={identifier}
            />
          </label>
          {prompt && (
            <>
              {prompt === "shared" && (
                <p role="status" className="text-sm text-amber-800">
                  More than one student uses this number. Enter your registered name or use your student ID.
                </p>
              )}
              <label className="block text-sm font-medium">
                Name
                <input
                  autoFocus={prompt !== "unknown-id"}
                  autoComplete="name"
                  className="input mt-1"
                  maxLength={120}
                  onChange={(event) => {
                    setName(event.target.value);
                    setError("");
                    attemptId.current = "";
                  }}
                  required
                  value={name}
                />
              </label>
            </>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              className="primary-button"
              type="submit"
              disabled={!identifier.trim() || (!!prompt && !name.trim())}
            >
              {isLoading ? "Please wait…" : prompt ? "Start examination" : "Continue"}
            </button>
            {prompt === "unknown-id" && (
              <button
                className="secondary-button"
                type="button"
                onClick={() => {
                  setPrompt(null);
                  setName("");
                  setIdentifier("");
                  setError("");
                  attemptId.current = "";
                }}
              >
                Try another ID
              </button>
            )}
          </div>
        </fieldset>
      )}
      {error && (
        <p className="rounded-sm bg-red-50 p-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

function initialDraft(attempt: McqActiveAttempt): Draft {
  const fallback = {
    answers: attempt.savedAnswers,
    times: attempt.savedAnswers.map(() => 0),
    questionStartedAt: Date.now(),
  };
  try {
    const saved = JSON.parse(localStorage.getItem(draftKey(attempt.id)) || "null");
    if (
      saved &&
      Array.isArray(saved.answers) &&
      saved.answers.length >= attempt.savedAnswers.length &&
      saved.answers.length <= attempt.questionCount &&
      attempt.savedAnswers.every((answer, i) => saved.answers[i] === answer) &&
      saved.answers.every(
        (answer: unknown, i: number) =>
          Number.isInteger(answer) &&
          (answer as number) >= 0 &&
          (answer as number) < attempt.questions[i].options.length,
      )
    ) {
      return {
        answers: saved.answers,
        times:
          Array.isArray(saved.times) &&
          saved.times.length === saved.answers.length &&
          saved.times.every((time: unknown) => typeof time === "number" && Number.isFinite(time) && time >= 0)
            ? saved.times
            : saved.answers.map(() => 0),
        questionStartedAt:
          typeof saved.questionStartedAt === "number" && Number.isFinite(saved.questionStartedAt)
            ? saved.questionStartedAt
            : Date.now(),
      };
    }
  } catch {
    /* Storage is optional. */
  }
  return fallback;
}
function McqQuestions({
  attempt,
  examKey,
  onCompleted,
}: {
  attempt: McqActiveAttempt;
  examKey: ExamKey;
  onCompleted: (state: McqStudentState) => void;
}) {
  const [draft, setDraft] = useState(() => initialDraft(attempt));
  const [answer, setAnswer] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [update, { isLoading }] = useUpdatePublicMcqMutation();
  const inFlight = useRef(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const index = Math.min(draft.answers.length, attempt.questionCount - 1);
  const question = attempt.questions[index];
  const ready = draft.answers.length === attempt.questionCount;
  async function send(event: FormEvent) {
    event.preventDefault();
    if ((!ready && answer === null) || inFlight.current) return;
    const next = ready
      ? draft
      : {
          answers: [...draft.answers, answer!],
          times: [...draft.times, Math.max(0, Date.now() - draft.questionStartedAt)],
          questionStartedAt: Date.now(),
        };
    setDraft(next);
    setAnswer(null);
    setError("");
    try {
      localStorage.setItem(draftKey(attempt.id), JSON.stringify(next));
    } catch {
      /* Storage is optional. */
    }
    if (next.answers.length < attempt.questionCount) return;
    inFlight.current = true;
    try {
      const result = await update({
        ...examKey,
        body: { action: "submit", attemptId: attempt.id, answers: next.answers, questionTimesMs: next.times },
      }).unwrap();
      try {
        localStorage.removeItem(draftKey(attempt.id));
      } catch {
        /* Storage is optional. */
      }
      onCompleted(result);
    } catch (cause) {
      setError(mcqApiError(cause));
    } finally {
      inFlight.current = false;
    }
  }
  return (
    <form className="space-y-5" onSubmit={(event) => void send(event)}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-stone-600">
          Question {index + 1} of {attempt.questionCount} · {mcqQuestionMarks(question)} marks · {attempt.studentName}
          {attempt.studentId && <span className="ml-2 font-medium tabular-nums">Student ID {attempt.studentId}</span>}
        </span>
        <span className="text-xs text-stone-500">Attempt {attempt.attemptNumber}</span>
      </div>
      <progress
        aria-label="Answered questions"
        className="h-2 w-full accent-emerald-700"
        max={attempt.questionCount}
        value={draft.answers.length}
      />
      <div className="flex flex-wrap gap-x-6 gap-y-2 rounded-sm bg-[#fffaf0] p-3 text-sm text-stone-600">
        <span className="inline-flex items-center gap-2">
          <Clock3 className="h-4 w-4" />
          Total: {mcqDuration(Math.max(0, now - Date.parse(attempt.startedAt)))}
        </span>
        <span>This question: {mcqDuration(Math.max(0, now - draft.questionStartedAt))}</span>
      </div>
      {!ready && (
        <fieldset className="space-y-3" disabled={isLoading}>
          <legend className="mb-4 whitespace-pre-wrap break-words text-lg font-semibold">{question.question}</legend>
          {question.options.map((option, i) => (
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-sm border p-4 text-sm ${answer === i ? "border-amber-400 bg-amber-50" : "border-[#eadfca] hover:bg-[#fffdfa]"}`}
              key={i}
            >
              <input
                checked={answer === i}
                className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-700"
                name="answer"
                onChange={() => setAnswer(i)}
                type="radio"
              />
              <span className="whitespace-pre-wrap break-words">
                {String.fromCharCode(65 + i)}. {option}
              </span>
            </label>
          ))}
        </fieldset>
      )}
      {error && (
        <p className="rounded-sm bg-red-50 p-3 text-sm text-red-700" role="alert">
          {error} Your answers are saved in this browser; please retry.
        </p>
      )}
      {isLoading && (
        <p className="flex items-center gap-2 text-sm text-amber-800" role="status">
          <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" />
          Submitting your examination…
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-stone-500">
          Answers are stored in this browser until submission. Earlier answers cannot be changed after continuing.
        </p>
        <button className="primary-button" disabled={(!ready && answer === null) || isLoading} type="submit">
          {isLoading
            ? "Submitting…"
            : ready
              ? "Retry submission"
              : index === attempt.questionCount - 1
                ? "Submit examination"
                : "Next question"}
        </button>
      </div>
    </form>
  );
}

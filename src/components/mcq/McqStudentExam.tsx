/*
|-----------------------------------------
| setting up McqStudentExam.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 11 December, 2026
|-----------------------------------------
*/

"use client";

import { Clock3, LoaderCircle } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";

import { mcqDuration, mcqQuestionMarks, type McqActiveAttempt, type McqStudentState } from "@/lib/dashboard/mcq-exams";
import { useGetPublicMcqQuery, useUpdatePublicMcqMutation } from "@/redux/features/dashboard/mcq-exams/mcqStudentApi";

import { mcqApiError } from "./mcq-ui";
import McqResultView from "./McqResultView";

type ExamKey = { slug: string; batchCode?: string };
const draftKey = (id: string) => `mcq-attempt:${id}`;

function readLegacyAnswers(attempt: McqActiveAttempt): number[] | null {
  try {
    const value = JSON.parse(localStorage.getItem(draftKey(attempt.id)) || "null") as {
      answers?: unknown;
      index?: unknown;
    } | null;
    if (
      value &&
      Array.isArray(value.answers) &&
      value.index === value.answers.length &&
      value.answers.length > attempt.questionIndex &&
      value.answers.length <= attempt.questionCount &&
      value.answers.every((answer) => Number.isInteger(answer) && answer >= 0 && answer < 5) &&
      attempt.savedAnswers.every((answer, index) => (value.answers as number[])[index] === answer)
    )
      return value.answers;
  } catch {
    // No recoverable draft from the earlier version.
  }
  return null;
}
function clearLegacyAnswers(id: string) {
  try {
    localStorage.removeItem(draftKey(id));
  } catch {
    /* Storage is optional. */
  }
}

export default function McqStudentExam({ slug, batchCode }: ExamKey) {
  const key = { slug, batchCode };
  const query = useGetPublicMcqQuery(key, { refetchOnMountOrArgChange: true });
  const [state, setState] = useState<McqStudentState | null | undefined>();
  const [registerAgain, setRegisterAgain] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState("");
  const exam = query.data;
  const current = state === undefined ? exam?.state : state;
  const result = current?.status === "submitted" ? current.result : null;
  return (
    <main className="min-h-[60vh] bg-[#fffaf0] px-4 py-8 sm:px-6">
      <section className="mx-auto max-w-3xl space-y-5 rounded-sm border border-[#eadfca] bg-white p-4 shadow-[0_16px_40px_-30px_rgba(120,53,15,.35)] sm:p-6">
        {query.isLoading && (
          <p className="py-8 text-center text-stone-500" role="status">
            Loading examination…
          </p>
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
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#cf302b]">Practice Quiz</p>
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
                  examKey={key}
                  allowStart={exam.status === "running"}
                  initialMobile={result?.mobile}
                  initialName={result?.studentName}
                  onStarted={(next, code) => {
                    setState(next);
                    setRecoveryCode(code ?? "");
                    if (code) {
                      try {
                        sessionStorage.setItem(`mcq-recovery:${code.split(".")[0]}`, code);
                      } catch {
                        /* Copying remains available. */
                      }
                    }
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
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#cf302b]">Practice Quiz</p>
                  <h1 className="mt-1 break-words text-xl font-semibold">{exam.title}</h1>
                  <p className="mt-1 text-sm font-semibold text-stone-700">
                    {exam.batchTitle ? `Batch: ${exam.batchTitle}` : "No batch (standalone quiz)"}
                  </p>
                </header>
                <McqRecoveryCode key={current.attempt.id} attemptId={current.attempt.id} code={recoveryCode} />
                <McqQuestions
                  attempt={current.attempt}
                  examKey={key}
                  key={`${current.attempt.id}:${current.attempt.questionIndex}`}
                  onCompleted={setState}
                />
              </>
            ) : (
              <>
                <h1 className="text-lg font-semibold text-emerald-800">Examination completed</h1>
                <p className="text-sm font-semibold text-stone-700">
                  {exam.batchTitle ? `Batch: ${exam.batchTitle}` : "No batch (standalone quiz)"}
                </p>
                <McqResultView result={current.result} />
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
  initialName = "",
  initialMobile = "",
  onStarted,
}: {
  examKey: ExamKey;
  allowStart: boolean;
  initialName?: string;
  initialMobile?: string;
  onStarted: (state: McqStudentState, code?: string) => void;
}) {
  const [name, setName] = useState(initialName);
  const [mobile, setMobile] = useState(initialMobile);
  const [error, setError] = useState("");
  const [recoveryInput, setRecoveryInput] = useState("");
  const [update, { isLoading }] = useUpdatePublicMcqMutation();
  const attemptId = useRef("");
  const recoveryKey = useRef("");
  const inFlight = useRef(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setError("");
    attemptId.current ||= crypto.randomUUID();
    recoveryKey.current ||= crypto.randomUUID().replaceAll("-", "");
    try {
      sessionStorage.setItem(`mcq-recovery:${attemptId.current}`, `${attemptId.current}.${recoveryKey.current}`);
    } catch {
      /* The code is also shown after starting. */
    }
    try {
      const next = await update({
        ...examKey,
        body: { action: "start", name, mobile, attemptId: attemptId.current, recoveryKey: recoveryKey.current },
      }).unwrap();
      const actualId = next.status === "in-progress" ? next.attempt.id : next.result.id;
      onStarted(next, actualId === attemptId.current ? `${attemptId.current}.${recoveryKey.current}` : undefined);
    } catch (cause) {
      setError(mcqApiError(cause));
    } finally {
      inFlight.current = false;
    }
  }
  async function recover() {
    if (inFlight.current || !recoveryInput.trim()) return;
    inFlight.current = true;
    setError("");
    try {
      const code = recoveryInput.trim().toLowerCase();
      onStarted(await update({ ...examKey, body: { action: "recover", code } }).unwrap(), code);
    } catch (cause) {
      setError(mcqApiError(cause));
    } finally {
      inFlight.current = false;
    }
  }
  return (
    <form className="space-y-4" onSubmit={(event) => void submit(event)}>
      {allowStart ? (
        <p className="text-sm text-stone-600">
          Answer one question at a time. Each answer is saved securely before the next question appears.
        </p>
      ) : (
        <p className="text-sm text-stone-600">
          This examination is not currently open for new attempts. Existing attempts can still be recovered.
        </p>
      )}
      {allowStart && (
        <fieldset className="space-y-4" disabled={isLoading}>
          <label className="block text-sm font-medium">
            Name
            <input
              autoComplete="name"
              className="input mt-1"
              maxLength={120}
              onChange={(event) => {
                setName(event.target.value);
                attemptId.current = "";
                recoveryKey.current = "";
              }}
              required
              value={name}
            />
          </label>
          <label className="block text-sm font-medium">
            Mobile number
            <input
              autoComplete="tel"
              className="input mt-1"
              inputMode="tel"
              maxLength={40}
              onChange={(event) => {
                setMobile(event.target.value);
                attemptId.current = "";
                recoveryKey.current = "";
              }}
              required
              type="tel"
              value={mobile}
            />
          </label>
          <button className="primary-button" type="submit">
            {isLoading ? "Starting examination…" : "Start examination"}
          </button>
        </fieldset>
      )}
      {error && (
        <p className="rounded-sm bg-red-50 p-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      <details className="rounded-sm border border-[#eadfca] bg-[#fffaf0] p-4">
        <summary className="cursor-pointer text-sm font-semibold text-amber-900">Recover an existing attempt</summary>
        <p className="mt-2 text-sm text-stone-600">Enter the private recovery code you saved when you started.</p>
        <label className="mt-2 block text-sm font-medium">
          Recovery code
          <input
            autoComplete="off"
            className="input mt-1"
            onChange={(event) => setRecoveryInput(event.target.value)}
            value={recoveryInput}
          />
        </label>
        <button
          className="secondary-button mt-2"
          disabled={isLoading || !recoveryInput.trim()}
          onClick={() => void recover()}
          type="button"
        >
          {isLoading ? "Recovering…" : "Recover attempt"}
        </button>
      </details>
    </form>
  );
}

function McqRecoveryCode({ attemptId, code }: { attemptId: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const [savedCode] = useState(() => {
    if (code) return code;
    try {
      return sessionStorage.getItem(`mcq-recovery:${attemptId}`) ?? "";
    } catch {
      return "";
    }
  });
  if (!savedCode) return null;
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(savedCode);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <details className="rounded-sm border border-amber-200 bg-amber-50 p-3 text-sm" open>
      <summary className="cursor-pointer font-semibold text-amber-900">Save your private recovery code</summary>
      <p className="mt-2 text-stone-700">
        Save this code somewhere outside this browser. It lets you recover this attempt if your browser session is lost.
        Anyone with the code can access the attempt.
      </p>
      <code className="mt-2 block break-all rounded-sm bg-white p-2 text-xs select-all">{savedCode}</code>
      <button className="secondary-button mt-2" onClick={() => void copyCode()} type="button">
        {copied ? "Copied" : "Copy recovery code"}
      </button>
    </details>
  );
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
  const [legacy, setLegacy] = useState(() => readLegacyAnswers(attempt));
  const [answer, setAnswer] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [restoring, setRestoring] = useState(false);
  const [update, { isLoading }] = useUpdatePublicMcqMutation();
  const inFlight = useRef(false);
  const [now, setNow] = useState(() => Date.parse(attempt.serverNow));
  useEffect(() => {
    const started = performance.now();
    const timer = window.setInterval(() => setNow(Date.parse(attempt.serverNow) + performance.now() - started), 1000);
    return () => window.clearInterval(timer);
  }, [attempt.serverNow]);
  async function send(event: FormEvent) {
    event.preventDefault();
    if (answer === null || inFlight.current) return;
    inFlight.current = true;
    setError("");
    try {
      const result = await update({
        ...examKey,
        body: { action: "answer", attemptId: attempt.id, questionIndex: attempt.questionIndex, answer },
      }).unwrap();
      onCompleted(result);
    } catch (cause) {
      setError(mcqApiError(cause));
    } finally {
      inFlight.current = false;
    }
  }
  async function restore() {
    if (!legacy || inFlight.current) return;
    inFlight.current = true;
    setRestoring(true);
    setError("");
    try {
      let index = attempt.questionIndex;
      let state: McqStudentState | undefined;
      while (index < legacy.length) {
        state = await update({
          ...examKey,
          body: {
            action: "answer",
            attemptId: attempt.id,
            questionIndex: index,
            answer: legacy[index],
            legacyRecovery: true,
          },
        }).unwrap();
        const confirmed = state.status === "submitted" ? state.result.answers : state.attempt.savedAnswers;
        if (confirmed.some((saved, i) => i < legacy.length && saved !== legacy[i]))
          throw new Error("Saved answers differ from this browser's draft. Reload to review the server progress.");
        if (state.status === "submitted") break;
        // A retry can return a later, already-confirmed question.
        if (state.attempt.questionIndex <= index) throw new Error("Could not restore saved progress.");
        index = state.attempt.questionIndex;
      }
      clearLegacyAnswers(attempt.id);
      setLegacy(null);
      if (state) onCompleted(state);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : mcqApiError(cause));
    } finally {
      inFlight.current = false;
      setRestoring(false);
    }
  }
  if (legacy)
    return (
      <div className="space-y-4 rounded-sm border border-amber-200 bg-amber-50 p-5" role="status">
        <h2 className="font-semibold text-amber-950">Restore your earlier answers</h2>
        <p className="text-sm text-stone-700">
          This browser has answers from an earlier version. Restore them to the server before continuing. Earlier
          question times cannot be reconstructed reliably.
        </p>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button className="primary-button" disabled={restoring} onClick={() => void restore()} type="button">
            {restoring ? "Restoring answers…" : "Restore answers"}
          </button>
          <button
            className="secondary-button"
            disabled={restoring}
            onClick={() => {
              if (!window.confirm("Discard the earlier answers saved in this browser and continue from the server?")) return;
              clearLegacyAnswers(attempt.id);
              window.location.reload();
            }}
            type="button"
          >
            Discard earlier answers and continue
          </button>
        </div>
      </div>
    );
  const finalQuestion = attempt.questionIndex === attempt.questionCount - 1;
  return (
    <form className="space-y-5" onSubmit={(event) => void send(event)}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-stone-600">
          Question {attempt.questionIndex + 1} of {attempt.questionCount} · {mcqQuestionMarks(attempt.question)} marks ·{" "}
          {attempt.studentName}
        </span>
        <span className="text-xs text-stone-500">Attempt {attempt.attemptNumber}</span>
      </div>
      <progress
        aria-label="Answered questions"
        className="h-2 w-full accent-emerald-700"
        max={attempt.questionCount}
        value={attempt.questionIndex}
      />
      <div className="flex flex-wrap gap-x-6 gap-y-2 rounded-sm bg-[#fffaf0] p-3 text-sm text-stone-600">
        <span className="inline-flex items-center gap-2">
          <Clock3 className="h-4 w-4" />
          Total: {mcqDuration(Math.max(0, now - Date.parse(attempt.startedAt)))}
        </span>
        <span>This question: {mcqDuration(Math.max(0, now - Date.parse(attempt.questionStartedAt)))}</span>
      </div>
      <fieldset className="space-y-3" disabled={isLoading || Boolean(error)}>
        <legend className="mb-4 whitespace-pre-wrap break-words text-lg font-semibold">
          {attempt.question.question}
        </legend>
        {attempt.question.options.map((option, index) => (
          <label
            className={`flex cursor-pointer items-start gap-3 rounded-sm border p-4 text-sm ${answer === index ? "border-amber-400 bg-amber-50" : "border-[#eadfca] hover:bg-[#fffdfa]"}`}
            key={index}
          >
            <input
              checked={answer === index}
              className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-700"
              name="answer"
              onChange={() => setAnswer(index)}
              required
              type="radio"
              value={index}
            />
            <span className="whitespace-pre-wrap break-words">
              {String.fromCharCode(65 + index)}. {option}
            </span>
          </label>
        ))}
      </fieldset>
      {error && (
        <div className="rounded-sm bg-red-50 p-3 text-sm text-red-700" role="alert">
          {error} Your selected answer is still here; retry to continue. If another tab changed this attempt, reload to
          see the saved progress.{" "}
          <button className="underline" onClick={() => window.location.reload()} type="button">
            Reload
          </button>
        </div>
      )}
      {isLoading && (
        <p className="flex items-center gap-2 text-sm text-amber-800" role="status">
          <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          {finalQuestion ? "Submitting your examination…" : "Saving your answer and loading the next question…"}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-stone-500">
          Each answer is saved on the server. Answers cannot be changed after continuing.
        </p>
        <button className="primary-button" disabled={answer === null || isLoading} type="submit">
          {isLoading ? "Saving…" : finalQuestion ? "Submit examination" : "Next question"}
        </button>
      </div>
    </form>
  );
}

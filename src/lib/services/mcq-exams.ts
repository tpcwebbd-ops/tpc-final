/*
|-----------------------------------------
| setting up atomic public MCQ attempts, server timing, and result reporting
|-----------------------------------------
*/

import "server-only";

import { createHash, randomUUID } from "node:crypto";

import type { AnyBulkWriteOperation, ClientSession, Filter } from "mongodb";

import {
  MCQ_CHOICE_PAGE_SIZE,
  MCQ_TYPES,
  McqExamError,
  isMcqExamKind,
  UNASSIGNED_MCQ_BATCH,
  mcqExamQuestions,
  mcqExamStatus,
  mcqQuestionMarks,
  mcqTotalMarks,
  normalizeMcqMobile,
  validateMcqExam,
  type McqAttemptSummary,
  type McqBankFilters,
  type McqBatchOption,
  type McqBatchStudents,
  type McqBatch,
  type McqBatchesPage,
  type McqChoiceFilters,
  type McqChoicePage,
  type McqDashboardSummary,
  type McqExam,
  type McqExamKind,
  type McqExamSummary,
  type McqNameSort,
  type McqPublicExam,
  type McqPublicStudentBatch,
  type McqQuestionBankPage,
  type McqQuizOption,
  type McqRegistrationResult,
  type McqResult,
  type McqResultFilters,
  type McqStudentBatchProgress,
  type McqStudentContact,
  type McqStudentState,
  type McqStudentsPage,
  type McqStudentReport,
} from "@/lib/dashboard/mcq-exams";
import { usersCollection, type UserDocument } from "@/lib/models/auth";
import {
  ensureMcqIndexes,
  mcqAccountsCollection,
  mcqAttemptsCollection,
  mcqBatchesCollection,
  mcqBatchLinksCollection,
  mcqCodeCountersCollection,
  mcqExamsCollection,
  mcqShareAliasesCollection,
  mcqStudentIdsCollection,
  mcqStudentProfilesCollection,
  withMcqTransaction,
  type McqAccountDocument,
  type McqAttemptDocument,
  type McqExamDocument,
  type McqBatchDocument,
  type McqStudentProfile,
} from "@/lib/models/mcq-exams";
import { nextStudentId } from "@/lib/services/student-id";

function shareAliasBase(exam: McqExamDocument): string {
  const { title, prefix } = MCQ_TYPES[exam.kind ?? "practice"];
  const [category, format] = title.toLowerCase().split(" ");
  const code = prefix.toLowerCase();
  const numbers: Record<string, string> = {
    zero: "0",
    one: "1",
    two: "2",
    three: "3",
    four: "4",
    five: "5",
    six: "6",
    seven: "7",
    eight: "8",
    nine: "9",
    ten: "10",
    eleven: "11",
    twelve: "12",
    thirteen: "13",
    fourteen: "14",
    fifteen: "15",
    sixteen: "16",
    seventeen: "17",
    eighteen: "18",
    nineteen: "19",
    twenty: "20",
  };
  const words = exam.title
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (exam.kind === "workbook" && words[0] === "workbook" && words[1] === "quiz") words.splice(0, 2);
  else if (words[0] === category && words[1] === format) words.splice(0, 2);
  else if (words[0] === code) words.shift();
  const suffix =
    words
      .map((word) => numbers[word] ?? (word === "class" ? "c" : word))
      .join("-")
      .slice(0, 60)
      .replace(/-+$/, "") || format;
  return `${code}-${suffix}`;
}

// Reservations survive deletion so an old shared URL never opens a different exam.
async function ensureShareAlias(exam: McqExamDocument): Promise<McqExamDocument> {
  const aliases = mcqShareAliasesCollection();
  const existing = await aliases.findOne({ examId: exam.id });
  if (existing) return { ...exam, shareAlias: existing._id };
  const base = shareAliasBase(exam);
  for (let suffix = 1; ; suffix++) {
    const alias = suffix === 1 ? base : `${base}-${suffix}`;
    try {
      await aliases.insertOne({ _id: alias, examId: exam.id });
      return { ...exam, shareAlias: alias };
    } catch (error) {
      if (!error || typeof error !== "object" || !("code" in error) || error.code !== 11000) throw error;
      // A concurrent request may have reserved this exam's alias first.
      const reserved = await aliases.findOne({ examId: exam.id });
      if (reserved) return { ...exam, shareAlias: reserved._id };
    }
  }
}

export async function mcqSlugFromShareAlias(alias: string): Promise<string | null> {
  if (!/^(?:pq|mt|wq)-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(alias) || alias.length > 100) return null;
  const reserved = await mcqShareAliasesCollection().findOne({ _id: alias });
  if (!reserved) return null;
  const exam = await mcqExamsCollection().findOne({ _id: reserved.examId, deleting: { $ne: true } });
  return exam?.slug ?? null;
}

async function ensureShortCode<T extends McqExamDocument | McqBatchDocument>(
  document: T,
  kind: "batch" | "exam",
): Promise<T> {
  if (document.shortCode) return document;
  let counter;
  try {
    counter = await mcqCodeCountersCollection().findOneAndUpdate(
      { _id: kind },
      { $inc: { value: 1 } },
      { upsert: true, returnDocument: "after" },
    );
  } catch (error) {
    // Two first-time allocations can race to insert the same counter.
    if (!error || typeof error !== "object" || !("code" in error) || error.code !== 11000) throw error;
    counter = await mcqCodeCountersCollection().findOneAndUpdate(
      { _id: kind },
      { $inc: { value: 1 } },
      { returnDocument: "after" },
    );
  }
  if (!counter || counter.value >= 36 ** 3) throw new McqExamError(409, `No more ${kind} share codes available.`);
  const shortCode = counter.value.toString(36).toUpperCase().padStart(3, "0");
  const saved =
    kind === "batch"
      ? await mcqBatchesCollection().findOneAndUpdate(
          { _id: document._id, shortCode: { $exists: false } },
          { $set: { shortCode } },
          { returnDocument: "after" },
        )
      : await mcqExamsCollection().findOneAndUpdate(
          { _id: document._id, shortCode: { $exists: false } },
          { $set: { shortCode } },
          { returnDocument: "after" },
        );
  // Another request may already have assigned a code to this document.
  const current =
    saved ??
    (kind === "batch"
      ? await mcqBatchesCollection().findOne({ _id: document._id })
      : await mcqExamsCollection().findOne({ _id: document._id }));
  if (!current?.shortCode) throw new McqExamError(404, "Share link is no longer available.");
  return { ...document, shortCode: current.shortCode };
}

// Keep the share lookup independent of questions, attempts and student sessions.
const shareProjection = { slug: 1, title: 1, kind: 1, status: 1, shortCode: 1, batchIds: 1, batchId: 1 };

function shareDetails(exam: Pick<McqExamDocument, "slug" | "title" | "status" | "kind">, number?: number) {
  return {
    slug: exam.slug,
    title: exam.status === "draft" ? undefined : exam.title,
    kind: exam.kind ?? "practice",
    number,
  };
}

export async function mcqShareDetails(key: { slug: string } | { shortCode: string }, batchCode?: string) {
  if (batchCode && !/^[0-9A-Z]{3}$/.test(batchCode)) return null;
  const exam = await mcqExamsCollection().findOne({ ...key, deleting: { $ne: true } }, { projection: shareProjection });
  if (!exam) return null;
  if (batchCode) {
    const batch = await mcqBatchesCollection().findOne({ shortCode: batchCode }, { projection: { id: 1 } });
    if (!batch || !(exam.batchIds ?? (exam.batchId ? [exam.batchId] : [])).includes(batch.id)) return null;
    // Six-character redirects need only the slug and membership check.
    if ("shortCode" in key) return shareDetails(exam);
    const link = await mcqBatchLinksCollection().findOne({ batchId: batch.id, examId: exam._id, kind: exam.kind ?? "practice" });
    return shareDetails(exam, link?.number);
  }
  return shareDetails(exam, exam.shortCode ? parseInt(exam.shortCode, 36) : undefined);
}

export async function mcqSlugFromSixCharacterCode(code: string): Promise<string | null> {
  if (!/^[0-9A-Z]{6}$/.test(code)) return null;
  const batch = code.slice(0, 3);
  const details = await mcqShareDetails({ shortCode: code.slice(3) }, batch === "000" ? undefined : batch);
  return details?.slug ?? null;
}
// Each batch and assessment type has an independent namespace. The document ID
// enforces uniqueness even when administrators assign assessments concurrently.
async function reserveBatchLink(exam: McqExamDocument, batchId: string, preferred?: number) {
  const links = mcqBatchLinksCollection();
  const existing = await links.findOne({ batchId, examId: exam.id });
  const kind = exam.kind ?? "practice";
  if (existing?.kind === kind) return existing.number;
  if (existing) {
    // A move changes the link prefix. Repair interrupted moves on the next batch read,
    // but never let an older batch snapshot remove a newer allocation.
    const current = await mcqExamsCollection().findOne(
      { _id: exam.id, deleting: { $ne: true }, ...batchFilter(batchId), ...assessmentKindFilter(kind) },
      { projection: { _id: 1 } },
    );
    if (!current) return;
    await links.deleteOne({ _id: existing._id, examId: exam.id });
  }
  let number = preferred && preferred > 0 && preferred < 36 ** 3 ? preferred : 1;
  let triedPreferred = number !== 1;
  for (; number < 36 ** 3; number++) {
    try {
      await links.insertOne({ _id: `${batchId}:${kind}:${number}`, batchId, examId: exam.id, kind, number });
      return number;
    } catch (error) {
      if (!error || typeof error !== "object" || !("code" in error) || error.code !== 11000) throw error;
      const allocated = await links.findOne({ batchId, examId: exam.id });
      if (allocated) return allocated.number;
      if (triedPreferred) { number = 0; triedPreferred = false; }
    }
  }
  throw new McqExamError(409, "No more batch share links available.");
}

// Preserve existing public paths before allocating links to newly assigned exams.
async function initializeBatchLinks(batchId: string) {
  const exams = await mcqExamsCollection().find({ ...batchFilter(batchId), deleting: { $ne: true } }).sort({ createdAt: 1, _id: 1 }).toArray();
  for (const exam of exams.filter((item) => item.shortCode)) {
    await reserveBatchLink(exam, batchId, parseInt(exam.shortCode!, 36));
  }
  for (const exam of exams.filter((item) => !item.shortCode)) await reserveBatchLink(exam, batchId);
}

export async function mcqBatchLinkDetails(batchCode: string, kind: McqExamKind, number: number) {
  const batch = await mcqBatchesCollection().findOne({ shortCode: batchCode }, { projection: { id: 1 } });
  if (!batch) return null;
  const key = { _id: `${batch.id}:${kind}:${number}` };
  let link = await mcqBatchLinksCollection().findOne(key);
  if (!link) {
    // Only legacy batches without reserved links need initialization on read.
    await ensureMcqIndexes();
    await initializeBatchLinks(batch.id);
    link = await mcqBatchLinksCollection().findOne(key);
  }
  if (!link) return null;
  const exam = await mcqExamsCollection().findOne(
    { _id: link.examId, deleting: { $ne: true } },
    { projection: shareProjection },
  );
  if (!exam || (exam.kind ?? "practice") !== kind) return null;
  if (!(exam.batchIds ?? (exam.batchId ? [exam.batchId] : [])).includes(batch.id)) return null;
  return shareDetails(exam, number);
}

export async function mcqBatchLinkTarget(batchCode: string, kind: McqExamKind, number: number) {
  return (await mcqBatchLinkDetails(batchCode, kind, number))?.slug ?? null;
}

async function batchLinkNumbers(exam: McqExamDocument) {
  const links = await mcqBatchLinksCollection().find({ examId: exam.id, kind: exam.kind ?? "practice" }).toArray();
  return Object.fromEntries(links.map((link) => [link.batchId, link.number]));
}
const examView = ({ _id, deleting, ...exam }: McqExamDocument): McqExam => {
  void _id;
  void deleting;
  return {
    ...exam,
    batchId: exam.batchId ?? null,
    batchIds: exam.batchIds ?? (exam.batchId ? [exam.batchId] : []),
    kind: exam.kind ?? "practice",
    status: mcqExamStatus(exam.status),
    questions: mcqExamQuestions(exam.questions),
  };
};
function attemptSummary(attempt: McqAttemptDocument): McqAttemptSummary {
  if (attempt.status !== "submitted" || !attempt.submittedAt)
    throw new McqExamError(409, "Complete this exam to view its result.");
  return {
    id: attempt._id,
    examId: attempt.examId,
    examTitle: attempt.examTitle,
    kind: attempt.kind,
    batchId: attempt.batchId ?? null,
    batchTitle: attempt.batchId === undefined ? "Batch not recorded" : (attempt.batchTitle ?? "No batch"),
    studentName: attempt.studentName,
    mobile: attempt.mobile,
    attemptNumber: attempt.attemptNumber,
    startedAt: attempt.startedAt,
    submittedAt: attempt.submittedAt,
    score: attempt.score,
    totalMarks: mcqTotalMarks(attempt.questions),
    totalTimeMs: attempt.totalTimeMs,
    ...(attempt.timingUnverified ? { timingUnverified: true } : {}),
  };
}
function attemptResult(attempt: McqAttemptDocument): McqResult {
  return {
    ...attemptSummary(attempt),
    ...(attempt.studentId && { studentId: attempt.studentId }),
    questions: attempt.questions,
    answers: attempt.answers,
    questionTimesMs: attempt.questionTimesMs,
  };
}
function studentState(attempt: McqAttemptDocument): McqStudentState {
  // A six-digit ID is enough to enter a quiz, but must not reveal the mobile
  // number used to access the student's other results.
  const identity = {
    mobile: attempt.startedWithStudentId ? "" : attempt.mobile,
    ...(attempt.studentId && { studentId: attempt.studentId }),
  };
  if (attempt.status === "submitted") return { status: "submitted", result: { ...attemptResult(attempt), ...identity } };
  const currentQuestion = attempt.questions[attempt.answeredCount];
  const { id, question, options } = currentQuestion;
  return {
    status: "in-progress",
    attempt: {
      id: attempt._id,
      studentName: attempt.studentName,
      ...identity,
      attemptNumber: attempt.attemptNumber,
      questionCount: attempt.questions.length,
      totalMarks: mcqTotalMarks(attempt.questions),
      questionIndex: attempt.answeredCount,
      question: { id, question, options, marks: mcqQuestionMarks(currentQuestion) },
      questions: attempt.questions.map(({ id, question, options, marks }) => ({ id, question, options, marks })),
      savedAnswers: attempt.answers,
      startedAt: attempt.startedAt,
      questionStartedAt: attempt.questionStartedAt,
      serverNow: new Date().toISOString(),
    },
  };
}
async function examBySlug(slug: string) {
  const exam = await mcqExamsCollection().findOne({ slug, deleting: { $ne: true } });
  if (!exam) throw new McqExamError(404, "This examination link was not found.");
  return { ...exam, status: mcqExamStatus(exam.status), questions: mcqExamQuestions(exam.questions) };
}

export async function saveMcqExam(value: unknown, id?: string) {
  const input = validateMcqExam(value);
  await ensureMcqIndexes();
  if (input.batchId) { await requireMcqBatch(input.batchId); await initializeBatchLinks(input.batchId); }
  const now = new Date().toISOString();
  if (id) {
    const previous = await mcqExamsCollection().findOne({ _id: id, deleting: { $ne: true } });
    if (!previous) throw new McqExamError(404, "Examination not found.");
    // An editor opened before a move must not silently move the item back.
    const kind = previous.kind ?? "practice";
    if (value && typeof value === "object" && "kind" in value && input.kind !== kind)
      throw new McqExamError(409, "This assessment has moved. Reopen it in its current tab.");
    input.kind = kind;
    const previousBatches = previous.batchIds ?? (previous.batchId ? [previous.batchId] : []);
    for (const batch of previousBatches) await initializeBatchLinks(batch);
    // Older clients do not send a status. Their edits must not reopen a closed batch.
    if (!value || typeof value !== "object" || !("status" in value)) {
      const existing = await mcqExamsCollection().findOne({ _id: id, deleting: { $ne: true } });
      if (!existing) throw new McqExamError(404, "Examination not found.");
      input.status = mcqExamStatus(existing.status);
      if (input.status !== "draft" && !input.questions.length)
        throw new McqExamError(400, "Add at least one question.");
    }
    const updated = await mcqExamsCollection().findOneAndUpdate(
      { _id: id, deleting: { $ne: true }, ...assessmentKindFilter(kind) },
      {
        $set: {
          ...input,
          ...(input.batchId !== undefined ? { batchIds: input.batchId ? [input.batchId] : [] } : {}),
          updatedAt: now,
        },
      },
      { returnDocument: "after" },
    );
    if (!updated) throw new McqExamError(409, "This assessment changed. Refresh and try again.");
    const updatedBatches = updated.batchIds ?? (updated.batchId ? [updated.batchId] : []);
    for (const batch of previousBatches) {
      if (!updatedBatches.includes(batch))
        await mcqBatchLinksCollection().deleteOne({ batchId: batch, examId: id });
    }
    for (const batch of updatedBatches) await reserveBatchLink(updated, batch);
    return examView(updated);
  }
  const exam: McqExamDocument = {
    ...input,
    batchId: input.batchId ?? null,
    batchIds: input.batchId ? [input.batchId] : [],
    _id: randomUUID(),
    id: "",
    slug: randomUUID().replaceAll("-", ""),
    createdAt: now,
    updatedAt: now,
  };
  exam.id = exam._id;
  await mcqExamsCollection().insertOne(exam);
  if (exam.batchId) await reserveBatchLink(exam, exam.batchId);
  return examView(exam);
}

export async function getMcqExam(id: string) {
  const exam = await mcqExamsCollection().findOne({ _id: id, deleting: { $ne: true } });
  if (!exam) throw new McqExamError(404, "Examination not found.");
  return examView(exam);
}

export async function deleteMcqExam(id: string) {
  // Block new registrations before cleanup. Keeping this record until cleanup
  // succeeds lets an administrator safely retry an interrupted deletion.
  const exam = await mcqExamsCollection().findOneAndUpdate(
    { _id: id },
    { $set: { deleting: true } },
    { returnDocument: "after" },
  );
  if (!exam) throw new McqExamError(404, "Examination not found.");
  const [attempts, accounts] = await Promise.all([
    mcqAttemptsCollection().deleteMany({ examId: id }),
    mcqAccountsCollection().deleteMany({ examId: id }),
  ]);
  await mcqExamsCollection().deleteOne({ _id: id });
  await mcqBatchLinksCollection().deleteMany({ examId: id });
  return { ok: true, deletedAttempts: attempts.deletedCount, deletedStudents: accounts.deletedCount };
}

async function ensureRegistrationExamExists(examId: string) {
  const exam = await mcqExamsCollection().findOne({ _id: examId, deleting: { $ne: true } });
  if (exam) return;
  // An already-running registration may finish a write after deletion started.
  // Remove those late writes rather than leaving orphaned student data.
  await Promise.all([mcqAttemptsCollection().deleteMany({ examId }), mcqAccountsCollection().deleteMany({ examId })]);
  throw new McqExamError(404, "This examination is no longer available.");
}

const nameCollation = { locale: "en", strength: 2 as const, numericOrdering: true };
const nameDirection = (sort?: McqNameSort): 1 | -1 => (sort === "name-desc" ? -1 : 1);

function assessmentKindFilter(kind: McqExamKind): Filter<McqExamDocument> {
  if (!isMcqExamKind(kind)) throw new McqExamError(400, "Invalid assessment type.");
  // Legacy practice quizzes have no kind field.
  return kind === "practice" ? { kind: { $nin: ["monthly", "workbook"] } } : { kind };
}

export async function moveMcqExam(id: string, from: McqExamKind, to: McqExamKind) {
  if (typeof id !== "string" || !id.trim() || id.length > 128)
    throw new McqExamError(400, "Provide a valid assessment.");
  if (!isMcqExamKind(from) || !isMcqExamKind(to) || from === to)
    throw new McqExamError(400, "Choose a different assessment type.");
  await ensureMcqIndexes();
  const exams = mcqExamsCollection();
  const current = await exams.findOne({ _id: id, deleting: { $ne: true } });
  if (!current) throw new McqExamError(404, "Assessment not found.");
  if ((current.kind ?? "practice") !== from)
    throw new McqExamError(409, "This assessment has already moved. Refresh and try again.");
  for (const batch of current.batchIds ?? (current.batchId ? [current.batchId] : []))
    await initializeBatchLinks(batch);

  const moved = await exams.findOneAndUpdate(
    { _id: id, deleting: { $ne: true }, ...assessmentKindFilter(from) },
    { $set: { kind: to, updatedAt: new Date().toISOString() } },
    { returnDocument: "after" },
  );
  if (!moved) throw new McqExamError(409, "This assessment changed. Refresh and try again.");
  try {
    for (const batch of moved.batchIds ?? (moved.batchId ? [moved.batchId] : []))
      await reserveBatchLink(moved, batch);
  } catch (error) {
    // The move has committed. Batch reads will retry any missing or outdated links.
    console.error("Could not refresh batch links after assessment move", error);
    return { id, kind: to, linksPending: true };
  }
  return { id, kind: to };
}

// The picker only needs names and assignments. Avoid fetching questions or allocating share links.
export async function mcqAssessmentChoices({ kind, page, q }: McqChoiceFilters): Promise<McqChoicePage> {
  const pattern = searchPattern(q);
  const filter: Filter<McqExamDocument> = {
    ...assessmentKindFilter(kind),
    deleting: { $ne: true },
    ...(pattern ? { title: { $regex: pattern, $options: "i" } } : {}),
  };
  const collection = mcqExamsCollection();
  const [items, total] = await Promise.all([
    collection
      .find(filter, { projection: { id: 1, title: 1, status: 1, batchIds: 1, batchId: 1 } })
      .collation(nameCollation)
      .sort({ title: 1, _id: 1 })
      .skip((page - 1) * MCQ_CHOICE_PAGE_SIZE)
      .limit(MCQ_CHOICE_PAGE_SIZE)
      .toArray(),
    collection.countDocuments(filter),
  ]);
  return {
    items: items.map((exam) => ({
      id: exam.id,
      title: exam.title,
      status: mcqExamStatus(exam.status),
      batchIds: exam.batchIds ?? (exam.batchId ? [exam.batchId] : []),
    })),
    total,
    page,
  };
}

export async function listMcqExams(page: number, batchId?: string, kind?: McqExamKind, sort?: McqNameSort) {
  await ensureMcqIndexes();
  if (batchId && batchId !== UNASSIGNED_MCQ_BATCH) await requireMcqBatch(batchId);
  const filter: Filter<McqExamDocument> = {
    ...(batchId ? batchFilter(batchId) : {}),
    ...(kind ? assessmentKindFilter(kind) : {}),
  };
  const cursor = mcqExamsCollection().find(filter);
  if (sort && sort !== "recent") cursor.collation(nameCollation);
  const [foundExams, total] = await Promise.all([
    cursor
      .sort(sort && sort !== "recent" ? { title: nameDirection(sort), _id: 1 } : { createdAt: -1, _id: -1 })
      .skip((page - 1) * 25)
      .limit(25)
      .toArray(),
    mcqExamsCollection().countDocuments(filter),
  ]);
  const exams = await Promise.all(
    foundExams.map(async (exam) => ensureShareAlias(await ensureShortCode(exam, "exam"))),
  );
  const ids = exams.map((exam) => exam.id);
  const counts = await mcqAttemptsCollection()
    .aggregate<{ _id: string; participants: number; completedAttempts: number }>([
      {
        $match: {
          examId: { $in: ids },
          status: "submitted",
          ...(batchId ? { batchId: batchId === UNASSIGNED_MCQ_BATCH ? null : batchId } : {}),
        },
      },
      { $group: { _id: { examId: "$examId", mobile: "$mobile" }, count: { $sum: 1 } } },
      { $group: { _id: "$_id.examId", participants: { $sum: 1 }, completedAttempts: { $sum: "$count" } } },
    ])
    .toArray();
  if (batchId && batchId !== UNASSIGNED_MCQ_BATCH) await initializeBatchLinks(batchId);
  const linkNumbers = await Promise.all(exams.map(batchLinkNumbers));
  const items: McqExamSummary[] = exams.map((exam, index) => {
    const { questions, ...item } = examView(exam);
    const count = counts.find((entry) => entry._id === exam.id);
    return {
      ...item,
      batchLinkNumbers: linkNumbers[index],
      questionCount: questions.length,
      totalMarks: mcqTotalMarks(questions),
      participants: count?.participants ?? 0,
      completedAttempts: count?.completedAttempts ?? 0,
    };
  });
  return { items, total, page };
}

export async function mcqQuizOptions(): Promise<McqQuizOption[]> {
  await ensureMcqIndexes();
  const foundExams = await mcqExamsCollection()
    .find(
      { deleting: { $ne: true } },
      {
        projection: {
          id: 1,
          title: 1,
          slug: 1,
          shortCode: 1,
          status: 1,
          batchId: 1,
          batchIds: 1,
          kind: 1,
          createdAt: 1,
        },
      },
    )
    .sort({ createdAt: -1 })
    .toArray();
  const batchIds = [...new Set(foundExams.flatMap((exam) => exam.batchIds ?? (exam.batchId ? [exam.batchId] : [])))];
  for (const batchId of batchIds) await initializeBatchLinks(batchId);
  const exams = await Promise.all(
    foundExams.map(async (exam) => ensureShareAlias(await ensureShortCode(exam, "exam"))),
  );
  const numbers = await Promise.all(exams.map(batchLinkNumbers));
  return exams.map((exam, index) => ({
    id: exam.id,
    title: exam.title,
    slug: exam.slug,
    shortCode: exam.shortCode,
    shareAlias: exam.shareAlias,
    batchLinkNumbers: numbers[index],
    status: mcqExamStatus(exam.status),
    batchId: exam.batchId ?? null,
    batchIds: exam.batchIds ?? (exam.batchId ? [exam.batchId] : []),
    kind: exam.kind ?? "practice",
  }));
}

async function requireMcqBatch(id: string) {
  if (!id || id.length > 128 || id === UNASSIGNED_MCQ_BATCH) throw new McqExamError(400, "Provide a valid batch.");
  const batch = await mcqBatchesCollection().findOne({ _id: id });
  if (!batch) throw new McqExamError(404, "Batch not found.");
  return batch;
}

export async function saveMcqBatch(value: unknown, id?: string): Promise<McqBatch> {
  const body = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title || title.length > 120) throw new McqExamError(400, "Enter a batch name of up to 120 characters.");
  const fields: { imageUrl?: string | null; startTime?: string | null; endTime?: string | null; timeFormat?: "12" | "24"; startDate?: string | null; endDate?: string | null; studentFee?: number | null; courseTitle?: string | null; courseDescription?: string | null; courseDuration?: string | null; displayBatchSize?: string | null } = {};
  for (const [key, limit] of [["courseTitle", 120], ["courseDescription", 1000], ["courseDuration", 120], ["displayBatchSize", 120]] as const) {
    if (body[key] === undefined) continue;
    const value = body[key];
    if (value !== null && (typeof value !== "string" || value.trim().length > limit))
      throw new McqExamError(400, `Enter a valid ${key} of up to ${limit} characters.`);
    fields[key] = typeof value === "string" ? value.trim() || null : null;
  }
  if (body.imageUrl !== undefined) {
    const imageUrl = body.imageUrl;
    if (imageUrl === null || imageUrl === "") fields.imageUrl = null;
    else {
      if (typeof imageUrl !== "string" || imageUrl.length > 2048 || /[\u0000-\u001f\u007f]/.test(imageUrl))
        throw new McqExamError(400, "Choose a valid batch image.");
      const local = imageUrl.startsWith("/") && !imageUrl.startsWith("//") && !imageUrl.startsWith("/\\");
      let remote = false;
      try { const parsed = new URL(imageUrl); remote = parsed.protocol === "https:" && !parsed.username && !parsed.password; } catch { /* Local paths do not have a URL origin. */ }
      if (!local && !remote) throw new McqExamError(400, "Choose a valid batch image.");
      fields.imageUrl = imageUrl;
    }
  }
  for (const key of ["startDate", "endDate"] as const) {
    if (body[key] === undefined) continue;
    const date = body[key];
    if (date !== null && date !== "" && (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date))
      throw new McqExamError(400, "Enter valid batch dates.");
    fields[key] = date ? String(date) : null;
  }
  for (const key of ["startTime", "endTime"] as const) {
    if (body[key] === undefined) continue;
    const time = body[key];
    if (time !== null && time !== "" && (typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)))
      throw new McqExamError(400, "Enter a valid class time.");
    fields[key] = time ? String(time) : null;
  }
  if (body.timeFormat !== undefined) {
    if (body.timeFormat !== "12" && body.timeFormat !== "24") throw new McqExamError(400, "Choose a valid time format.");
    fields.timeFormat = body.timeFormat;
  }
  if (body.studentFee !== undefined) {
    if (body.studentFee !== null && (typeof body.studentFee !== "number" || !Number.isSafeInteger(body.studentFee) || body.studentFee < 0 || body.studentFee > 999_999_999))
      throw new McqExamError(400, "Enter a valid per-student fee in whole taka.");
    fields.studentFee = body.studentFee as number | null;
  }
  const current = id ? await requireMcqBatch(id) : null;
  const start = fields.startDate === undefined ? current?.startDate : fields.startDate;
  const end = fields.endDate === undefined ? current?.endDate : fields.endDate;
  if (start && end && end < start) throw new McqExamError(400, "End date must be on or after the start date.");
  const now = new Date().toISOString();
  if (id) {
    const saved = await mcqBatchesCollection().findOneAndUpdate(
      { _id: id },
      { $set: { title, ...fields, updatedAt: now } },
      { returnDocument: "after" },
    );
    if (!saved) throw new McqExamError(404, "Batch not found.");
    const { _id, ...batch } = saved;
    void _id;
    return batch;
  }
  const batch = { id: randomUUID(), title, ...fields, createdAt: now, updatedAt: now };
  await mcqBatchesCollection().insertOne({ _id: batch.id, ...batch });
  return batch;
}

export async function saveMcqBatchClassDays(id: string, value: unknown): Promise<McqBatch> {
  if (!Array.isArray(value) || value.some((day) => !Number.isInteger(day) || day < 0 || day > 6) || new Set(value).size !== value.length)
    throw new McqExamError(400, "Choose valid class days without duplicates.");
  await requireMcqBatch(id);
  const saved = await mcqBatchesCollection().findOneAndUpdate(
    { _id: id },
    { $set: { classDays: [...value].sort((a, b) => a - b), updatedAt: new Date().toISOString() } },
    { returnDocument: "after" },
  );
  if (!saved) throw new McqExamError(404, "Batch not found.");
  const { _id, ...batch } = saved;
  void _id;
  return batch;
}

// Participation comes from batch-attributed attempts; there is no separate enrollment roster.
export async function mcqBatchStudents(batchId: string): Promise<McqBatchStudents> {
  await requireMcqBatch(batchId);
  const [exams, attempts] = await Promise.all([
    mcqExamsCollection().find({ ...batchFilter(batchId), deleting: { $ne: true }, status: { $ne: "draft" } }).toArray(),
    mcqAttemptsCollection().find({ batchId }).sort({ startedAt: -1, _id: -1 }).toArray(),
  ]);
  const available = { practice: 0, monthly: 0, workbook: 0 };
  const published = { practice: 0, monthly: 0, workbook: 0 };
  const assigned = new Map(exams.map((exam) => [exam.id, exam]));
  for (const exam of exams) {
    published[exam.kind ?? "practice"]++;
    if (mcqExamStatus(exam.status) === "running") available[exam.kind ?? "practice"]++;
  }
  const names = new Map<string, Set<string>>();
  for (const attempt of attempts) {
    if (!attempt.studentId) continue;
    const key = `${attempt.mobile}\u0000${attempt.studentName.trim().toLocaleLowerCase()}`;
    const ids = names.get(key) ?? new Set<string>();
    ids.add(attempt.studentId);
    names.set(key, ids);
  }
  const students = new Map<string, { id: string; name: string; mobile: string; completed: Record<McqExamKind, number>; exams: Set<string> }>();
  for (const attempt of attempts) {
    const legacy = `${attempt.mobile}\u0000${attempt.studentName.trim().toLocaleLowerCase()}`;
    const matching = names.get(legacy);
    const id = attempt.studentId ?? (matching?.size === 1 ? [...matching][0] : `legacy:${legacy}`);
    let student = students.get(id);
    if (!student) {
      student = { id, name: attempt.studentName, mobile: attempt.mobile, completed: { practice: 0, monthly: 0, workbook: 0 }, exams: new Set() };
      students.set(id, student);
    }
    const exam = assigned.get(attempt.examId);
    if (exam && attempt.status === "submitted" && attempt.submittedAt && !student.exams.has(exam.id)) {
      student.exams.add(exam.id);
      student.completed[exam.kind ?? "practice"]++;
    }
  }
  return { available, published, students: [...students.values()].map((student) => ({ id: student.id, name: student.name, mobile: student.mobile, completed: student.completed })).sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true })) };
}

function batchFilter(batchId: string): Filter<McqExamDocument> {
  if (batchId === UNASSIGNED_MCQ_BATCH) return { batchId: null };
  return { $or: [{ batchIds: batchId }, { batchId }] };
}

export async function assignMcqExam(id: string, batchId: string | null, action?: "add" | "remove") {
  if (!id || id.length > 128) throw new McqExamError(400, "Provide a valid assessment.");
  await ensureMcqIndexes();
  if (batchId !== null) { await requireMcqBatch(batchId); await initializeBatchLinks(batchId); }
  const current = await mcqExamsCollection().findOne({ _id: id, deleting: { $ne: true } });
  if (!current) throw new McqExamError(404, "Assessment not found.");
  const existing = current.batchIds ?? (current.batchId ? [current.batchId] : []);
  const batchIds =
    action === "add" && batchId
      ? [...new Set([...existing, batchId])]
      : action === "remove"
        ? existing.filter((entry) => entry !== batchId)
        : batchId
          ? [batchId]
          : [];
  const exam = await mcqExamsCollection().findOneAndUpdate(
    { _id: id, deleting: { $ne: true } },
    { $set: { batchIds, batchId: batchIds[0] ?? null, updatedAt: new Date().toISOString() } },
    { returnDocument: "after" },
  );
  if (!exam) throw new McqExamError(404, "Assessment not found.");
  for (const oldBatch of existing) if (!batchIds.includes(oldBatch)) await mcqBatchLinksCollection().deleteOne({ batchId: oldBatch, examId: id });
  for (const newBatch of batchIds) await reserveBatchLink(exam, newBatch);
  return examView(exam);
}

export async function mcqBatchOptions(): Promise<McqBatchOption[]> {
  await ensureMcqIndexes();
  const batches = await mcqBatchesCollection().find({}).sort({ createdAt: -1, _id: -1 }).toArray();
  const coded = await Promise.all(batches.map((batch) => ensureShortCode(batch, "batch")));
  return coded.map(({ id, title, shortCode }) => ({ id, title, shortCode }));
}

export async function listMcqBatches(page: number, sort?: McqNameSort): Promise<McqBatchesPage> {
  await ensureMcqIndexes();
  const cursor = mcqBatchesCollection().find({});
  if (sort && sort !== "recent") cursor.collation(nameCollation);
  const [foundBatches, total, unassigned] = await Promise.all([
    cursor
      .sort(sort && sort !== "recent" ? { title: nameDirection(sort), _id: 1 } : { createdAt: -1, _id: -1 })
      .skip((page - 1) * 25)
      .limit(25)
      .toArray(),
    mcqBatchesCollection().countDocuments({}),
    mcqExamsCollection().countDocuments({ ...batchFilter(UNASSIGNED_MCQ_BATCH), deleting: { $ne: true } }),
  ]);
  const batches = await Promise.all(foundBatches.map((batch) => ensureShortCode(batch, "batch")));
  const ids = batches.map((batch) => batch.id);
  const [quizCounts, studentCounts] = ids.length
    ? await Promise.all([
        mcqExamsCollection()
          .aggregate<{ _id: string; quizCount: number; questionCount: number }>([
            { $match: { deleting: { $ne: true } } },
            {
              $addFields: {
                effectiveBatchIds: {
                  $ifNull: ["$batchIds", { $cond: [{ $ifNull: ["$batchId", false] }, ["$batchId"], []] }],
                },
              },
            },
            { $unwind: "$effectiveBatchIds" },
            { $match: { effectiveBatchIds: { $in: ids } } },
            {
              $group: {
                _id: "$effectiveBatchIds",
                quizCount: { $sum: 1 },
                questionCount: { $sum: { $size: { $ifNull: ["$questions", []] } } },
              },
            },
          ])
          .toArray(),
        mcqAttemptsCollection()
          .aggregate<{ _id: string; students: number; completedAttempts: number }>([
            { $match: { status: "submitted", batchId: { $in: ids } } },
            { $group: { _id: { batchId: "$batchId", mobile: "$mobile" }, attempts: { $sum: 1 } } },
            { $group: { _id: "$_id.batchId", students: { $sum: 1 }, completedAttempts: { $sum: "$attempts" } } },
          ])
          .toArray(),
      ])
    : [[], []];
  const leaders = ids.length
    ? await mcqAttemptsCollection()
        .aggregate<{ _id: string; name: string; average: number }>([
          { $match: { status: "submitted", batchId: { $in: ids } } },
          {
            $addFields: {
              total: { $sum: { $map: { input: "$questions", as: "q", in: { $ifNull: ["$$q.marks", 1] } } } },
            },
          },
          { $match: { total: { $gt: 0 } } },
          { $sort: { submittedAt: -1, _id: -1 } },
          {
            $group: {
              _id: { batch: "$batchId", mobile: "$mobile", exam: "$examId" },
              name: { $first: "$studentName" },
              percentage: { $first: { $multiply: [{ $divide: ["$score", "$total"] }, 100] } },
            },
          },
          {
            $group: {
              _id: { batch: "$_id.batch", mobile: "$_id.mobile" },
              name: { $first: "$name" },
              average: { $avg: "$percentage" },
            },
          },
          { $sort: { average: -1, "_id.mobile": 1 } },
          { $group: { _id: "$_id.batch", name: { $first: "$name" }, average: { $first: "$average" } } },
        ])
        .toArray()
    : [];
  return {
    items: batches.map(({ _id, ...batch }) => {
      void _id;
      const quizzes = quizCounts.find((item) => item._id === batch.id);
      const students = studentCounts.find((item) => item._id === batch.id);
      return {
        ...batch,
        quizCount: quizzes?.quizCount ?? 0,
        questionCount: quizzes?.questionCount ?? 0,
        students: students?.students ?? 0,
        completedAttempts: students?.completedAttempts ?? 0,
        topStudent: leaders.find((leader) => leader._id === batch.id) ?? null,
      };
    }),
    total,
    unassigned,
    page,
  };
}

function searchPattern(value: string | undefined) {
  const query = value?.trim() ?? "";
  if (query.length > 120) throw new McqExamError(400, "Search is too long.");
  return query ? query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : "";
}

export async function mcqQuestionBank(filters: McqBankFilters): Promise<McqQuestionBankPage> {
  const { id, excludeId, status, page } = filters;
  if ((id && id.length > 128) || (excludeId && excludeId.length > 128))
    throw new McqExamError(400, "Provide a valid assessment.");
  if (status && !["draft", "running", "closed"].includes(status))
    throw new McqExamError(400, "Select a valid quiz status.");
  const q = searchPattern(filters.q);
  if (id && id === excludeId) return { items: [], total: 0, page };
  const match: Record<string, unknown> = { deleting: { $ne: true } };
  if (id) match._id = id;
  else if (excludeId) match._id = { $ne: excludeId };
  if (status === "running") match.$or = [{ status: "running" }, { status: null }];
  else if (status) match.status = status;
  const [result] = await mcqExamsCollection()
    .aggregate<{ items: McqQuestionBankPage["items"]; count: { total: number }[] }>([
      { $match: match },
      { $sort: { createdAt: -1, _id: 1 } },
      { $unwind: "$questions" },
      ...(q ? [{ $match: { "questions.question": { $regex: q, $options: "i" } } }] : []),
      {
        $facet: {
          items: [
            { $skip: (page - 1) * 25 },
            { $limit: 25 },
            {
              $project: {
                _id: 0,
                examId: "$id",
                examTitle: "$title",
                status: { $ifNull: ["$status", "running"] },
                question: "$questions",
              },
            },
          ],
          count: [{ $count: "total" }],
        },
      },
    ])
    .toArray();
  return {
    items: (result?.items ?? []).map((item) => ({ ...item, question: mcqExamQuestions([item.question])[0] })),
    total: result?.count[0]?.total ?? 0,
    page,
  };
}

export async function mcqDashboardSummary(): Promise<McqDashboardSummary> {
  const submitted = { status: "submitted" as const };
  const [batchCount, quizStats, completedAttempts, studentCount, latest, performance] = await Promise.all([
    mcqBatchesCollection().countDocuments({}),
    mcqExamsCollection()
      .aggregate<{ questions: number }>([
        { $match: { deleting: { $ne: true } } },
        {
          $group: {
            _id: null,
            questions: { $sum: { $size: { $ifNull: ["$questions", []] } } },
          },
        },
      ])
      .toArray(),
    mcqAttemptsCollection().countDocuments(submitted),
    mcqAttemptsCollection()
      .aggregate<{ count: number }>([{ $match: submitted }, { $group: { _id: "$mobile" } }, { $count: "count" }])
      .toArray(),
    mcqAttemptsCollection().find(submitted).sort({ submittedAt: -1, _id: -1 }).limit(1).toArray(),
    mcqAttemptsCollection()
      .aggregate<{ _id: string; average: number; students: number }>([
        { $match: submitted },
        { $lookup: { from: "mcq_exams", localField: "examId", foreignField: "_id", as: "exam" } },
        { $unwind: "$exam" },
        { $match: { batchId: { $ne: null }, "exam.deleting": { $ne: true } } },
        { $sort: { submittedAt: -1, _id: -1 } },
        {
          $group: {
            _id: { batchId: "$batchId", mobile: "$mobile", exam: "$examId" },
            score: { $first: "$score" },
            questions: { $first: "$questions" },
          },
        },
        {
          $project: {
            batchId: "$_id.batchId",
            mobile: "$_id.mobile",
            score: 1,
            totalMarks: { $sum: { $map: { input: "$questions", as: "q", in: { $ifNull: ["$$q.marks", 1] } } } },
          },
        },
        { $match: { totalMarks: { $gt: 0 } } },
        {
          $group: {
            _id: { batchId: "$batchId", mobile: "$mobile" },
            average: { $avg: { $multiply: [{ $divide: ["$score", "$totalMarks"] }, 100] } },
          },
        },
        { $group: { _id: "$_id.batchId", average: { $avg: "$average" }, students: { $sum: 1 } } },
        { $sort: { average: -1, students: -1, _id: 1 } },
        { $limit: 5 },
      ])
      .toArray(),
  ]);
  const assessmentStats = await mcqAttemptsCollection()
    .aggregate<{ _id: string; title: string; kind: string; average: number; mobiles: string[] }>([
      { $match: submitted },
      { $lookup: { from: "mcq_exams", localField: "examId", foreignField: "_id", as: "exam" } },
      { $unwind: "$exam" },
      { $match: { "exam.deleting": { $ne: true } } },
      {
        $addFields: { total: { $sum: { $map: { input: "$questions", as: "q", in: { $ifNull: ["$$q.marks", 1] } } } } },
      },
      { $match: { total: { $gt: 0 } } },
      { $sort: { submittedAt: -1, _id: -1 } },
      {
        $group: {
          _id: { exam: "$examId", mobile: "$mobile" },
          title: { $first: "$exam.title" },
          kind: { $first: "$exam.kind" },
          percentage: { $first: { $multiply: [{ $divide: ["$score", "$total"] }, 100] } },
        },
      },
      {
        $group: {
          _id: "$_id.exam",
          title: { $first: "$title" },
          kind: { $first: "$kind" },
          average: { $avg: "$percentage" },
          mobiles: { $addToSet: "$_id.mobile" },
        },
      },
    ])
    .toArray();
  const ranked = (kind: McqExamKind) =>
    assessmentStats
      .filter((item) => (item.kind ?? "practice") === kind)
      .sort((a, b) => b.average - a.average || a.title.localeCompare(b.title));
  const practice = ranked("practice");
  const monthly = ranked("monthly");
  const workbook = ranked("workbook");
  const highlight = (item?: (typeof assessmentStats)[number]) =>
    item ? { title: item.title, average: Math.round(item.average * 10) / 10 } : null;
  const topBatches = performance.length
    ? await mcqBatchesCollection()
        .find({ _id: { $in: performance.map((item) => item._id) } }, { projection: { id: 1, title: 1 } })
        .toArray()
    : [];
  return {
    batches: batchCount,
    questions: quizStats[0]?.questions ?? 0,
    students: studentCount[0]?.count ?? 0,
    completedAttempts,
    practiceStudents: new Set(practice.flatMap((item) => item.mobiles)).size,
    monthlyStudents: new Set(monthly.flatMap((item) => item.mobiles)).size,
    workbookStudents: new Set(workbook.flatMap((item) => item.mobiles)).size,
    bestPractice: highlight(practice[0]),
    worstPractice: highlight(practice.at(-1)),
    bestMonthly: highlight(monthly[0]),
    worstMonthly: highlight(monthly.at(-1)),
    bestWorkbook: highlight(workbook[0]),
    worstWorkbook: highlight(workbook.at(-1)),
    latestResult: latest[0] ? attemptSummary(latest[0]) : null,
    topBatches: performance.flatMap((item) => {
      const batch = topBatches.find((entry) => entry.id === item._id);
      return batch
        ? [{ id: batch.id, title: batch.title, average: Math.round(item.average * 10) / 10, students: item.students }]
        : [];
    }),
  };
}

async function batchForExam(exam: McqExamDocument, batchCode?: string | null) {
  if (!batchCode) return null;
  if (!/^[0-9A-Z]{3}$/.test(batchCode) || batchCode === "000")
    throw new McqExamError(404, "This batch link was not found.");
  const batch = await mcqBatchesCollection().findOne({ shortCode: batchCode });
  if (!batch || !(exam.batchIds ?? (exam.batchId ? [exam.batchId] : [])).includes(batch.id))
    throw new McqExamError(404, "This quiz is not assigned to this batch.");
  return batch;
}

export async function publicMcqExam(
  slug: string,
  tokenHash: string,
  batchCode?: string | null,
): Promise<McqPublicExam> {
  const exam = await examBySlug(slug);
  const batch = await batchForExam(exam, batchCode);
  const latest = await mcqAttemptsCollection()
    .find({ examId: exam.id, tokenHash, batchId: batch?.id ?? null })
    .sort({ startedAt: -1 })
    .limit(1)
    .toArray();
  return {
    batchId: batch?.id ?? null,
    batchTitle: batch?.title ?? null,
    questions: (latest[0]?.status === "in-progress" ? latest[0].questions : exam.questions).map(
      ({ id, question, options, marks }) => ({ id, question, options, marks }),
    ),
    title: exam.title,
    kind: exam.kind ?? "practice",
    questionCount: exam.questions.length,
    totalMarks: mcqTotalMarks(exam.questions),
    maxAttempts: exam.maxAttempts,
    status: exam.status,
    state: latest[0] ? studentState(latest[0]) : null,
  };
}

async function quizStudentId(mobile: string, name: string) {
  const ids = mcqStudentIdsCollection();
  const existing = await ids.findOne({ mobile, name });
  if (existing) return existing._id;
  const studentId = await nextStudentId();
  if (!studentId) throw new McqExamError(503, "No student IDs are available.");
  try {
    await ids.insertOne({ _id: studentId, mobile, name });
    return studentId;
  } catch (error) {
    // Two different quizzes can be started for the same student at once.
    if (!error || typeof error !== "object" || !("code" in error) || error.code !== 11000) throw error;
    const assigned = await ids.findOne({ mobile, name });
    if (!assigned) throw error;
    return assigned._id;
  }
}

async function quizRegistrationNames(mobile: string, profile: McqStudentProfile | null) {
  if (profile?.name) return [profile.name];
  const attempts = await mcqAttemptsCollection()
    .aggregate<{ _id: string }>([{ $match: { mobile } }, { $group: { _id: "$studentName" } }])
    .toArray();
  const names = new Set(attempts.map((row) => row._id));
  const assigned = await mcqStudentIdsCollection().find({ mobile }, { projection: { name: 1 } }).toArray();
  for (const student of assigned) names.add(student.name);
  if (!names.size) {
    const numbers = /^01\d{9}$/.test(mobile) ? [mobile, "88" + mobile, "+88" + mobile, "0088" + mobile] : [mobile];
    const users = await usersCollection<UserDocument>()
      .find({ mobileNumber: { $in: numbers } }, { projection: { _id: 0, name: 1 } })
      .toArray();
    for (const user of users) {
      const name = user.name?.trim();
      if (name && name.length <= 120) names.add(name);
    }
  }
  return [...names];
}

export async function startMcqExam(
  slug: string,
  tokenHash: string,
  value: unknown,
  batchCode?: string | null,
): Promise<McqRegistrationResult> {
  const body = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  let studentName = typeof body.name === "string" ? body.name.trim() : "";
  const identifier = body.identifier ?? body.mobile;
  const digits =
    typeof identifier === "string" && identifier.length <= 40
      ? identifier.trim().replace(/[০-৯]/gu, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit)))
      : "";
  const byId = /^\d{6}$/.test(digits);
  const phone = normalizeMcqMobile(digits);
  const id = typeof body.attemptId === "string" ? body.attemptId : "";
  const recoveryKey =
    typeof body.recoveryKey === "string" && /^[a-f0-9]{32}$/.test(body.recoveryKey) ? body.recoveryKey : undefined;
  if ((!byId && !phone) || !/^[a-f0-9-]{36}$/i.test(id))
    throw new McqExamError(400, "Enter a valid mobile number or a six-digit student ID.");
  if (studentName.length > 120) throw new McqExamError(400, "Enter a name of up to 120 characters.");
  const exam = await examBySlug(slug);
  const batch = await batchForExam(exam, batchCode);
  const batchId = batch?.id ?? null;
  await ensureMcqIndexes();
  const student = byId ? await mcqStudentIdsCollection().findOne({ _id: digits }) : null;
  const mobile = student?.mobile ?? phone;
  if (!mobile) {
    if (exam.status !== "running") throw new McqExamError(403, "This examination is not open.");
    return { status: "name-required", reason: "unknown-id" };
  }
  // A repeated registration request returns the same attempt without consuming another slot.
  const previous = await mcqAttemptsCollection().findOne({ _id: id });
  if (previous) {
    if (
      previous.examId !== exam.id ||
      previous.tokenHash !== tokenHash ||
      previous.mobile !== mobile ||
      (byId && previous.studentId !== digits) ||
      (previous.batchId ?? null) !== batchId
    )
      throw new McqExamError(409, "Please reload the examination and try again.");
    return studentState(previous);
  }
  // Legacy account IDs contain a phone number. Use the unique compound index
  // so an edit can keep the same account, quota and active reservation.
  const accountKey = { examId: exam.id, mobile, batchId };
  // Existing attempts can still be resumed, but a closed or draft batch cannot
  // reserve a new attempt. Check before creating a student account.
  if (exam.status !== "running") {
    const account = await mcqAccountsCollection().findOne(accountKey);
    if (account?.activeAttemptId) {
      const active = await mcqAttemptsCollection().findOne({ _id: account.activeAttemptId });
      if (active?.status === "in-progress" && active.tokenHash === tokenHash && (!byId || active.studentId === digits))
        return studentState(active);
    }
    throw new McqExamError(403, "This examination is not currently open for new attempts.");
  }
  const profile = await mcqStudentProfilesCollection().findOne({ numbers: mobile });
  if (profile && profile.numbers[0] !== mobile)
    throw new McqExamError(409, "Use your current mobile number to start the examination.");
  if (student) {
    studentName = student.name;
  } else if (body.identifier !== undefined || !studentName) {
    const names = await quizRegistrationNames(mobile, profile);
    if (names.length === 1) studentName = names[0];
    else if (!studentName) return { status: "name-required", reason: names.length ? "shared" : "new" };
    else if (names.length > 1 && !names.includes(studentName)) {
      const matching = names.filter((name) => name.toLowerCase() === studentName.toLowerCase());
      if (matching.length !== 1)
        throw new McqExamError(400, "Enter your name as registered for this number, or use your student ID.");
      studentName = matching[0];
    }
  }
  if (!studentName) throw new McqExamError(400, "Enter your name.");
  try {
    await mcqAccountsCollection().updateOne(
      accountKey,
      { $setOnInsert: { _id: randomUUID(), used: 0, activeAttemptId: null, reservationAt: null } },
      { upsert: true },
    );
  } catch (error) {
    if (!error || typeof error !== "object" || !("code" in error) || error.code !== 11000) throw error;
  }
  await ensureRegistrationExamExists(exam.id);
  let account = await mcqAccountsCollection().findOne(accountKey);
  if (!account) throw new McqExamError(503, "Could not start the examination. Please retry.");
  const { _id } = account;
  if (account.activeAttemptId) {
    const active = await mcqAttemptsCollection().findOne({ _id: account.activeAttemptId });
    if (active?.status === "in-progress") {
      if ((byId && active.studentId !== digits) || (body.identifier !== undefined && active.studentName !== studentName))
        throw new McqExamError(409, "Another student is taking this quiz on this number. Please try again later.");
      if (active.tokenHash !== tokenHash)
        throw new McqExamError(
          409,
          "An examination is already in progress for this mobile number. Continue in the browser where it was started.",
        );
      return studentState(active);
    }
    if (active?.status === "submitted") {
      await mcqAccountsCollection().updateOne(
        { _id, activeAttemptId: active._id },
        { $set: { activeAttemptId: null, reservationAt: null } },
      );
    } else if (!active && account.reservationAt && Date.now() - Date.parse(account.reservationAt) > 120_000) {
      // Recover a slot left behind by a server restart during registration.
      await mcqAccountsCollection().updateOne(
        { _id, activeAttemptId: account.activeAttemptId, reservationAt: account.reservationAt },
        { $inc: { used: -1 }, $set: { activeAttemptId: null, reservationAt: null } },
      );
    }
  }
  const reserved = await mcqAccountsCollection().findOneAndUpdate(
    { _id, mobile, activeAttemptId: null, used: { $lt: exam.maxAttempts } },
    { $inc: { used: 1 }, $set: { activeAttemptId: id, reservationAt: new Date().toISOString() } },
    { returnDocument: "after" },
  );
  if (!reserved) {
    account = await mcqAccountsCollection().findOne({ _id });
    if ((account?.used ?? 0) >= exam.maxAttempts)
      throw new McqExamError(403, `The maximum of ${exam.maxAttempts} attempts for this examination has been reached.`);
    throw new McqExamError(409, "Your examination is starting. Please retry in a moment.");
  }
  // The batch may have been closed while this student was reserving a slot.
  const currentExam = await mcqExamsCollection().findOne({ _id: exam.id, deleting: { $ne: true } });
  if (!currentExam) await ensureRegistrationExamExists(exam.id);
  if (
    currentExam &&
    (mcqExamStatus(currentExam.status) !== "running" ||
      (batchId && !(currentExam.batchIds ?? (currentExam.batchId ? [currentExam.batchId] : [])).includes(batchId)))
  ) {
    await mcqAccountsCollection().updateOne(
      { _id, activeAttemptId: id },
      { $inc: { used: -1 }, $set: { activeAttemptId: null, reservationAt: null } },
    );
    throw new McqExamError(403, "This examination is not currently open for new attempts.");
  }
  const now = new Date().toISOString();
  const attempt: McqAttemptDocument = {
    _id: id,
    examId: exam.id,
    examTitle: exam.title,
    kind: exam.kind ?? "practice",
    batchId,
    batchTitle: batch?.title ?? null,
    studentName,
    mobile,
    tokenHash,
    ...(recoveryKey ? { recoveryHash: createHash("sha256").update(recoveryKey).digest("hex") } : {}),
    attemptNumber: reserved.used,
    status: "in-progress",
    startedAt: now,
    questionStartedAt: now,
    submittedAt: null,
    questions: exam.questions,
    answers: [],
    questionTimesMs: [],
    answeredCount: 0,
    score: 0,
    totalTimeMs: 0,
  };
  try {
    // Claim the number after reserving the slot. An edit checks for pending
    // reservations and the unique profile index prevents competing claims.
    const contact = await mcqStudentProfilesCollection().findOneAndUpdate(
      { numbers: mobile },
      { $setOnInsert: { _id: mobile, numbers: [mobile] }, $set: { lastRegistrationId: id } },
      { upsert: true, returnDocument: "after" },
    );
    if (!contact || contact.numbers[0] !== mobile)
      throw new McqExamError(409, "Use your current mobile number to start the examination.");
    if (contact.revision !== profile?.revision)
      throw new McqExamError(409, "Student details changed. Please enter your details again.");
    if (contact.name) attempt.studentName = contact.name;
    if (student) {
      // An administrator may have separated this name from a shared number
      // while the slot was being reserved. Never recreate the old pairing.
      const current = await mcqStudentIdsCollection().findOne({ _id: digits, mobile, name: attempt.studentName });
      if (!current) throw new McqExamError(409, "Student details changed. Please enter your details again.");
      attempt.studentId = current._id;
      attempt.startedWithStudentId = true;
    } else {
      attempt.studentId = await quizStudentId(mobile, attempt.studentName);
    }
    await mcqAttemptsCollection().insertOne(attempt);
  } catch (error) {
    // If another identical request inserted the same attempt, keep its reservation.
    const saved = await mcqAttemptsCollection().findOne({ _id: id, examId: exam.id, tokenHash });
    if (saved) {
      await ensureRegistrationExamExists(exam.id);
      return studentState(saved);
    }
    await mcqAccountsCollection().updateOne(
      { _id, activeAttemptId: id },
      { $inc: { used: -1 }, $set: { activeAttemptId: null, reservationAt: null } },
    );
    throw error;
  }
  await ensureRegistrationExamExists(exam.id);
  return studentState(attempt);
}

export async function answerMcqQuestion(
  slug: string,
  tokenHash: string,
  value: unknown,
  batchCode?: string | null,
): Promise<McqStudentState> {
  const body = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const exam = await examBySlug(slug);
  const batch = await batchForExam(exam, batchCode);
  const attempt = await mcqAttemptsCollection().findOne({
    _id: typeof body.attemptId === "string" ? body.attemptId : "",
    examId: exam.id,
    tokenHash,
    batchId: batch?.id ?? null,
  });
  if (!attempt) throw new McqExamError(404, "Your examination session was not found. Reload the page.");
  const index = body.questionIndex;
  const answer = body.answer;
  if (
    typeof index !== "number" ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= attempt.questions.length ||
    typeof answer !== "number" ||
    !Number.isInteger(answer) ||
    answer < 0 ||
    answer >= attempt.questions[index].options.length
  )
    throw new McqExamError(400, "Select a valid answer for the current question.");
  if (index < attempt.answeredCount && attempt.answers[index] === answer) return studentState(attempt);
  if (attempt.status !== "in-progress" || index !== attempt.answeredCount)
    throw new McqExamError(
      409,
      "This question has already been submitted. Reload to continue from your saved progress.",
    );
  const now = new Date();
  const questionTimesMs = [
    ...attempt.questionTimesMs,
    Math.max(0, now.getTime() - Date.parse(attempt.questionStartedAt)),
  ];
  const answers = [...attempt.answers, answer];
  const finished = answers.length === attempt.questions.length;
  const saved = await mcqAttemptsCollection().findOneAndUpdate(
    { _id: attempt._id, tokenHash, status: "in-progress", answeredCount: index },
    {
      $set: {
        answers,
        questionTimesMs,
        answeredCount: answers.length,
        questionStartedAt: now.toISOString(),
        totalTimeMs: questionTimesMs.reduce((sum, time) => sum + time, 0),
        ...(body.legacyRecovery === true ? { timingUnverified: true } : {}),
        score:
          Math.round(
            (attempt.score +
              (answer === attempt.questions[index].correctOptionIndex
                ? mcqQuestionMarks(attempt.questions[index])
                : 0)) *
              100,
          ) / 100,
        ...(finished ? { status: "submitted" as const, submittedAt: now.toISOString() } : {}),
      },
    },
    { returnDocument: "after" },
  );
  if (!saved) {
    const current = await mcqAttemptsCollection().findOne({ _id: attempt._id, tokenHash });
    if (current && current.answers[index] === answer) return studentState(current);
    throw new McqExamError(409, "Another tab submitted this question. Reload to continue.");
  }
  return studentState(saved);
}

export async function submitMcqExam(
  slug: string,
  tokenHash: string,
  value: unknown,
  batchCode?: string | null,
): Promise<McqStudentState> {
  const body = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const exam = await examBySlug(slug);
  const batch = await batchForExam(exam, batchCode);
  const filter = {
    _id: typeof body.attemptId === "string" ? body.attemptId : "",
    examId: exam.id,
    tokenHash,
    batchId: batch?.id ?? null,
  };
  const attempt = await mcqAttemptsCollection().findOne(filter);
  if (!attempt) throw new McqExamError(404, "Your examination session was not found. Reload the page.");
  const answers = body.answers;
  const times = body.questionTimesMs;
  if (
    !Array.isArray(answers) ||
    answers.length !== attempt.questions.length ||
    answers.some(
      (answer, index) => !Number.isInteger(answer) || answer < 0 || answer >= attempt.questions[index].options.length,
    ) ||
    !Array.isArray(times) ||
    times.length !== answers.length ||
    times.some((time) => typeof time !== "number" || !Number.isFinite(time) || time < 0 || time > 31_536_000_000)
  )
    throw new McqExamError(400, "Provide a valid answer and time for every question.");
  if (attempt.answers.some((answer, index) => answers[index] !== answer))
    throw new McqExamError(409, "Previously saved answers do not match. Reload to continue.");
  if (attempt.status === "submitted") {
    if (attempt.answers.every((answer, index) => answers[index] === answer)) return studentState(attempt);
    throw new McqExamError(409, "This examination has already been submitted.");
  }
  const now = new Date().toISOString();
  const questionTimesMs = [...attempt.questionTimesMs, ...times.slice(attempt.answeredCount).map(Math.round)];
  const score =
    Math.round(
      attempt.questions.reduce(
        (sum, question, index) =>
          sum + (answers[index] === question.correctOptionIndex ? mcqQuestionMarks(question) : 0),
        0,
      ) * 100,
    ) / 100;
  const saved = await mcqAttemptsCollection().findOneAndUpdate(
    { ...filter, status: "in-progress", answeredCount: attempt.answeredCount },
    {
      $set: {
        answers,
        questionTimesMs,
        answeredCount: answers.length,
        score,
        totalTimeMs: Math.max(0, Date.parse(now) - Date.parse(attempt.startedAt)),
        timingUnverified: true,
        status: "submitted" as const,
        submittedAt: now,
      },
    },
    { returnDocument: "after" },
  );
  if (saved) return studentState(saved);
  const current = await mcqAttemptsCollection().findOne(filter);
  if (current?.status === "submitted" && current.answers.every((answer, index) => answers[index] === answer))
    return studentState(current);
  throw new McqExamError(409, "This attempt changed in another tab. Reload to continue.");
}

// A high-entropy recovery code transfers the attempt to the current guest session.
export async function recoverMcqAttempt(
  slug: string,
  tokenHash: string,
  value: unknown,
  batchCode?: string | null,
): Promise<McqStudentState> {
  const body = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const code = typeof body.code === "string" ? body.code.trim().toLowerCase() : "";
  const match = /^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})\.([a-f0-9]{32})$/.exec(code);
  if (!match) throw new McqExamError(400, "Enter a valid recovery code.");
  const exam = await examBySlug(slug);
  const batch = await batchForExam(exam, batchCode);
  const recoveryHash = createHash("sha256").update(match[2]).digest("hex");
  const attempt = await mcqAttemptsCollection().findOneAndUpdate(
    { _id: match[1], examId: exam.id, batchId: batch?.id ?? null, recoveryHash },
    { $set: { tokenHash } },
    { returnDocument: "after" },
  );
  if (!attempt) throw new McqExamError(404, "Recovery code not found for this examination.");
  return studentState(attempt);
}

function resultDate(value: string | undefined, end: boolean) {
  if (!value) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new McqExamError(400, "Provide a valid date.");
  const midnightUtc = Date.parse(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(midnightUtc) || new Date(midnightUtc).toISOString().slice(0, 10) !== value)
    throw new McqExamError(400, "Provide a valid date.");
  // The dashboard displays dates in Bangladesh time (UTC+06:00).
  return new Date(midnightUtc - 6 * 60 * 60 * 1000 + (end ? 24 * 60 * 60 * 1000 : 0)).toISOString();
}

function studentBatchExamFilter(batchIds: string[]): Filter<McqExamDocument> {
  return {
    deleting: { $ne: true },
    status: { $ne: "draft" },
    $or: [{ batchIds: { $in: batchIds } }, { batchId: { $in: batchIds } }],
  };
}

/** Load only the current page's batch participation. A retry never adds another completed quiz. */
async function studentBatchProgress(mobiles: string[]) {
  const byMobile = new Map<string, McqStudentBatchProgress[]>();
  if (!mobiles.length) return byMobile;
  const attempts = await mcqAttemptsCollection()
    .find(
      { mobile: { $in: mobiles }, batchId: { $ne: null } },
      { projection: { _id: 0, mobile: 1, batchId: 1, examId: 1, status: 1, submittedAt: 1 } },
    )
    .toArray();
  const participants = new Map<string, Map<string, Set<string>>>();
  for (const attempt of attempts) {
    if (!attempt.batchId) continue;
    const students = participants.get(attempt.batchId) ?? new Map<string, Set<string>>();
    const completed = students.get(attempt.mobile) ?? new Set<string>();
    if (attempt.status === "submitted" && attempt.submittedAt) completed.add(attempt.examId);
    students.set(attempt.mobile, completed);
    participants.set(attempt.batchId, students);
  }
  const ids = [...participants.keys()];
  if (!ids.length) return byMobile;
  const [batches, exams] = await Promise.all([
    mcqBatchesCollection()
      .find({ _id: { $in: ids } }, { projection: { id: 1, title: 1 } })
      .collation(nameCollation)
      .sort({ title: 1, _id: 1 })
      .toArray(),
    mcqExamsCollection()
      .find(studentBatchExamFilter(ids), {
        projection: { id: 1, kind: 1, batchIds: 1, batchId: 1 },
      })
      .toArray(),
  ]);
  for (const batch of batches) {
    const assigned = exams.filter((exam) => (exam.batchIds ?? [exam.batchId]).includes(batch.id));
    for (const [mobile, completed] of participants.get(batch.id) ?? []) {
      const progress = {
        practice: { completed: 0, total: 0 },
        monthly: { completed: 0, total: 0 },
        workbook: { completed: 0, total: 0 },
      };
      for (const exam of assigned) {
        const count = progress[exam.kind ?? "practice"];
        count.total++;
        if (completed.has(exam.id)) count.completed++;
      }
      const rows = byMobile.get(mobile) ?? [];
      rows.push({ id: batch.id, title: batch.title, progress });
      byMobile.set(mobile, rows);
    }
  }
  return byMobile;
}

/** Quiz participants are identified by the normalized mobile saved with each attempt. */
export async function listMcqStudents(page: number, search?: string, sort?: McqNameSort): Promise<McqStudentsPage> {
  const q = searchPattern(search);
  const pipeline = [
    { $sort: { startedAt: -1, _id: -1 } },
    {
      $group: {
        _id: "$mobile",
        name: { $first: "$studentName" },
        lastActivity: { $first: "$startedAt" },
        completedAttempts: { $sum: { $cond: [{ $eq: ["$status", "submitted"] }, 1, 0] } },
      },
    },
    ...(q
      ? [{ $match: { $or: [{ name: { $regex: q, $options: "i" } }, { _id: { $regex: q, $options: "i" } }] } }]
      : []),
    { $sort: sort && sort !== "recent" ? { name: nameDirection(sort), _id: 1 } : { lastActivity: -1, _id: 1 } },
    { $facet: { items: [{ $skip: (page - 1) * 25 }, { $limit: 25 }], count: [{ $count: "total" }] } },
  ];
  const [result] = await mcqAttemptsCollection()
    .aggregate<{
      items: { _id: string; name: string; lastActivity: string; completedAttempts: number }[];
      count: { total: number }[];
    }>(pipeline, sort && sort !== "recent" ? { collation: nameCollation } : undefined)
    .toArray();
  const items = result?.items ?? [];
  const progress = await studentBatchProgress(items.map((item) => item._id));
  return {
    items: items.map(({ _id, ...student }) => ({ mobile: _id, ...student, batches: progress.get(_id) ?? [] })),
    total: result?.count[0]?.total ?? 0,
    page,
  };
}

function previousMobiles(profile: McqStudentProfile) {
  return [...profile.numbers.slice(1), ...(profile.previousSharedMobiles ?? [])];
}

export async function listMcqStudentContacts(page: number, search?: string) {
  const pattern = searchPattern(search);
  const match = pattern ? new RegExp(pattern, "i") : null;
  // Group before filtering and paging so a search for any name shows the whole
  // group. Use exact spelling for both the displayed names and the edit filter.
  const [result] = await mcqAttemptsCollection()
    .aggregate<{ items: { _id: string; names: string[] }[]; count: { total: number }[] }>([
      { $group: { _id: "$mobile", names: { $addToSet: "$studentName" } } },
      ...(match ? [{ $match: { $or: [{ names: match }, { _id: match }] } }] : []),
      { $addFields: { nameCount: { $size: "$names" } } },
      { $sort: { nameCount: -1, names: 1, _id: 1 } },
      { $facet: { items: [{ $skip: (page - 1) * 25 }, { $limit: 25 }], count: [{ $count: "total" }] } },
    ])
    .toArray();
  const items = result?.items ?? [];
  const profiles = await mcqStudentProfilesCollection()
    .find({ numbers: { $in: items.map((row) => row._id) } })
    .toArray();
  const history = new Map(profiles.map((profile) => [profile.numbers[0], previousMobiles(profile)]));
  return {
    items: items.flatMap(({ _id: mobile, names }) =>
      names.sort((a, b) => a.localeCompare(b)).map((name) => ({
        mobile,
        name,
        oldMobiles: history.get(mobile) ?? [],
        ...(names.length > 1 && { shared: true }),
      })),
    ),
    total: result?.count[0]?.total ?? 0,
    page,
  };
}

type ContactAttempt = Pick<McqAttemptDocument, "_id" | "examId" | "batchId" | "studentName" | "attemptNumber">;

// Accounts enforce attempt limits per quiz, batch and mobile. A shared account
// may contain attempts for both students, including one still in progress.
async function splitStudentAccounts(
  rows: ContactAttempt[],
  accounts: McqAccountDocument[],
  currentName: string,
  mobile: string,
  session: ClientSession,
) {
  const key = (item: ContactAttempt | McqAccountDocument) => JSON.stringify([item.examId, item.batchId ?? null]);
  const byQuiz = new Map(accounts.map((account) => [key(account), account]));
  const groups = new Map<string, ContactAttempt[]>();
  for (const row of rows) {
    const id = key(row);
    const group = groups.get(id) ?? [];
    group.push(row);
    groups.set(id, group);
  }
  const changes: AnyBulkWriteOperation<McqAccountDocument>[] = [];
  const renumber: AnyBulkWriteOperation<McqAttemptDocument>[] = [];
  for (const [id, group] of groups) {
    const moved = group.filter((row) => row.studentName === currentName);
    if (!moved.length) continue;
    const account = byQuiz.get(id);
    if (account && moved.length === group.length && account.used === moved.length) {
      changes.push({ updateOne: { filter: { _id: account._id }, update: { $set: { mobile } } } });
      continue;
    }
    const activeMoved = moved.some((row) => row._id === account?.activeAttemptId);
    const inactive = { activeAttemptId: null, reservationAt: null };
    if (account) {
      // Deleted results still consume slots. Leave unattributable slots on the original account.
      const used = Math.max(account.used, group.length) - moved.length;
      changes.push({
        updateOne: { filter: { _id: account._id }, update: { $set: { used, ...(activeMoved && inactive) } } },
      });
    }
    changes.push({
      insertOne: {
        document: {
          _id: randomUUID(),
          examId: group[0].examId,
          batchId: group[0].batchId ?? null,
          mobile,
          used: moved.length,
          ...(account && activeMoved
            ? { activeAttemptId: account.activeAttemptId, reservationAt: account.reservationAt }
            : inactive),
        },
      },
    });
    // Keep the original order on each side and avoid reusing a displayed
    // attempt number when either student starts their next quiz.
    let transferred = 0;
    for (const row of group) {
      const attemptNumber = row.studentName === currentName ? ++transferred : row.attemptNumber - transferred;
      if (row.attemptNumber !== attemptNumber)
        renumber.push({ updateOne: { filter: { _id: row._id }, update: { $set: { attemptNumber } } } });
    }
  }
  if (changes.length) await mcqAccountsCollection().bulkWrite(changes, { session });
  if (renumber.length) await mcqAttemptsCollection().bulkWrite(renumber, { session });
}

export async function updateMcqStudent(value: unknown): Promise<McqStudentContact> {
  const body = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const currentMobile = normalizeMcqMobile(body.currentMobile);
  const currentName = typeof body.currentName === "string" ? body.currentName : "";
  const mobile = normalizeMcqMobile(body.mobile);
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (
    !currentMobile ||
    currentMobile !== body.currentMobile ||
    !mobile ||
    (mobile !== currentMobile && mobile.length !== 11)
  )
    throw new McqExamError(400, "Enter an 11-digit mobile number.");
  if (!name || name.length > 120) throw new McqExamError(400, "Enter a student name of up to 120 characters.");

  await ensureMcqIndexes();
  const conflict = new McqExamError(409, "This mobile number is already associated with another student.");
  try {
    return await withMcqTransaction(async (session) => {
      const attempts = mcqAttemptsCollection();
      const accounts = mcqAccountsCollection();
      const profiles = mcqStudentProfilesCollection();
      const source = { mobile: currentMobile };
      const exists = { session, projection: { _id: 1 } };
      const rows = await attempts
        .find(source, { session, projection: { _id: 1, studentName: 1, examId: 1, batchId: 1, attemptNumber: 1 } })
        .sort({ attemptNumber: 1 })
        .toArray();
      if (!rows.length) throw new McqExamError(404, "Student not found. Refresh the list.");
      const names = new Set(rows.map((row) => row.studentName));
      if ((names.size > 1 || body.currentName !== undefined) && !names.has(currentName))
        throw new McqExamError(409, "The student list has changed. Refresh it and select the name to edit.");
      const selectedName = currentName || rows[0].studentName;
      const splitting = names.size > 1 && mobile !== currentMobile;
      const profile = await profiles.findOne({ numbers: currentMobile }, { session });
      if (profile && profile.numbers[0] !== currentMobile) throw new McqExamError(409, "Refresh the student list.");
      if (mobile !== currentMobile) {
        if ((await attempts.findOne({ mobile }, exists)) || (await accounts.findOne({ mobile }, exists))) throw conflict;
        const owner = await profiles.findOne({ numbers: mobile }, exists);
        if (owner && (splitting || owner._id !== profile?._id)) throw conflict;
      }

      // Only enforce a single registration name after editing the sole student
      // or correcting all spellings to the same name. A split leaves the
      // original number available to the other students.
      const numbers = profile?.numbers ?? [currentMobile];
      const history = profile?.previousSharedMobiles ?? [];
      const nextNumbers = splitting ? numbers : [mobile, ...numbers.filter((number) => number !== mobile)];
      names.delete(selectedName);
      names.add(name);
      const profileName = !splitting && names.size === 1 ? name : null;
      // Writing the same profile as registration serializes concurrent edits.
      await profiles.updateOne(
        { _id: profile?._id ?? currentMobile },
        { $set: { name: profileName, numbers: nextNumbers }, $inc: { revision: 1 } },
        { session, upsert: true },
      );
      // A start may have reserved its slot but not yet inserted its attempt.
      const recent = new Date(Date.now() - 120_000).toISOString();
      const studentAccounts = await accounts.find(source, { session }).toArray();
      const ids = new Set(rows.map((row) => row._id));
      if (
        studentAccounts.some(
          (row) => row.activeAttemptId && row.reservationAt && row.reservationAt >= recent && !ids.has(row.activeAttemptId),
        )
      )
        throw new McqExamError(409, "A quiz is starting. Please save again in a moment.");

      const oldMobiles = [...nextNumbers.slice(splitting ? 0 : 1), ...history];
      if (splitting) {
        await profiles.insertOne({ _id: mobile, numbers: [mobile], previousSharedMobiles: oldMobiles, name }, { session });
        await splitStudentAccounts(rows, studentAccounts, selectedName, mobile, session);
      } else if (mobile !== currentMobile) {
        await accounts.updateMany(source, { $set: { mobile } }, { session });
      }
      const studentIds = mcqStudentIdsCollection();
      const previous = { mobile: currentMobile, name: selectedName };
      const merged =
        mobile === currentMobile && name !== selectedName && (await studentIds.findOne({ mobile, name }, exists));
      if (merged) {
        // A spelling correction merged two names. Keep the destination ID.
        await studentIds.deleteOne(previous, { session });
      } else {
        await studentIds.updateOne(previous, { $set: { mobile, name } }, { session });
      }
      await attempts.updateMany(
        { ...source, studentName: selectedName },
        { $set: { mobile, studentName: name, ...(merged && { studentId: merged._id }) } },
        { session },
      );
      return { name, mobile, oldMobiles };
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) throw conflict;
    throw error;
  }
}

export async function getMcqStudentReport(mobile: string): Promise<McqStudentReport> {
  const normalized = normalizeMcqMobile(mobile);
  if (!normalized || normalized !== mobile) throw new McqExamError(400, "Provide a valid student mobile number.");
  const attempts = await mcqAttemptsCollection()
    .find({ mobile: normalized })
    .sort({ startedAt: -1, _id: -1 })
    .toArray();
  if (!attempts.length) throw new McqExamError(404, "Student not found.");
  const completed = attempts.filter((attempt) => attempt.status === "submitted" && attempt.submittedAt);
  const ids = [...new Set(completed.filter((attempt) => !attempt.kind).map((attempt) => attempt.examId))];
  const exams = ids.length
    ? await mcqExamsCollection()
        .find({ _id: { $in: ids } }, { projection: { id: 1, kind: 1 } })
        .toArray()
    : [];
  return {
    mobile: normalized,
    name: attempts[0].studentName,
    results: completed.map((attempt) => ({
      ...attemptSummary(attempt),
      kind: attempt.kind ?? exams.find((exam) => exam.id === attempt.examId)?.kind ?? "practice",
    })),
  };
}

/** A batch is associated with a student only through their own recorded attempts. */
export async function getMcqStudentBatches(mobile: string): Promise<McqPublicStudentBatch[]> {
  return studentBatchesForIdentity(mobile);
}

export async function getLinkedStudentBatches(mobile: string, studentId: string): Promise<McqPublicStudentBatch[]> {
  return studentBatchesForIdentity(mobile, studentId);
}

export async function getEnrolledStudentBatches(batchIds: string[], studentId?: string): Promise<McqPublicStudentBatch[]> {
  return studentBatchesForIdentity(undefined, studentId, batchIds);
}

async function studentBatchesForIdentity(mobile?: string, studentId?: string, enrollmentBatchIds?: string[]): Promise<McqPublicStudentBatch[]> {
  const normalized = normalizeMcqMobile(mobile);
  if (!enrollmentBatchIds && (!normalized || normalized !== mobile)) throw new McqExamError(400, "Provide a valid student mobile number.");
  const attempts = studentId || !enrollmentBatchIds ? await mcqAttemptsCollection().find(studentId ? { studentId } : { mobile: normalized! }).toArray() : [];
  const batchIds = enrollmentBatchIds ? [...new Set(enrollmentBatchIds)] : [...new Set(attempts.flatMap((attempt) => attempt.batchId ? [attempt.batchId] : []))];
  if (!batchIds.length) return [];
  const batches = await mcqBatchesCollection().find({ _id: { $in: batchIds } }).toArray();
  const coded = await Promise.all(batches.map((batch) => ensureShortCode(batch, "batch")));
  const exams = await mcqExamsCollection().find(studentBatchExamFilter(batchIds)).toArray();
  const completed = new Set(attempts.filter((attempt) => attempt.batchId && attempt.status === "submitted" && attempt.submittedAt)
    .map((attempt) => JSON.stringify([attempt.batchId, attempt.examId])));
  const started = new Set(attempts.filter((attempt) => attempt.batchId && attempt.status === "in-progress")
    .map((attempt) => JSON.stringify([attempt.batchId, attempt.examId])));
  return coded.map((batch) => ({
    id: batch.id,
    title: batch.title,
    quizzes: exams.filter((exam) => (exam.batchIds ?? (exam.batchId ? [exam.batchId] : [])).includes(batch.id))
      .map((exam) => ({
        id: exam.id,
        title: exam.title,
        kind: exam.kind ?? "practice",
        status: mcqExamStatus(exam.status),
        participation: completed.has(JSON.stringify([batch.id, exam.id])) ? "completed" as const
          : started.has(JSON.stringify([batch.id, exam.id])) ? "in-progress" as const : "not-started" as const,
        url: `/mcq/${encodeURIComponent(exam.slug)}?batch=${encodeURIComponent(batch.shortCode!)}`,
      }))
      .sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: "base" })),
  })).sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: "base" }));
}

export async function mcqExamResults(
  examId: string | undefined,
  page: number,
  filters: Partial<McqResultFilters> = {},
) {
  if (examId) {
    if (examId.length > 128) throw new McqExamError(400, "Provide a valid assessment.");
    await getMcqExam(examId);
  }
  if (filters.batchId && filters.batchId !== UNASSIGNED_MCQ_BATCH) await requireMcqBatch(filters.batchId);
  const q = searchPattern(filters.q);
  const from = resultDate(filters.from, false);
  const to = resultDate(filters.to, true);
  if (from && to && from >= to) throw new McqExamError(400, "The start date must be before the end date.");
  const filter: Filter<McqAttemptDocument> = {
    status: "submitted",
    ...(examId ? { examId } : {}),
    ...(filters.batchId ? { batchId: filters.batchId === UNASSIGNED_MCQ_BATCH ? null : filters.batchId } : {}),
    ...(q ? { $or: [{ studentName: new RegExp(q, "i") }, { mobile: new RegExp(q, "i") }] } : {}),
    ...(from || to ? { submittedAt: { ...(from ? { $gte: from } : {}), ...(to ? { $lt: to } : {}) } } : {}),
  };
  const cursor = mcqAttemptsCollection().find(filter);
  if (filters.sort && filters.sort !== "recent") cursor.collation(nameCollation);
  const [attempts, total, counts] = await Promise.all([
    cursor
      .sort(
        filters.sort && filters.sort !== "recent"
          ? { studentName: nameDirection(filters.sort), _id: 1 }
          : { submittedAt: -1, _id: -1 },
      )
      .skip((page - 1) * 50)
      .limit(50)
      .toArray(),
    mcqAttemptsCollection().countDocuments(filter),
    mcqAttemptsCollection()
      .aggregate<{ count: number }>([{ $match: filter }, { $group: { _id: "$mobile" } }, { $count: "count" }])
      .toArray(),
  ]);
  const items = attempts.map((attempt) => ({
    ...attemptSummary(attempt),
    batchTitle: attempt.batchId === undefined ? "Batch not recorded" : (attempt.batchTitle ?? "No batch"),
  }));
  return { items, total, participants: counts[0]?.count ?? 0, page };
}

export async function mcqExamResult(examId: string, attemptId: string): Promise<McqResult> {
  await getMcqExam(examId);
  const attempt = await mcqAttemptsCollection().findOne({ _id: attemptId, examId, status: "submitted" });
  if (!attempt) throw new McqExamError(404, "Examination result not found.");
  return attemptResult(attempt);
}

export async function deleteMcqExamResult(examId: string, attemptId: string) {
  await getMcqExam(examId);
  const filter = { _id: attemptId, examId, status: "submitted" as const };
  const attempt = await mcqAttemptsCollection().findOne(filter);
  if (!attempt) throw new McqExamError(404, "Examination result not found.");
  // Clear the completed attempt's active slot before removing its record, so
  // interrupted-start recovery cannot mistake it for a failed registration.
  // The student's used allowance stays unchanged when a result is deleted.
  await mcqAccountsCollection().updateOne(
    { examId, activeAttemptId: attemptId },
    { $set: { activeAttemptId: null, reservationAt: null } },
  );
  const deleted = await mcqAttemptsCollection().deleteOne(filter);
  if (!deleted.deletedCount) throw new McqExamError(404, "Examination result not found.");
  return { ok: true };
}

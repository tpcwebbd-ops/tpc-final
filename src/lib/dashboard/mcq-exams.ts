/*
|-----------------------------------------
| setting up public MCQ examination contracts and validation
|-----------------------------------------
*/

export const DEFAULT_MCQ_ATTEMPTS = 3;
export const DEFAULT_MCQ_MARKS = 2;
export const MAX_MCQ_QUESTIONS = 200;
export const UNASSIGNED_MCQ_BATCH = "__unassigned__";
export const MCQ_KINDS = ["practice", "monthly", "workbook"] as const;
export type McqExamKind = (typeof MCQ_KINDS)[number];
export const MCQ_TYPES = {
  practice: { title: "Practice Quiz", label: "Practice quiz", action: "practice quiz", plural: "Practice quizzes", path: "practice-quiz", prefix: "PQ" },
  monthly: { title: "Monthly Test", label: "Monthly test", action: "monthly test", plural: "Monthly tests", path: "monthly-test", prefix: "MT" },
  workbook: { title: "Word Book", label: "Word Book", action: "Word Book", plural: "Word Book", path: "word-book", prefix: "WQ" },
} as const;

export function isMcqExamKind(value: unknown): value is McqExamKind {
  return MCQ_KINDS.some((kind) => kind === value);
}

const quizHome = "/dashboard/assessment";
export const mcqDashboardPaths = {
  home: quizHome,
  summary: `${quizHome}/summary`,
  batch: `${quizHome}/batch`,
  request: `${quizHome}/request`,
  practice: `${quizHome}/${MCQ_TYPES.practice.path}`,
  monthly: `${quizHome}/${MCQ_TYPES.monthly.path}`,
  workbook: `${quizHome}/${MCQ_TYPES.workbook.path}`,
  results: `${quizHome}/result`,
  students: `${quizHome}/students`,
  settings: `${quizHome}/settings`,
} as const;

export const mcqSections = [
  { id: "summary", label: "Summary" },
  { id: "batch", label: "Batch" },
  { id: "request", label: "Request" },
  ...MCQ_KINDS.map((id) => ({ id, label: MCQ_TYPES[id].title })),
  { id: "results", label: "Result" },
  { id: "students", label: "Students" },
  { id: "settings", label: "Settings" },
] as const;

export type McqNameSort = "recent" | "name-asc" | "name-desc";
export type McqExamStatus = "draft" | "running" | "closed";
export const mcqExamStatus = (status?: McqExamStatus): McqExamStatus => status ?? "running";
export type McqQuestion = {
  id: string;
  question: string;
  options: string[];
  correctOptionIndex: number;
  marks?: number;
};
export type McqExamInput = {
  title: string;
  maxAttempts: number;
  status: McqExamStatus;
  questions: McqQuestion[];
  batchId?: string | null;
  kind?: McqExamKind;
};
export type McqExam = McqExamInput & {
  id: string;
  slug: string;
  shortCode?: string;
  shareAlias?: string;
  batchLinkNumbers?: Record<string, number>;
  createdAt: string;
  updatedAt: string;
  batchId: string | null;
  batchIds?: string[];
};
export type McqExamSummary = Omit<McqExam, "questions"> & {
  pending?: boolean;
  questionCount: number;
  totalMarks: number;
  participants: number;
  completedAttempts: number;
};
export type McqAttemptSummary = {
  id: string;
  examId: string;
  examTitle: string;
  kind?: McqExamKind;
  studentName: string;
  mobile: string;
  attemptNumber: number;
  startedAt: string;
  submittedAt: string;
  score: number;
  totalMarks: number;
  totalTimeMs: number;
  timingUnverified?: boolean;
  batchId?: string | null;
  batchTitle?: string | null;
};
export type McqResult = McqAttemptSummary & {
  studentId?: string;
  questions: McqQuestion[];
  answers: number[];
  questionTimesMs: number[];
};
export type McqActiveAttempt = {
  id: string;
  studentId?: string;
  studentName: string;
  mobile: string;
  attemptNumber: number;
  questionCount: number;
  totalMarks: number;
  questionIndex: number;
  question: Omit<McqQuestion, "correctOptionIndex">;
  questions: Omit<McqQuestion, "correctOptionIndex">[];
  savedAnswers: number[];
  startedAt: string;
  questionStartedAt: string;
  serverNow: string;
};
export type McqStudentState =
  { status: "in-progress"; attempt: McqActiveAttempt } | { status: "submitted"; result: McqResult };
export type McqNamePrompt = { status: "name-required"; reason: "new" | "shared" | "unknown-id" };
export type McqRegistrationResult = McqStudentState | McqNamePrompt;
export type McqPublicExam = {
  kind: McqExamKind;
  questions: Omit<McqQuestion, "correctOptionIndex">[];
  batchId: string | null;
  batchTitle: string | null;
  title: string;
  questionCount: number;
  totalMarks: number;
  maxAttempts: number;
  status: McqExamStatus;
  state: McqStudentState | null;
};
export type McqStudentBatchProgress = {
  id: string;
  title: string;
  progress: Record<McqExamKind, { completed: number; total: number }>;
};
export type McqStudentSummary = {
  mobile: string;
  name: string;
  completedAttempts: number;
  lastActivity: string;
  batches: McqStudentBatchProgress[];
};
export type McqStudentsPage = { items: McqStudentSummary[]; total: number; page: number };
export type McqStudentContact = { mobile: string; name: string; oldMobiles: string[]; shared?: boolean };
export type McqStudentUpdate = { currentMobile: string; currentName: string; mobile: string; name: string };
export type McqStudentResult = McqAttemptSummary & { kind: McqExamKind };
export type McqStudentReport = { mobile: string; name: string; results: McqStudentResult[] };
export type McqPublicStudentBatch = {
  id: string;
  title: string;
  quizzes: { id: string; title: string; kind: McqExamKind; status: McqExamStatus; participation: "completed" | "in-progress" | "not-started"; url: string }[];
};
export type McqResultsPage = { items: McqAttemptSummary[]; total: number; participants: number; page: number };
export type McqBatchOption = { imageUrl?: string | null; classDays?: number[]; startTime?: string | null; endTime?: string | null; timeFormat?: "12" | "24"; id: string; title: string; shortCode?: string; startDate?: string | null; endDate?: string | null; studentFee?: number | null; courseTitle?: string | null; courseDescription?: string | null; courseDuration?: string | null; displayBatchSize?: string | null };
export type McqBatchStudents = {
  available: Record<McqExamKind, number>;
  published: Record<McqExamKind, number>;
  students: { id: string; name: string; mobile: string; completed: Record<McqExamKind, number> }[];
};
export type McqBatch = McqBatchOption & { createdAt: string; updatedAt: string };
export type McqBatchSummary = McqBatch & {
  pending?: boolean;
  quizCount: number;
  questionCount: number;
  students: number;
  completedAttempts: number;
  topStudent?: { name: string; average: number } | null;
};
export type McqBatchesPage = { items: McqBatchSummary[]; total: number; unassigned: number; page: number };
export type McqQuizOption = {
  id: string;
  title: string;
  slug: string;
  shortCode?: string;
  shareAlias?: string;
  batchLinkNumbers?: Record<string, number>;
  status: McqExamStatus;
  batchId: string | null;
  batchIds?: string[];
  kind?: McqExamKind;
};
export const MCQ_CHOICE_PAGE_SIZE = 10;
export type McqChoiceFilters = { kind: McqExamKind; page: number; q?: string };
export type McqChoicePage = {
  items: { id: string; title: string; status: McqExamStatus; batchIds: string[] }[];
  total: number;
  page: number;
};
export type McqQuestionBankItem = { examId: string; examTitle: string; status: McqExamStatus; question: McqQuestion };
export type McqQuestionBankPage = { items: McqQuestionBankItem[]; total: number; page: number };
export type McqDashboardSummary = {
  batches: number;
  questions: number;
  students: number;
  completedAttempts: number;
  latestResult: McqAttemptSummary | null;
  practiceStudents?: number;
  monthlyStudents?: number;
  workbookStudents?: number;
  bestPractice?: { title: string; average: number } | null;
  worstPractice?: { title: string; average: number } | null;
  bestMonthly?: { title: string; average: number } | null;
  worstMonthly?: { title: string; average: number } | null;
  bestWorkbook?: { title: string; average: number } | null;
  worstWorkbook?: { title: string; average: number } | null;
  topBatches: { id: string; title: string; average: number; students: number }[];
};
export type McqResultFilters = {
  id?: string;
  batchId?: string;
  q?: string;
  from?: string;
  to?: string;
  page: number;
  sort?: McqNameSort;
};
export type McqExamListFilters = { page: number; batchId?: string; kind?: McqExamKind; sort?: McqNameSort };
export type McqBankFilters = { id?: string; excludeId?: string; status?: McqExamStatus; q?: string; page: number };

// Attempts saved before configurable marks used one mark per question.
export const mcqQuestionMarks = (question: { marks?: number }) => question.marks ?? 1;
export const mcqTotalMarks = (questions: { marks?: number }[]) =>
  questions.reduce((total, question) => total + Math.round(mcqQuestionMarks(question) * 100), 0) / 100;
// Exam definitions without marks adopt the new default for future attempts.
export const mcqExamQuestions = (questions: McqQuestion[]): McqQuestion[] =>
  questions.map((question) => ({ ...question, marks: question.marks ?? DEFAULT_MCQ_MARKS }));

export class McqExamError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function normalizeMcqMobile(value: unknown) {
  if (typeof value !== "string" || value.length > 40 || !/^[+\d\s().\-০-৯]+$/u.test(value)) return null;
  let digits = value.replace(/[০-৯]/gu, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit))).replace(/\D/g, "");
  if (digits.startsWith("00880")) digits = digits.slice(2);
  if (/^8801\d{9}$/.test(digits)) digits = digits.slice(2);
  return /^\d{8,15}$/.test(digits) ? digits : null;
}

export function validateMcqExam(value: unknown): McqExamInput {
  if (!value || typeof value !== "object") throw new McqExamError(400, "Provide examination details.");
  const input = value as Record<string, unknown>;
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const maxAttempts = input.maxAttempts ?? DEFAULT_MCQ_ATTEMPTS;
  const status = input.status ?? "running";
  const batchId = input.batchId;
  const kind = input.kind ?? "practice";
  if (!isMcqExamKind(kind)) throw new McqExamError(400, "Select a valid assessment type.");
  if (!title || title.length > 240) throw new McqExamError(400, "Enter an exam title of up to 240 characters.");
  if (typeof maxAttempts !== "number" || !Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 100)
    throw new McqExamError(400, "Maximum attempts must be between 1 and 100.");
  if (status !== "draft" && status !== "running" && status !== "closed")
    throw new McqExamError(400, "Select a valid quiz status.");
  if (
    batchId !== undefined &&
    batchId !== null &&
    (typeof batchId !== "string" || !batchId.trim() || batchId.length > 128)
  )
    throw new McqExamError(400, "Select a valid batch.");
  if (
    !Array.isArray(input.questions) ||
    (status !== "draft" && !input.questions.length) ||
    input.questions.length > MAX_MCQ_QUESTIONS
  )
    throw new McqExamError(
      400,
      status === "draft" ? `Add up to ${MAX_MCQ_QUESTIONS} questions.` : `Add 1–${MAX_MCQ_QUESTIONS} questions.`,
    );
  const ids = new Set<string>();
  const questions = input.questions.map((item: unknown, index) => {
    if (!item || typeof item !== "object") throw new McqExamError(400, `Question ${index + 1} is invalid.`);
    const row = item as Record<string, unknown>;
    const id = typeof row.id === "string" ? row.id.trim() : "";
    const question = typeof row.question === "string" ? row.question.trim() : "";
    if (!id || id.length > 128 || ids.has(id) || !question || question.length > 4000)
      throw new McqExamError(
        400,
        `Question ${index + 1} needs a unique ID and question text (up to 4,000 characters).`,
      );
    ids.add(id);
    if (!Array.isArray(row.options) || ![3, 4].includes(row.options.length))
      throw new McqExamError(400, `Question ${index + 1} must have 3 or 4 options.`);
    const options = row.options.map((option) => (typeof option === "string" ? option.trim() : ""));
    if (options.some((option) => !option || option.length > 1000) || new Set(options).size !== options.length)
      throw new McqExamError(400, `Question ${index + 1} needs distinct, non-empty options (up to 1,000 characters).`);
    const correctOptionIndex = row.correctOptionIndex;
    if (
      typeof correctOptionIndex !== "number" ||
      !Number.isInteger(correctOptionIndex) ||
      correctOptionIndex < 0 ||
      correctOptionIndex >= options.length
    )
      throw new McqExamError(400, `Select the correct answer for question ${index + 1}.`);
    const marks = row.marks === undefined ? DEFAULT_MCQ_MARKS : row.marks;
    if (
      typeof marks !== "number" ||
      !Number.isFinite(marks) ||
      marks < 0.01 ||
      marks > 100 ||
      Math.round(marks * 100) / 100 !== marks
    )
      throw new McqExamError(
        400,
        `Question ${index + 1} marks must be between 0.01 and 100, with up to two decimal places.`,
      );
    return { id, question, options, correctOptionIndex, marks };
  });
  return {
    title,
    kind,
    maxAttempts,
    status,
    questions,
    ...(batchId === undefined ? {} : { batchId: batchId === null ? null : batchId.trim() }),
  };
}

export function mcqDuration(milliseconds: number) {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(seconds / 3600);
  return `${hours ? `${hours}h ` : ""}${Math.floor((seconds % 3600) / 60)}m ${seconds % 60}s`;
}

export const mcqDate = (value: string) => new Date(value).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" });

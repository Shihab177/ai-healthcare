/**
 * API contract for the AI features (readme §4.8–4.15).
 * The backend lives in a separate project and must return these shapes.
 * Every success response is wrapped as `{ data: T }`, every error as
 * `{ error: { code, message, details? } }`. See docs/backend-api-prompt.md.
 */

/** Text the server sends in both languages; the app shows one by the user's setting. */
export type Localized = { bn: string; en: string };

export type Specialty = { slug: string; nameEn: string; nameBn: string };

export type EmergencyGuidance = {
  isEmergency: true;
  matched: { id: string; label: Localized }[];
  message: Localized;
  supportMessage?: Localized;
  hotline: string;
};

// ───────── 4.8 Symptom triage ─────────

export type Urgency = 'EMERGENCY' | 'WITHIN_24_HOURS' | 'WITHIN_A_WEEK' | 'ROUTINE';

export type TriageRequest = {
  symptoms: string;
  durationDays?: number;
  /** 1–10 */
  severity?: number;
  age?: number;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  isPregnant?: boolean;
  /** answers to the previous round's clarifyingQuestions */
  followUpAnswers?: { question: string; answer: string }[];
};

export type TriageResponse = {
  sessionId: string;
  /** RULES = matched an emergency rule, no AI call was made */
  source: 'RULES' | 'AI';
  urgency: Urgency;
  emergency: EmergencyGuidance | null;
  needsMoreInfo: boolean;
  clarifyingQuestions: Localized[];
  specialty: Specialty | null;
  reason: Localized | null;
  warningSigns: Localized[];
  disclaimer: Localized;
};

// ───────── 4.9 Drug interaction & allergy check ─────────

export type FindingSeverity = 'MINOR' | 'MODERATE' | 'MAJOR' | 'CONTRAINDICATED';

export type DrugCheckRequest = {
  medicines: string[];
  includeMyMedications: boolean;
  explain: boolean;
  language: 'bn' | 'en';
};

export type DrugFinding = {
  id: string;
  type: 'INTERACTION' | 'ALLERGY' | 'DUPLICATE';
  severity: FindingSeverity;
  medicines: string[];
  /** from the licensed drug database / allergy record, never AI-generated */
  description: string;
  source: string;
  /** plain-language explanation (AI), only when explain = true */
  explanation: string | null;
};

export type DrugCheckResponse = {
  checked: { input: string; genericName: string; brand: string | null }[];
  /** names we could not identify: shown as "could not check", never as safe */
  couldNotCheck: string[];
  findings: DrugFinding[];
  noIssuesFound: boolean;
  summary: string | null;
  advice: Localized;
  disclaimer: Localized;
};

// ───────── 4.10 Medicine guide ─────────

export type MedicineBrand = {
  id: string;
  brandName: string;
  strength: string | null;
  dosageForm: string | null;
  manufacturer: string | null;
};

export type MedicineSearchResponse = {
  brands: (MedicineBrand & { generic: { id: string; name: string } })[];
  /** generics whose name matches, plus the generic of every matched brand */
  generics: { id: string; name: string; drugClass: string | null }[];
};

export type MedicineGuide = {
  usedFor: string[];
  howToTake: string[];
  commonSideEffects: string[];
  seriousWarnings: string[];
  doNotTakeIf: string[];
  storage: string[];
  sourceIncomplete: boolean;
};

export type MedicineGuideResponse = {
  generic: { id: string; name: string; drugClass: string | null };
  commonBrands: MedicineBrand[];
  /** false when no clinician-reviewed source exists: no AI text is generated then */
  available: boolean;
  message: Localized | null;
  language: 'bn' | 'en';
  guide: MedicineGuide | null;
  source: { name: string; reviewedAt: string; version: number } | null;
  disclaimer: Localized;
};

// ───────── 4.11 Pre-consultation intake ─────────

export type AnswerValue = string | number | boolean | string[];
export type IntakeAnswers = Record<string, AnswerValue>;

export type IntakeQuestion = {
  id: string;
  type: 'text' | 'number' | 'boolean' | 'choice' | 'multi';
  label: Localized;
  required: boolean;
  options?: { value: string; label: Localized }[];
};

export type IntakeQuestionsResponse = {
  questions: IntakeQuestion[];
  /** values from the patient's profile, to confirm or edit */
  prefill: IntakeAnswers;
};

export type IntakeForm = {
  id: string;
  appointmentId: string;
  status: 'DRAFT' | 'SUBMITTED';
  answers: IntakeAnswers;
  submittedAt: string | null;
  updatedAt: string;
};

export type SubmitIntakeResponse = {
  id: string;
  status: 'SUBMITTED';
  submittedAt: string;
  emergency: EmergencyGuidance | null;
};

// ───────── 4.12 After-visit summary ─────────

export type AfterVisitSummary = {
  id: string;
  appointmentId: string;
  language: 'bn' | 'en';
  status: 'RELEASED';
  content: {
    overview: string;
    medicines: { name: string; howToTake: string; duration: string; notes: string }[];
    testsToDo: string[];
    followUp: string;
    warningSigns: string[];
    otherAdvice: string[];
  };
  releasedAt: string;
  label: Localized;
  disclaimer: Localized;
};

// ───────── 4.13 Smart doctor matching ─────────

export type MatchRequest = {
  /** free text, e.g. "বাচ্চার ৩ দিন ধরে জ্বর" */
  need?: string;
  specialtySlug?: string;
  district?: string;
  maxFee?: number;
  type?: 'ONLINE' | 'IN_PERSON';
  language?: 'bn' | 'en';
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  limit?: number;
};

export type MatchedDoctor = {
  doctorId: string;
  name: string;
  specialties: Specialty[];
  hospital: string | null;
  district: string | null;
  consultationFee: number;
  offersOnline: boolean;
  offersInPerson: boolean;
  rating: { average: number; count: number };
  nextAvailableAt: string | null;
  whySuggested: Localized[];
};

export type MatchResponse = {
  specialty: (Specialty & { source: 'REQUEST' | 'AI' }) | null;
  results: MatchedDoctor[];
};

// ───────── 4.15 Reviews ─────────

export type CreateReviewRequest = { appointmentId: string; rating: number; comment?: string };

export type MyReview = {
  id: string;
  appointmentId: string;
  rating: number;
  comment: string | null;
  /** PENDING = waiting for an admin check */
  status: 'PUBLISHED' | 'PENDING' | 'HIDDEN';
  createdAt: string;
};

export type CreateReviewResponse = { review: MyReview; message: Localized };

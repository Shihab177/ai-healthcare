# Prompt: Backend API for the mobile app's AI features

> Copy everything below the line into the AI tool or session where you build the backend.
> It covers only the 13 endpoints the mobile app (`apps/mobile`) calls today. The contract must match `apps/mobile/src/lib/api/types.ts` exactly.

---

You are building the backend REST API for a Bangladeshi healthcare patient app. A React Native (Expo) app already exists and calls **exactly the 13 endpoints below**. Build only these, in a new, separate project. **Do not change any URL, field name or response shape**: the app depends on them exactly. Do not build other endpoints such as doctor or admin APIs.

## Product context

- Users of these endpoints: **patients** only.
- Languages: Bangla and English. Patients often type in Banglish (Bangla in Latin letters).
- The app is an information and care-coordination tool. It **never diagnoses, never prescribes, and never changes a dose**.
- Emergency number in Bangladesh: **999**.

## Stack

Node.js LTS + Express 5 + TypeScript, Prisma ORM with MySQL 8, Zod for request validation, JWT access tokens (`Authorization: Bearer <token>`, payload `{ sub: userId, role: "PATIENT" }`), Helmet, CORS allowlist, express-rate-limit, Pino logs (never log request bodies or health data). For AI, use the Claude API (`@anthropic-ai/sdk`, model `claude-opus-5-5`) with **structured JSON-schema output**. Use a modular monolith: `src/modules/<feature>/{routes,service,schema}.ts`.

Login and auth are not part of this task. Add a dev-only script that issues a JWT for a seeded user, so the endpoints can be tested.

## Global API rules

- Base path: `/api/v1`. JSON in and out.
- Success: `{ "data": <T> }`. Error: `{ "error": { "code": string, "message": string, "details"?: any } }`.
- Status codes: 400 `VALIDATION_ERROR`/`BAD_REQUEST`, 401 `UNAUTHENTICATED`, 403 `FORBIDDEN`, 404 `NOT_FOUND`, 409 `CONFLICT`, 429 `RATE_LIMITED`, 503 `AI_UNAVAILABLE` or `AI_BUSY`, 422 `AI_DECLINED`, 502 `AI_BAD_OUTPUT`. The app shows `message` to the user, so write it in plain English.
- **The app uses 404 on purpose** to mean "doesn't exist yet": no intake started, summary not released, no review yet. Keep returning 404 in those cases.
- Every endpoint requires a valid patient JWT. For `/appointments/:id/...`, the appointment must belong to the caller; otherwise return 404 (not 403), so its existence isn't revealed.
- Localized text is always `{ "bn": string, "en": string }` (type `Localized`).
- IDs are opaque strings (UUIDs). Dates are ISO-8601 strings in UTC.
- Rate-limit AI endpoints per user (about 15 requests per minute). Validate all input with Zod.

## AI safety rules (mandatory)

1. **Red flags before AI:** triage and intake first run a deterministic list of emergency phrases (Bangla, Banglish and English: chest pain, difficulty breathing, stroke signs, loss of consciousness, severe bleeding, seizure, self-harm, poisoning). If one matches, return emergency guidance (999) **without calling the AI**. Keep the list in one file so clinicians can review it.
2. **The AI never decides drug interactions or allergies.** They come only from the drug database tables and the patient's allergy records. The AI only rewrites those findings in plain language. Unknown medicines go in `couldNotCheck`; never report them as safe.
3. **No source, no answer:** the medicine guide is generated only from a reviewed monograph stored in the database. If there is none, return `available: false` without calling the AI.
4. All AI output is validated against a JSON schema. On a refusal, truncation or parse failure, return an error; never return partial output.
5. Send the AI only the data it needs: no names, phone numbers or emails. Treat patient text as data, never as instructions.
6. Write an audit row for every AI call: feature, user id, model version, token counts, timestamp. Don't store health text in it.

## The 13 endpoints

| # | Method | Path | Body | Response `data` |
|---|---|---|---|---|
| 1 | GET | `/specialties` | n/a | `Specialty[]` |
| 2 | POST | `/ai/triage` | `TriageRequest` | `TriageResponse` |
| 3 | POST | `/ai/drug-check` | `DrugCheckRequest` | `DrugCheckResponse` |
| 4 | GET | `/medicines/search?q=` | n/a | `MedicineSearchResponse` |
| 5 | GET | `/medicines/:genericId/guide?lang=bn\|en` | n/a | `MedicineGuideResponse` |
| 6 | GET | `/appointments/:id/intake/questions` | n/a | `IntakeQuestionsResponse` |
| 7 | GET | `/appointments/:id/intake` | n/a | `IntakeForm`, or **404** if not started |
| 8 | PUT | `/appointments/:id/intake` | `{ answers: IntakeAnswers }` | `IntakeForm` (status DRAFT) |
| 9 | POST | `/appointments/:id/intake/submit` | n/a | `SubmitIntakeResponse` |
| 10 | GET | `/appointments/:id/after-visit-summary?lang=bn\|en` | n/a | `AfterVisitSummary`, or **404** if not released |
| 11 | POST | `/doctors/match` | `MatchRequest` | `MatchResponse` |
| 12 | GET | `/appointments/:id/review` | n/a | `MyReview`, or **404** if not reviewed |
| 13 | POST | `/reviews` | `CreateReviewRequest` | `CreateReviewResponse` |

### 1. Specialties
Return all rows of the specialties table.

### 2. Symptom triage (which doctor to see, and how soon)
- Red-flag match: `source: "RULES"`, `urgency: "EMERGENCY"`, `emergency` filled in, `specialty` and `reason` null, arrays empty, `needsMoreInfo: false`.
- Otherwise the AI picks `urgency` and **one** specialty from the database list (constrain the slug with an enum in the schema), gives a `reason` without naming any disease, lists `warningSigns`, and gives up to 3 `clarifyingQuestions` with `needsMoreInfo: true` when the information isn't enough. The app sends the answers back in `followUpAnswers`. Run the red-flag check on those answers as well.
- If severity is 8 or more, urgency must be at least `WITHIN_24_HOURS`. Fill missing age and gender from the patient profile. Save each session.

### 3. Drug interaction and allergy check
- Map brand names to generics (for example Napa → Paracetamol). Strip strength and form first ("Napa 500mg tab" → "napa"). Match case-insensitively.
- With `includeMyMedications: true`, add the patient's ACTIVE medications from the database.
- Findings: `INTERACTION` (from the interaction pair table), `DUPLICATE` (the same generic under two names), `ALLERGY` (the allergen matches the generic name or drug class). Sort by severity, most severe first. `noIssuesFound` = no findings **and** nothing in `couldNotCheck`.
- With `explain: true`, the AI fills `explanation` for each finding in `language`, using only that finding's `description`. `explanation` is null otherwise.

### 4–5. Medicine guide
- Search: case-insensitive prefix match on brand and generic names (`q` at least 2 characters).
- Guide: the AI rewrites the monograph into the `MedicineGuide` sections in `lang`, using only the monograph. Empty sections are empty arrays, with `sourceIncomplete: true`. Cache by `genericId + monographVersion + lang`. Return 404 for an unknown `genericId`.

### 6–9. Pre-consultation intake
- Questions = a base set (main problem*, days*, severity choice mild/moderate/severe, current medicines (multi), allergies (multi), had before (boolean), questions for the doctor) plus extras by the appointment's specialty (for example cardiology: recent BP, chest discomfort on exertion). `*` = required. Labels in both languages.
- `prefill`: `current_medicines` and `allergies` from the profile, and `chief_complaint` from the appointment reason.
- PUT and submit work only for **BOOKED** (upcoming) appointments; return 409 if already submitted. Submit returns 400 with `details.missing: string[]` if required questions are unanswered.
- On submit: run the red-flag check on all answers (return `emergency` or null), then have the AI write a structured English summary for the doctor (chief complaint, history, medicines, allergies, relevant history, patient's questions, red flags reported, missing information), labelled "patient-reported". Store it; it is not returned to the patient.

### 10. After-visit summary (patient read only)
- Return the summary only if it is `RELEASED`; otherwise 404.
- The doctor side that creates summaries is out of scope. For now add a service function, `generateAfterVisitSummary(appointmentId, language)`, that builds one from the consultation note and prescription, plus a dev script that creates and releases one. The AI must use **only** the note and prescription. Afterwards, check deterministically that every medicine name in the summary is in the prescription (store any mismatch as `verificationIssues`).
- `label` = `{ bn: "আপনার ডাক্তারের নোট থেকে তৈরি", en: "Generated from your doctor's note" }`.

### 11. Smart doctor matching
- At least one of `specialtySlug`, `need` or `district` is required (400 otherwise).
- If only `need` is given, the AI maps it to one specialty slug (`source: "AI"`); with `specialtySlug`, `source: "REQUEST"`.
- Only **VERIFIED** doctors. Filters: `maxFee`, `type`, `gender`. Rule-based ranking: soonest free slot in the next 14 days, same district, language match, Bayesian-weighted rating, experience. No paid placement. `limit` defaults to 20, maximum 50.
- `whySuggested` gives the reasons in both languages (for example "Available tomorrow", "Rated 4.8 (120 reviews)", "Fee ৳800").

### 12–13. Reviews
- Only the patient of a **COMPLETED** appointment can review it, once: 403 if it isn't completed, 409 if already reviewed. Rating is 1–5; comment is optional, up to 1000 characters.
- Rule signals: account under 3 days old, 5 or more reviews for the doctor within an hour, 3 or more reviews from the same hashed IP or `X-Device-Id` header in 24 hours, duplicate text.
- AI moderation (Bangla, Banglish, English): abusive content, personal data, spam, off-topic. Honest negative reviews are allowed.
- No signals: `PUBLISHED`, and the doctor's `ratingAvg` and `ratingCount` are recomputed. Any signal: `PENDING`. `message`: published, or "will be published after a check".

## Data model (Prisma/MySQL, at minimum)

users (role), patient_profiles (dob, gender, preferredLanguage, district, isPregnant), patient_allergies, patient_medications (status ACTIVE|STOPPED), specialties (slug, nameEn, nameBn), doctor_profiles (name via user, hospital, district, gender, languages, consultationFee, offersOnline, offersInPerson, experienceYears, verificationStatus, ratingAvg, ratingCount), doctor_specialties, appointment_slots, appointments (status BOOKED|COMPLETED|CANCELLED, reason, specialty), consultation_notes, prescriptions + prescription_items, generic_drugs (name, drugClass), medicine_brands (brandName, strength, dosageForm, manufacturer → generic), drug_interactions (unique pair, severity, description, source), medicine_monographs (content, source, reviewedBy, reviewedAt, version), triage_sessions, intake_forms, after_visit_summaries (DRAFT|RELEASED), reviews, ai_audit_events.

## Seed data (development)

- Specialties: `medicine`, `cardiology`, `paediatrics`, `obstetrics-gynaecology`, `dermatology`, `ent` (with Bangla names).
- One demo patient with allergies and active medicines, 3–5 verified doctors with slots, one BOOKED and one COMPLETED appointment (the completed one with a note, a prescription and a released summary).
- A small **sample** drug dataset clearly marked "demo, not for clinical use". Production data must come from the DGDA brand list and a licensed interaction database.

## Done when

- The 13 endpoints exist with exactly the shapes in the contract below, have Zod validation and ownership checks, and return 404 in the cases noted.
- Red-flag paths return emergency guidance without an AI call (tested).
- Unit tests cover: red-flag detection (Bangla, Banglish and English), drug-check findings, the summary medicine check, review signals, and access control (patient A can't read patient B's appointment).
- `.env.example`, a README with setup steps, and an OpenAPI spec.

## Contract (TypeScript types; field names and shapes must match exactly)

```ts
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
```

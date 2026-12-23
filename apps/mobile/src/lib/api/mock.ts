/**
 * Demo implementations of the AI feature endpoints, used while
 * EXPO_PUBLIC_API_URL is not set. Same shapes as the real API (./types).
 *
 * ⚠️ DEMO DATA ONLY: the drug and medicine content below is a tiny sample to
 * exercise the UI. It is not a clinical reference.
 */
import { appointmentsStore, bookingDays, slotsFor } from '@/lib/appointments-store';
import { currentMedicalInfo, currentMedications } from '@/lib/auth-store';
import { doctors } from '@/lib/mock-data';
import { detectEmergency } from '@/lib/red-flags';

import { ApiError } from './client';
import type {
  AfterVisitSummary,
  CreateReviewRequest,
  CreateReviewResponse,
  DrugCheckRequest,
  DrugCheckResponse,
  DrugFinding,
  IntakeAnswers,
  IntakeForm,
  IntakeQuestion,
  IntakeQuestionsResponse,
  Localized,
  MatchRequest,
  MatchResponse,
  MedicineGuideResponse,
  MedicineSearchResponse,
  MyReview,
  Specialty,
  SubmitIntakeResponse,
  TriageRequest,
  TriageResponse,
  Urgency,
} from './types';

const wait = (ms = 700) => new Promise((r) => setTimeout(r, ms));
const notFound = (what: string) => new ApiError(404, 'NOT_FOUND', `${what} not found`);

const DISCLAIMER: Localized = {
  bn: 'এটি সাধারণ তথ্য, ডাক্তারের পরামর্শের বিকল্প নয়। জরুরি অবস্থায় ৯৯৯-এ কল করুন বা নিকটস্থ হাসপাতালে যান।',
  en: "This is general information, not a substitute for a doctor's advice. In an emergency call 999 or go to the nearest hospital.",
};

// ───────── specialties ─────────

export const SPECIALTIES: Specialty[] = [
  { slug: 'medicine', nameEn: 'General medicine', nameBn: 'মেডিসিন' },
  { slug: 'cardiology', nameEn: 'Cardiology', nameBn: 'হৃদরোগ' },
  { slug: 'paediatrics', nameEn: 'Pediatrics', nameBn: 'শিশু রোগ' },
  { slug: 'obstetrics-gynaecology', nameEn: 'Gynecology', nameBn: 'স্ত্রী ও প্রসূতি রোগ' },
  { slug: 'dermatology', nameEn: 'Dermatology', nameBn: 'চর্ম রোগ' },
  { slug: 'ent', nameEn: 'ENT', nameBn: 'নাক, কান ও গলা' },
];

/** mock-data doctors use display names; map them to slugs */
const slugOfDoctorSpecialty: Record<string, string> = {
  'General medicine': 'medicine',
  Cardiology: 'cardiology',
  Pediatrics: 'paediatrics',
  Gynecology: 'obstetrics-gynaecology',
  Dermatology: 'dermatology',
  ENT: 'ent',
};

export async function getSpecialties() {
  await wait(200);
  return SPECIALTIES;
}

// ───────── 4.8 triage ─────────

const KEYWORDS: [string, string[]][] = [
  ['paediatrics', ['child', 'baby', 'son', 'daughter', 'baccha', 'bachcha', 'শিশু', 'বাচ্চা', 'ছেলে', 'মেয়ে']],
  ['obstetrics-gynaecology', ['pregnan', 'period', 'menstrual', 'masik', 'মাসিক', 'গর্ভ']],
  ['dermatology', ['skin', 'rash', 'itch', 'acne', 'chulkani', 'চুলকানি', 'চামড়া', 'ব্রণ']],
  ['ent', ['ear', 'nose', 'throat', 'tonsil', 'kan', 'gola', 'কান', 'গলা', 'নাক']],
  ['cardiology', ['heart', 'palpitation', 'blood pressure', 'bp ', 'বুক ধড়ফড়', 'প্রেশার']],
];

export async function triage(input: TriageRequest): Promise<TriageResponse> {
  await wait(1200);
  const texts = [input.symptoms, ...(input.followUpAnswers?.map((a) => a.answer) ?? [])];
  const emergency = detectEmergency(texts);
  const base = { sessionId: `tri_${Date.now().toString(36)}`, disclaimer: DISCLAIMER };
  if (emergency) {
    return { ...base, source: 'RULES', urgency: 'EMERGENCY', emergency, needsMoreInfo: false, clarifyingQuestions: [], specialty: null, reason: null, warningSigns: [] };
  }

  const text = texts.join(' ').toLowerCase();
  const slug = KEYWORDS.find(([, words]) => words.some((w) => text.includes(w)))?.[0] ?? 'medicine';
  const specialty = SPECIALTIES.find((s) => s.slug === slug)!;
  const urgency: Urgency =
    (input.severity ?? 0) >= 8 ? 'WITHIN_24_HOURS' : (input.durationDays ?? 0) > 14 ? 'WITHIN_A_WEEK' : 'ROUTINE';
  const needsMoreInfo = input.symptoms.trim().length < 25 && !input.followUpAnswers?.length;

  return {
    ...base,
    source: 'AI',
    urgency,
    emergency: null,
    needsMoreInfo,
    clarifyingQuestions: needsMoreInfo
      ? [
          { bn: 'সমস্যাটি ঠিক কোথায় এবং কেমন লাগছে?', en: 'Where exactly is the problem and how does it feel?' },
          { bn: 'জ্বর, বমি বা অন্য কোনো সমস্যা আছে?', en: 'Do you also have fever, vomiting or anything else?' },
        ]
      : [],
    specialty,
    reason: {
      bn: `আপনার বর্ণনা অনুযায়ী একজন ${specialty.nameBn} বিশেষজ্ঞ দেখানো ভালো হবে। (ডেমো ফলাফল)`,
      en: `Based on what you described, a ${specialty.nameEn} doctor is a good first choice. (Demo result)`,
    },
    warningSigns: [
      { bn: 'শ্বাসকষ্ট বা বুকে ব্যথা শুরু হলে', en: 'Difficulty breathing or chest pain' },
      { bn: 'হঠাৎ অজ্ঞান হয়ে গেলে বা খুব দুর্বল লাগলে', en: 'Fainting or sudden severe weakness' },
    ],
  };
}

// ───────── 4.9 drug check / 4.10 medicine guide: demo drug data ─────────

type Generic = { id: string; name: string; drugClass: string | null };
const GENERICS: Generic[] = [
  { id: 'g-paracetamol', name: 'Paracetamol', drugClass: 'Analgesic' },
  { id: 'g-omeprazole', name: 'Omeprazole', drugClass: 'Proton pump inhibitor' },
  { id: 'g-aspirin', name: 'Aspirin', drugClass: 'NSAID' },
  { id: 'g-warfarin', name: 'Warfarin', drugClass: 'Anticoagulant' },
  { id: 'g-amoxicillin', name: 'Amoxicillin', drugClass: 'Penicillin' },
  { id: 'g-metformin', name: 'Metformin', drugClass: 'Biguanide' },
  { id: 'g-amlodipine', name: 'Amlodipine', drugClass: 'Calcium channel blocker' },
  { id: 'g-atorvastatin', name: 'Atorvastatin', drugClass: 'Statin' },
];
const BRANDS = [
  { id: 'b-napa', brandName: 'Napa', strength: '500 mg', dosageForm: 'Tablet', manufacturer: 'Beximco', genericId: 'g-paracetamol' },
  { id: 'b-ace', brandName: 'Ace', strength: '500 mg', dosageForm: 'Tablet', manufacturer: 'Square', genericId: 'g-paracetamol' },
  { id: 'b-seclo', brandName: 'Seclo', strength: '20 mg', dosageForm: 'Capsule', manufacturer: 'Square', genericId: 'g-omeprazole' },
  { id: 'b-losectil', brandName: 'Losectil', strength: '20 mg', dosageForm: 'Capsule', manufacturer: 'Eskayef', genericId: 'g-omeprazole' },
  { id: 'b-ecosprin', brandName: 'Ecosprin', strength: '75 mg', dosageForm: 'Tablet', manufacturer: 'ACI', genericId: 'g-aspirin' },
  { id: 'b-moxacil', brandName: 'Moxacil', strength: '500 mg', dosageForm: 'Capsule', manufacturer: 'Square', genericId: 'g-amoxicillin' },
];
const INTERACTIONS = [
  {
    id: 'ix1',
    a: 'g-aspirin',
    b: 'g-warfarin',
    severity: 'MAJOR' as const,
    description: 'Taking these together increases the risk of bleeding.',
  },
];
/** allergies saved in the patient's medical info */
const patientAllergies = () => currentMedicalInfo().allergies;
const DEMO_SOURCE = 'Demo data, not for clinical use';

const cleanName = (n: string) =>
  n.replace(/\d+(\.\d+)?\s*(mg|mcg|g|ml)\b/gi, '').replace(/\b(tab|tablet|cap|capsule|syrup)\b\.?/gi, '').trim().toLowerCase();

function resolve(input: string) {
  const name = cleanName(input);
  const brand = BRANDS.find((b) => b.brandName.toLowerCase() === name);
  const generic = GENERICS.find((g) => g.id === brand?.genericId) ?? GENERICS.find((g) => g.name.toLowerCase() === name);
  return generic ? { input, generic, brand: brand?.brandName ?? null } : null;
}

export async function drugCheck(req: DrugCheckRequest): Promise<DrugCheckResponse> {
  await wait(1000);
  const names = [...new Set([...req.medicines, ...(req.includeMyMedications ? currentMedications().map((m) => m.name) : [])])];
  const resolved = names.map((n) => ({ n, r: resolve(n) }));
  const ok = resolved.flatMap(({ r }) => (r ? [r] : []));
  const couldNotCheck = resolved.filter(({ r }) => !r).map(({ n }) => n);
  const findings: DrugFinding[] = [];

  for (const ix of INTERACTIONS) {
    const a = ok.filter((r) => r.generic.id === ix.a);
    const b = ok.filter((r) => r.generic.id === ix.b);
    if (a.length && b.length) {
      findings.push({ id: ix.id, type: 'INTERACTION', severity: ix.severity, medicines: [...a, ...b].map((r) => r.input), description: ix.description, source: DEMO_SOURCE, explanation: null });
    }
  }
  const byGeneric = new Map<string, typeof ok>();
  ok.forEach((r) => byGeneric.set(r.generic.id, [...(byGeneric.get(r.generic.id) ?? []), r]));
  byGeneric.forEach((list, id) => {
    if (list.length > 1) {
      findings.push({ id: `dup-${id}`, type: 'DUPLICATE', severity: 'MAJOR', medicines: list.map((r) => r.input), description: `These contain the same ingredient (${list[0].generic.name}). Taking them together can mean a double dose.`, source: 'Brand–generic mapping', explanation: null });
    }
  });
  for (const allergen of patientAllergies()) {
    for (const r of ok) {
      if ([r.generic.name, r.generic.drugClass].some((x) => x?.toLowerCase().includes(allergen.toLowerCase()))) {
        findings.push({ id: `al-${r.generic.id}`, type: 'ALLERGY', severity: 'CONTRAINDICATED', medicines: [r.input], description: `Your profile lists an allergy to "${allergen}". ${r.input} contains ${r.generic.name} (${r.generic.drugClass}).`, source: 'Patient allergy record', explanation: null });
      }
    }
  }

  const order = { CONTRAINDICATED: 4, MAJOR: 3, MODERATE: 2, MINOR: 1 };
  findings.sort((x, y) => order[y.severity] - order[x.severity]);
  if (req.explain) {
    for (const f of findings) {
      f.explanation =
        req.language === 'bn'
          ? f.type === 'ALLERGY'
            ? 'আপনার এই ওষুধে এলার্জি থাকতে পারে। খাওয়ার আগে অবশ্যই ডাক্তারকে জানান।'
            : f.type === 'DUPLICATE'
              ? 'দুটি ওষুধে একই উপাদান আছে, একসাথে খেলে মাত্রা বেশি হয়ে যেতে পারে।'
              : 'এই ওষুধগুলো একসাথে খেলে রক্তপাতের ঝুঁকি বাড়ে। ডাক্তারের সাথে কথা বলুন।'
          : f.type === 'ALLERGY'
            ? 'You may be allergic to this medicine. Tell your doctor before taking it.'
            : f.type === 'DUPLICATE'
              ? 'Both medicines have the same ingredient, so taking both can mean too much of it.'
              : 'Together these raise the chance of bleeding. Talk to your doctor.';
    }
  }

  return {
    checked: ok.map((r) => ({ input: r.input, genericName: r.generic.name, brand: r.brand })),
    couldNotCheck,
    findings,
    noIssuesFound: findings.length === 0 && couldNotCheck.length === 0,
    summary: null,
    advice: {
      bn: 'কোনো ওষুধ বন্ধ বা পরিবর্তন করার আগে অবশ্যই আপনার ডাক্তার বা ফার্মাসিস্টের সাথে কথা বলুন।',
      en: 'Always talk to your doctor or pharmacist before stopping or changing any medicine.',
    },
    disclaimer: DISCLAIMER,
  };
}

export async function searchMedicines(q: string): Promise<MedicineSearchResponse> {
  await wait(300);
  const s = q.trim().toLowerCase();
  const brands = BRANDS.filter((b) => b.brandName.toLowerCase().startsWith(s));
  const genericIds = new Set(brands.map((b) => b.genericId));
  return {
    brands: brands.map((b) => {
      const g = GENERICS.find((x) => x.id === b.genericId)!;
      return { id: b.id, brandName: b.brandName, strength: b.strength, dosageForm: b.dosageForm, manufacturer: b.manufacturer, generic: { id: g.id, name: g.name } };
    }),
    // name matches, plus the generic behind each matched brand (e.g. "napa" → Paracetamol)
    generics: GENERICS.filter((g) => g.name.toLowerCase().startsWith(s) || genericIds.has(g.id)),
  };
}

export async function medicineGuide(genericId: string, language: 'bn' | 'en'): Promise<MedicineGuideResponse> {
  await wait(900);
  const g = GENERICS.find((x) => x.id === genericId);
  if (!g) throw notFound('Medicine');
  const base = {
    generic: g,
    commonBrands: BRANDS.filter((b) => b.genericId === g.id).map(({ genericId: _, ...b }) => b),
    language,
    disclaimer: DISCLAIMER,
  };
  if (g.id !== 'g-paracetamol') {
    return {
      ...base,
      available: false,
      message: {
        bn: 'এই ওষুধের জন্য যাচাই করা তথ্য এখনো আমাদের কাছে নেই। আপনার ডাক্তার বা ফার্মাসিস্টকে জিজ্ঞেস করুন।',
        en: "We don't have reviewed information for this medicine yet. Please ask your doctor or pharmacist.",
      },
      guide: null,
      source: null,
    };
  }
  const bn = language === 'bn';
  return {
    ...base,
    available: true,
    message: null,
    guide: {
      usedFor: bn ? ['জ্বর কমাতে', 'হালকা থেকে মাঝারি ব্যথায়'] : ['To bring down fever', 'For mild to moderate pain'],
      howToTake: bn
        ? ['প্রেসক্রিপশন বা প্যাকেটে লেখা মাত্রা অনুযায়ী খান', 'নির্দিষ্ট সময়ের আগে আবার খাবেন না']
        : ['Take the dose written on your prescription or the pack', 'Do not take the next dose earlier than directed'],
      commonSideEffects: bn ? ['ঠিক মাত্রায় খেলে সাধারণত পার্শ্বপ্রতিক্রিয়া কম হয়'] : ['Side effects are uncommon at the right dose'],
      seriousWarnings: bn
        ? ['বেশি মাত্রায় খেলে লিভারের ক্ষতি হতে পারে', 'একই উপাদানের অন্য ওষুধ একসাথে খাবেন না']
        : ['Too much can damage the liver', 'Do not take other medicines that contain paracetamol at the same time'],
      doNotTakeIf: bn ? ['লিভারের রোগ থাকলে আগে ডাক্তারকে জিজ্ঞেস করুন'] : ['Ask your doctor first if you have liver disease'],
      storage: bn ? ['শুকনো ও ঠান্ডা জায়গায় রাখুন, শিশুদের নাগালের বাইরে'] : ['Keep in a cool, dry place, out of reach of children'],
      sourceIncomplete: false,
    },
    source: { name: DEMO_SOURCE, reviewedAt: '2026-12-01T00:00:00Z', version: 1 },
  };
}

// ───────── 4.11 intake ─────────

const BASE_QUESTIONS: IntakeQuestion[] = [
  { id: 'chief_complaint', type: 'text', required: true, label: { bn: 'আপনার প্রধান সমস্যা কী?', en: 'What is your main problem?' } },
  { id: 'duration_days', type: 'number', required: true, label: { bn: 'কত দিন ধরে এই সমস্যা?', en: 'For how many days?' } },
  {
    id: 'severity',
    type: 'choice',
    required: false,
    label: { bn: 'কষ্ট কতটা?', en: 'How bad is it?' },
    options: [
      { value: 'mild', label: { bn: 'হালকা', en: 'Mild' } },
      { value: 'moderate', label: { bn: 'মাঝারি', en: 'Moderate' } },
      { value: 'severe', label: { bn: 'তীব্র', en: 'Severe' } },
    ],
  },
  { id: 'current_medicines', type: 'multi', required: false, label: { bn: 'এখন কোন কোন ওষুধ খাচ্ছেন?', en: 'Which medicines are you taking now?' } },
  { id: 'allergies', type: 'multi', required: false, label: { bn: 'কোনো ওষুধ বা খাবারে এলার্জি আছে?', en: 'Any medicine or food allergies?' } },
  { id: 'had_before', type: 'boolean', required: false, label: { bn: 'আগেও কি এই সমস্যা হয়েছিল?', en: 'Have you had this problem before?' } },
  { id: 'questions_for_doctor', type: 'text', required: false, label: { bn: 'ডাক্তারকে কী জিজ্ঞেস করতে চান?', en: 'What do you want to ask the doctor?' } },
];
const CARDIO_QUESTIONS: IntakeQuestion[] = [
  { id: 'bp_known', type: 'text', required: false, label: { bn: 'সাম্প্রতিক রক্তচাপ কত ছিল?', en: 'Your recent blood pressure reading?' } },
  { id: 'chest_on_exertion', type: 'boolean', required: false, label: { bn: 'হাঁটলে বা পরিশ্রমে বুকে অস্বস্তি হয়?', en: 'Chest discomfort on walking or exertion?' } },
];

const intakes = new Map<string, IntakeForm>();

function appointmentOrThrow(id: string) {
  const a = appointmentsStore.get().appointments.find((x) => x.id === id);
  if (!a) throw notFound('Appointment');
  return a;
}

export async function getIntakeQuestions(appointmentId: string): Promise<IntakeQuestionsResponse> {
  await wait(400);
  const a = appointmentOrThrow(appointmentId);
  const doctor = doctors.find((d) => d.id === a.doctorId);
  return {
    questions: [...BASE_QUESTIONS, ...(doctor?.specialty === 'Cardiology' ? CARDIO_QUESTIONS : [])],
    prefill: {
      current_medicines: currentMedications().map((m) => m.name),
      allergies: patientAllergies(),
      ...(a.reason ? { chief_complaint: a.reason } : {}),
    },
  };
}

export async function getIntake(appointmentId: string): Promise<IntakeForm> {
  await wait(300);
  appointmentOrThrow(appointmentId);
  const form = intakes.get(appointmentId);
  if (!form) throw notFound('Intake form');
  return form;
}

export async function saveIntake(appointmentId: string, answers: IntakeAnswers): Promise<IntakeForm> {
  await wait(400);
  appointmentOrThrow(appointmentId);
  const existing = intakes.get(appointmentId);
  if (existing?.status === 'SUBMITTED') throw new ApiError(409, 'CONFLICT', 'Intake already submitted');
  const form: IntakeForm = {
    id: existing?.id ?? `int_${Date.now().toString(36)}`,
    appointmentId,
    status: 'DRAFT',
    answers,
    submittedAt: null,
    updatedAt: new Date().toISOString(),
  };
  intakes.set(appointmentId, form);
  return form;
}

export async function submitIntake(appointmentId: string): Promise<SubmitIntakeResponse> {
  await wait(1200);
  const form = intakes.get(appointmentId);
  if (!form) throw notFound('Intake form');
  if (form.status === 'SUBMITTED') throw new ApiError(409, 'CONFLICT', 'Intake already submitted');
  const missing = BASE_QUESTIONS.filter((q) => q.required && (form.answers[q.id] === undefined || form.answers[q.id] === ''));
  if (missing.length) throw new ApiError(400, 'BAD_REQUEST', 'Please answer the required questions', { missing: missing.map((q) => q.id) });

  const submittedAt = new Date().toISOString();
  intakes.set(appointmentId, { ...form, status: 'SUBMITTED', submittedAt, updatedAt: submittedAt });
  const texts = Object.values(form.answers).flatMap((v) => (Array.isArray(v) ? v : [String(v)]));
  return { id: form.id, status: 'SUBMITTED', submittedAt, emergency: detectEmergency(texts) };
}

// ───────── 4.12 after-visit summary ─────────

export async function getAfterVisitSummary(appointmentId: string, language: 'bn' | 'en'): Promise<AfterVisitSummary> {
  await wait(500);
  const a = appointmentOrThrow(appointmentId);
  // demo: only the seeded past visit has a released summary
  if (a.status !== 'completed' || a.id !== 'apt_demo_past') throw notFound('After-visit summary');
  const bn = language === 'bn';
  return {
    id: 'avs_demo',
    appointmentId,
    language,
    status: 'RELEASED',
    releasedAt: a.startsAt,
    content: {
      overview: bn
        ? 'ডাক্তার আপনার জ্বর ও গলাব্যথা দেখেছেন। বিশ্রাম নিতে এবং নিচের ওষুধগুলো নিয়ম মেনে খেতে বলেছেন।'
        : 'The doctor checked your fever and sore throat, and asked you to rest and take the medicines below as directed.',
      medicines: [
        {
          name: 'Napa 500 mg',
          howToTake: bn ? 'জ্বর ১০০°F-এর বেশি হলে ১টি করে, দিনে সর্বোচ্চ ৩ বার' : '1 tablet when fever is above 100°F, up to 3 times a day',
          duration: bn ? '৫ দিন' : '5 days',
          notes: bn ? 'খাবারের পরে খান' : 'Take after food',
        },
      ],
      testsToDo: bn ? ['CBC (রক্ত পরীক্ষা)'] : ['CBC (blood test)'],
      followUp: bn ? '৭ দিন পর রিপোর্টসহ আবার দেখা করুন' : 'Come back in 7 days with the report',
      warningSigns: bn
        ? ['জ্বর ৩ দিনের বেশি থাকলে', 'শ্বাসকষ্ট হলে']
        : ['Fever lasting more than 3 days', 'Any difficulty breathing'],
      otherAdvice: bn ? ['প্রচুর পানি পান করুন'] : ['Drink plenty of water'],
    },
    label: { bn: 'আপনার ডাক্তারের নোট থেকে তৈরি', en: "Generated from your doctor's note" },
    disclaimer: DISCLAIMER,
  };
}

// ───────── 4.13 matching ─────────

export async function matchDoctors(req: MatchRequest): Promise<MatchResponse> {
  await wait(900);
  let slug = req.specialtySlug ?? null;
  let source: 'REQUEST' | 'AI' = 'REQUEST';
  if (!slug && req.need) {
    const text = req.need.toLowerCase();
    slug = KEYWORDS.find(([, words]) => words.some((w) => text.includes(w)))?.[0] ?? 'medicine';
    source = 'AI';
  }
  const specialty = slug ? SPECIALTIES.find((s) => s.slug === slug) ?? null : null;
  const days = bookingDays();

  const results = doctors
    .filter((d) => !slug || slugOfDoctorSpecialty[d.specialty] === slug)
    .filter((d) => req.maxFee === undefined || d.fee <= req.maxFee)
    .filter((d) => req.type !== 'ONLINE' || d.video)
    .map((d) => {
      const next = days.flatMap((day) => slotsFor(d.id, day)).find((s) => s.available)?.startsAt ?? null;
      const why: Localized[] = [];
      const sp = SPECIALTIES.find((s) => s.slug === slugOfDoctorSpecialty[d.specialty]);
      if (sp) why.push({ bn: sp.nameBn, en: sp.nameEn });
      if (next) {
        const inDays = Math.floor((new Date(next).getTime() - Date.now()) / 86_400_000);
        why.push(inDays < 1 ? { bn: 'আজই সময় আছে', en: 'Available today' } : { bn: `${inDays} দিনের মধ্যে সময় আছে`, en: `Available within ${inDays} days` });
      }
      if (d.reviews >= 5) why.push({ bn: `রেটিং ${d.rating} (${d.reviews} রিভিউ)`, en: `Rated ${d.rating} (${d.reviews} reviews)` });
      if (d.experienceYears >= 10) why.push({ bn: `${d.experienceYears} বছরের অভিজ্ঞতা`, en: `${d.experienceYears} years experience` });
      if (req.language === 'bn' && d.languages.includes('Bangla')) why.push({ bn: 'বাংলায় কথা বলেন', en: 'Speaks Bangla' });
      why.push({ bn: `ফি ৳${d.fee}`, en: `Fee ৳${d.fee}` });
      const score = (next ? 30 : 0) + d.rating * 5 + Math.min(d.experienceYears, 20) * 0.5;
      return {
        score,
        doctor: {
          doctorId: d.id,
          name: d.name,
          specialties: sp ? [sp] : [],
          hospital: d.hospital,
          district: 'Dhaka',
          consultationFee: d.fee,
          offersOnline: d.video,
          offersInPerson: true,
          rating: { average: d.rating, count: d.reviews },
          nextAvailableAt: next,
          whySuggested: why,
        },
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, req.limit ?? 20)
    .map((x) => x.doctor);

  return { specialty: specialty ? { ...specialty, source } : null, results };
}

// ───────── 4.15 reviews ─────────

const reviews = new Map<string, MyReview>();

export async function getMyReview(appointmentId: string): Promise<MyReview> {
  await wait(200);
  const r = reviews.get(appointmentId);
  if (!r) throw notFound('Review');
  return r;
}

export async function createReview(req: CreateReviewRequest): Promise<CreateReviewResponse> {
  await wait(900);
  const a = appointmentOrThrow(req.appointmentId);
  if (a.status !== 'completed') throw new ApiError(403, 'FORBIDDEN', 'You can review only after a completed visit');
  if (reviews.has(req.appointmentId)) throw new ApiError(409, 'CONFLICT', 'You already reviewed this visit');
  // demo moderation: anything with a phone number or a link waits for an admin
  const flagged = !!req.comment && /(\+?88)?01\d{9}|https?:\/\//.test(req.comment);
  const review: MyReview = {
    id: `rev_${Date.now().toString(36)}`,
    appointmentId: req.appointmentId,
    rating: req.rating,
    comment: req.comment?.trim() || null,
    status: flagged ? 'PENDING' : 'PUBLISHED',
    createdAt: new Date().toISOString(),
  };
  reviews.set(req.appointmentId, review);
  return {
    review,
    message: flagged
      ? { bn: 'আপনার রিভিউ যাচাইয়ের পর প্রকাশ করা হবে।', en: 'Your review will be published after a check.' }
      : { bn: 'আপনার রিভিউ প্রকাশিত হয়েছে।', en: 'Your review is published.' },
  };
}

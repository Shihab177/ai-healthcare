/**
 * One function per backend endpoint (readme §4.8–4.15). Uses the demo
 * implementations in ./mock until EXPO_PUBLIC_API_URL is set.
 */
import { apiRequest, USE_MOCK_API } from './client';
import * as mock from './mock';
import type {
  AfterVisitSummary,
  CreateReviewRequest,
  CreateReviewResponse,
  DrugCheckRequest,
  DrugCheckResponse,
  IntakeAnswers,
  IntakeForm,
  IntakeQuestionsResponse,
  MatchRequest,
  MatchResponse,
  MedicineGuideResponse,
  MedicineSearchResponse,
  MyReview,
  Specialty,
  SubmitIntakeResponse,
  TriageRequest,
  TriageResponse,
} from './types';

const enc = encodeURIComponent;

export const api = {
  specialties: (): Promise<Specialty[]> => (USE_MOCK_API ? mock.getSpecialties() : apiRequest('GET', '/specialties')),

  // 4.8
  triage: (body: TriageRequest): Promise<TriageResponse> =>
    USE_MOCK_API ? mock.triage(body) : apiRequest('POST', '/ai/triage', body),

  // 4.9
  drugCheck: (body: DrugCheckRequest): Promise<DrugCheckResponse> =>
    USE_MOCK_API ? mock.drugCheck(body) : apiRequest('POST', '/ai/drug-check', body),

  // 4.10
  searchMedicines: (q: string): Promise<MedicineSearchResponse> =>
    USE_MOCK_API ? mock.searchMedicines(q) : apiRequest('GET', `/medicines/search?q=${enc(q)}`),
  medicineGuide: (genericId: string, lang: 'bn' | 'en'): Promise<MedicineGuideResponse> =>
    USE_MOCK_API ? mock.medicineGuide(genericId, lang) : apiRequest('GET', `/medicines/${enc(genericId)}/guide?lang=${lang}`),

  // 4.11
  intakeQuestions: (appointmentId: string): Promise<IntakeQuestionsResponse> =>
    USE_MOCK_API ? mock.getIntakeQuestions(appointmentId) : apiRequest('GET', `/appointments/${enc(appointmentId)}/intake/questions`),
  intake: (appointmentId: string): Promise<IntakeForm> =>
    USE_MOCK_API ? mock.getIntake(appointmentId) : apiRequest('GET', `/appointments/${enc(appointmentId)}/intake`),
  saveIntake: (appointmentId: string, answers: IntakeAnswers): Promise<IntakeForm> =>
    USE_MOCK_API ? mock.saveIntake(appointmentId, answers) : apiRequest('PUT', `/appointments/${enc(appointmentId)}/intake`, { answers }),
  submitIntake: (appointmentId: string): Promise<SubmitIntakeResponse> =>
    USE_MOCK_API ? mock.submitIntake(appointmentId) : apiRequest('POST', `/appointments/${enc(appointmentId)}/intake/submit`),

  // 4.12
  afterVisitSummary: (appointmentId: string, lang: 'bn' | 'en'): Promise<AfterVisitSummary> =>
    USE_MOCK_API
      ? mock.getAfterVisitSummary(appointmentId, lang)
      : apiRequest('GET', `/appointments/${enc(appointmentId)}/after-visit-summary?lang=${lang}`),

  // 4.13
  matchDoctors: (body: MatchRequest): Promise<MatchResponse> =>
    USE_MOCK_API ? mock.matchDoctors(body) : apiRequest('POST', '/doctors/match', body),

  // 4.15
  myReview: (appointmentId: string): Promise<MyReview> =>
    USE_MOCK_API ? mock.getMyReview(appointmentId) : apiRequest('GET', `/appointments/${enc(appointmentId)}/review`),
  createReview: (body: CreateReviewRequest): Promise<CreateReviewResponse> =>
    USE_MOCK_API ? mock.createReview(body) : apiRequest('POST', '/reviews', body),
};

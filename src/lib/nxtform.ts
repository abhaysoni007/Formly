import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const TOKEN_KEY = "nxtform-token";
const USER_KEY  = "nxtform-user";

const API =
  (typeof import.meta !== "undefined" && (import.meta.env as Record<string, string>)?.VITE_API_URL) ||
  "http://localhost:3001";

type AuthSnapshot = {
  user: User | null;
  ready: boolean;
};

const SERVER_AUTH_SNAPSHOT: AuthSnapshot = { user: null, ready: true };
let authSnapshot: AuthSnapshot = { user: null, ready: typeof window === "undefined" };
let authSyncStarted = false;
const authListeners = new Set<() => void>();

function emitAuthChange() {
  authSnapshot = {
    ...authSnapshot,
    user: getCurrentUser(),
  };
  authListeners.forEach((listener) => listener());
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("nxt-auth"));
  }
}

function setAuthSnapshot(next: AuthSnapshot) {
  authSnapshot = next;
  authListeners.forEach((listener) => listener());
}

function subscribeAuth(listener: () => void) {
  authListeners.add(listener);
  return () => {
    authListeners.delete(listener);
  };
}

function getAuthSnapshot() {
  return authSnapshot;
}

function getServerAuthSnapshot() {
  return SERVER_AUTH_SNAPSHOT;
}

// ─── Types ───────────────────────────────────────────────────────────────────

export type User = { id: string; name: string; email: string; created_at?: string };

export type QuestionType =
  | "short_text" | "long_text" | "email" | "number" | "date"
  | "select" | "radio" | "checkbox" | "rating";

export type Option = { label: string; value: string };

export type Question = {
  id: string;
  title: string;
  description?: string;
  type: QuestionType;
  required: boolean;
  placeholder?: string;
  options?: Option[];
  validation?: { min?: number; max?: number; minLength?: number; maxLength?: number };
};

export type Theme =
  | "warm"
  | "espresso"
  | "cream"
  | "rose"
  | "wedding"
  | "birthday"
  | "conference"
  | "festive"
  | "classroom"
  | "healthcare";

export type FormDoc = {
  id: string;
  title: string;
  category?: string;
  description: string;
  slug: string;
  prompt: string;
  questions: Question[];
  theme: Theme;
  status: "draft" | "published";
  owner_id: string;
  ownerId: string;
  created_at: string | number;
  createdAt: string | number;
  updated_at?: string;
};

export type SubmittedAnswer = { questionId: string; value: unknown };

export type ResponseDoc = {
  id: string;
  form_id: string;
  formId: string;
  answers: SubmittedAnswer[];
  created_at: string;
  createdAt: number;
};

// ─── Internal helpers ─────────────────────────────────────────────────────────

const uid = () => Math.random().toString(36).slice(2, 10);

export const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "form";

function getToken(): string | null {
  return typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
}

async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return fetch(`${API}${path}`, { ...options, headers });
}

function normalizeForm(f: Record<string, unknown>): FormDoc {
  return {
    ...f,
    category:   typeof f.category === "string" && f.category.trim() ? f.category : "Uncategorized",
    owner_id:   (f.owner_id  as string) ?? "",
    ownerId:    (f.owner_id  as string) ?? "",
    created_at: (f.created_at as string) ?? "",
    createdAt:  typeof f.created_at === "string"
      ? new Date(f.created_at as string).getTime()
      : (f.created_at as number) ?? 0,
    questions: Array.isArray(f.questions) ? (f.questions as Question[]) : [],
  } as FormDoc;
}

function normalizeResponse(r: Record<string, unknown>): ResponseDoc {
  return {
    ...r,
    form_id:    (r.form_id   as string) ?? "",
    formId:     (r.form_id   as string) ?? "",
    created_at: (r.created_at as string) ?? "",
    createdAt:  typeof r.created_at === "string"
      ? new Date(r.created_at as string).getTime()
      : (r.created_at as number) ?? 0,
    answers: Array.isArray(r.answers) ? (r.answers as SubmittedAnswer[]) : [],
  } as ResponseDoc;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export function getCurrentUser(): User | null {
  if (typeof window === "undefined") return null;
  try { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); } catch { return null; }
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  setAuthSnapshot({ user: null, ready: true });
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("nxt-auth"));
  }
}

export async function signup(name: string, email: string, password: string): Promise<User> {
  const res  = await apiFetch("/api/auth/signup", {
    method: "POST",
    body:   JSON.stringify({ name, email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Signup failed");
  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  emitAuthChange();
  return data.user as User;
}

export async function login(email: string, password: string): Promise<User> {
  const res  = await apiFetch("/api/auth/login", {
    method: "POST",
    body:   JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Login failed");
  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  emitAuthChange();
  return data.user as User;
}

export function useAuth() {
  useEffect(() => {
    if (authSyncStarted || typeof window === "undefined") return;
    authSyncStarted = true;

    const syncFromStorage = () => {
      setAuthSnapshot({ user: getCurrentUser(), ready: true });
    };

    window.addEventListener("storage", syncFromStorage);
    window.addEventListener("nxt-auth", syncFromStorage);

    const cleanup = () => {
      window.removeEventListener("storage", syncFromStorage);
      window.removeEventListener("nxt-auth", syncFromStorage);
      authSyncStarted = false;
    };

    const cached = getCurrentUser();
    const token = getToken();
    setAuthSnapshot({ user: cached, ready: !token });

    if (!token) return cleanup;

    apiFetch("/api/auth/me")
      .then(r => (r.ok ? r.json() : null))
      .then((data: { user: User } | null) => {
        if (data?.user) {
          localStorage.setItem(USER_KEY, JSON.stringify(data.user));
          setAuthSnapshot({ user: data.user, ready: true });
        } else {
          logout();
        }
      })
      .catch(() => { /* offline — keep cached user */ })
      .catch(() => {
        setAuthSnapshot({ user: cached, ready: true });
      })
      .finally(() => {
        setAuthSnapshot({ user: getCurrentUser() ?? cached, ready: true });
      });

    return cleanup;
  }, []);

  return useSyncExternalStore(subscribeAuth, getAuthSnapshot, getServerAuthSnapshot);
}

// ─── Forms ────────────────────────────────────────────────────────────────────

export async function listForms(): Promise<FormDoc[]> {
  const res = await apiFetch("/api/forms");
  if (!res.ok) return [];
  const { forms } = await res.json();
  return ((forms as Record<string, unknown>[]) || []).map(normalizeForm);
}

export async function getForm(id: string): Promise<FormDoc | undefined> {
  const res = await apiFetch(`/api/forms/${id}`);
  if (!res.ok) return undefined;
  const { form } = await res.json();
  return form ? normalizeForm(form as Record<string, unknown>) : undefined;
}

export async function getFormBySlug(slug: string): Promise<FormDoc | undefined> {
  const res = await fetch(`${API}/api/forms/slug/${encodeURIComponent(slug)}`);
  if (!res.ok) return undefined;
  const { form } = await res.json();
  return form ? normalizeForm(form as Record<string, unknown>) : undefined;
}

export async function upsertForm(
  form: Partial<FormDoc> & { title: string }
): Promise<FormDoc> {
  const body = {
    title:       form.title,
    category:    form.category ?? "Uncategorized",
    description: form.description ?? "",
    slug:        form.slug,
    prompt:      form.prompt ?? "",
    questions:   form.questions ?? [],
    theme:       form.theme ?? "warm",
    status:      form.status ?? "draft",
  };

  const isNew = !form.id;
  const res   = await apiFetch(
    isNew ? "/api/forms" : `/api/forms/${form.id}`,
    { method: isNew ? "POST" : "PUT", body: JSON.stringify(body) }
  );
  const data = await res.json();
  if (!res.ok) throw new Error((data as { error: string }).error || "Save failed");
  return normalizeForm((data as { form: Record<string, unknown> }).form);
}

export async function deleteForm(id: string): Promise<void> {
  await apiFetch(`/api/forms/${id}`, { method: "DELETE" });
  window.dispatchEvent(new Event("nxt-forms"));
}

// ─── Responses ────────────────────────────────────────────────────────────────

export async function listResponses(formId: string): Promise<ResponseDoc[]> {
  const res = await apiFetch(`/api/responses/form/${formId}`);
  if (!res.ok) return [];
  const { responses } = await res.json();
  return ((responses as Record<string, unknown>[]) || []).map(normalizeResponse);
}

export async function submitResponse(
  formId: string,
  answers: SubmittedAnswer[]
): Promise<ResponseDoc> {
  const res = await fetch(`${API}/api/responses`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify({ formId, answers }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error((data as { error: string }).error || "Submit failed");
  return normalizeResponse((data as { response: Record<string, unknown> }).response);
}

// ─── useForms hook ────────────────────────────────────────────────────────────

export function useForms() {
  const [forms,   setForms]   = useState<FormDoc[]>([]);
  const [loading, setLoading] = useState(true);

  function refresh() {
    listForms().then(data => { setForms(data); setLoading(false); });
  }

  useEffect(() => {
    refresh();
    window.addEventListener("nxt-forms", refresh);
    return () => window.removeEventListener("nxt-forms", refresh);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { forms, loading, refresh };
}

// ─── AI schema generator (deterministic, frontend-only) ───────────────────────

function normalizeFieldLabel(label: string): string {
  return label
    .replace(/^[-*\d.)\s]+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function splitFieldCandidates(input: string): string[] {
  return input
    .split(/\n|,|;|\||\band\b/gi)
    .map(normalizeFieldLabel)
    .filter(Boolean);
}

function uniqueLabels(labels: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const label of labels) {
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(label);
  }
  return out;
}

function inferFieldsFromIntent(prompt: string): string[] {
  const p = prompt.toLowerCase();

  if (/(job|career|hiring|application|candidate|resume|cv)/.test(p)) {
    return [
      "Full Name",
      "Email",
      "Phone Number",
      "Role Applying For",
      "Years of Experience",
      "Portfolio Link",
      "Available Start Date",
      "Why do you want this role?",
    ];
  }

  if (/(feedback|review|testimonial|satisfaction|survey|nps)/.test(p)) {
    return [
      "Full Name",
      "Email",
      "Overall Rating",
      "What did you like?",
      "What can we improve?",
      "Would you recommend us?",
    ];
  }

  if (/(event|rsvp|registration|signup|register|webinar|meetup)/.test(p)) {
    return [
      "Full Name",
      "Email",
      "Phone Number",
      "Number of Guests",
      "Will you attend?",
      "Dietary Preferences",
      "Additional Notes",
    ];
  }

  if (/(order|purchase|booking|checkout|quote|service request)/.test(p)) {
    return [
      "Full Name",
      "Email",
      "Phone Number",
      "Product or Service",
      "Quantity",
      "Budget",
      "Preferred Date",
      "Delivery Address",
      "Additional Notes",
    ];
  }

  if (/(patient|medical|clinic|intake|health)/.test(p)) {
    return [
      "Full Name",
      "Date of Birth",
      "Email",
      "Phone Number",
      "Reason for Visit",
      "Current Medications",
      "Allergies",
      "Preferred Appointment Date",
    ];
  }

  if (/(contact|lead|enquiry|inquiry|consultation|demo)/.test(p)) {
    return [
      "Full Name",
      "Email",
      "Phone Number",
      "Company",
      "Subject",
      "Message",
    ];
  }

  return ["Full Name", "Email", "Phone Number", "Company", "Message"];
}

type Inference = { type: QuestionType; confidence: number };

function inferDomain(prompt: string): "hiring" | "feedback" | "event" | "commerce" | "medical" | "contact" | "generic" {
  const p = prompt.toLowerCase();
  if (/(job|career|hiring|application|candidate|resume|cv)/.test(p)) return "hiring";
  if (/(feedback|review|testimonial|satisfaction|survey|nps)/.test(p)) return "feedback";
  if (/(event|rsvp|registration|signup|register|webinar|meetup)/.test(p)) return "event";
  if (/(order|purchase|booking|checkout|quote|service request)/.test(p)) return "commerce";
  if (/(patient|medical|clinic|intake|health)/.test(p)) return "medical";
  if (/(contact|lead|enquiry|inquiry|consultation|demo)/.test(p)) return "contact";
  return "generic";
}

function inferTypeWithConfidence(label: string, prompt: string): Inference {
  const l = label.toLowerCase();
  const p = prompt.toLowerCase();
  const domain = inferDomain(prompt);

  const scores: Record<QuestionType, number> = {
    short_text: 0.2,
    long_text: 0,
    email: 0,
    number: 0,
    date: 0,
    select: 0,
    radio: 0,
    checkbox: 0,
    rating: 0,
  };

  const add = (type: QuestionType, value: number) => {
    scores[type] += value;
  };

  if (/email|e-mail/.test(l)) add("email", 10);
  if (/(date|dob|birthday|start date|appointment|when)/.test(l)) add("date", 9);

  if (/(rating|score|nps|stars?|satisfaction)/.test(l)) add("rating", 10);

  if (/(age|years|count|amount|budget|salary|price|qty|quantity|employees|guests|number of)/.test(l)) {
    add("number", 8);
  }

  if (/(consent|agree|terms|privacy|permission|opt-in|subscribe)/.test(l)) add("checkbox", 10);

  if (/(will you|would you|are you|do you|yes\/?no|attend|available|relocate|currently employed)/.test(l)) {
    add("radio", 9);
  }

  if (/(interests?|skills?|services needed|features|channels|topics|preferences)/.test(l)) {
    add("checkbox", 8);
  }

  if (/(role|department|country|gender|category|type|plan|industry|source|how did you hear|preferred contact|payment method|priority|level)/.test(l)) {
    add("select", 8);
  }

  if (/(address|message|feedback|comment|description|motivation|bio|about|notes|reason|why|summary|experience|history)/.test(l)) {
    add("long_text", 8);
  }

  // Ambiguous labels benefit from domain/context weighting.
  if (/(size|level|type|tier|mode|format)/.test(l)) {
    add("select", 3);
    add("radio", 2);
    if (domain === "hiring") add("select", 2);
    if (domain === "commerce") add("select", 2);
    if (domain === "feedback") add("radio", 1);
  }

  if (domain === "feedback" && /recommend/.test(l)) add("radio", 4);
  if (domain === "event" && /attend/.test(l)) add("radio", 3);
  if (domain === "hiring" && /experience/.test(l)) add("number", 2);

  let bestType: QuestionType = "short_text";
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const [type, score] of Object.entries(scores) as Array<[QuestionType, number]>) {
    if (score > bestScore) {
      bestType = type;
      bestScore = score;
    }
  }

  const confidence = Math.max(0, Math.min(1, bestScore / 10));
  return { type: bestType, confidence };
}

function inferType(label: string, prompt: string): QuestionType {
  return inferTypeWithConfidence(label, prompt).type;
}

function fallbackTypeForAmbiguousLabel(label: string, prompt: string, inference: Inference): QuestionType {
  const l = label.toLowerCase();
  const domain = inferDomain(prompt);

  const ambiguous = /(size|level|type|tier|mode|format|status)/.test(l);
  if (!ambiguous) return inference.type;

  // Only fallback when confidence is weak.
  if (inference.confidence >= 0.55) return inference.type;

  if (/(yes\/?no|would you|will you|are you|do you)/.test(l)) return "radio";
  if (domain === "feedback") return "radio";
  return "select";
}

function placeholderFor(label: string, type: QuestionType): string {
  const l = label.toLowerCase();
  if (type === "email") return "name@company.com";
  if (/(phone|mobile|whatsapp|contact number)/.test(l)) return "+1 234 567 890";
  if (/(website|url|portfolio|linkedin)/.test(l)) return "https://";
  if (type === "number") return "Enter a number";
  if (type === "date") return "";
  if (type === "long_text") return `Tell us about ${l.replace(/[?]/g, "")}...`;
  return `Your ${l.replace(/[?]/g, "")}`;
}

function defaultOptions(label: string, type: QuestionType): Option[] | undefined {
  const l = label.toLowerCase();

  if (type === "radio" && /(will you|would you|are you|do you|yes\/?no|attend|available|recommend)/.test(l)) {
    return ["Yes", "No"].map(o => ({ label: o, value: slugify(o) }));
  }

  if (/role/.test(l)) {
    return ["Designer", "Developer", "Product", "Marketing", "Operations", "Other"]
      .map(o => ({ label: o, value: slugify(o) }));
  }

  if (/department/.test(l)) {
    return ["Engineering", "Product", "Design", "Sales", "Marketing", "HR", "Other"]
      .map(o => ({ label: o, value: slugify(o) }));
  }

  if (/gender/.test(l)) {
    return ["Female", "Male", "Non-binary", "Prefer not to say"]
      .map(o => ({ label: o, value: slugify(o) }));
  }

  if (/plan/.test(l)) {
    return ["Free", "Pro", "Team", "Enterprise"]
      .map(o => ({ label: o, value: slugify(o) }));
  }

  if (/payment method/.test(l)) {
    return ["Card", "UPI", "Bank Transfer", "Cash", "Other"]
      .map(o => ({ label: o, value: slugify(o) }));
  }

  if (/preferred contact/.test(l)) {
    return ["Email", "Phone", "WhatsApp"]
      .map(o => ({ label: o, value: slugify(o) }));
  }

  if (/priority/.test(l)) {
    return ["Low", "Medium", "High", "Urgent"]
      .map(o => ({ label: o, value: slugify(o) }));
  }

  if (type === "checkbox" && /skills?|interests?|services|features|channels|topics/.test(l)) {
    return ["Option 1", "Option 2", "Option 3"]
      .map(o => ({ label: o, value: slugify(o) }));
  }

  if ((type === "select" || type === "radio") && /(size|level|tier)/.test(l)) {
    return ["Small", "Medium", "Large"].map(o => ({ label: o, value: slugify(o) }));
  }

  if ((type === "select" || type === "radio") && /(status)/.test(l)) {
    return ["Active", "Inactive", "Pending"].map(o => ({ label: o, value: slugify(o) }));
  }

  return undefined;
}

function inferRequired(label: string, idx: number): boolean {
  const l = label.toLowerCase();
  if (/(full name|name|email|phone|contact number|date of birth|dob)/.test(l)) return true;
  if (/(optional|notes|additional|comment)/.test(l)) return false;
  return idx < 3;
}

export function generateSchemaFromPrompt(prompt: string): {
  title: string;
  description: string;
  questions: Question[];
} {
  const trimmed = prompt.trim();
  const looksLikeList = trimmed.includes(",") && !/\bcreate\b|\bbuild\b/i.test(trimmed);
  let fields: string[];
  let title = "AI-Generated Form";
  let description = "Please answer the questions below.";

  if (looksLikeList) {
    fields = splitFieldCandidates(trimmed);
  } else {
    const m = trimmed.match(/(?:create|build|make).*?form(?:\s+for\s+|\s+about\s+|\s+to\s+)?(.{3,60})/i);
    if (m) title = m[1].replace(/[.?!]$/, "").trim().replace(/\b\w/g, c => c.toUpperCase()) + " Form";
    description = trimmed.slice(0, 140);
    const withMatch = trimmed.match(/with\s+(.+?)(?:\.|$)/i);
    fields = withMatch ? splitFieldCandidates(withMatch[1]) : inferFieldsFromIntent(trimmed);
  }

  fields = uniqueLabels(fields);

  const questions: Question[] = fields.map((label, idx) => {
    const inference = inferTypeWithConfidence(label, trimmed);
    const type = fallbackTypeForAmbiguousLabel(label, trimmed, inference);
    const options = (type === "select" || type === "radio" || type === "checkbox")
      ? defaultOptions(label, type)
      : undefined;
    return {
      id:          `q_${idx + 1}_${uid()}`,
      title:       label,
      type,
      required:    inferRequired(label, idx),
      placeholder: placeholderFor(label, type),
      ...(options ? { options } : {}),
    };
  });

  if (looksLikeList) {
    title       = fields.length <= 3 ? `${fields[0]} Form` : "Quick Intake Form";
    description = `Captures: ${fields.join(", ")}`;
  }
  return { title, description, questions };
}

export async function createFormFromPrompt(prompt: string): Promise<FormDoc> {
  const schema = generateSchemaFromPrompt(prompt);
  return upsertForm({
    title:       schema.title,
    category:    "Uncategorized",
    description: schema.description,
    slug:        slugify(schema.title),
    prompt,
    questions:   schema.questions,
    theme:       "warm",
    status:      "draft",
  });
}

export const useFormSaveRef = () => useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

import { createFileRoute, Link, Navigate, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  Plus, Trash2, Sparkles, Eye, Pencil, Wand2, Share2,
  ExternalLink, BarChart3, MessageSquareHeart, Briefcase,
  GraduationCap, CalendarCheck, ShoppingBag, Stethoscope,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  useAuth, useForms, upsertForm, createFormFromPrompt, deleteForm,
  type FormDoc, type Question, type QuestionType, type Theme,
} from "@/lib/nxtform";
import { LivePreview } from "@/components/LivePreview";
import { MicButton } from "@/components/MicButton";
import { toast } from "sonner";
import { THEME_PRESETS, getThemePreset } from "@/lib/themeCatalog";

type Search = { form?: string };

export const Route = createFileRoute("/workspace")({
  component: Workspace,
  validateSearch: (s: Record<string, unknown>): Search => ({
    form: typeof s.form === "string" ? s.form : undefined,
  }),
  head: () => ({ meta: [{ title: "Workspace — NxtForm AI" }] }),
});

const types: { value: QuestionType; label: string }[] = [
  { value: "short_text", label: "Short text" },
  { value: "long_text",  label: "Long text" },
  { value: "email",      label: "Email" },
  { value: "number",     label: "Number" },
  { value: "date",       label: "Date" },
  { value: "select",     label: "Dropdown" },
  { value: "radio",      label: "Single choice" },
  { value: "checkbox",   label: "Multi choice" },
  { value: "rating",     label: "Rating" },
];

const SAVED_THEME_KEY = "nxtform.saved.theme.presets.v1";

type PromptTemplate = {
  title: string; tagline: string;
  icon: typeof MessageSquareHeart; prompt: string;
};
const promptTemplates: PromptTemplate[] = [
  {
    title: "Customer feedback", tagline: "Gauge satisfaction after a key moment",
    icon: MessageSquareHeart,
    prompt: "Name, Email, Overall Rating, What did you love, What could be better, Would you recommend us",
  },
  {
    title: "Job application", tagline: "Collect candidate basics + portfolio",
    icon: Briefcase,
    prompt: "Full Name, Email, Phone Number, Role, Years of Experience, Portfolio Link, LinkedIn, Why this role, Earliest Start Date",
  },
  {
    title: "Course signup", tagline: "Onboard learners to a cohort",
    icon: GraduationCap,
    prompt: "Full Name, Email, Phone Number, Current Skill Level, Preferred Cohort, Goals, How did you hear about us",
  },
  {
    title: "Event RSVP", tagline: "Headcount + dietary preferences",
    icon: CalendarCheck,
    prompt: "Full Name, Email, Number of Guests, Attending, Dietary Preferences, Special Requests",
  },
  {
    title: "Product order", tagline: "Quick custom-order intake",
    icon: ShoppingBag,
    prompt: "Full Name, Email, Phone Number, Product, Quantity, Shipping Address, Notes",
  },
  {
    title: "Patient intake", tagline: "Pre-visit medical questionnaire",
    icon: Stethoscope,
    prompt: "Full Name, Date of Birth, Email, Phone Number, Reason for Visit, Current Medications, Allergies, Preferred Appointment Date",
  },
];

function Workspace() {
  const { user, ready } = useAuth();
  const router = useRouter();
  const search = Route.useSearch();
  const { forms, refresh } = useForms();

  const [view,     setView]     = useState<"generate" | "edit" | "preview">("generate");
  const [prompt,   setPrompt]   = useState("Name, Email, Company, Feedback");
  const [activeId, setActiveId] = useState<string | undefined>(search.form);
  const [renameTarget, setRenameTarget] = useState<FormDoc | undefined>(undefined);
  const [renameValue, setRenameValue] = useState("");
  const [renamingId, setRenamingId] = useState<string | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<FormDoc | undefined>(undefined);
  const [deletingId, setDeletingId] = useState<string | undefined>(undefined);
  const [savedThemes, setSavedThemes] = useState<Theme[]>([]);

  // Local copy of the form being edited — updated immediately, synced to API on debounce
  const [form, setForm] = useState<FormDoc | undefined>();
  const saveRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Sync form from server list when activeId changes or on first load
  useEffect(() => {
    if (search.form) { setActiveId(search.form); setView("edit"); }
  }, [search.form]);

  useEffect(() => {
    if (!activeId) { setForm(undefined); return; }
    if (form?.id === activeId) return; // already editing this form, don't overwrite
    const found = forms.find(f => f.id === activeId);
    if (found) setForm(found);
  }, [activeId, forms]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_THEME_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as string[];
      const valid = parsed.filter((value): value is Theme =>
        THEME_PRESETS.some((preset) => preset.value === value)
      );
      setSavedThemes(valid);
    } catch {
      setSavedThemes([]);
    }
  }, []);

  if (ready && !user) return <Navigate to="/auth" />;
  if (!user) return null;

  // Debounced API save — 600 ms after last change
  function scheduleSave(updated: FormDoc) {
    clearTimeout(saveRef.current);
    saveRef.current = setTimeout(async () => {
      try {
        await upsertForm(updated);
      } catch {
        toast.error("Auto-save failed — check your connection");
      }
    }, 600);
  }

  async function generate() {
    if (!prompt.trim()) return;
    try {
      const f = await createFormFromPrompt(prompt);
      setForm(f);
      setActiveId(f.id);
      setView("edit");
      router.navigate({ to: "/workspace", search: { form: f.id } });
      refresh();
      toast.success("Form generated");
    } catch {
      toast.error("Failed to generate form");
    }
  }

  function update(patch: Partial<FormDoc>) {
    if (!form) return;
    const updated = { ...form, ...patch };
    setForm(updated);          // immediate UI update
    scheduleSave(updated);     // debounced API sync
  }

  function updateQuestion(qid: string, patch: Partial<Question>) {
    if (!form) return;
    update({ questions: form.questions.map(q => q.id === qid ? { ...q, ...patch } : q) });
  }

  function persistSavedThemes(next: Theme[]) {
    setSavedThemes(next);
    localStorage.setItem(SAVED_THEME_KEY, JSON.stringify(next));
  }

  function toggleSaveTheme(theme: Theme) {
    const exists = savedThemes.includes(theme);
    const next = exists
      ? savedThemes.filter(t => t !== theme)
      : [theme, ...savedThemes.filter(t => t !== theme)].slice(0, 8);
    persistSavedThemes(next);
    toast.success(exists ? "Theme removed from saved" : "Theme saved to your store");
  }

  function addQuestion() {
    if (!form) return;
    const nq: Question = {
      id: `q_${Math.random().toString(36).slice(2, 8)}`,
      title: "New question", type: "short_text", required: false, placeholder: "",
    };
    update({ questions: [...form.questions, nq] });
  }

  function removeQuestion(qid: string) {
    if (!form) return;
    update({ questions: form.questions.filter(q => q.id !== qid) });
  }

  async function publish() {
    if (!form) return;
    const published = { ...form, status: "published" as const };
    setForm(published);
    clearTimeout(saveRef.current);
    try {
      await upsertForm(published);
      refresh();
      toast.success("Published! Public link is ready.");
    } catch {
      toast.error("Failed to publish");
    }
  }

  async function handleDeleteForm() {
    if (!deleteTarget) return;
    setDeletingId(deleteTarget.id);
    clearTimeout(saveRef.current);
    try {
      await deleteForm(deleteTarget.id);
      if (activeId === deleteTarget.id) {
        setActiveId(undefined);
        setForm(undefined);
        setView("generate");
        router.navigate({ to: "/workspace", search: {} });
      }
      await refresh();
      setDeleteTarget(undefined);
      toast.success("Form deleted");
    } catch {
      toast.error("Failed to delete form");
    } finally {
      setDeletingId(undefined);
    }
  }

  async function handleRenameForm() {
    const nextTitle = renameValue.trim();
    if (!renameTarget || !nextTitle) return;
    setRenamingId(renameTarget.id);
    clearTimeout(saveRef.current);
    try {
      const updated = await upsertForm({
        id: renameTarget.id,
        title: nextTitle,
        category: renameTarget.category ?? "Uncategorized",
        description: renameTarget.description,
        slug: renameTarget.slug,
        prompt: renameTarget.prompt,
        questions: renameTarget.questions,
        theme: renameTarget.theme,
        status: renameTarget.status,
      });
      if (activeId === renameTarget.id) setForm(updated);
      await refresh();
      setRenameTarget(undefined);
      setRenameValue("");
      toast.success("Form renamed");
    } catch {
      toast.error("Failed to rename form");
    } finally {
      setRenamingId(undefined);
    }
  }

  const groupedForms = forms.reduce<Record<string, FormDoc[]>>((acc, current) => {
    const key = current.category?.trim() || "Uncategorized";
    if (!acc[key]) acc[key] = [];
    acc[key].push(current);
    return acc;
  }, {});
  const categoryNames = Object.keys(groupedForms).sort((a, b) => a.localeCompare(b));

  return (
    <main className="px-4 sm:px-8 pb-20">
      <div className="mx-auto max-w-7xl grid lg:grid-cols-[280px_1fr] gap-6 mt-4">
        {/* Sidebar */}
        <aside className="glass-panel rounded-2xl p-4 h-fit lg:sticky lg:top-28">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-xl text-espresso">Your forms</h3>
            <Button
              size="icon" variant="ghost" title="New"
              onClick={() => { setActiveId(undefined); setForm(undefined); setView("generate"); }}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <div className="space-y-1.5 max-h-[60vh] overflow-y-auto pr-1">
            {forms.length === 0 && (
              <p className="text-xs text-muted-foreground p-3">No forms yet. Generate one →</p>
            )}
            {categoryNames.map((category) => (
              <div key={category} className="space-y-1.5">
                <div className="px-1 pt-1 text-[10px] uppercase tracking-[0.2em] text-mocha/80">
                  {category}
                </div>
                {groupedForms[category].map(f => (
                  <div key={f.id} className="flex items-start gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveId(f.id);
                        setView("edit");
                        router.navigate({ to: "/workspace", search: { form: f.id } });
                      }}
                      className={`flex-1 min-w-0 text-left p-3 rounded-xl transition-colors ${
                        activeId === f.id
                          ? "bg-secondary border border-mocha/20"
                          : "hover:bg-secondary/50"
                      }`}
                    >
                      <div className="text-sm font-medium truncate">{f.title}</div>
                      <div className="flex items-center gap-2 mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                        <span className={`px-1.5 py-0.5 rounded ${
                          f.status === "published" ? "bg-mocha/15 text-mocha" : "bg-secondary"
                        }`}>{f.status}</span>
                        <span>{f.questions.length} q</span>
                      </div>
                    </button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      title={`Rename ${f.title}`}
                      disabled={renamingId === f.id}
                      onClick={() => {
                        setRenameTarget(f);
                        setRenameValue(f.title);
                      }}
                      className="h-9 w-9 mt-1 shrink-0 text-mocha/80 hover:text-espresso hover:bg-mocha/10"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      title={`Delete ${f.title}`}
                      disabled={deletingId === f.id}
                      onClick={() => setDeleteTarget(f)}
                      className="h-9 w-9 mt-1 shrink-0 text-mocha/80 hover:text-red-700 hover:bg-red-100/70"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </aside>

        <AlertDialog
          open={Boolean(renameTarget)}
          onOpenChange={(open) => {
            if (!open && !renamingId) {
              setRenameTarget(undefined);
              setRenameValue("");
            }
          }}
        >
          <AlertDialogContent className="max-w-md rounded-2xl border-mocha/20 bg-cream/95 backdrop-blur-sm shadow-soft">
            <AlertDialogHeader>
              <AlertDialogTitle className="font-display text-2xl text-espresso">
                Rename form
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm text-mocha/80">
                Update the display name for this form.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">Form name</Label>
              <Input
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                className="bg-cream/70"
                placeholder="Enter form name"
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel asChild>
                <Button variant="outline" className="border-mocha/20 bg-transparent text-espresso hover:bg-secondary">
                  Cancel
                </Button>
              </AlertDialogCancel>
              <Button
                type="button"
                onClick={handleRenameForm}
                disabled={!renameTarget || !renameValue.trim() || renamingId === renameTarget?.id}
                className="bg-espresso text-cream hover:bg-mocha"
              >
                {renamingId ? "Saving..." : "Save name"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open && !deletingId) setDeleteTarget(undefined);
          }}
        >
          <AlertDialogContent className="max-w-md rounded-2xl border-mocha/20 bg-cream/95 backdrop-blur-sm shadow-soft">
            <AlertDialogHeader>
              <AlertDialogTitle className="font-display text-2xl text-espresso">
                Delete form?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm text-mocha/80">
                This will permanently remove
                {" "}
                <span className="font-semibold text-espresso">{deleteTarget?.title}</span>
                {" "}
                and all of its responses.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel asChild>
                <Button variant="outline" className="border-mocha/20 bg-transparent text-espresso hover:bg-secondary">
                  Cancel
                </Button>
              </AlertDialogCancel>
              <Button
                type="button"
                onClick={handleDeleteForm}
                disabled={!deleteTarget || deletingId === deleteTarget?.id}
                className="bg-[#c77f7f] text-cream hover:bg-[#b56f6f]"
              >
                {deletingId ? "Deleting..." : "Delete form"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Main */}
        <section className="space-y-5">
          {/* Tabs */}
          <div className="glass-panel rounded-2xl p-1.5 inline-flex gap-1">
            {([
              { v: "generate", icon: Wand2,  label: "Generate" },
              { v: "edit",     icon: Pencil, label: "Edit" },
              { v: "preview",  icon: Eye,    label: "Preview" },
            ] as const).map(({ v, icon: Icon, label }) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                disabled={v !== "generate" && !form}
                className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition-all disabled:opacity-40 ${
                  view === v
                    ? "bg-espresso text-cream shadow-soft"
                    : "hover:bg-secondary/60 text-muted-foreground"
                }`}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>

          {view === "generate" && (
            <div className="space-y-5">
              <div className="glass-panel rounded-3xl p-7">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-soft text-xs uppercase tracking-[0.18em] text-mocha">
                    <Sparkles className="h-3 w-3" /> Strict field-list mode
                  </div>
                </div>
                <h2 className="font-display text-4xl text-espresso">
                  Pour your <span className="italic font-extrabold">prompt</span>.
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Comma-separate your fields, or describe the form. We'll keep your intent intact.
                </p>
                <div className="mt-5 relative">
                  <Textarea
                    value={prompt}
                    onChange={e => setPrompt(e.target.value)}
                    rows={4}
                    className="resize-none bg-cream/60 text-base font-medium pr-14"
                  />
                  <div className="absolute top-2.5 right-2.5">
                    <MicButton
                      onTranscript={(text, isFinal) => {
                        if (!isFinal) return;
                        setPrompt(prev => {
                          const trimmed = prev.trimEnd();
                          const sep = trimmed.length === 0 ? "" : (/[.,?!]$/.test(trimmed) ? " " : ", ");
                          return trimmed + sep + text.trim();
                        });
                      }}
                    />
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Tip: tap the mic to dictate fields aloud.
                </p>
                <div className="mt-4 flex justify-end">
                  <Button
                    onClick={generate}
                    className="rounded-xl bg-espresso text-cream hover:bg-mocha h-11 px-5"
                  >
                    <Wand2 className="mr-2 h-4 w-4" /> Generate form
                  </Button>
                </div>
              </div>

              <div className="glass-panel rounded-3xl p-7">
                <div className="flex items-baseline justify-between mb-1">
                  <h3 className="font-display text-2xl text-espresso">
                    Curated <span className="italic font-extrabold">templates</span>
                  </h3>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    Click to auto-fill
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mb-5">
                  Hand-picked starting points for common form needs.
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  {promptTemplates.map((t) => {
                    const Icon   = t.icon;
                    const active = prompt.trim() === t.prompt.trim();
                    const fields  = t.prompt.split(",").map(s => s.trim()).filter(Boolean);
                    const visible = fields.slice(0, 5);
                    const extra   = fields.length - visible.length;
                    return (
                      <button
                        key={t.title}
                        type="button"
                        onClick={() => setPrompt(t.prompt)}
                        className={`text-left glass-soft rounded-2xl p-4 transition-all hover:-translate-y-0.5 hover:shadow-soft border ${
                          active ? "border-mocha/50 ring-1 ring-mocha/30" : "border-transparent"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="h-9 w-9 shrink-0 rounded-xl bg-gradient-to-br from-latte to-mocha text-cream flex items-center justify-center">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <div className="font-medium text-espresso">{t.title}</div>
                              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                                {fields.length} fields
                              </span>
                            </div>
                            <div className="text-xs text-muted-foreground mt-0.5">{t.tagline}</div>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {visible.map((f) => (
                                <span key={f} className="px-2 py-0.5 rounded-full bg-cream/80 border border-mocha/15 text-[11px] text-mocha">
                                  {f}
                                </span>
                              ))}
                              {extra > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-mocha/10 text-[11px] text-mocha font-medium">
                                  +{extra} more
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {view === "edit" && form && (
            <div className="space-y-5">
              <div className="glass-panel rounded-3xl p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex-1 min-w-[260px]">
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">Title</Label>
                    <Input
                      value={form.title}
                      onChange={e => update({ title: e.target.value })}
                      className="mt-1 bg-transparent border-0 border-b border-mocha/20 rounded-none px-0 text-3xl font-display text-espresso focus-visible:ring-0 focus-visible:border-mocha h-auto py-1"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Link to="/dashboard/$id" params={{ id: form.id }}>
                      <Button variant="outline" className="rounded-xl border-mocha/25">
                        <BarChart3 className="mr-2 h-4 w-4" />Dashboard
                      </Button>
                    </Link>
                    <Button onClick={publish} className="rounded-xl bg-espresso text-cream hover:bg-mocha">
                      <Share2 className="mr-2 h-4 w-4" />
                      {form.status === "published" ? "Re-publish" : "Publish"}
                    </Button>
                  </div>
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground">Description</Label>
                  <Textarea
                    value={form.description}
                    onChange={e => update({ description: e.target.value })}
                    rows={2}
                    className="mt-1 bg-cream/40 resize-none"
                  />
                </div>

                <div className="max-w-xs">
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground">Category</Label>
                  <Input
                    value={form.category ?? "Uncategorized"}
                    onChange={e => update({ category: e.target.value })}
                    onBlur={e => {
                      const value = e.target.value.trim() || "Uncategorized";
                      if (value !== (form.category ?? "Uncategorized")) update({ category: value });
                    }}
                    placeholder="Uncategorized"
                    className="mt-1 bg-cream/40 h-10"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-2">
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">Theme</Label>
                    <div className="flex flex-wrap gap-2">
                      {THEME_PRESETS.slice(0, 6).map(t => (
                        <button
                          key={t.value}
                          type="button"
                          onClick={() => update({ theme: t.value })}
                          className={cn(
                            "h-8 w-8 rounded-full border-2 transition-all",
                            t.swatchClass,
                            form.theme === t.value ? "border-espresso scale-110" : "border-transparent"
                          )}
                          title={t.label}
                        />
                      ))}
                    </div>
                  </div>
                  {form.status === "published" && (
                    <a
                      href={`/forms/${form.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-mocha/10 text-mocha hover:bg-mocha/15"
                    >
                      /forms/{form.slug} <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>

              {/* Questions */}
              <div className="space-y-3">
                {form.questions.map((q, i) => (
                  <QuestionCard
                    key={q.id}
                    index={i}
                    q={q}
                    onChange={(patch) => updateQuestion(q.id, patch)}
                    onRemove={() => removeQuestion(q.id)}
                  />
                ))}
                <Button
                  onClick={addQuestion}
                  variant="outline"
                  className="w-full rounded-2xl border-dashed border-mocha/30 h-14 hover:bg-secondary/50"
                >
                  <Plus className="mr-2 h-4 w-4" /> Add question
                </Button>
              </div>
            </div>
          )}

          {view === "preview" && form && (
            <div className="space-y-4">
              <div className="glass-panel rounded-3xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Theme studio</div>
                    <h3 className="font-display text-2xl text-espresso">Preview Themes</h3>
                    <p className="text-sm text-muted-foreground">Pick full visual themes, including event-ready templates.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Current:</span>
                    <span className="text-xs px-2 py-1 rounded-md bg-mocha/10 text-mocha font-medium">
                      {getThemePreset(form.theme).label}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-lg border-mocha/25"
                      onClick={() => toggleSaveTheme(form.theme)}
                    >
                      {savedThemes.includes(form.theme) ? "Remove from store" : "Save theme"}
                    </Button>
                  </div>
                </div>

                {savedThemes.length > 0 && (
                  <div className="mb-5">
                    <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground mb-2">Theme store</div>
                    <div className="flex flex-wrap gap-2">
                      {savedThemes.map((themeValue) => {
                        const preset = getThemePreset(themeValue);
                        return (
                          <button
                            key={`saved-${themeValue}`}
                            type="button"
                            onClick={() => update({ theme: themeValue })}
                            className={cn(
                              "px-3 py-1.5 rounded-lg border text-xs font-medium transition",
                              form.theme === themeValue
                                ? "border-espresso bg-espresso text-cream"
                                : "border-mocha/20 bg-cream/70 text-espresso hover:bg-cream"
                            )}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <ThemeRow
                  title="Signature themes"
                  items={THEME_PRESETS.filter((item) => item.group === "signature")}
                  active={form.theme}
                  onSelect={(themeValue) => update({ theme: themeValue })}
                />
                <div className="h-3" />
                <ThemeRow
                  title="Event themes"
                  items={THEME_PRESETS.filter((item) => item.group === "event")}
                  active={form.theme}
                  onSelect={(themeValue) => update({ theme: themeValue })}
                />
              </div>

              <div className="glass-panel rounded-3xl p-6">
                <LivePreview form={form} />
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function ThemeRow({
  title,
  items,
  active,
  onSelect,
}: {
  title: string;
  items: Array<{ value: Theme; label: string; swatchClass: string; vibe: string; eventTag?: string }>;
  active: Theme;
  onSelect: (theme: Theme) => void;
}) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground mb-2">{title}</div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
        {items.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => onSelect(item.value)}
            className={cn(
              "text-left rounded-xl border p-2.5 transition",
              active === item.value ? "border-espresso bg-cream/80" : "border-mocha/15 bg-white/60 hover:bg-cream/60"
            )}
          >
            <div
              className={cn("h-12 w-full rounded-lg border border-black/5", item.swatchClass)}
              aria-hidden
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="font-medium text-espresso text-sm">{item.label}</div>
              {item.eventTag && (
                <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-mocha/10 text-mocha">
                  {item.eventTag}
                </span>
              )}
            </div>
            <div className="text-xs text-muted-foreground">{item.vibe}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function QuestionCard({ q, index, onChange, onRemove }: {
  q: Question;
  index: number;
  onChange: (p: Partial<Question>) => void;
  onRemove: () => void;
}) {
  const showOptions = q.type === "select" || q.type === "radio" || q.type === "checkbox";
  return (
    <div className="glass-panel rounded-2xl p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-mocha/15 text-mocha flex items-center justify-center text-sm font-semibold">
            {index + 1}
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={q.required} onCheckedChange={(v) => onChange({ required: v })} />
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Required</Label>
          </div>
        </div>
        <Button
          size="icon" variant="ghost" onClick={onRemove}
          className="text-destructive hover:text-destructive hover:bg-destructive/10"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      <Input
        value={q.title}
        onChange={e => onChange({ title: e.target.value })}
        className="mt-3 bg-transparent border-0 border-b border-mocha/15 rounded-none px-0 text-lg font-medium focus-visible:ring-0 focus-visible:border-mocha h-auto py-1"
      />
      <div className="mt-3 grid sm:grid-cols-2 gap-3">
        <div>
          <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Type</Label>
          <select
            value={q.type}
            onChange={e => onChange({ type: e.target.value as QuestionType })}
            className="mt-1 w-full h-10 px-3 rounded-lg bg-cream/60 border border-mocha/15 text-sm"
            title="Question type"
            aria-label="Question type"
          >
            {types.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        <div>
          <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Placeholder</Label>
          <Input
            value={q.placeholder || ""}
            onChange={e => onChange({ placeholder: e.target.value })}
            className="mt-1 bg-cream/60 h-10"
          />
        </div>
      </div>
      {showOptions && (
        <div className="mt-3">
          <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Options (comma-separated)
          </Label>
          <Input
            value={(q.options || []).map(o => o.label).join(", ")}
            onChange={e => onChange({
              options: e.target.value
                .split(",")
                .map(s => s.trim())
                .filter(Boolean)
                .map(l => ({ label: l, value: l.toLowerCase().replace(/\s+/g, "-") })),
            })}
            className="mt-1 bg-cream/60 h-10"
            placeholder="Option A, Option B, Option C"
          />
        </div>
      )}
    </div>
  );
}

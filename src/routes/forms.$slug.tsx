import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { getFormBySlug, submitResponse, type FormDoc, type SubmittedAnswer } from "@/lib/nxtform";
import { PreviewInput } from "@/components/LivePreview";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getThemeStyles } from "@/lib/themeCatalog";

export const Route = createFileRoute("/forms/$slug")({
  component: PublicForm,
});

const isEmpty = (v: unknown) =>
  v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);

const PROGRESS_WIDTH_CLASS: Record<number, string> = {
  0: "w-0",
  5: "w-[5%]",
  10: "w-[10%]",
  15: "w-[15%]",
  20: "w-[20%]",
  25: "w-[25%]",
  30: "w-[30%]",
  35: "w-[35%]",
  40: "w-[40%]",
  45: "w-[45%]",
  50: "w-1/2",
  55: "w-[55%]",
  60: "w-[60%]",
  65: "w-[65%]",
  70: "w-[70%]",
  75: "w-3/4",
  80: "w-[80%]",
  85: "w-[85%]",
  90: "w-[90%]",
  95: "w-[95%]",
  100: "w-full",
};

function getProgressWidthClass(progress: number): string {
  const snapped = Math.max(0, Math.min(100, Math.round(progress / 5) * 5));
  return PROGRESS_WIDTH_CLASS[snapped] ?? "w-0";
}

function PublicForm() {
  const { slug } = Route.useParams();
  const [form,    setForm]    = useState<FormDoc | undefined>();
  const [loading, setLoading] = useState(true);
  const [step,    setStep]    = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [error,   setError]   = useState("");
  const [done,    setDone]    = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setForm(undefined);
    setStep(0);
    setAnswers({});
    setError("");
    setDone(false);

    getFormBySlug(slug)
      .then((nextForm) => {
        if (!active) return;
        setForm(nextForm);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const total    = form?.questions.length ?? 0;
  const theme = getThemeStyles(form?.theme);
  const progress = useMemo(
    () => (total ? Math.round((step / total) * 100) : 0),
    [step, total]
  );
  const progressWidthClass = getProgressWidthClass(progress);

  if (loading) {
    return (
      <main className="px-4 sm:px-8 py-10">
        <div className="max-w-2xl mx-auto animate-pulse">
          <div className="mb-6">
            <div className="flex justify-between mb-2">
              <div className="h-3 w-32 rounded bg-mocha/15" />
              <div className="h-3 w-12 rounded bg-mocha/15" />
            </div>
            <div className="h-1.5 rounded-full bg-mocha/10 overflow-hidden">
              <div className="h-full w-1/4 rounded-full bg-mocha/25" />
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-7 sm:p-10 min-h-[400px] flex flex-col">
            <div className="h-3 w-24 rounded bg-mocha/15 mb-4" />
            <div className="h-11 w-3/4 rounded bg-mocha/18" />
            <div className="mt-3 h-4 w-1/2 rounded bg-mocha/12" />

            <div className="mt-8 space-y-3">
              <div className="h-12 rounded-xl bg-mocha/12" />
              <div className="h-12 rounded-xl bg-mocha/10" />
              <div className="h-12 rounded-xl bg-mocha/8" />
            </div>

            <div className="mt-auto pt-8 flex items-center justify-between">
              <div className="h-10 w-24 rounded-xl bg-mocha/10" />
              <div className="h-11 w-28 rounded-xl bg-mocha/20" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!form) {
    return (
      <main className="px-4 sm:px-8 py-20 text-center">
        <div className="glass-panel rounded-3xl p-10 max-w-md mx-auto">
          <h1 className="font-display text-3xl text-espresso">Form not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This link may be wrong or the form was removed.
          </p>
          <Link to="/" className="mt-6 inline-block">
            <Button className="rounded-xl bg-espresso text-cream">Home</Button>
          </Link>
        </div>
      </main>
    );
  }

  if (form.status !== "published") {
    return (
      <main className="px-4 sm:px-8 py-20 text-center">
        <div className="glass-panel rounded-3xl p-10 max-w-md mx-auto">
          <h1 className="font-display text-3xl text-espresso">This form is a draft</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            The creator hasn't published it yet.
          </p>
        </div>
      </main>
    );
  }

  if (done) {
    return (
      <main className="px-4 sm:px-8 py-20">
        <div className="glass-panel rounded-3xl p-10 max-w-lg mx-auto text-center">
          <div className="h-14 w-14 mx-auto rounded-full bg-mocha text-cream flex items-center justify-center mb-4">
            <Check className="h-6 w-6" />
          </div>
          <h1 className="font-display text-4xl text-espresso">Thank you.</h1>
          <p className="mt-2 text-muted-foreground">
            Your response has been received — like a quiet sip of espresso.
          </p>
        </div>
      </main>
    );
  }

  const q = form.questions[step];

  async function next() {
    setError("");
    if (q.required && isEmpty(answers[q.id])) {
      setError("This field is required.");
      return;
    }
    if (step + 1 < total) {
      setStep(step + 1);
    } else {
      setSubmitting(true);
      const payload: SubmittedAnswer[] = form!.questions.map(qq => ({
        questionId: qq.id,
        value:      answers[qq.id] ?? "",
      }));
      try {
        await submitResponse(form!.id, payload);
        setDone(true);
      } catch {
        setError("Failed to submit. Please try again.");
      } finally {
        setSubmitting(false);
      }
    }
  }

  function prev() {
    setError("");
    setStep(Math.max(0, step - 1));
  }

  return (
    <main className="px-4 sm:px-8 py-10">
      <div className="max-w-2xl mx-auto">
        {/* Progress */}
        <div className="mb-6">
          <div className="flex justify-between text-xs uppercase tracking-wider text-muted-foreground mb-2">
            <span>{form.title}</span>
            <span>{step + 1} / {total}</span>
          </div>
          <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
            <div
              className={cn("h-full bg-gradient-to-r transition-all", theme.progress, progressWidthClass)}
            />
          </div>
        </div>

        <div className={cn("p-7 sm:p-10 min-h-[400px] flex flex-col", theme.publicPanel)}>
          <div className={cn("text-xs uppercase tracking-[0.18em] mb-3", theme.publicLabel)}>
            Question {step + 1}
            {q.required && <span className="text-destructive">*</span>}
          </div>
          <h2 className={cn("font-display text-3xl sm:text-4xl", theme.publicTitle)}>{q.title}</h2>
          {q.description && (
            <p className="mt-2 text-sm text-muted-foreground">{q.description}</p>
          )}
          <div className="mt-6">
            <PreviewInput
              q={q}
              theme={form.theme}
              value={answers[q.id]}
              onChange={(v) => setAnswers(a => ({ ...a, [q.id]: v }))}
            />
          </div>
          {error && <div className="mt-3 text-sm text-destructive">{error}</div>}
          <div className="mt-auto pt-8 flex items-center justify-between">
            <Button variant="ghost" onClick={prev} disabled={step === 0}>
              <ArrowLeft className="mr-1 h-4 w-4" />Back
            </Button>
            <Button
              onClick={next}
              disabled={submitting}
              className={cn("rounded-xl h-11 px-6", theme.publicButton)}
            >
              {submitting
                ? "Submitting…"
                : step + 1 === total
                ? "Submit"
                : "Next"}
              {!submitting && <ArrowRight className="ml-2 h-4 w-4" />}
            </Button>
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">Powered by NxtForm AI</p>
      </div>
    </main>
  );
}

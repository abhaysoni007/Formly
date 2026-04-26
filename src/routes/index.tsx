import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Sparkles, Wand2, LayoutDashboard, Share2, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getCurrentUser, createFormFromPrompt } from "@/lib/nxtform";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "NxtForm AI — Prompt to beautiful forms in seconds" },
      { name: "description", content: "Type a list of fields. Get a publishable conversational form. Edit, theme, share, and track responses." },
    ],
  }),
});

const examples = [
  "Full Name, Email, Phone Number, Role, Years of Experience, Portfolio Link, Motivation",
  "Name, Email, Company, Role, City, Feedback",
  "Age, Guardian Name, Guardian Number",
];

function Landing() {
  const router = useRouter();
  const [prompt, setPrompt] = useState(examples[0]);

  function handleStart() {
    const user = getCurrentUser();
    if (!user) {
      sessionStorage.setItem("nxt-pending-prompt", prompt);
      router.navigate({ to: "/auth" });
      return;
    }
    const form = createFormFromPrompt(prompt, user.id);
    router.navigate({ to: "/workspace", search: { form: form.id } as never });
  }

  return (
    <main className="px-4 sm:px-8 pb-20">
      <section className="mx-auto max-w-6xl pt-10 sm:pt-16">
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-soft text-xs uppercase tracking-[0.18em] text-mocha mb-6">
            <Sparkles className="h-3 w-3" /> AI form studio
          </div>
          <h1 className="font-display text-5xl sm:text-7xl text-balance leading-[0.95] text-espresso">
            From a whisper of words to a{" "}
            <span className="italic font-extrabold text-mocha">beautifully poured</span> form.
          </h1>
          <p className="mt-6 text-base sm:text-lg text-muted-foreground text-balance">
            Type the fields. NxtForm crafts a conversational, themable form you can edit, publish, and share — with responses landing in your dashboard.
          </p>
        </div>

        <div className="mt-10 mx-auto max-w-3xl glass-panel rounded-3xl p-5 sm:p-7">
          <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Your prompt</label>
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
            className="mt-2 resize-none bg-cream/60 border-mocha/15 text-base font-medium focus-visible:ring-mocha/30"
            placeholder="e.g. Name, Email, Company, Feedback"
          />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {examples.map((ex) => (
                <button
                  key={ex}
                  onClick={() => setPrompt(ex)}
                  className="text-xs px-3 py-1.5 rounded-full glass-soft hover:bg-secondary transition-colors text-mocha"
                >
                  {ex.split(",").slice(0, 3).join(",")}…
                </button>
              ))}
            </div>
            <Button onClick={handleStart} className="rounded-xl bg-espresso text-cream hover:bg-mocha h-11 px-5 group">
              Brew this form
              <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl mt-20 grid gap-5 sm:grid-cols-3">
        {[
          { icon: Wand2, title: "Prompt-first builder", body: "Comma-separate your fields or describe your form. Get a typed schema in one click." },
          { icon: LayoutDashboard, title: "Live preview & themes", body: "Edit in a glassy studio. Switch warm coffee themes. See it as your respondents will." },
          { icon: Share2, title: "Publish & track", body: "One-click publish, shareable slug, dashboard with the latest submissions." },
        ].map(({ icon: Icon, title, body }) => (
          <div key={title} className="glass-panel rounded-2xl p-6">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-latte to-mocha text-cream flex items-center justify-center mb-4">
              <Icon className="h-5 w-5" />
            </div>
            <h3 className="font-display text-2xl text-espresso">{title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{body}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-4xl mt-20 glass-panel rounded-3xl p-8 sm:p-12 text-center">
        <h2 className="font-display text-4xl sm:text-5xl text-espresso text-balance">
          A studio that <span className="italic font-extrabold">tastes like calm.</span>
        </h2>
        <ul className="mt-6 grid sm:grid-cols-2 gap-3 text-left max-w-2xl mx-auto">
          {["Strict field-list mode keeps your intent intact", "Conversational, one-question-at-a-time flow", "Soft glassmorphism on a coffee palette", "Drafts, publishing, and response analytics"].map((b) => (
            <li key={b} className="flex items-start gap-2 text-sm">
              <Check className="h-4 w-4 mt-0.5 text-mocha" />
              <span>{b}</span>
            </li>
          ))}
        </ul>
        <Link to="/auth" className="mt-8 inline-block">
          <Button className="rounded-xl bg-espresso text-cream hover:bg-mocha h-11 px-6">Create your account</Button>
        </Link>
      </section>
    </main>
  );
}

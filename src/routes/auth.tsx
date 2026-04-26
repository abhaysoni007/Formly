import { createFileRoute, useRouter, Navigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signup, login, useAuth, createFormFromPrompt } from "@/lib/nxtform";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
  head: () => ({ meta: [{ title: "Sign in — NxtForm AI" }] }),
});

function AuthPage() {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const passwordChecks = [
    { label: "8+ characters", valid: password.length >= 8 },
    { label: "Uppercase letter", valid: /[A-Z]/.test(password) },
    { label: "Lowercase letter", valid: /[a-z]/.test(password) },
    { label: "Number", valid: /[0-9]/.test(password) },
    { label: "Special character", valid: /[^A-Za-z0-9]/.test(password) },
  ];
  const passwordValid = passwordChecks.every((check) => check.valid);
  const passwordsMatch = password === confirmPassword;

  if (ready && user) return <Navigate to="/workspace" />;

  function switchMode(nextMode: "signup" | "login") {
    setMode(nextMode);
    setPassword("");
    setConfirmPassword("");
  }

  async function submit(e: { preventDefault(): void }) {
    e.preventDefault();
    if (!email || !password) return;
    setBusy(true);
    try {
      if (mode === "signup") {
        if (!passwordValid) {
          toast.error(
            "Password must include uppercase, lowercase, number, special character, and 8+ characters.",
          );
          return;
        }
        if (!passwordsMatch) {
          toast.error("Passwords do not match.");
          return;
        }
        await signup(name || email.split("@")[0], email, password);
      } else {
        await login(email, password);
      }

      const pending = sessionStorage.getItem("nxt-pending-prompt");
      if (pending) {
        sessionStorage.removeItem("nxt-pending-prompt");
        try {
          const f = await createFormFromPrompt(pending);
          router.navigate({ to: "/workspace", search: { form: f.id } as never });
          return;
        } catch {
          // fall through to workspace without form
        }
      }
      router.navigate({ to: "/workspace" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="px-4 sm:px-8 pb-20">
      <div className="mx-auto max-w-md mt-12">
        <div className="text-center mb-8">
          <h1 className="font-display text-5xl text-espresso">
            {mode === "signup" ? (
              <>
                Pour your <span className="italic font-extrabold">first cup.</span>
              </>
            ) : (
              <>
                Welcome <span className="italic font-extrabold">back.</span>
              </>
            )}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {mode === "signup"
              ? "Create a free creator account to start brewing forms."
              : "Sign in to your NxtForm studio."}
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-7">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-secondary/60 mb-6 text-sm">
            {(["signup", "login"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => switchMode(m)}
                className={`py-2 rounded-lg font-medium transition-all ${
                  mode === m ? "bg-cream shadow-soft text-espresso" : "text-muted-foreground"
                }`}
              >
                {m === "signup" ? "Sign up" : "Log in"}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === "signup" && (
              <div className="space-y-1.5">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="bg-cream/60"
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@studio.com"
                className="bg-cream/60"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="bg-cream/60"
              />
              {mode === "signup" && (
                <div className="grid grid-cols-1 gap-1 pt-1 sm:grid-cols-2">
                  {passwordChecks.map((check) => (
                    <p
                      key={check.label}
                      className={`text-[11px] ${
                        check.valid ? "text-emerald-700" : "text-muted-foreground"
                      }`}
                    >
                      {check.valid ? "Pass" : "Need"}: {check.label}
                    </p>
                  ))}
                </div>
              )}
            </div>
            {mode === "signup" && (
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="confirm your password"
                  className="bg-cream/60"
                />
                {confirmPassword && !passwordsMatch && (
                  <p className="text-[11px] text-destructive">Passwords do not match</p>
                )}
              </div>
            )}
            <Button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-espresso text-cream hover:bg-mocha h-11"
            >
              {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
}

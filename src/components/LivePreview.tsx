import { useState } from "react";
import type { FormDoc, Question } from "@/lib/nxtform";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { getThemeStyles } from "@/lib/themeCatalog";

export function LivePreview({ form }: { form: FormDoc }) {
  const theme = getThemeStyles(form.theme);
  return (
    <div className="space-y-2">
      <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Live preview</div>
      <div className={cn("glass-soft p-6 sm:p-8", theme.previewPanel)}>
        <h2 className={cn("font-display text-3xl", theme.previewTitle)}>{form.title}</h2>
        {form.description && <p className={cn("mt-1 text-sm", theme.previewDescription)}>{form.description}</p>}
        <div className="mt-6 space-y-5">
          {form.questions.map((q, i) => (
            <div key={q.id}>
              {/* index removed */}
              <div className={cn("text-xs uppercase tracking-wider mb-1", theme.previewMeta)}>
                <span className={cn("px-2 py-0.5 rounded-full inline-block", theme.previewChip)}>
                  Question {i + 1}
                </span>
                {q.required && <span className="text-destructive ml-1">*</span>}
              </div>
              <div className={cn("font-medium mb-2", theme.previewQuestion)}>{q.title}</div>
              <PreviewInput q={q} theme={form.theme} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PreviewInput({ q, value, onChange, theme: selectedTheme = "warm" }: { q: Question; value?: unknown; onChange?: (v: unknown) => void; theme?: FormDoc["theme"] }) {
  const [local, setLocal] = useState<unknown>(value ?? (q.type === "checkbox" ? [] : ""));
  const v = value !== undefined ? value : local;
  const theme = getThemeStyles(selectedTheme);
  function set(next: unknown) {
    setLocal(next);
    onChange?.(next);
  }
  const base = cn("w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 transition", theme.input);

  switch (q.type) {
    case "long_text":
      return <textarea value={String(v ?? "")} onChange={e => set(e.target.value)} rows={4} placeholder={q.placeholder} className={base + " resize-none"} />;
    case "email":
      return <input type="email" value={String(v ?? "")} onChange={e => set(e.target.value)} placeholder={q.placeholder} className={base} />;
    case "number":
      return <input type="number" value={String(v ?? "")} onChange={e => set(e.target.value)} placeholder={q.placeholder} className={base} />;
    case "date":
      return <input type="date" value={String(v ?? "")} onChange={e => set(e.target.value)} className={base} title={q.title} aria-label={q.title} />;
    case "select":
      return (
        <select value={String(v ?? "")} onChange={e => set(e.target.value)} className={base} title={q.title} aria-label={q.title}>
          <option value="">Select…</option>
          {(q.options || []).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
    case "radio":
      return (
        <div className="grid gap-2">
          {(q.options || []).map(o => (
            <label key={o.value} className={cn("flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition", v === o.value ? theme.optionActive : theme.optionIdle)}>
              <input type="radio" checked={v === o.value} onChange={() => set(o.value)} className={theme.accent} />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
      );
    case "checkbox": {
      const arr = Array.isArray(v) ? (v as string[]) : [];
      return (
        <div className="grid gap-2">
          {(q.options || []).map(o => {
            const checked = arr.includes(o.value);
            return (
              <label key={o.value} className={cn("flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition", checked ? theme.optionActive : theme.optionIdle)}>
                <input type="checkbox" checked={checked} onChange={() => set(checked ? arr.filter(x => x !== o.value) : [...arr, o.value])} className={theme.accent} />
                <span>{o.label}</span>
              </label>
            );
          })}
        </div>
      );
    }
    case "rating": {
      const n = Number(v) || 0;
      return (
        <div className="flex gap-1.5">
          {[1,2,3,4,5].map(i => (
            <button key={i} type="button" onClick={() => set(i)} className="p-1" title={`Rate ${i} out of 5`} aria-label={`Rate ${i} out of 5`}>
              <Star className={cn("h-7 w-7 transition", i <= n ? theme.starOn : theme.starOff)} />
            </button>
          ))}
        </div>
      );
    }
    default:
      return <input type="text" value={String(v ?? "")} onChange={e => set(e.target.value)} placeholder={q.placeholder} className={base} />;
  }
}

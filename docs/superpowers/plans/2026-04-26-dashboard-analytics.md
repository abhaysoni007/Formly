# Dashboard Analytics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the form dashboard into a multi-component analytics UI with real charts, paginated table, and CSV/PDF/Sheets export.

**Architecture:** Split `dashboard.$id.tsx` into 4 focused components under `src/components/dashboard/`. All data fetched once in the route; pure props passed down. No new API calls or dependencies.

**Tech Stack:** React 19, Recharts (already installed), shadcn/ui (Select, Button, Table), Lucide icons, Tailwind CSS v4, sonner toasts.

---

## File Map

| Action | Path | Responsibility |
|--------|------|----------------|
| Create | `src/components/dashboard/utils.ts` | Pure data transforms (chart data, CSV, heatmap) |
| Create | `src/components/dashboard/DashboardStats.tsx` | 4 stat cards + submissions sparkline |
| Create | `src/components/dashboard/ResponseCharts.tsx` | Per-question charts + dropdown mode selector |
| Create | `src/components/dashboard/ResponsesTable.tsx` | Paginated sortable responses table |
| Create | `src/components/dashboard/DashboardExport.tsx` | CSV / PDF / Sheets export buttons |
| Modify | `src/routes/dashboard.$id.tsx` | Thin orchestrator, import new components |
| Create | `src/components/dashboard/print.css` | `@media print` styles for PDF export |

---

### Task 1: Pure utility functions

**Files:**
- Create: `src/components/dashboard/utils.ts`

- [ ] **Step 1: Create utils.ts**

```ts
import type { FormDoc, ResponseDoc, Question } from "@/lib/nxtform";

export type OptionCount = { label: string; count: number };

export function countOptions(
  responses: ResponseDoc[],
  questionId: string
): OptionCount[] {
  const map = new Map<string, number>();
  for (const r of responses) {
    const ans = r.answers.find((a) => a.questionId === questionId);
    if (!ans) continue;
    const vals = Array.isArray(ans.value) ? (ans.value as string[]) : [String(ans.value)];
    for (const v of vals) {
      if (v) map.set(v, (map.get(v) ?? 0) + 1);
    }
  }
  return Array.from(map.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

export function bucketNumbers(
  responses: ResponseDoc[],
  questionId: string,
  buckets = 5
): OptionCount[] {
  const vals = responses
    .flatMap((r) => r.answers.filter((a) => a.questionId === questionId))
    .map((a) => Number(a.value))
    .filter((n) => !isNaN(n));
  if (!vals.length) return [];
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const step = (max - min) / buckets || 1;
  const counts = Array.from({ length: buckets }, (_, i) => ({
    label: `${Math.round(min + i * step)}–${Math.round(min + (i + 1) * step)}`,
    count: 0,
  }));
  for (const v of vals) {
    const idx = Math.min(Math.floor((v - min) / step), buckets - 1);
    counts[idx].count++;
  }
  return counts;
}

export function submissionsPerDay(responses: ResponseDoc[], days = 30): OptionCount[] {
  const now = Date.now();
  const map = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now - i * 86400000);
    map.set(d.toLocaleDateString("en-CA"), 0); // YYYY-MM-DD key
  }
  for (const r of responses) {
    const key = new Date(r.createdAt).toLocaleDateString("en-CA");
    if (map.has(key)) map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries()).map(([label, count]) => ({ label, count }));
}

// Heatmap: submissions by day-of-week (0=Sun) × hour-of-day (0–23)
export function submissionsHeatmap(responses: ResponseDoc[]): number[][] {
  const grid: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (const r of responses) {
    const d = new Date(r.createdAt);
    grid[d.getDay()][d.getHours()]++;
  }
  return grid;
}

// Correlation heatmap: for select/radio/checkbox questions
// Returns options[] and matrix[i][j] = count of responses with both option i and j
export function correlationMatrix(
  responses: ResponseDoc[],
  questions: Question[]
): { options: string[]; matrix: number[][] } | null {
  const choiceQs = questions.filter((q) =>
    ["select", "radio", "checkbox"].includes(q.type)
  );
  if (choiceQs.length < 2) return null;
  const options: string[] = [];
  const qOpts: { qId: string; value: string }[] = [];
  for (const q of choiceQs) {
    for (const o of q.options ?? []) {
      options.push(`${q.title}: ${o.label}`);
      qOpts.push({ qId: q.id, value: o.value });
    }
  }
  const n = options.length;
  const matrix: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  for (const r of responses) {
    const selected = new Set<number>();
    r.answers.forEach((a) => {
      const vals = Array.isArray(a.value) ? (a.value as string[]) : [String(a.value)];
      qOpts.forEach((opt, idx) => {
        if (opt.qId === a.questionId && vals.includes(opt.value)) selected.add(idx);
      });
    });
    const arr = Array.from(selected);
    for (const i of arr) for (const j of arr) matrix[i][j]++;
  }
  return { options, matrix };
}

export function buildCSV(form: FormDoc, responses: ResponseDoc[]): string {
  const headers = ["Submitted At", ...form.questions.map((q) => q.title)];
  const rows = responses.map((r) => {
    const cells = [new Date(r.createdAt).toLocaleString()];
    for (const q of form.questions) {
      const ans = r.answers.find((a) => a.questionId === q.id);
      const val = ans
        ? Array.isArray(ans.value)
          ? (ans.value as string[]).join("; ")
          : String(ans.value ?? "")
        : "";
      cells.push(`"${val.replace(/"/g, '""')}"`);
    }
    return cells.join(",");
  });
  return [headers.map((h) => `"${h}"`).join(","), ...rows].join("\n");
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/dashboard/utils.ts
git commit -m "feat(dashboard): add pure data utility functions"
```

---

### Task 2: DashboardStats component

**Files:**
- Create: `src/components/dashboard/DashboardStats.tsx`

- [ ] **Step 1: Create DashboardStats.tsx**

```tsx
import { MessageSquare, FileText, TrendingUp, BarChart2 } from "lucide-react";
import { BarChart, Bar, ResponsiveContainer, Tooltip } from "recharts";
import type { FormDoc, ResponseDoc } from "@/lib/nxtform";
import { submissionsPerDay } from "./utils";

export function DashboardStats({
  form,
  responses,
}: {
  form: FormDoc;
  responses: ResponseDoc[];
}) {
  const total = responses.length;
  const now = Date.now();
  const weekAgo = now - 7 * 86400000;
  const twoWeeksAgo = now - 14 * 86400000;
  const thisWeek = responses.filter((r) => r.createdAt >= weekAgo).length;
  const lastWeek = responses.filter(
    (r) => r.createdAt >= twoWeeksAgo && r.createdAt < weekAgo
  ).length;
  const trend =
    lastWeek === 0
      ? thisWeek > 0
        ? "+100%"
        : "—"
      : `${thisWeek >= lastWeek ? "+" : ""}${Math.round(((thisWeek - lastWeek) / lastWeek) * 100)}%`;

  const sparkData = submissionsPerDay(responses, 30);

  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-4 gap-4">
        <StatCard icon={MessageSquare} label="Total responses" value={String(total)} />
        <StatCard icon={FileText} label="Questions" value={String(form.questions.length)} />
        <StatCard
          icon={TrendingUp}
          label="Status"
          value={form.status === "published" ? "Live" : "Draft"}
        />
        <StatCard icon={BarChart2} label="This week" value={String(thisWeek)} sub={trend} />
      </div>

      <div className="glass-panel rounded-2xl p-6">
        <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-3">
          Submissions — last 30 days
        </div>
        <div className="h-24">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={sparkData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <Bar dataKey="count" fill="var(--color-mocha)" radius={[3, 3, 0, 0]} />
              <Tooltip
                contentStyle={{
                  background: "var(--color-cream)",
                  border: "1px solid var(--color-mocha)",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                labelFormatter={(l) => l}
                formatter={(v: number) => [v, "submissions"]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="glass-panel rounded-2xl p-5">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-latte to-mocha text-cream flex items-center justify-center">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            {label}
          </div>
          <div className="font-display text-3xl text-espresso leading-none mt-1">{value}</div>
          {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub} vs last week</div>}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/dashboard/DashboardStats.tsx
git commit -m "feat(dashboard): add DashboardStats with sparkline"
```

---

### Task 3: ResponseCharts component

**Files:**
- Create: `src/components/dashboard/ResponseCharts.tsx`

- [ ] **Step 1: Create ResponseCharts.tsx**

```tsx
import { useState } from "react";
import {
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FormDoc, ResponseDoc, Question } from "@/lib/nxtform";
import {
  countOptions,
  bucketNumbers,
  submissionsPerDay,
  submissionsHeatmap,
  correlationMatrix,
} from "./utils";

type Mode = "bar" | "pie" | "heatmap-time" | "heatmap-correlation";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const COLORS = [
  "var(--color-mocha)",
  "var(--color-latte)",
  "var(--color-espresso)",
  "#e8b4b8",
  "#a8d5c2",
];

export function ResponseCharts({
  form,
  responses,
}: {
  form: FormDoc;
  responses: ResponseDoc[];
}) {
  const [mode, setMode] = useState<Mode>("bar");

  if (responses.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-6 text-center text-sm text-muted-foreground py-12">
        No responses yet — charts appear here once data arrives.
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="font-display text-2xl text-espresso">Analytics</h2>
        <Select value={mode} onValueChange={(v) => setMode(v as Mode)}>
          <SelectTrigger className="w-52 rounded-xl border-mocha/25">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="bar">Bar Chart</SelectItem>
            <SelectItem value="pie">Pie Chart</SelectItem>
            <SelectItem value="heatmap-time">Heatmap — Time</SelectItem>
            <SelectItem value="heatmap-correlation">Heatmap — Correlation</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {mode === "heatmap-time" && <TimeHeatmap responses={responses} />}
      {mode === "heatmap-correlation" && (
        <CorrelationHeatmap form={form} responses={responses} />
      )}
      {(mode === "bar" || mode === "pie") &&
        form.questions.map((q) => (
          <QuestionChart key={q.id} question={q} responses={responses} mode={mode} />
        ))}
    </div>
  );
}

function QuestionChart({
  question,
  responses,
  mode,
}: {
  question: Question;
  responses: ResponseDoc[];
  mode: "bar" | "pie";
}) {
  const { type } = question;

  if (["short_text", "long_text", "email"].includes(type)) {
    const answers = responses
      .map((r) => r.answers.find((a) => a.questionId === question.id))
      .filter(Boolean)
      .map((a) => String(a!.value))
      .filter(Boolean)
      .slice(0, 10);
    return (
      <div>
        <div className="text-sm font-medium text-espresso mb-2">{question.title}</div>
        <div className="glass-soft rounded-xl p-3 space-y-1.5">
          {answers.length === 0 && (
            <p className="text-xs text-muted-foreground">No answers</p>
          )}
          {answers.map((a, i) => (
            <div key={i} className="text-sm text-espresso truncate">
              {a}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === "date") {
    const data = submissionsPerDay(responses, 30);
    return (
      <ChartWrapper title={question.title}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-mocha)" strokeOpacity={0.2} />
          <XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 10 }} tickLine={false} />
          <Tooltip contentStyle={{ fontSize: 12 }} />
          <Line type="monotone" dataKey="count" stroke="var(--color-mocha)" strokeWidth={2} dot={false} />
        </LineChart>
      </ChartWrapper>
    );
  }

  if (type === "number") {
    const data = bucketNumbers(responses, question.id);
    return (
      <ChartWrapper title={question.title}>
        <BarChart data={data}>
          <XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 10 }} tickLine={false} />
          <Tooltip contentStyle={{ fontSize: 12 }} />
          <Bar dataKey="count" fill="var(--color-mocha)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartWrapper>
    );
  }

  if (type === "rating") {
    const data = countOptions(responses, question.id);
    const avg =
      data.length === 0
        ? 0
        : data.reduce((s, d) => s + Number(d.label) * d.count, 0) /
          data.reduce((s, d) => s + d.count, 0);
    return (
      <ChartWrapper title={question.title} badge={`Avg ${avg.toFixed(1)}`}>
        <BarChart data={data}>
          <XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 10 }} tickLine={false} />
          <Tooltip contentStyle={{ fontSize: 12 }} />
          <Bar dataKey="count" fill="var(--color-latte)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartWrapper>
    );
  }

  // select / radio / checkbox
  const data = countOptions(responses, question.id);
  if (data.length === 0) return null;

  if (mode === "pie") {
    return (
      <ChartWrapper title={question.title}>
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="label"
            cx="50%"
            cy="50%"
            outerRadius={80}
            label={({ label, percent }) =>
              `${label} (${(percent * 100).toFixed(0)}%)`
            }
          >
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={{ fontSize: 12 }} />
        </PieChart>
      </ChartWrapper>
    );
  }

  return (
    <ChartWrapper title={question.title}>
      <BarChart data={data} layout="vertical">
        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} tickLine={false} />
        <YAxis type="category" dataKey="label" width={110} tick={{ fontSize: 10 }} tickLine={false} />
        <Tooltip contentStyle={{ fontSize: 12 }} />
        <Bar dataKey="count" fill="var(--color-mocha)" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ChartWrapper>
  );
}

function ChartWrapper({
  title,
  badge,
  children,
}: {
  title: string;
  badge?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <div className="text-sm font-medium text-espresso">{title}</div>
        {badge && (
          <span className="text-xs bg-mocha/10 text-espresso px-2 py-0.5 rounded-full">
            {badge}
          </span>
        )}
      </div>
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          {children as React.ReactElement}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function TimeHeatmap({ responses }: { responses: ResponseDoc[] }) {
  const grid = submissionsHeatmap(responses);
  const max = Math.max(...grid.flat(), 1);
  return (
    <div>
      <div className="text-sm font-medium text-espresso mb-3">
        Submissions by day × hour
      </div>
      <div className="overflow-x-auto">
        <div className="grid gap-0.5 min-w-[600px]" style={{ gridTemplateColumns: "40px repeat(24, 1fr)" }}>
          {/* header row */}
          <div />
          {Array.from({ length: 24 }, (_, h) => (
            <div key={h} className="text-[9px] text-center text-muted-foreground">{h}</div>
          ))}
          {DAYS.map((day, d) => (
            <React.Fragment key={d}>
              <div className="text-[10px] text-muted-foreground flex items-center">{day}</div>
              {grid[d].map((count, h) => (
                <div
                  key={h}
                  title={`${day} ${h}:00 — ${count} submission${count !== 1 ? "s" : ""}`}
                  className="aspect-square rounded-sm"
                  style={{
                    background: `color-mix(in oklab, var(--color-mocha) ${Math.round((count / max) * 90 + 5)}%, transparent)`,
                  }}
                />
              ))}
            </React.Fragment>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2 mt-2 text-[10px] text-muted-foreground">
        <span>Less</span>
        {[5, 25, 50, 75, 95].map((p) => (
          <div
            key={p}
            className="h-3 w-3 rounded-sm"
            style={{ background: `color-mix(in oklab, var(--color-mocha) ${p}%, transparent)` }}
          />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}

function CorrelationHeatmap({
  form,
  responses,
}: {
  form: FormDoc;
  responses: ResponseDoc[];
}) {
  const result = correlationMatrix(responses, form.questions);
  if (!result) {
    return (
      <p className="text-sm text-muted-foreground">
        Need at least 2 choice questions for correlation heatmap.
      </p>
    );
  }
  const { options, matrix } = result;
  const max = Math.max(...matrix.flat(), 1);

  return (
    <div>
      <div className="text-sm font-medium text-espresso mb-3">
        Answer correlation (co-occurrence count)
      </div>
      <div className="overflow-auto max-h-96">
        <table className="text-[9px] border-separate border-spacing-0.5">
          <thead>
            <tr>
              <th />
              {options.map((o, i) => (
                <th
                  key={i}
                  className="font-normal text-muted-foreground max-w-[60px] truncate"
                  title={o}
                  style={{ writingMode: "vertical-rl", height: 60 }}
                >
                  {o}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {options.map((row, i) => (
              <tr key={i}>
                <td className="text-muted-foreground max-w-[80px] truncate pr-1" title={row}>
                  {row}
                </td>
                {matrix[i].map((val, j) => (
                  <td
                    key={j}
                    title={`${options[i]} ∩ ${options[j]}: ${val}`}
                    className="w-5 h-5 rounded-sm"
                    style={{
                      background: `color-mix(in oklab, var(--color-latte) ${Math.round((val / max) * 90 + 5)}%, transparent)`,
                    }}
                  />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/dashboard/ResponseCharts.tsx
git commit -m "feat(dashboard): add ResponseCharts with bar/pie/heatmap modes"
```

---

### Task 4: ResponsesTable component

**Files:**
- Create: `src/components/dashboard/ResponsesTable.tsx`

- [ ] **Step 1: Create ResponsesTable.tsx**

```tsx
import { useState } from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FormDoc, ResponseDoc } from "@/lib/nxtform";

const PAGE_SIZE = 20;

type SortDir = "asc" | "desc" | null;

export function ResponsesTable({
  form,
  responses,
}: {
  form: FormDoc;
  responses: ResponseDoc[];
}) {
  const [sortCol, setSortCol] = useState<string>("createdAt");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(0);

  function handleSort(col: string) {
    if (sortCol === col) {
      setSortDir((d) => (d === "asc" ? "desc" : d === "desc" ? null : "asc"));
      if (sortDir === null) setSortCol("createdAt");
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
    setPage(0);
  }

  const sorted = [...responses].sort((a, b) => {
    if (!sortDir) return b.createdAt - a.createdAt;
    const getVal = (r: ResponseDoc) => {
      if (sortCol === "createdAt") return r.createdAt;
      const ans = r.answers.find((x) => x.questionId === sortCol);
      if (!ans) return "";
      return Array.isArray(ans.value) ? (ans.value as string[]).join(", ") : String(ans.value ?? "");
    };
    const va = getVal(a);
    const vb = getVal(b);
    const cmp = typeof va === "number" && typeof vb === "number"
      ? va - vb
      : String(va).localeCompare(String(vb));
    return sortDir === "asc" ? cmp : -cmp;
  });

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const slice = sorted.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  if (responses.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-6 text-center text-sm text-muted-foreground py-12">
        No responses yet.
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl p-6 space-y-4">
      <h2 className="font-display text-2xl text-espresso">All responses</h2>
      <div className="overflow-x-auto rounded-xl">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-mocha/10">
              <SortTh col="createdAt" label="Submitted At" sortCol={sortCol} sortDir={sortDir} onSort={handleSort} />
              {form.questions.map((q) => (
                <SortTh key={q.id} col={q.id} label={q.title} sortCol={sortCol} sortDir={sortDir} onSort={handleSort} />
              ))}
            </tr>
          </thead>
          <tbody>
            {slice.map((r) => (
              <tr key={r.id} className="border-b border-mocha/5 hover:bg-mocha/5 transition-colors">
                <td className="py-2.5 px-3 text-xs text-muted-foreground whitespace-nowrap">
                  {new Date(r.createdAt).toLocaleString()}
                </td>
                {form.questions.map((q) => {
                  const ans = r.answers.find((a) => a.questionId === q.id);
                  const val = ans
                    ? Array.isArray(ans.value)
                      ? (ans.value as string[]).join(", ")
                      : String(ans.value ?? "—")
                    : "—";
                  return (
                    <td key={q.id} className="py-2.5 px-3 max-w-[180px] truncate" title={val}>
                      {val || "—"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, sorted.length)} of{" "}
          {sorted.length}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl border-mocha/25"
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
          >
            Prev
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl border-mocha/25"
            disabled={page >= pageCount - 1}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}

function SortTh({
  col,
  label,
  sortCol,
  sortDir,
  onSort,
}: {
  col: string;
  label: string;
  sortCol: string;
  sortDir: SortDir;
  onSort: (col: string) => void;
}) {
  const active = sortCol === col;
  const Icon = !active || !sortDir ? ChevronsUpDown : sortDir === "asc" ? ChevronUp : ChevronDown;
  return (
    <th
      className="py-2.5 px-3 text-left text-xs uppercase tracking-wider text-muted-foreground font-medium cursor-pointer select-none whitespace-nowrap hover:text-espresso transition-colors"
      onClick={() => onSort(col)}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        <Icon className="h-3 w-3 opacity-50" />
      </span>
    </th>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/dashboard/ResponsesTable.tsx
git commit -m "feat(dashboard): add paginated sortable ResponsesTable"
```

---

### Task 5: DashboardExport component + print CSS

**Files:**
- Create: `src/components/dashboard/DashboardExport.tsx`
- Create: `src/components/dashboard/print.css`

- [ ] **Step 1: Create print.css**

```css
@media print {
  body > *:not(.print-area) {
    display: none !important;
  }
  .print-area {
    display: block !important;
  }
  .print-area table {
    width: 100%;
    border-collapse: collapse;
    font-size: 11px;
  }
  .print-area th,
  .print-area td {
    border: 1px solid #ccc;
    padding: 4px 8px;
    text-align: left;
  }
  .print-area th {
    background: #f0f0f0;
    font-weight: 600;
  }
}
```

- [ ] **Step 2: Create DashboardExport.tsx**

```tsx
import "./print.css";
import { Download, FileText, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { FormDoc, ResponseDoc } from "@/lib/nxtform";
import { buildCSV } from "./utils";

export function DashboardExport({
  form,
  responses,
}: {
  form: FormDoc;
  responses: ResponseDoc[];
}) {
  function exportCSV() {
    const csv = buildCSV(form, responses);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${form.slug}-responses.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportPDF() {
    // build a hidden print area with a clean table
    const existing = document.querySelector(".print-area");
    if (existing) existing.remove();

    const headers = ["Submitted At", ...form.questions.map((q) => q.title)];
    const rows = responses.map((r) => {
      const cells = [new Date(r.createdAt).toLocaleString()];
      for (const q of form.questions) {
        const ans = r.answers.find((a) => a.questionId === q.id);
        const val = ans
          ? Array.isArray(ans.value)
            ? (ans.value as string[]).join(", ")
            : String(ans.value ?? "")
          : "";
        cells.push(val);
      }
      return cells;
    });

    const div = document.createElement("div");
    div.className = "print-area";
    div.style.cssText = "display:none;position:fixed;top:0;left:0;width:100%;z-index:99999;background:#fff;";
    div.innerHTML = `
      <h1 style="font-size:18px;margin-bottom:12px;">${form.title} — Responses</h1>
      <table>
        <thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody>
      </table>
    `;
    document.body.appendChild(div);
    window.print();
    setTimeout(() => div.remove(), 1000);
  }

  function openSheets() {
    exportCSV();
    window.open("https://sheets.new", "_blank");
    toast("CSV downloaded — in Google Sheets use File → Import to upload it.", {
      duration: 6000,
    });
  }

  return (
    <div className="flex flex-wrap gap-3">
      <Button
        variant="outline"
        className="rounded-xl border-mocha/25 gap-2"
        onClick={exportCSV}
        disabled={responses.length === 0}
      >
        <Download className="h-4 w-4" /> Export CSV
      </Button>
      <Button
        variant="outline"
        className="rounded-xl border-mocha/25 gap-2"
        onClick={exportPDF}
        disabled={responses.length === 0}
      >
        <FileText className="h-4 w-4" /> Export PDF
      </Button>
      <Button
        variant="outline"
        className="rounded-xl border-mocha/25 gap-2"
        onClick={openSheets}
        disabled={responses.length === 0}
      >
        <ExternalLink className="h-4 w-4" /> Open in Sheets
      </Button>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/dashboard/DashboardExport.tsx src/components/dashboard/print.css
git commit -m "feat(dashboard): add CSV/PDF/Sheets export"
```

---

### Task 6: Wire up dashboard.$id.tsx

**Files:**
- Modify: `src/routes/dashboard.$id.tsx`

- [ ] **Step 1: Replace dashboard.$id.tsx**

```tsx
import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { getForm, listResponses, useAuth, type FormDoc, type ResponseDoc } from "@/lib/nxtform";
import { Button } from "@/components/ui/button";
import { DashboardStats } from "@/components/dashboard/DashboardStats";
import { ResponseCharts } from "@/components/dashboard/ResponseCharts";
import { ResponsesTable } from "@/components/dashboard/ResponsesTable";
import { DashboardExport } from "@/components/dashboard/DashboardExport";

export const Route = createFileRoute("/dashboard/$id")({
  component: Dashboard,
  head: () => ({ meta: [{ title: "Dashboard — NxtForm AI" }] }),
});

function Dashboard() {
  const { id } = Route.useParams();
  const { user, ready } = useAuth();
  const [form, setForm] = useState<FormDoc | undefined>();
  const [responses, setResponses] = useState<ResponseDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready || !user) return;
    getForm(id).then(async (f) => {
      setForm(f);
      if (f) setResponses(await listResponses(f.id));
      setLoading(false);
    });
  }, [id, ready, user]);

  if (ready && !user) return <Navigate to="/auth" />;
  if (loading) return null;
  if (!form) {
    return (
      <main className="px-4 sm:px-8 py-20 text-center">
        <p className="text-muted-foreground">Form not found.</p>
        <Link to="/workspace" className="mt-4 inline-block">
          <Button>Back to workspace</Button>
        </Link>
      </main>
    );
  }

  return (
    <main className="px-4 sm:px-8 pb-20">
      <div className="mx-auto max-w-6xl space-y-6 mt-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <Link
              to="/workspace"
              search={{ form: form.id }}
              className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to builder
            </Link>
            <h1 className="font-display text-5xl text-espresso mt-2">{form.title}</h1>
            <p className="text-sm text-muted-foreground">{form.description}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <DashboardExport form={form} responses={responses} />
            {form.status === "published" && (
              <a href={`/forms/${form.slug}`} target="_blank" rel="noreferrer">
                <Button variant="outline" className="rounded-xl border-mocha/25">
                  Open public form <ExternalLink className="ml-2 h-3.5 w-3.5" />
                </Button>
              </a>
            )}
          </div>
        </div>

        <DashboardStats form={form} responses={responses} />
        <ResponseCharts form={form} responses={responses} />
        <ResponsesTable form={form} responses={responses} />
      </div>
    </main>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/routes/dashboard.$id.tsx
git commit -m "feat(dashboard): wire up analytics components in route"
```

---

### Task 7: Verify build

- [ ] **Step 1: Run type check**

```bash
cd "c:/Users/yuvra/OneDrive/Desktop/NxtForm" && npx tsc --noEmit
```

Expected: 0 errors. Fix any type errors before proceeding.

- [ ] **Step 2: Run dev server and open dashboard**

```bash
npm run dev
```

Open `http://localhost:8080` → navigate to a form dashboard → verify:
1. Stat cards show correct counts + sparkline renders
2. Charts dropdown switches between Bar/Pie/Heatmap modes
3. Table paginates and sorts on column click
4. Export CSV downloads a valid file
5. Export PDF triggers print dialog
6. Open in Sheets downloads CSV + opens sheets.new + shows toast

- [ ] **Step 3: Final commit**

```bash
git add -A
git commit -m "feat(dashboard): complete analytics dashboard redesign"
```

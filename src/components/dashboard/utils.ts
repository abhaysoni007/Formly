import type { FormDoc, ResponseDoc, Question } from "@/lib/nxtform";

export type OptionCount = { label: string; count: number };

export function countOptions(responses: ResponseDoc[], questionId: string): OptionCount[] {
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
    map.set(d.toLocaleDateString("en-CA"), 0);
  }
  for (const r of responses) {
    const key = new Date(r.createdAt).toLocaleDateString("en-CA");
    if (map.has(key)) map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries()).map(([label, count]) => ({ label, count }));
}

export function submissionsHeatmap(responses: ResponseDoc[]): number[][] {
  const grid: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (const r of responses) {
    const d = new Date(r.createdAt);
    grid[d.getDay()][d.getHours()]++;
  }
  return grid;
}

export function correlationMatrix(
  responses: ResponseDoc[],
  questions: Question[]
): { options: string[]; matrix: number[][] } | null {
  const choiceQs = questions.filter((q) => ["select", "radio", "checkbox"].includes(q.type));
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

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
      const next: SortDir = sortDir === "asc" ? "desc" : sortDir === "desc" ? null : "asc";
      setSortDir(next);
      if (next === null) setSortCol("createdAt");
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
    setPage(0);
  }

  const sorted = [...responses].sort((a, b) => {
    if (!sortDir) return b.createdAt - a.createdAt;
    const getVal = (r: ResponseDoc): string | number => {
      if (sortCol === "createdAt") return r.createdAt;
      const ans = r.answers.find((x) => x.questionId === sortCol);
      if (!ans) return "";
      return Array.isArray(ans.value)
        ? (ans.value as string[]).join(", ")
        : String(ans.value ?? "");
    };
    const va = getVal(a);
    const vb = getVal(b);
    const cmp =
      typeof va === "number" && typeof vb === "number"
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
      <div className="overflow-x-auto rounded-xl border border-mocha/10">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-mocha/10 bg-mocha/5">
              <SortTh
                col="createdAt"
                label="Submitted At"
                sortCol={sortCol}
                sortDir={sortDir}
                onSort={handleSort}
              />
              {form.questions.map((q) => (
                <SortTh
                  key={q.id}
                  col={q.id}
                  label={q.title}
                  sortCol={sortCol}
                  sortDir={sortDir}
                  onSort={handleSort}
                />
              ))}
            </tr>
          </thead>
          <tbody>
            {slice.map((r, idx) => (
              <tr
                key={r.id}
                className={`border-b border-mocha/5 hover:bg-mocha/5 transition-colors ${
                  idx % 2 === 0 ? "" : "bg-mocha/[0.02]"
                }`}
              >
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
                    <td
                      key={q.id}
                      className="py-2.5 px-3 max-w-[180px] truncate text-espresso"
                      title={val}
                    >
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
        <div className="flex items-center gap-2">
          <span className="text-xs">
            Page {page + 1} / {pageCount}
          </span>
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
  const active = sortCol === col && sortDir !== null;
  const Icon = !active ? ChevronsUpDown : sortDir === "asc" ? ChevronUp : ChevronDown;
  return (
    <th
      className="py-2.5 px-3 text-left text-xs uppercase tracking-wider text-muted-foreground font-medium cursor-pointer select-none whitespace-nowrap hover:text-espresso transition-colors"
      onClick={() => onSort(col)}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        <Icon className={`h-3 w-3 ${active ? "opacity-70" : "opacity-30"}`} />
      </span>
    </th>
  );
}
